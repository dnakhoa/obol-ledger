/**
 * A bigint as a number, or an error if the number could not hold it.
 *
 * For values that have stopped being money: a ratio in basis points, a digit, a
 * remainder. `Number()` rounds a value past 2^53 and says nothing, so it is
 * called on a bigint here and nowhere else.
 */
export function exactNumber(value: bigint): number {
  // eslint-disable-next-line ledger/no-money-as-number -- the check is below
  const converted = Number(value);
  if (!Number.isSafeInteger(converted)) {
    throw new RangeError(`${value} is too large to be held exactly as a number`);
  }
  return converted;
}
