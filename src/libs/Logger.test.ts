import { AsyncLocalStorage } from 'node:async_hooks';
import { configure, getLogger } from '@logtape/logtape';
import { describe, expect, it } from 'vitest';
import { withLogContext } from './Logger';

describe('Logger context propagation', () => {
  it('automatically attaches org_id and user_id to every log record inside withLogContext', async () => {
    const records: Array<{ properties: Record<string, unknown> }> = [];

    await configure({
      reset: true,
      contextLocalStorage: new AsyncLocalStorage<Record<string, unknown>>(),
      sinks: {
        memory: (record) => {
          records.push({
            properties: record.properties,
          });
        },
      },
      loggers: [
        { category: ['logtape', 'meta'], sinks: ['memory'], lowestLevel: 'warning' },
        { category: ['app'], sinks: ['memory'], lowestLevel: 'info' },
      ],
    });

    const appLogger = getLogger(['app']);

    await withLogContext({ org_id: 'org_alpha', user_id: 'user_101' }, async () => {
      appLogger.info('First operation');

      await Promise.resolve();

      appLogger.info('Second async operation', { extra: 'ok' });
    });

    expect(records).toHaveLength(2);
    expect(records[0]?.properties).toMatchObject({
      org_id: 'org_alpha',
      user_id: 'user_101',
    });
    expect(records[1]?.properties).toMatchObject({
      org_id: 'org_alpha',
      user_id: 'user_101',
      extra: 'ok',
    });
  });

  it('isolates concurrent tenant log contexts across parallel async branches', async () => {
    const records: Array<Record<string, unknown>> = [];

    await configure({
      reset: true,
      contextLocalStorage: new AsyncLocalStorage<Record<string, unknown>>(),
      sinks: {
        memory: (record) => {
          records.push(record.properties);
        },
      },
      loggers: [
        { category: ['logtape', 'meta'], sinks: ['memory'], lowestLevel: 'warning' },
        { category: ['app'], sinks: ['memory'], lowestLevel: 'info' },
      ],
    });

    const appLogger = getLogger(['app']);

    await Promise.all([
      withLogContext({ org_id: 'org_1', user_id: 'u_1' }, async () => {
        await new Promise(resolve => setTimeout(resolve, 15));
        appLogger.info('Branch 1');
      }),
      withLogContext({ org_id: 'org_2', user_id: 'u_2' }, async () => {
        await new Promise(resolve => setTimeout(resolve, 5));
        appLogger.info('Branch 2');
      }),
    ]);

    expect(records).toHaveLength(2);
    expect(records).toContainEqual({ org_id: 'org_1', user_id: 'u_1' });
    expect(records).toContainEqual({ org_id: 'org_2', user_id: 'u_2' });
  });
});
