import fs from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'

/** HTTP-only host peel transport. A lost connection never resubmits generation. */
export function createRemotePeelClient(apiBase, {fetchImpl = fetch, token = null, requireToken = false, pollMs = 750, timeoutMs = 1_260_000, cacheDir = path.resolve('gameui-deliverables')} = {}) {
  const base = apiBase.replace(/\/+$/, '') + '/api/peel/jobs'
  function accessToken() {
    const value = typeof token === 'function' ? token() : token
    const credential = typeof value === 'string' ? value.trim() : ''
    if (requireToken && !credential) {
      throw new Error('首次使用 GameUI，请在本机配置文件中填写管理员提供的访问令牌（service_token），保存后重新发送拆图请求。访问令牌请勿发到对话中。')
    }
    return credential
  }
  function jobUrl(job) {
    if (!/^[a-f0-9]{32}$/.test(job)) throw new Error('invalid peel job id')
    return `${base}/${job}`
  }
  function relative(file) {
    if (typeof file !== 'string' || !file || /[\\:]/.test(file) || file.startsWith('/') || file.split('/').some(p => !p || p === '.' || p === '..')) throw new Error('expected job-relative path')
    return file.split('/').map(encodeURIComponent).join('/')
  }
  function deadline(signal) { return signal ? AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)]) : AbortSignal.timeout(timeoutMs) }
  async function request(url, options = {}, binary = false) {
    const credential = accessToken()
    if (credential) options = {...options, headers:{...options.headers,Authorization:'Bearer '+credential}}
    let response
    for (let attempt = 0; ; attempt++) {
      try { response = await fetchImpl(url, options); break }
      catch (error) {
        if ((options.method && options.method !== 'GET') || attempt >= 2 || options.signal?.aborted) throw error
        await delay(250 * (attempt+1), undefined, {signal:options.signal})
      }
    }
    if (requireToken && response.status === 401) {
      throw new Error('HTTP 401：GameUI 访问令牌无效，请在本机更新 service_token 后重试。')
    }
    if (!response.ok) {
      throw Object.assign(new Error(`HTTP ${response.status}: ${(await response.text()).slice(0, 1500)}`), {
        status: response.status,
      })
    }
    return binary ? Buffer.from(await response.arrayBuffer()) : response.json()
  }
  return {
    async createJob(image, {signal} = {}) {
      accessToken()
      if (!path.isAbsolute(image)) throw new Error('source image path must be absolute')
      const form = new FormData()
      form.append('image', new Blob([await fs.readFile(image)]), path.basename(image))
      return request(base, {method:'POST', body:form, signal:deadline(signal)})
    },
    getJob(job, {signal} = {}) { return request(jobUrl(job), {signal:deadline(signal)}) },
    listFiles(job, {signal} = {}) { return request(`${jobUrl(job)}/files`, {signal:deadline(signal)}) },
    getOperation(job, operation, {signal} = {}) {
      if (!/^[A-Za-z0-9_-]{8,80}$/.test(operation)) throw new Error('invalid operation id')
      return request(`${jobUrl(job)}/operations/${operation}`, {signal:deadline(signal)})
    },
    async run(job, command, params = {}, payload = null, revision, {requestId = randomUUID(), signal} = {}) {
      if (typeof payload === 'string') {
        try { payload = JSON.parse(payload) }
        catch { throw new Error('payload 必须是有效的 JSON 对象或数组，操作未提交。') }
        if (!payload || typeof payload !== 'object') {
          throw new Error('payload 的 JSON 内容必须是对象或数组，操作未提交。')
        }
      }
      const abort = deadline(signal)
      let submitted = false
      try {
        if (!/^[A-Za-z0-9_-]{8,80}$/.test(requestId)) throw new Error('invalid request id')
        const url = `${jobUrl(job)}/operations`
        let operation = await request(url, {method:'POST', headers:{'content-type':'application/json'}, signal:abort,
          body:JSON.stringify({command, params, payload, expected_revision:revision, request_id:requestId})})
        submitted = true
        while (['queued','running'].includes(operation.status)) {
          await delay(pollMs, undefined, {signal:abort})
          operation = await request(`${url}/${requestId}`, {signal:abort})
        }
        if (operation.status !== 'done') throw new Error(JSON.stringify(operation))
        return operation
      } catch (error) {
        if (!submitted && [400, 422].includes(error.status)) {
          throw new Error(`${error.message}。提交参数未通过校验，请根据命令契约修正。`, {cause:error})
        }
        throw new Error(`Remote peel job=${job} operation=${requestId}: ${error.message}. Query this operation before issuing another request.`, {cause:error})
      }
    },
    async fetchFile(job, file, {out, signal} = {}) {
      const encoded = relative(file)
      const destination = out ? path.resolve(out) : path.join(cacheDir, job, file)
      const data = await request(`${jobUrl(job)}/files/${encoded}`, {signal:deadline(signal)}, true)
      await fs.mkdir(path.dirname(destination), {recursive:true})
      await fs.writeFile(destination, data)
      return {path:destination, bytes:data.length, ...(/\.(json|txt|md)$/i.test(file) && data.length < 150_000 ? {content:data.toString('utf8')} : {})}
    },
    async uploadFile(job, file, local, {signal} = {}) {
      const encoded = relative(file)
      if (!file.startsWith('host/') || file.startsWith('host/operations/')) throw new Error('uploads require host/ path outside host/operations/')
      return request(`${jobUrl(job)}/files/${encoded}`, {method:'PUT', body:await fs.readFile(local), signal:deadline(signal)})
    },
  }
}
