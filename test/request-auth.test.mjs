import test from 'node:test'
import assert from 'node:assert/strict'
import { requestRejection } from '../src/request-auth.js'

const req = { method: 'GET', url: '/api/bidread/app' }

test('the current Desktop owner can open the app without the removed API', () => {
  const peer = { principal: { kind: 'owner' }, signal: new AbortController().signal }
  assert.equal(requestRejection({}, req, peer), undefined)
})

test('a revoked or non-owner peer cannot fall back to an older verifier', () => {
  const connection = { requestRejection: () => undefined }
  const controller = new AbortController()
  const peer = { principal: { kind: 'owner' }, signal: controller.signal }
  assert.equal(requestRejection(connection, req, { ...peer, principal: { kind: 'viewer' } }), 403)
  controller.abort()
  assert.equal(requestRejection(connection, req, peer), 401)
  assert.equal(requestRejection(connection, req, {}), 401)
})

test('legacy hosts retain authentication and missing or failed verification denies access', () => {
  for (const status of [undefined, 401, 403]) {
    const connection = { requestRejection: input => { assert.equal(input, req); return status } }
    assert.equal(requestRejection(connection, req), status)
  }
  assert.equal(requestRejection({}, req), 503)
  assert.equal(requestRejection({ requestRejection: () => false }, req), 503)
  assert.equal(requestRejection({ requestRejection() { throw new Error('unavailable') } }, req), 503)
})
