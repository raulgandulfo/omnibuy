const currencyFormatter = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat("es-AR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

export function formatCurrency(value: number | null | undefined) {
  if (value === null || value === undefined) return "-";
  return currencyFormatter.format(value);
}

export function formatDate(value: string | null | undefined) {
  if (!value) return "-";
  return dateFormatter.format(new Date(value));
}
