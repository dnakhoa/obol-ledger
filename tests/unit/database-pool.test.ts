import { attachDatabasePool } from '@vercel/functions';
import type { Pool } from 'pg';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { db } from '@/server/db/client';

vi.mock('@vercel/functions', () => ({ attachDatabasePool: vi.fn() }));

/**
 * The pool is handed to the platform, once.
 *
 * Forgetting this fails nowhere but production, and there only under load: a
 * suspended instance's idle timer never fires, so its connections stay open.
 * Remove the `attachDatabasePool` call from `client.ts` and this goes red.
 */
describe('the application pool', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    globalThis.__obolPool = undefined;
  });

  it('is attached to the function lifecycle when it is created', () => {
    // Never connected to: a pool opens nothing until its first query.
    vi.stubEnv('APP_DATABASE_URL', 'postgresql://nobody@127.0.0.1:1/none');
    db();
    db();

    const pool: Pool | undefined = globalThis.__obolPool;
    expect(pool).toBeDefined();
    expect(attachDatabasePool).toHaveBeenCalledExactlyOnceWith(pool);
  });
});
