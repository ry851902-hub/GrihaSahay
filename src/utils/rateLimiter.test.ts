import test from 'node:test';
import assert from 'node:assert/strict';
import { createSlidingWindowRateLimiter } from './rateLimiter';

test('sliding window rate limiter allows requests within limit and blocks excess', () => {
  const limiter = createSlidingWindowRateLimiter({ maxRequests: 3, windowMs: 60_000 });
  const t0 = 1_000_000;

  const r1 = limiter.consume('192.0.2.1', t0);
  const r2 = limiter.consume('192.0.2.1', t0 + 1000);
  const r3 = limiter.consume('192.0.2.1', t0 + 2000);
  const r4 = limiter.consume('192.0.2.1', t0 + 3000);

  assert.equal(r1.allowed, true);
  assert.equal(r1.remaining, 2);
  assert.equal(r2.allowed, true);
  assert.equal(r2.remaining, 1);
  assert.equal(r3.allowed, true);
  assert.equal(r3.remaining, 0);
  assert.equal(r4.allowed, false);
  assert.equal(r4.remaining, 0);
  assert.equal(r4.retryAfterSeconds, 57);
});

test('sliding window rate limiter isolates clients and resets after window expires', () => {
  const limiter = createSlidingWindowRateLimiter({ maxRequests: 2, windowMs: 10_000 });
  const t0 = 2_000_000;

  assert.equal(limiter.consume('client-a', t0).allowed, true);
  assert.equal(limiter.consume('client-a', t0 + 1000).allowed, true);
  assert.equal(limiter.consume('client-a', t0 + 2000).allowed, false);

  // Separate client is unaffected
  assert.equal(limiter.consume('client-b', t0 + 2000).allowed, true);

  // After oldest timestamp ages past windowMs, client-a is allowed again
  const afterWindow = limiter.consume('client-a', t0 + 10_001);
  assert.equal(afterWindow.allowed, true);
});
