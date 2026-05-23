export function formatInteger(value: number): string {
  return new Intl.NumberFormat().format(value);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 2
  }).format(value);
}
