import assert from 'node:assert/strict'
import { test } from 'node:test'
import { safeFailure, transportEnv } from './qwen-network-probe.mjs'

test('direct bypasses proxies and proxy comparison cannot inherit NO_PROXY', () => {
  const env = { HTTPS_PROXY: 'https://private.invalid', https_proxy: 'https://private.invalid', NO_PROXY: 'aliyuncs.com', no_proxy: '*' }
  assert.equal(transportEnv('direct', env).NO_PROXY, '*')
  assert.equal(transportEnv('direct', env).HTTPS_PROXY, undefined)
  assert.equal(transportEnv('proxy', env).HTTPS_PROXY, 'http://127.0.0.1:7897')
  assert.equal(transportEnv('proxy', env).NO_PROXY, '')
  assert.equal(transportEnv('proxy', env).no_proxy, undefined)
  assert.equal(env.NO_PROXY, 'aliyuncs.com')
})

test('failures expose neither messages nor credential-bearing arbitrary codes', () => {
  assert.deepEqual(safeFailure({ message: 'Bearer private-key', cause: { code: 'sk-private-key' } }), { error: 'REQUEST_FAILED' })
  assert.deepEqual(safeFailure({ name: 'TimeoutError' }), { error: 'TIMEOUT' })
  assert.deepEqual(safeFailure({ cause: { code: 'ECONNREFUSED' } }), { error: 'REQUEST_FAILED', code: 'ECONNREFUSED' })
})
