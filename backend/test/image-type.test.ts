// Upload type detection: the bytes decide, never the client's Content-Type.
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

import { sniffImageType } from '../src/uploads/image-type.ts'

const pad = (head: number[], len = 32) => Uint8Array.from([...head, ...new Array(Math.max(0, len - head.length)).fill(0)])
const ascii = (s: string) => [...s].map((c) => c.charCodeAt(0))

describe('sniffImageType', () => {
  it('detects JPEG', () => assert.deepEqual(sniffImageType(pad([0xff, 0xd8, 0xff, 0xe0])), { mime: 'image/jpeg', ext: 'jpg' }))
  it('detects PNG', () =>
    assert.deepEqual(sniffImageType(pad([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), { mime: 'image/png', ext: 'png' }))
  it('detects WebP', () =>
    assert.deepEqual(sniffImageType(pad([...ascii('RIFF'), 1, 2, 3, 4, ...ascii('WEBPVP8 ')])), { mime: 'image/webp', ext: 'webp' }))
  it('detects GIF87a and GIF89a', () => {
    assert.equal(sniffImageType(pad(ascii('GIF87a')))?.ext, 'gif')
    assert.equal(sniffImageType(pad(ascii('GIF89a')))?.ext, 'gif')
  })

  it('rejects HTML / SVG / scripts disguised as images (stored-XSS vector)', () => {
    for (const s of ['<!DOCTYPE html><script>alert(1)</script>', '<svg xmlns="http://www.w3.org/2000/svg" onload="x">', '<?xml version="1.0"?><svg/>']) {
      assert.equal(sniffImageType(Uint8Array.from(ascii(s))), null, s)
    }
  })

  it('rejects RIFF containers that are not WebP (e.g. WAV/AVI)', () => {
    assert.equal(sniffImageType(pad([...ascii('RIFF'), 1, 2, 3, 4, ...ascii('WAVE')])), null)
  })

  it('rejects empty, tiny and missing buffers', () => {
    assert.equal(sniffImageType(new Uint8Array(0)), null)
    assert.equal(sniffImageType(Uint8Array.from([0xff, 0xd8, 0xff])), null)
    assert.equal(sniffImageType(undefined), null)
    assert.equal(sniffImageType(null), null)
  })
})
