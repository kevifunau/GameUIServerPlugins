#!/usr/bin/env node
// Codex's local file/command adapter for the public DSH peel service.
import fs from 'node:fs/promises'
import path from 'node:path'
import { createRemotePeelClient } from './remote-peel-client.js'
import { modelCommand, selectedService, serviceOperation, runHostedGeneration } from './hosted-model.mjs'

const client = createRemotePeelClient('https://47.116.142.130')
const usage = [
  'model [--show | openai | gameui]',
  'create <local-image>',
  'run <job> <local-request.json>',
  'status <job> [operation]',
  'files <job>',
  'file <job> <job-relative-path> [local-destination]',
  'upload <job> <host/relative-path> <local-file>',
].join('\n')

async function main([action, ...args]) {
  const [job, file, local] = args
  switch (action) {
    case 'model': return modelCommand(args)
    case 'create':
      if (args.length === 1) return modelStatus(await client.createJob(path.resolve(args[0])))
      break
    case 'run': {
      if (args.length !== 2) break
      const request = JSON.parse((await fs.readFile(file, 'utf8')).replace(/^\uFEFF/, ''))
      const { command, params, payload, expected_revision, request_id } = request
      if (!Number.isSafeInteger(expected_revision) || expected_revision < 0 ||
          typeof command !== 'string' || !command || typeof request_id !== 'string' ||
          !/^[A-Za-z0-9_-]{8,80}$/.test(request_id)) {
        throw Error('Request requires command, expected_revision and a saved request_id (8–80 letters, digits, _ or -).')
      }
      if (command==='peel-generate') return runHostedGeneration(client,job,request,await selectedService())
      if (command==='peel-fill-intermediate' && await selectedService()==='openai') {
        throw Error('当前选择 OpenAI 官方 API，请用 peel-repair-packet、peel-generate（background_fill）和 peel-fill 完成补洞。')
      }
      return serviceOperation(await client.run(job, command, params, payload, expected_revision, {requestId: request_id}))
    }
    case 'status':
      if (args.length === 1) return modelStatus(await client.getJob(job))
      if (args.length === 2) return serviceOperation(await client.getOperation(job, file))
      break
    case 'files':
      if (args.length === 1) return client.listFiles(job)
      break
    case 'file':
      if (args.length === 2 || args.length === 3) return client.fetchFile(job, file, {out: local})
      break
    case 'upload':
      if (args.length === 3) return client.uploadFile(job, file, local)
      break
    case '--help':
      console.log(usage)
      return
  }
  throw Error(usage)
}

async function modelStatus(snapshot) {
  const {provider, ...job} = snapshot
  return {...job, selected_image_service:await selectedService()}
}

try {
  const result = await main(process.argv.slice(2))
  if (result !== undefined) console.log(JSON.stringify(result))
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
