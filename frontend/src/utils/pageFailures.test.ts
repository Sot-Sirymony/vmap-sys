import { beforeEach, describe, expect, it, vi } from 'vitest';
import { recordClientError } from '../api/clientErrorApi';
import { describeError, newReference, recordFailure, sendWaitingFailures, setFailureLogToken } from './pageFailures';

vi.mock('../api/clientErrorApi');

/** V100 (FR-100-07, NFR-100-05): what reaches the error log for Admins. */
describe('page failures', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(recordClientError).mockResolvedValue(true);
    setFailureLogToken('token');
  });

  it('writes the kind and place of the error, never its message', async () => {
    const error = new TypeError('Cannot read "My secret dream"');
    error.stack = 'TypeError: Cannot read "My secret dream"\n    at x (https://vms.example/assets/GoalsPage-a1.js:1:200)\n    at y (https://vms.example/assets/index-b2.js:3:4)';
    await recordFailure('page-draw', error, 'ABC1234');
    expect(recordClientError).toHaveBeenCalledWith('token', expect.objectContaining({
      page: 'page-draw', method: 'GET', status: 0, reference: 'ABC1234', message: 'TypeError GoalsPage-a1.js:1:200 index-b2.js:3:4',
    }));
    expect(JSON.stringify(vi.mocked(recordClientError).mock.calls)).not.toContain('secret');
    expect(describeError('a text that was thrown')).toBe('Not an Error');
  });

  it('keeps what could not be sent and sends it when the connection is back', async () => {
    vi.mocked(recordClientError).mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await recordFailure('page-load', new Error('x'), 'A');
    await sendWaitingFailures();
    await sendWaitingFailures();
    expect(recordClientError).toHaveBeenCalledTimes(2);
  });

  it('sends nothing for someone who is not signed in', async () => {
    setFailureLogToken(null);
    await recordFailure('page-load', new Error('x'), 'A');
    expect(recordClientError).not.toHaveBeenCalled();
  });

  it('gives short references that differ', () => {
    expect(newReference()).toMatch(/^[0-9A-Z]{7}$/);
    expect(newReference()).not.toBe(newReference());
  });
});
