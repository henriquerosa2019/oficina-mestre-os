export type BudgetItem = { id: string; description: string; quantity: string; price: string };
export type BudgetStatus = "draft" | "waiting" | "approved";

export function moneyToCents(value: string): number {
  const cleaned = value.trim().replace(/\s|R\$/g, "");
  if (!cleaned) return 0;
  const normalized = cleaned.includes(",") ? cleaned.replace(/\./g, "").replace(",", ".") : cleaned;
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return 0;
  return Math.round(Number(normalized) * 100);
}

export function itemTotal(item: BudgetItem): number {
  const quantity = Number(item.quantity.replace(",", "."));
  return Number.isFinite(quantity) && quantity > 0 ? Math.round(quantity * moneyToCents(item.price)) : 0;
}

export function totalItems(items: BudgetItem[]): number {
  return items.reduce((total, item) => total + itemTotal(item), 0);
}

export const currency = (cents: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(cents / 100);

export function validItem(item: BudgetItem): boolean {
  return item.description.trim().length > 0 && itemTotal(item) > 0;
}

export function canReview(diagnosis: string, parts: BudgetItem[], labor: BudgetItem[]): boolean {
  const items = [...parts, ...labor];
  return diagnosis.trim().length > 0 && items.length > 0 && items.every(validItem);
}

export function whatsappUrl(phone: string, message: string): string | null {
  const digits = phone.replace(/\D/g, "");
  const national = digits.startsWith("55") && digits.length >= 12 ? digits.slice(2) : digits;
  if (!/^[1-9]\d{9,10}$/.test(national)) return null;
  return `https://wa.me/55${national}?text=${encodeURIComponent(message)}`;
}

export function approveStatus(status: BudgetStatus, confirmed: boolean): BudgetStatus {
  return status === "waiting" && confirmed ? "approved" : status;
}