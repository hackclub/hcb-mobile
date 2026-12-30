const isDigit = (char: string | undefined) =>
  char !== undefined && /^[0-9]$/.test(char);

export interface RollingCell {
  /** What passes through this position, first to last. */
  steps: string[];
  /** Not there before, so it fades in. */
  isNew: boolean;
}

/** Splits "-$1,234.50" into "-$" and "1,234.50". */
export function splitMoney(text: string): { prefix: string; digits: string } {
  const prefix = /^[^0-9]*/.exec(text)?.[0] ?? "";
  return { prefix, digits: text.slice(prefix.length) };
}

/** Every digit from one to the other, wrapping past 9 or 0 like an odometer. */
function digitSteps(from: string, to: string, growing: boolean): string[] {
  const steps = [from];
  let digit = Number(from);
  while (digit !== Number(to)) {
    digit = (digit + (growing ? 1 : 9)) % 10;
    steps.push(String(digit));
  }
  return steps;
}

/**
 * Lines two amounts up from the right, so cents stay over cents when one is
 * longer. `removed` holds leading characters that only the old amount has.
 */
export function rollingCells(
  from: string,
  to: string,
  growing: boolean,
): { cells: RollingCell[]; removed: string } {
  const offset = from.length - to.length;
  const cells = Array.from(to, (char, i): RollingCell => {
    const old = from[i + offset];
    if (old === undefined) return { steps: [char], isNew: true };
    if (old === char) return { steps: [char], isNew: false };
    return {
      steps:
        isDigit(old) && isDigit(char)
          ? digitSteps(old, char, growing)
          : [old, char],
      isNew: false,
    };
  });
  return { cells, removed: offset > 0 ? from.slice(0, offset) : "" };
}
