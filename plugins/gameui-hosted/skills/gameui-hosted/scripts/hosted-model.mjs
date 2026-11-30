import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {createHash,randomUUID} from 'node:crypto'
import {createInterface} from 'node:readline/promises'

export const choices = [
  {id:'openai', label:'OpenAI 官方 API'},
  {id:'gameui', label:'GameUI Image Server'},
]
const legacyServices = new Map([['gpt-image-2','openai'],['flux-2-klein-4b','gameui']])
const config = process.env.GAMEUI_MODEL_CONFIG || path.join(os.homedir(),'.config','gameui-hosted','model.json')

function serviceId(value) {
  const service = legacyServices.get(value) ?? value
  if (!choices.some(choice => choice.id === service)) throw Error('请选择 OpenAI 官方 API 或 GameUI Image Server')
  return service
}
export async function selectedService() {
  try {
    const saved = JSON.parse(await fs.readFile(config,'utf8'))
    return serviceId(saved.service ?? saved.model)
  }
  catch (error) { if (error.code === 'ENOENT') return choices[0].id; throw error }
}
export async function modelCommand(args) {
  if (args.length > 1) throw Error('gameui model [--show | openai | gameui]')
  let id = args[0]
  if (id === '--show' || (!id && !process.stdin.isTTY)) return {selected:await selectedService(),choices}
  if (!id) {
    const current = await selectedService()
    const terminal = createInterface({input:process.stdin,output:process.stderr})
    try {
      choices.forEach((c,i)=>process.stderr.write(`${i+1}. ${c.label}${c.id===current?'（当前）':''}\n`))
      const answer = (await terminal.question('选择生图服务，回车保留当前设置：')).trim()
      if (!answer) return {selected:current,choices}
      id = choices.find((_,i)=>String(i+1)===answer)?.id || answer
    } finally { terminal.close() }
  }
  id = serviceId(id)
  await fs.mkdir(path.dirname(config),{recursive:true})
  const temp = config+'.'+randomUUID()+'.tmp'
  try {
    await fs.writeFile(temp,JSON.stringify({service:id})+'\n',{mode:0o600})
    await fs.rename(temp,config)
  } finally { await fs.rm(temp,{force:true}) }
  return {selected:id,choices}
}

// The REST transport includes the input path in the idempotent operation hash.
// Binding the model and source to that path makes a retried edit unambiguous.
export async function runHostedGeneration(client, job, request, service) {
  serviceId(service)
  const {params,payload,expected_revision:rev,request_id:requestId} = request
  if (typeof params?.image !== 'string' || !params.image.trim()) {
    throw Error('peel-generate 需要 params.image。请填写终轮精修板的 image 或当前补底包的 input 路径。')
  }
  const digest = value => createHash('sha256').update(value).digest('hex')
  let previous
  if (client.getOperation) {
    try { previous = await client.getOperation(job,requestId) }
    catch (error) { if (error.status !== 404) throw error }
  }
  const legacy = previous?.result?.model
  const route = legacyServices.get(legacy) === service ? {model:legacy} : {service}
  const bytes = JSON.stringify({...route,image:params.image})
  const file = 'host/image-requests/'+digest(bytes)+'.json'
  if (!previous) {
    const info = await client.run(job,'peel-packet',{},null,rev,{requestId:'model-check-'+digest(requestId).slice(0,40)})
    if (!info.result?.generation_services?.includes(service)) throw Error('当前拆图服务不支持所选生图服务，生成请求未提交。')
    const temp = path.join(os.tmpdir(),'gameui-image-'+randomUUID()+'.json')
    try {
      await fs.writeFile(temp,bytes,{flag:'wx'})
      await client.uploadFile(job,file,temp)
    } finally { await fs.rm(temp,{force:true}) }
  }
  const op = await client.run(job,'peel-generate',{...params,image:file},payload,rev,{requestId})
  const result = serviceOperation(op)
  if (result.result?.service!==service) throw Error('调用记录与所选生图服务不符，请核查操作 '+requestId)
  return result
}

export function serviceOperation(op) {
  if (!op.result) return op
  const {model,generation_models,...result} = op.result
  if (legacyServices.has(model)) result.service = legacyServices.get(model)
  return {...op,result}
}
