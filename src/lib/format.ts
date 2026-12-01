const pesoFormatter = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Formats an amount as Philippine Peso, e.g. ₱65,000.00 */
export function peso(amount: number | null | undefined): string {
  return pesoFormatter.format(Number(amount ?? 0));
}

/** Parses a YYYY-MM-DD date as a local calendar day (no timezone shift). */
export function parseDay(day: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

/** Local calendar day as YYYY-MM-DD. */
export function toDay(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${m}-${d}`;
}

const dateFormatter = new Intl.DateTimeFormat("en-PH", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

export function formatDay(day: string | null | undefined): string {
  return day ? dateFormatter.format(parseDay(day)) : "—";
}

export function fullName(person: { first_name: string; last_name: string } | null | undefined) {
  return person ? `${person.first_name} ${person.last_name}` : "—";
}
