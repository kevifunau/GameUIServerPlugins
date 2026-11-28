// Codex's local file/command adapter for the public DSH peel service.
import fs from 'node:fs/promises'
import path from 'node:path'
import { createRemotePeelClient } from './remote-peel-client.js'

const client = createRemotePeelClient('https://47.116.142.130')
const usage = [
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
    case 'create':
      if (args.length === 1) return client.createJob(path.resolve(args[0]))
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
      return client.run(job, command, params, payload, expected_revision, {requestId: request_id})
    }
    case 'status':
      if (args.length === 1) return client.getJob(job)
      if (args.length === 2) return client.getOperation(job, file)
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

try {
  const result = await main(process.argv.slice(2))
  if (result !== undefined) console.log(JSON.stringify(result))
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
