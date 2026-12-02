import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { config as loadEnv } from 'dotenv'
import { QWEN_TRIAL_MODEL } from '../apps/editor/lib/ai/model-pricing.ts'
import { getAiProviderConfig } from '../apps/editor/lib/ai/provider-config.ts'

const root = fileURLToPath(new URL('../', import.meta.url))
const endpoint = 'https://dashscope.aliyuncs.com/compatible-mode/v1'

export function transportEnv(mode, env = process.env) {
  const result = { ...env, NODE_USE_ENV_PROXY: '1', NO_PROXY: mode === 'proxy' ? '' : '*' }
  for (const name of ['http_proxy', 'https_proxy', 'all_proxy', 'no_proxy', 'HTTP_PROXY', 'HTTPS_PROXY', 'ALL_PROXY'])
    delete result[name]
  if (mode === 'proxy') result.HTTPS_PROXY = 'http://127.0.0.1:7897'
  return result
}

export function safeFailure(error) {
  return {
    error: ['TimeoutError', 'AbortError'].includes(error?.name) ? 'TIMEOUT' : 'REQUEST_FAILED',
    ...(typeof error?.cause?.code === 'string' && /^[A-Z_]{1,80}$/.test(error.cause.code)
      ? { code: error.cause.code } : {}),
  }
}

async function request(mode) {
  const start = Date.now()
  const live = mode === 'live'
  let modelRequestAttempted = false
  try {
    const provider = live ? getAiProviderConfig() : null
    if (live && provider?.provider !== 'aliyun') return { mode, error: 'KEY_MISSING_OR_PROVIDER_NOT_ALIYUN' }
    modelRequestAttempted = live
    const response = await fetch(`${live ? provider.baseURL : endpoint}/${live ? 'chat/completions' : 'models'}`, {
      redirect: 'error',
      signal: AbortSignal.timeout(live ? 60_000 : 15_000),
      ...(live ? {
        method: 'POST',
        headers: { Authorization: `Bearer ${provider.apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: QWEN_TRIAL_MODEL, messages: [{ role: 'user', content: 'Reply with exactly OK.' }], enable_thinking: false, max_completion_tokens: 16 }),
      } : {}),
    })
    const result = { mode, status: response.status, elapsedMs: Date.now() - start, ...(live ? { modelRequestAttempted } : {}) }
    if (live && response.ok) {
      const body = await response.json()
      result.modelVerified = body.model === QWEN_TRIAL_MODEL
      result.replyVerified = body.choices?.[0]?.finish_reason === 'stop' && body.choices[0].message?.content?.trim() === 'OK'
      result.usageVerified = Number.isSafeInteger(body.usage?.prompt_tokens) && body.usage.prompt_tokens > 0 && Number.isSafeInteger(body.usage?.completion_tokens) && body.usage.completion_tokens > 0
    } else await response.body?.cancel()
    return result
  } catch (error) {
    return { mode, elapsedMs: Date.now() - start, ...(live ? { modelRequestAttempted } : {}), ...safeFailure(error) }
  }
}

async function main() {
  const mode = process.argv[2]
  if (['direct', 'proxy', 'live'].includes(mode)) {
    console.log(JSON.stringify(await request(mode)))
    return
  }
  if (mode) throw new Error('Use node scripts/qwen-network-probe.mjs without arguments')
  for (const name of ['.env', '.env.local']) {
    const path = `${root}${name}`
    if (existsSync(path)) loadEnv({ path, quiet: true })
  }
  const rows = []
  const configured = Boolean(process.env.DASHSCOPE_API_KEY?.trim()) && process.env.DIASTAGE_AI_PROVIDER === 'aliyun'
  for (const transport of ['direct', 'proxy', ...(configured ? ['live'] : [])]) {
    const child = spawnSync(process.execPath, ['--use-env-proxy', fileURLToPath(import.meta.url), transport], {
      env: transportEnv(transport), encoding: 'utf8', timeout: 65_000,
    })
    try { rows.push(JSON.parse(child.stdout)) }
    catch { rows.push({ mode: transport, error: 'PROBE_PROCESS_FAILED' }) }
  }
  const live = rows.find((row) => row.mode === 'live')
  const verified = live?.status === 200 && live.modelVerified && live.replyVerified && live.usageVerified
  console.log(JSON.stringify({ checkedAt: new Date().toISOString(), keyConfigured: configured, model: QWEN_TRIAL_MODEL, retries: 0, modelRequestsAttempted: rows.filter((row) => row.modelRequestAttempted).length, rows, realModelVerified: Boolean(verified) }, null, 2))
  process.exitCode = verified ? 0 : 2
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main()
