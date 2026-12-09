function splitDecimal(value: string): { negative: boolean; whole: string; fraction: string } {
  const negative = value.startsWith("-");
  const unsigned = negative ? value.slice(1) : value;
  const [whole = "0", fraction = ""] = unsigned.split(".");
  return { negative, whole, fraction };
}

export function formatDecimal(value: string, fractionDigits: number): string {
  const { negative, whole, fraction } = splitDecimal(value);
  const padded = fraction.padEnd(fractionDigits, "0").slice(0, fractionDigits);
  const grouped = BigInt(whole || "0").toLocaleString("en-IN");
  return `${negative ? "-" : ""}${grouped}.${padded}`;
}

export function decimalLessOrEqual(left: string, right: string): boolean {
  const a = splitDecimal(left);
  const b = splitDecimal(right);
  const scale = Math.max(a.fraction.length, b.fraction.length);
  const leftNumber = BigInt(`${a.negative ? "-" : ""}${a.whole}${a.fraction.padEnd(scale, "0")}`);
  const rightNumber = BigInt(
    `${b.negative ? "-" : ""}${b.whole}${b.fraction.padEnd(scale, "0")}`,
  );
  return leftNumber <= rightNumber;
}
