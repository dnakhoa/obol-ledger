import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  applicationConnectionString,
  isDirectNeonEndpoint,
  schemaConnectionString,
} from '../../scripts/connection';

/**
 * Which endpoint each side is handed.
 *
 * The role script connected over the direct endpoint, rightly, and then
 * printed that same endpoint as the one to give the application. Nothing
 * failed: the site ran on it, and would have until a traffic spike used up
 * Postgres' connection limit.
 */
const POOLED = 'postgresql://owner:pw@ep-calm-sea-123-pooler.us-east-2.aws.neon.tech/db';
const DIRECT = 'postgresql://owner:pw@ep-calm-sea-123.us-east-2.aws.neon.tech/db';

describe('connection endpoints', () => {
  beforeEach(() => {
    vi.stubEnv('DATABASE_URL', POOLED);
    vi.stubEnv('DATABASE_URL_UNPOOLED', DIRECT);
    vi.stubEnv('POSTGRES_URL_NON_POOLING', undefined);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('gives schema work the direct endpoint and the application the pooled one', () => {
    expect(schemaConnectionString()).toBe(DIRECT);
    expect(applicationConnectionString()).toBe(POOLED);
  });

  it('gives both the only endpoint there is when a provider publishes one', () => {
    vi.stubEnv('DATABASE_URL_UNPOOLED', undefined);
    expect(applicationConnectionString()).toBe(schemaConnectionString());
  });

  it('falls back to the direct endpoint when it is the only one set', () => {
    vi.stubEnv('DATABASE_URL', undefined);
    expect(applicationConnectionString()).toBe(DIRECT);
  });

  it('recognises a Neon host that bypasses the pooler', () => {
    expect(isDirectNeonEndpoint(DIRECT)).toBe(true);
    expect(isDirectNeonEndpoint(POOLED)).toBe(false);
  });

  it('does not suspect a Postgres that has no pooler to use', () => {
    expect(isDirectNeonEndpoint('postgresql://me@localhost:5432/obol')).toBe(false);
  });
});
