import { TestBed } from '@angular/core/testing';
import { RetryGate } from '../app/core/retry-gate';
describe('rate limit backoff', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({ providers: [RetryGate] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });
  it('blocks submissions for Retry-After without making another request', () => {
    const gate = TestBed.inject(RetryGate);
    gate.accept({ status: 429, message: 'Wait', fields: {}, retryAfterSeconds: 2 });
    expect(gate.blocked()).toBe(true);
    vi.advanceTimersByTime(1999);
    expect(gate.blocked()).toBe(true);
    vi.advanceTimersByTime(1);
    expect(gate.blocked()).toBe(false);
  });
  it('uses a conservative fallback, refreshes the timer, and cancels on destruction', () => {
    const gate = TestBed.inject(RetryGate);
    gate.accept({ status: 422, message: 'Invalid', fields: {} });
    expect(gate.blocked()).toBe(false);
    gate.accept({ status: 429, message: 'Wait', fields: {} });
    vi.advanceTimersByTime(30000);
    gate.accept({ status: 429, message: 'Wait', fields: {} });
    vi.advanceTimersByTime(30000);
    expect(gate.blocked()).toBe(true);
    TestBed.resetTestingModule();
    expect(vi.getTimerCount()).toBe(0);
  });
});
