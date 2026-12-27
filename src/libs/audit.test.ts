import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockAuth = vi.fn();
const mockReturning = vi.fn();
const mockValues = vi.fn(() => ({ returning: mockReturning }));
const mockInsert = vi.fn(() => ({ values: mockValues }));
const mockLoggerInfo = vi.fn();
const mockLoggerError = vi.fn();
const mockCaptureException = vi.fn();

const mockSelectWhere = vi.fn();
const mockSelectFrom = vi.fn(() => ({
  where: mockSelectWhere,
}));
const mockSelect = vi.fn(() => ({
  from: mockSelectFrom,
}));

vi.mock('@clerk/nextjs/server', () => ({
  auth: mockAuth,
}));

vi.mock('@/libs/DB', () => ({
  db: {
    insert: mockInsert,
    select: mockSelect,
  },
}));

vi.mock('@/libs/Logger', () => ({
  logger: {
    info: mockLoggerInfo,
    error: mockLoggerError,
  },
}));

vi.mock('@sentry/nextjs', () => ({
  captureException: mockCaptureException,
}));

const { listOrgAuditLogs, recordAuditLog } = await import('./audit');

describe('audit', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('recordAuditLog', () => {
    it('rejects when Clerk auth context lacks userId or orgId', async () => {
      mockAuth.mockResolvedValue({ userId: null, orgId: null });

      await expect(recordAuditLog({
        action: 'member.invited',
        targetType: 'member',
        targetId: 'mem_1',
      })).rejects.toThrow('记录审计日志失败');

      expect(mockInsert).not.toHaveBeenCalled();
    });

    it('writes audit log using orgId and userId from Clerk auth and redacts sensitive diff keys', async () => {
      mockAuth.mockResolvedValue({ userId: 'user_123', orgId: 'org_abc' });
      mockReturning.mockResolvedValue([{
        id: 1,
        orgId: 'org_abc',
        actorId: 'user_123',
        actorType: 'user',
        action: 'settings.updated',
        targetType: 'organization_settings',
        targetId: 'org_abc',
        diff: null,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
      }]);

      const result = await recordAuditLog({
        action: 'settings.updated',
        targetType: 'organization_settings',
        targetId: 'org_abc',
        diff: {
          before: { plan: 'free', webhookSecret: 'whsec_old', nested: { apiKey: 'key_1' } },
          after: { plan: 'pro', webhookSecret: 'whsec_new', accessToken: 'tok_2' },
        },
      });

      expect(result?.id).toBe(1);
      expect(mockValues).toHaveBeenCalledWith({
        orgId: 'org_abc',
        actorId: 'user_123',
        actorType: 'user',
        action: 'settings.updated',
        targetType: 'organization_settings',
        targetId: 'org_abc',
        diff: {
          before: { plan: 'free', webhookSecret: '[REDACTED]', nested: { apiKey: '[REDACTED]' } },
          after: { plan: 'pro', webhookSecret: '[REDACTED]', accessToken: '[REDACTED]' },
        },
      });
      expect(mockLoggerInfo).toHaveBeenCalledTimes(1);
    });

    it('swallows DB failure and reports to Sentry when strict is false', async () => {
      mockAuth.mockResolvedValue({ userId: 'user_123', orgId: 'org_abc' });
      mockReturning.mockRejectedValue(new Error('db write failed'));

      const result = await recordAuditLog({
        action: 'project.deleted',
        targetType: 'project',
        targetId: 'proj_1',
      });

      expect(result).toBeNull();
      expect(mockLoggerError).toHaveBeenCalledTimes(1);
      expect(mockCaptureException).toHaveBeenCalledTimes(1);
    });

    it('rethrows DB failure when strict is true', async () => {
      mockAuth.mockResolvedValue({ userId: 'user_123', orgId: 'org_abc' });
      mockReturning.mockRejectedValue(new Error('db write failed'));

      await expect(recordAuditLog({
        action: 'billing.updated',
        targetType: 'subscription',
        targetId: 'sub_1',
        strict: true,
      })).rejects.toThrow('db write failed');
    });
  });

  describe('listOrgAuditLogs', () => {
    it('returns empty list when user has no active organization', async () => {
      mockAuth.mockResolvedValue({ userId: 'user_123', orgId: null });

      const result = await listOrgAuditLogs({ page: 1 });

      expect(result).toEqual({
        items: [],
        total: 0,
        page: 1,
        pageSize: 20,
        totalPages: 1,
      });
      expect(mockSelect).not.toHaveBeenCalled();
    });

    it('queries paginated logs scoped to the current Clerk orgId', async () => {
      mockAuth.mockResolvedValue({ userId: 'user_123', orgId: 'org_abc' });

      const mockOffset = vi.fn().mockResolvedValue([{
        id: 10,
        orgId: 'org_abc',
        actorId: 'user_123',
        actorType: 'ai',
        action: 'ai.summary_generated',
        targetType: 'report',
        targetId: 'rep_1',
        diff: null,
        createdAt: new Date('2026-01-02T00:00:00.000Z'),
      }]);
      const mockLimit = vi.fn(() => ({ offset: mockOffset }));
      const mockOrderBy = vi.fn(() => ({ limit: mockLimit }));

      mockSelectWhere
        .mockResolvedValueOnce([{ value: 1 }])
        .mockReturnValueOnce({ orderBy: mockOrderBy });

      const result = await listOrgAuditLogs({
        action: 'ai.',
        actorType: 'ai',
        page: 1,
        pageSize: 10,
      });

      expect(result.total).toBe(1);
      expect(result.totalPages).toBe(1);
      expect(result.items).toHaveLength(1);
      expect(result.items[0]?.orgId).toBe('org_abc');
    });
  });
});
