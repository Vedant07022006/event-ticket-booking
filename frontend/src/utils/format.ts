export function formatEventDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function formatPrice(amount: number): string {
  if (amount === 0) {
    return "Free";
  }
  return `₹${amount.toLocaleString("en-IN")}`;
}
