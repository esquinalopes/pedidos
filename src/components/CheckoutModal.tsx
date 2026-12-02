"use client";

import { useMemo, useState } from "react";
import { Banknote, CheckCircle2, Copy, CreditCard, Printer, QrCode, Users, X } from "lucide-react";
import { buildReceiptText, calcTabTotals, formatBRL, getActiveItems } from "@/lib/format";
import { PaymentMethod, Tab } from "@/types/pos";

interface CheckoutModalProps {
  tab: Tab;
  closedBy: string;
  onClose: () => void;
  onConfirmClose: (opts: {
    paymentMethod: PaymentMethod;
    serviceFeeEnabled: boolean;
    discount: number;
    splitCount: number;
    closedBy: string;
  }) => Promise<boolean>;
}

const PAYMENT_OPTIONS: { method: PaymentMethod; icon: typeof QrCode }[] = [
  { method: "Pix", icon: QrCode },
  { method: "Cartão Crédito", icon: CreditCard },
  { method: "Cartão Débito", icon: CreditCard },
  { method: "Dinheiro", icon: Banknote },
];

export function CheckoutModal({ tab, closedBy, onClose, onConfirmClose }: CheckoutModalProps) {
  const activeItems = useMemo(() => getActiveItems(tab.items), [tab.items]);
  const [serviceFeeEnabled, setServiceFeeEnabled] = useState(tab.service_fee_enabled);
  const [discountInput, setDiscountInput] = useState(tab.discount ? String(tab.discount) : "");
  const [splitCount, setSplitCount] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("Pix");
  const [cashReceived, setCashReceived] = useState("");
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const discount = Math.max(0, Number(discountInput.replace(",", ".")) || 0);
  const totals = useMemo(
    () => calcTabTotals(activeItems, serviceFeeEnabled, discount),
    [activeItems, serviceFeeEnabled, discount]
  );

  const cashVal = Number(cashReceived.replace(",", ".")) || 0;
  const change = paymentMethod === "Dinheiro" && cashVal > totals.total ? cashVal - totals.total : 0;

  const receiptText = useMemo(
    () =>
      buildReceiptText(tab, {
        serviceFeeEnabled,
        discount,
        splitCount,
        paymentMethod,
      }),
    [tab, serviceFeeEnabled, discount, splitCount, paymentMethod]
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(receiptText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore clipboard restriction
    }
  };

  const handleConfirm = async () => {
    if (submitting) return;
    setSubmitting(true);
    const ok = await onConfirmClose({
      paymentMethod,
      serviceFeeEnabled,
      discount,
      splitCount,
      closedBy,
    });
    setSubmitting(false);
    if (ok) onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-t-2xl sm:rounded-xl border border-[#D8A24A]/40 bg-[#0D241F] p-5 shadow-2xl max-h-[92dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
          <div>
            <h2 className="text-base font-extrabold text-[#F6EFE0]">
              Fechar Comanda • Mesa <span className="font-mono text-[#E7B866]">{tab.table_number}</span>
            </h2>
            <p className="text-xs text-[#B9B09A]">
              {activeItems.reduce((s, i) => s + i.quantity, 0)} itens consumidos
              {tab.customer_name ? ` • ${tab.customer_name}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#C8BFA9] hover:bg-white/10 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Lista resumida dos itens */}
        <div className="mt-3 max-h-40 overflow-y-auto rounded-lg border border-white/10 bg-[#071713] p-3 space-y-1.5">
          {activeItems.length === 0 ? (
            <p className="text-xs text-[#9E9683] text-center py-2">Nenhum item lançado nesta comanda.</p>
          ) : (
            activeItems.map((item) => (
              <div key={item.id} className="flex items-center justify-between text-xs">
                <span className="text-[#E6DEC8] truncate pr-2">
                  <strong className="font-mono text-[#E7B866]">{item.quantity}x</strong> {item.item_name}
                </span>
                <span className="font-mono text-[#F6EFE0] shrink-0">
                  {formatBRL(item.unit_price * item.quantity)}
                </span>
              </div>
            ))
          )}
        </div>

        {/* Opções de fechamento */}
        <div className="mt-4 space-y-3">
          {/* Taxa de serviço 10% */}
          <button
            type="button"
            onClick={() => setServiceFeeEnabled((v) => !v)}
            className={`flex w-full items-center justify-between rounded-lg border px-3.5 py-2.5 text-xs font-bold transition cursor-pointer ${
              serviceFeeEnabled
                ? "border-[#D8A24A] bg-[#D8A24A]/15 text-[#F2C97D]"
                : "border-white/10 bg-[#071713] text-[#C8BFA9]"
            }`}
          >
            <span>Taxa de serviço opcional (10%)</span>
            <span className="font-mono">
              {serviceFeeEnabled ? `+ ${formatBRL(totals.subtotal * 0.1)}` : "Desativada"}
            </span>
          </button>

          {/* Desconto e Divisão */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#B9B09A]">
                Desconto (R$)
              </label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={discountInput}
                onChange={(e) => setDiscountInput(e.target.value)}
                placeholder="0,00"
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#071713] px-3 py-2 font-mono text-sm text-[#F6EFE0] focus:border-[#D8A24A] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#B9B09A]">
                Dividir por pessoas
              </label>
              <div className="mt-1 flex items-center justify-between rounded-lg border border-white/15 bg-[#071713] px-2 py-1">
                <button
                  type="button"
                  onClick={() => setSplitCount((n) => Math.max(1, n - 1))}
                  className="h-7 w-7 rounded bg-white/8 text-sm font-bold text-[#F6EFE0] cursor-pointer"
                >
                  -
                </button>
                <span className="inline-flex items-center gap-1 font-mono text-sm font-bold text-[#E7B866]">
                  <Users className="h-3.5 w-3.5" /> {splitCount}
                </span>
                <button
                  type="button"
                  onClick={() => setSplitCount((n) => Math.min(20, n + 1))}
                  className="h-7 w-7 rounded bg-white/8 text-sm font-bold text-[#F6EFE0] cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* Forma de Pagamento */}
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#B9B09A] mb-1.5">
              Forma de Pagamento
            </div>
            <div className="grid grid-cols-2 gap-2">
              {PAYMENT_OPTIONS.map(({ method, icon: Icon }) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setPaymentMethod(method)}
                  className={`flex items-center justify-center gap-2 rounded-lg border py-2.5 text-xs font-bold transition cursor-pointer ${
                    paymentMethod === method
                      ? "border-[#E7B866] bg-[#D8A24A] text-[#071713]"
                      : "border-white/10 bg-[#071713] text-[#E6DEC8] hover:border-white/25"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{method}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Troco automático quando Dinheiro */}
          {paymentMethod === "Dinheiro" && (
            <div className="rounded-lg border border-white/10 bg-[#071713] p-3 flex items-center justify-between gap-3">
              <div className="flex-1">
                <label className="block text-[11px] font-semibold text-[#B9B09A]">Valor recebido (R$)</label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={cashReceived}
                  onChange={(e) => setCashReceived(e.target.value)}
                  placeholder="Ex.: 100"
                  className="mt-1 w-full rounded-md border border-white/15 bg-[#0C221D] px-2.5 py-1.5 font-mono text-sm text-[#F6EFE0] focus:border-[#D8A24A] focus:outline-none"
                />
              </div>
              <div className="text-right">
                <div className="text-[11px] text-[#B9B09A]">Troco</div>
                <div className="font-mono text-lg font-extrabold text-emerald-400">{formatBRL(change)}</div>
              </div>
            </div>
          )}

          {/* Total Final */}
          <div className="rounded-xl border border-[#D8A24A]/45 bg-[#081915] p-4">
            <div className="flex items-center justify-between text-xs text-[#B9B09A]">
              <span>Subtotal</span>
              <span className="font-mono">{formatBRL(totals.subtotal)}</span>
            </div>
            {serviceFeeEnabled && (
              <div className="mt-1 flex items-center justify-between text-xs text-[#B9B09A]">
                <span>Serviço (10%)</span>
                <span className="font-mono">+ {formatBRL(totals.serviceFee)}</span>
              </div>
            )}
            {totals.discount > 0 && (
              <div className="mt-1 flex items-center justify-between text-xs text-emerald-300">
                <span>Desconto</span>
                <span className="font-mono">- {formatBRL(totals.discount)}</span>
              </div>
            )}
            <div className="mt-2.5 flex items-baseline justify-between border-t border-white/10 pt-2.5">
              <span className="text-sm font-bold uppercase tracking-wider text-[#F6EFE0]">Total a Pagar</span>
              <span className="font-mono text-2xl font-extrabold text-[#E7B866]">
                {formatBRL(totals.total)}
              </span>
            </div>
            {splitCount > 1 && (
              <div className="mt-1 text-right font-mono text-xs text-[#C8BFA9]">
                {splitCount}x de <strong className="text-[#F6EFE0]">{formatBRL(totals.total / splitCount)}</strong> por pessoa
              </div>
            )}
          </div>

          {/* Ações de Impressão / WhatsApp + Confirmar */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-[#071713] py-2.5 text-xs font-bold text-[#E6DEC8] hover:border-[#D8A24A]/45 cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>{copied ? "Resumo Copiado!" : "Copiar (WhatsApp)"}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-[#071713] py-2.5 text-xs font-bold text-[#E6DEC8] hover:border-[#D8A24A]/45 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Imprimir Conta</span>
            </button>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={handleConfirm}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 py-3.5 text-sm font-extrabold text-[#051811] transition hover:bg-emerald-400 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
          >
            <CheckCircle2 className="h-4 w-4 stroke-[2.5]" />
            <span>{submitting ? "Fechando..." : `Confirmar Fechamento (${paymentMethod})`}</span>
          </button>
        </div>

        {/* Área oculta formatada para impressão térmica 80mm */}
        <pre id="thermal-receipt" className="hidden whitespace-pre-wrap">
          {receiptText}
        </pre>
      </div>
    </div>
  );
}
