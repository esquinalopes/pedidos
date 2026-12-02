"use client";

import { FormEvent, useState } from "react";
import { Hash, Plus, User, X } from "lucide-react";
import { TABLE_PRESETS } from "@/data/menu";
import { Tab } from "@/types/pos";

interface NewTabModalProps {
  openTabs: Tab[];
  onClose: () => void;
  onConfirm: (tableNumber: string, customerName: string) => Promise<void>;
}

export function NewTabModal({ openTabs, onClose, onConfirm }: NewTabModalProps) {
  const [tableNumber, setTableNumber] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const openSet = new Set(openTabs.map((t) => t.table_number.toLowerCase()));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!tableNumber.trim() || submitting) return;
    setSubmitting(true);
    await onConfirm(tableNumber.trim(), customerName.trim());
    setSubmitting(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-t-2xl sm:rounded-xl border border-[#D8A24A]/35 bg-[#0D241F] p-5 shadow-2xl max-h-[90dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
          <div>
            <h2 className="text-base font-bold text-[#F6EFE0]">Abrir Mesa / Nova Comanda</h2>
            <p className="text-xs text-[#B9B09A]">Digite o número da mesa ou toque abaixo</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#C8BFA9] hover:bg-white/10 cursor-pointer"
            aria-label="Fechar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="table-num" className="block text-xs font-semibold uppercase tracking-wider text-[#C8BFA9]">
                Número da Mesa *
              </label>
              <div className="relative mt-1.5">
                <Hash className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#D8A24A]" />
                <input
                  id="table-num"
                  type="text"
                  autoFocus
                  value={tableNumber}
                  onChange={(e) => setTableNumber(e.target.value)}
                  placeholder="Ex.: 04, 12, Balcão"
                  required
                  className="w-full rounded-lg border border-[#D8A24A]/45 bg-[#071713] py-3 pl-9 pr-3 font-mono text-base font-bold text-[#F6EFE0] placeholder:font-sans placeholder:font-normal placeholder:text-[#6E6A5E] focus:border-[#E7B866] focus:outline-none focus:ring-1 focus:ring-[#E7B866]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="cust-name" className="block text-xs font-semibold uppercase tracking-wider text-[#C8BFA9]">
                Cliente / Referência (opcional)
              </label>
              <div className="relative mt-1.5">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9E9683]" />
                <input
                  id="cust-name"
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ex.: Carlos, Família..."
                  className="w-full rounded-lg border border-white/15 bg-[#071713] py-3 pl-9 pr-3 text-sm text-[#F6EFE0] placeholder:text-[#6E6A5E] focus:border-[#D8A24A] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs text-[#B9B09A] mb-2">
              <span className="font-semibold uppercase tracking-wider">Atalho Rápido de Mesas</span>
              <span className="text-[11px]">Dourado = já aberta</span>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {TABLE_PRESETS.map((num) => {
                const isOpen = openSet.has(num.toLowerCase());
                const isSelected = tableNumber.toLowerCase() === num.toLowerCase();
                return (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setTableNumber(num)}
                    className={`rounded-lg border py-2.5 text-xs font-mono font-bold transition active:scale-[0.97] cursor-pointer ${
                      isSelected
                        ? "border-[#E7B866] bg-[#D8A24A] text-[#071713]"
                        : isOpen
                          ? "border-[#D8A24A]/50 bg-[#D8A24A]/15 text-[#F2C97D]"
                          : "border-white/10 bg-[#081915] text-[#E6DEC8] hover:border-white/25"
                    }`}
                  >
                    {num}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={!tableNumber.trim() || submitting}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#D8A24A] py-3.5 text-sm font-bold text-[#071713] transition hover:bg-[#E7B866] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>
              {openSet.has(tableNumber.trim().toLowerCase())
                ? `Abrir Comanda Existente (Mesa ${tableNumber.trim()})`
                : `Abrir Comanda da Mesa ${tableNumber.trim() || "..."}`}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
