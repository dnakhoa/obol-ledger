import { ESLint } from 'eslint';
import { beforeAll, describe, expect, it } from 'vitest';

/**
 * Runs the repository's own ESLint config, so this fails if the rule stops
 * matching *or* stops being switched on. The rule it replaced matched only
 * `new Number(x)`, which nobody writes, and nothing noticed.
 */

const RULE = 'ledger/no-money-as-number';

const DECLARATIONS = `
import type { MinorUnits } from './money';
declare const amount: MinorUnits;
declare const maybe: bigint | undefined;
declare const row: { amountMinor: string; count: string; total?: { minorUnits: string } };
declare const env: Record<string, string | undefined>;
declare const ratio: number;
`;

const REPORTED = [
  'Number(amount)',
  'new Number(amount)',
  'Number(amount / 100n)',
  'Number(maybe ?? 0n)',
  'Number(row.amountMinor)',
  "Number(row.total?.minorUnits ?? '0')",
  "Number(row['amountMinor'])",
  'parseFloat(row.amountMinor)',
  'Number.parseInt(row.amountMinor, 10)',
  '+row.amountMinor',
];

const ALLOWED = [
  'Number(row.count)',
  "Number(env['LIMIT'] ?? 5)",
  'Number(ratio)',
  'BigInt(row.amountMinor)',
  'Number.isInteger(ratio)',
];

describe('the lint rule against money as a number', () => {
  const reportedLines = new Set<number>();
  const firstLine = DECLARATIONS.split('\n').length;

  beforeAll(async () => {
    const statements = [...REPORTED, ...ALLOWED].map((code, i) => `export const v${i} = ${code};`);
    // An existing file, so the type checker has a project to resolve it in.
    const [result] = await new ESLint().lintText(DECLARATIONS + statements.join('\n'), {
      filePath: 'src/lib/exact-number.ts',
    });
    expect(result?.fatalErrorCount).toBe(0);
    for (const message of result?.messages ?? []) {
      if (message.ruleId === RULE) reportedLines.add(message.line);
    }
    // Loading the project's types takes seconds, and longer beside other suites.
  }, 120_000);

  it.each(REPORTED.map((code, i) => [code, i] as const))('reports %s', (_code, i) => {
    expect(reportedLines).toContain(firstLine + i);
  });

  it.each(ALLOWED.map((code, i) => [code, i] as const))('allows %s', (_code, i) => {
    expect(reportedLines).not.toContain(firstLine + REPORTED.length + i);
  });
});
