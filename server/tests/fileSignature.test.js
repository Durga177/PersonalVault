import test from 'node:test';
import assert from 'node:assert/strict';
import { detectMime } from '../utils/fileSignature.js';

test('detects real content, not extensions', () => {
  assert.equal(detectMime(Buffer.from('%PDF-1.7\n....more')), 'application/pdf');
  assert.equal(detectMime(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])), 'image/jpeg');
  assert.equal(detectMime(Buffer.from('MZ\x90\x00this is an exe renamed to .pdf')), null);
});
