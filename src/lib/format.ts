const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatINR(amount: number): string {
  return inrFormatter.format(amount);
}

export function formatSignedINR(amount: number): string {
  if (amount > 0) return `+${inrFormatter.format(amount)}`;
  if (amount < 0) return `-${inrFormatter.format(Math.abs(amount))}`;
  return inrFormatter.format(0);
}
