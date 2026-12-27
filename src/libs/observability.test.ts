import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockAuth = vi.fn();
const mockSetUser = vi.fn();
const mockSetTag = vi.fn();
const mockCaptureException = vi.fn(() => 'evt_123');
const mockLoggerError = vi.fn();
const mockWithLogContext = vi.fn((_ctx, fn: () => unknown) => fn());

vi.mock('@clerk/nextjs/server', () => ({
  auth: mockAuth,
}));

vi.mock('@sentry/nextjs', () => ({
  setUser: mockSetUser,
  setTag: mockSetTag,
  captureException: mockCaptureException,
}));

vi.mock('@/libs/Logger', () => ({
  logger: {
    error: mockLoggerError,
  },
  withLogContext: mockWithLogContext,
}));

const { reportObservabilityError, runWithAuthObservability } = await import('./observability');

describe('observability', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('runWithAuthObservability', () => {
    it('syncs Clerk userId and orgId to Sentry and LogTape context', async () => {
      mockAuth.mockResolvedValue({ userId: 'user_abc', orgId: 'org_xyz' });

      const result = await runWithAuthObservability(async () => 'ok');

      expect(result).toBe('ok');
      expect(mockSetUser).toHaveBeenCalledWith({ id: 'user_abc' });
      expect(mockSetTag).toHaveBeenCalledWith('org_id', 'org_xyz');
      expect(mockWithLogContext).toHaveBeenCalledWith(
        { org_id: 'org_xyz', user_id: 'user_abc' },
        expect.any(Function),
      );
    });

    it('falls back to anonymous/none when auth context is unavailable', async () => {
      mockAuth.mockRejectedValue(new Error('outside request scope'));

      const result = await runWithAuthObservability(async () => 42);

      expect(result).toBe(42);
      expect(mockSetUser).toHaveBeenCalledWith(null);
      expect(mockSetTag).toHaveBeenCalledWith('org_id', 'none');
      expect(mockWithLogContext).toHaveBeenCalledWith(
        { org_id: 'none', user_id: 'anonymous' },
        expect.any(Function),
      );
    });
  });

  describe('reportObservabilityError', () => {
    it('logs structured error and captures exception in Sentry', () => {
      const eventId = reportObservabilityError(new Error('boom'), { endpoint: '/api/test' });

      expect(eventId).toBe('evt_123');
      expect(mockLoggerError).toHaveBeenCalledWith(
        'Captured application error: {error}',
        { error: 'boom', endpoint: '/api/test' },
      );
      expect(mockCaptureException).toHaveBeenCalledWith(
        expect.any(Error),
        { extra: { endpoint: '/api/test' } },
      );
    });
  });
});
