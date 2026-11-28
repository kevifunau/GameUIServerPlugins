import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {createHash,randomUUID} from 'node:crypto'
import {createInterface} from 'node:readline/promises'

export const choices = [
  {id:'gpt-image-2', label:'GPT Image 2（OpenAI）'},
  {id:'flux-2-klein-4b', label:'FLUX.2 Klein 4B（GameUI）'},
]
const config = process.env.GAMEUI_MODEL_CONFIG || path.join(os.homedir(),'.config','gameui-hosted','model.json')

export function validateModel(id) {
  if (!choices.some(choice => choice.id === id)) throw Error('未知生图模型，可选 '+choices.map(c=>c.id).join('、'))
  return id
}
export async function selectedModel() {
  try { return validateModel(JSON.parse(await fs.readFile(config,'utf8')).model) }
  catch (error) { if (error.code === 'ENOENT') return choices[0].id; throw error }
}
export async function modelCommand(args) {
  if (args.length > 1) throw Error('gameui model [--show | gpt-image-2 | flux-2-klein-4b]')
  let id = args[0]
  if (id === '--show' || (!id && !process.stdin.isTTY)) return {selected:await selectedModel(),choices}
  if (!id) {
    const current = await selectedModel()
    const terminal = createInterface({input:process.stdin,output:process.stderr})
    try {
      choices.forEach((c,i)=>process.stderr.write(`${i+1}. ${c.label}${c.id===current?'（当前）':''}\n`))
      const answer = (await terminal.question('选择生图模型，回车保留当前设置：')).trim()
      if (!answer) return {selected:current,choices}
      id = choices.find((_,i)=>String(i+1)===answer)?.id || answer
    } finally { terminal.close() }
  }
  validateModel(id)
  await fs.mkdir(path.dirname(config),{recursive:true})
  const temp = config+'.'+randomUUID()+'.tmp'
  try {
    await fs.writeFile(temp,JSON.stringify({model:id})+'\n',{mode:0o600})
    await fs.rename(temp,config)
  } finally { await fs.rm(temp,{force:true}) }
  return {selected:id,choices}
}

// The REST transport includes the input path in the idempotent operation hash.
// Binding the model and source to that path makes a retried edit unambiguous.
export async function runHostedGeneration(client, job, request, model) {
  validateModel(model)
  const {params,payload,expected_revision:rev,request_id:requestId} = request
  const bytes = JSON.stringify({model,image:params.image})
  const digest = value => createHash('sha256').update(value).digest('hex')
  const file = 'host/image-requests/'+digest(bytes)+'.json'
  let replay = false
  if (client.getOperation) {
    try { await client.getOperation(job,requestId); replay = true }
    catch (error) { if (error.status !== 404) throw error }
  }
  if (!replay) {
    const info = await client.run(job,'peel-packet',{},null,rev,{requestId:'model-check-'+digest(requestId).slice(0,40)})
    if (!info.result?.generation_models?.includes(model)) throw Error('当前拆图服务不支持所选模型，生成请求未提交。')
    const temp = path.join(os.tmpdir(),'gameui-image-'+randomUUID()+'.json')
    try {
      await fs.writeFile(temp,bytes,{flag:'wx'})
      await client.uploadFile(job,file,temp)
    } finally { await fs.rm(temp,{force:true}) }
  }
  const op = await client.run(job,'peel-generate',{...params,image:file},payload,rev,{requestId})
  if (op.result?.model!==model) throw Error('调用记录与所选模型不符，请核查操作 '+requestId)
  return op
}
