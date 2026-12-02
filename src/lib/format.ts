import { Tab, TabItem } from "@/types/pos";

export function formatBRL(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number(value) || 0);
}

export function formatTime(iso?: string | null): string {
  if (!iso) return "--:--";
  const d = new Date(iso);
  return d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

export function formatElapsed(iso?: string | null, nowMs = Date.now()): string {
  if (!iso) return "agora";
  const diffMin = Math.max(0, Math.floor((nowMs - new Date(iso).getTime()) / 60000));
  if (diffMin < 1) return "agora";
  if (diffMin < 60) return `${diffMin} min`;
  const h = Math.floor(diffMin / 60);
  const m = diffMin % 60;
  return `${h}h ${String(m).padStart(2, "0")}m`;
}

export function getActiveItems(items: TabItem[]): TabItem[] {
  return items.filter((i) => i.status !== "cancelled");
}

export function calcTabSubtotal(items: TabItem[]): number {
  return getActiveItems(items).reduce(
    (sum, item) => sum + Number(item.unit_price) * Number(item.quantity),
    0
  );
}

export function calcTabTotals(
  items: TabItem[],
  serviceFeeEnabled: boolean,
  discount: number
): { subtotal: number; serviceFee: number; discount: number; total: number } {
  const subtotal = calcTabSubtotal(items);
  const serviceFee = serviceFeeEnabled ? Number((subtotal * 0.1).toFixed(2)) : 0;
  const safeDiscount = Math.max(0, Math.min(Number(discount) || 0, subtotal + serviceFee));
  const total = Math.max(0, Number((subtotal + serviceFee - safeDiscount).toFixed(2)));
  return { subtotal, serviceFee, discount: safeDiscount, total };
}

export function buildReceiptText(
  tab: Tab,
  options?: { serviceFeeEnabled?: boolean; discount?: number; splitCount?: number; paymentMethod?: string }
): string {
  const active = getActiveItems(tab.items);
  const serviceEnabled = options?.serviceFeeEnabled ?? tab.service_fee_enabled;
  const discount = options?.discount ?? tab.discount;
  const split = options?.splitCount ?? tab.split_count ?? 1;
  const payment = options?.paymentMethod ?? tab.payment_method;
  const totals = calcTabTotals(active, serviceEnabled, discount);

  const lines: string[] = [
    "ESQUINA LOPES PETISCARIA",
    "------------------------------",
    `Mesa: ${tab.table_number}${tab.customer_name ? ` (${tab.customer_name})` : ""}`,
    `Abertura: ${formatTime(tab.opened_at)} • Garçom: ${tab.opened_by}`,
    "------------------------------",
  ];

  for (const item of active) {
    const lineTotal = formatBRL(item.unit_price * item.quantity);
    lines.push(`${item.quantity}x ${item.item_name} — ${lineTotal}`);
    if (item.notes) {
      lines.push(`   Obs: ${item.notes}`);
    }
  }

  lines.push("------------------------------");
  lines.push(`Subtotal: ${formatBRL(totals.subtotal)}`);
  if (serviceEnabled) {
    lines.push(`Taxa de serviço (10%): ${formatBRL(totals.serviceFee)}`);
  }
  if (totals.discount > 0) {
    lines.push(`Desconto: -${formatBRL(totals.discount)}`);
  }
  lines.push(`TOTAL: ${formatBRL(totals.total)}`);
  if (split > 1) {
    lines.push(`Dividido (${split}x): ${formatBRL(totals.total / split)} por pessoa`);
  }
  if (payment) {
    lines.push(`Pagamento: ${payment}`);
  }
  lines.push("------------------------------");
  lines.push("Obrigado pela preferência!");

  return lines.join("\n");
}
