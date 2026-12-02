"use client";

import { useMemo, useState } from "react";
import { Copy, Edit3, History, RotateCcw, Search, SlidersHorizontal, Wallet } from "lucide-react";
import { buildReceiptText, formatBRL, formatTime, getActiveItems } from "@/lib/format";
import { MenuItem, Tab } from "@/types/pos";

interface CashierViewProps {
  closedTabs: Tab[];
  openTabs: Tab[];
  menu: MenuItem[];
  onReopenTab: (tabId: string) => Promise<void>;
  onToggleAvailability: (menuItemId: string) => Promise<void>;
  onUpdatePrice: (menuItemId: string, price: number) => Promise<void>;
}

export function CashierView({
  closedTabs,
  openTabs,
  menu,
  onReopenTab,
  onToggleAvailability,
  onUpdatePrice,
}: CashierViewProps) {
  const [section, setSection] = useState<"caixa" | "cardapio">("caixa");
  const [menuSearch, setMenuSearch] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const todayStats = useMemo(() => {
    const todayStr = new Date().toDateString();
    const todayClosed = closedTabs.filter(
      (t) => t.closed_at && new Date(t.closed_at).toDateString() === todayStr
    );
    const totalRevenue = todayClosed.reduce((s, t) => s + Number(t.total || 0), 0);
    const openVolume = openTabs.reduce((s, t) => s + Number(t.total || 0), 0);
    const byMethod: Record<string, number> = {};
    for (const t of todayClosed) {
      const m = t.payment_method || "Outros";
      byMethod[m] = (byMethod[m] || 0) + Number(t.total || 0);
    }
    return {
      todayClosed,
      totalRevenue,
      openVolume,
      avgTicket: todayClosed.length > 0 ? totalRevenue / todayClosed.length : 0,
      byMethod,
    };
  }, [closedTabs, openTabs]);

  const filteredMenu = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    if (!q) return menu;
    return menu.filter(
      (m) => m.name.toLowerCase().includes(q) || m.category.toLowerCase().includes(q)
    );
  }, [menu, menuSearch]);

  const copyReceipt = async (tab: Tab) => {
    try {
      await navigator.clipboard.writeText(buildReceiptText(tab));
      setCopiedId(tab.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-extrabold text-[#F6EFE0]">Caixa & Cardápio</h2>
          <p className="text-xs text-[#B9B09A]">
            Fechamento do dia, histórico de comandas e controle de estoque/preços
          </p>
        </div>

        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setSection("caixa")}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
              section === "caixa"
                ? "border-[#D8A24A] bg-[#D8A24A] text-[#071713]"
                : "border-white/10 bg-[#0C221D] text-[#C8BFA9]"
            }`}
          >
            <Wallet className="h-3.5 w-3.5" />
            <span>Resumo do Dia</span>
          </button>
          <button
            type="button"
            onClick={() => setSection("cardapio")}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
              section === "cardapio"
                ? "border-[#D8A24A] bg-[#D8A24A] text-[#071713]"
                : "border-white/10 bg-[#0C221D] text-[#C8BFA9]"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Cardápio ({menu.length})</span>
          </button>
        </div>
      </div>

      {section === "caixa" ? (
        <div className="space-y-4">
          {/* KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-xl border border-[#D8A24A]/35 bg-[#0E2923] p-3.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#B9B09A]">
                Faturado Hoje
              </div>
              <div className="mt-1 font-mono text-xl font-extrabold text-[#E7B866]">
                {formatBRL(todayStats.totalRevenue)}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#0C221D] p-3.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#B9B09A]">
                Em Aberto Agora
              </div>
              <div className="mt-1 font-mono text-xl font-extrabold text-[#F6EFE0]">
                {formatBRL(todayStats.openVolume)}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#0C221D] p-3.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#B9B09A]">
                Comandas Fechadas
              </div>
              <div className="mt-1 font-mono text-xl font-extrabold text-[#F6EFE0]">
                {todayStats.todayClosed.length}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#0C221D] p-3.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#B9B09A]">
                Ticket Médio
              </div>
              <div className="mt-1 font-mono text-xl font-extrabold text-emerald-300">
                {formatBRL(todayStats.avgTicket)}
              </div>
            </div>
          </div>

          {/* Por forma de pagamento */}
          {Object.keys(todayStats.byMethod).length > 0 && (
            <div className="rounded-xl border border-white/10 bg-[#0C221D] p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#B9B09A]">
                Por Forma de Pagamento (Hoje)
              </h3>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {Object.entries(todayStats.byMethod).map(([method, amount]) => (
                  <div
                    key={method}
                    className="rounded-lg border border-white/10 bg-[#071713] px-3 py-2 text-xs"
                  >
                    <span className="text-[#B9B09A]">{method}: </span>
                    <strong className="font-mono text-[#E7B866]">{formatBRL(amount)}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Lista de comandas fechadas */}
          <div className="space-y-2.5">
            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#B9B09A]">
              <History className="h-3.5 w-3.5" />
              <span>Últimas Comandas Fechadas</span>
            </h3>

            {closedTabs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/15 bg-[#0C221D] p-8 text-center text-xs text-[#B9B09A]">
                Nenhuma comanda fechada ainda. Quando você fechar uma mesa, o histórico aparecerá aqui.
              </div>
            ) : (
              closedTabs.slice(0, 30).map((tab) => {
                const active = getActiveItems(tab.items);
                return (
                  <div
                    key={tab.id}
                    className="rounded-xl border border-white/10 bg-[#0C221D] p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-extrabold text-[#F6EFE0]">
                            Mesa {tab.table_number}
                          </span>
                          {tab.payment_method && (
                            <span className="rounded bg-[#D8A24A]/15 px-2 py-0.5 text-[10px] font-bold text-[#E7B866]">
                              {tab.payment_method}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#9E9683]">
                          Fechada às {formatTime(tab.closed_at)} por {tab.closed_by || tab.opened_by} •{" "}
                          {active.reduce((s, i) => s + i.quantity, 0)} itens
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="font-mono text-base font-extrabold text-emerald-300">
                          {formatBRL(tab.total)}
                        </div>
                      </div>
                    </div>

                    <div className="mt-2.5 flex justify-end gap-2 border-t border-white/8 pt-2">
                      <button
                        type="button"
                        onClick={() => copyReceipt(tab)}
                        className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#071713] px-2.5 py-1.5 text-[11px] font-bold text-[#C8BFA9] hover:text-white cursor-pointer"
                      >
                        <Copy className="h-3 w-3" />
                        <span>{copiedId === tab.id ? "Copiado!" : "Copiar Recibo"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Reabrir a comanda da Mesa ${tab.table_number}?`)) {
                            onReopenTab(tab.id);
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-[#D8A24A]/35 bg-[#D8A24A]/10 px-2.5 py-1.5 text-[11px] font-bold text-[#E7B866] hover:bg-[#D8A24A]/20 cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>Reabrir</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        /* GESTÃO RÁPIDA DO CARDÁPIO */
        <div className="space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9E9683]" />
            <input
              type="text"
              value={menuSearch}
              onChange={(e) => setMenuSearch(e.target.value)}
              placeholder="Filtrar item para pausar ou alterar preço..."
              className="w-full rounded-lg border border-white/15 bg-[#0C221D] py-2.5 pl-9 pr-3 text-sm text-[#F6EFE0] placeholder:text-[#7D7768] focus:border-[#D8A24A] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            {filteredMenu.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#0C221D] px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-[#F6EFE0]">{item.name}</div>
                  <div className="text-[11px] text-[#9E9683]">{item.category}</div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const val = window.prompt(
                        `Novo preço para "${item.name}" (em R$):`,
                        item.price.toFixed(2).replace(".", ",")
                      );
                      if (val !== null) {
                        const parsed = Number(val.replace(",", "."));
                        if (!isNaN(parsed) && parsed >= 0) {
                          onUpdatePrice(item.id, parsed);
                        }
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-[#071713] px-2.5 py-1.5 font-mono text-xs font-bold text-[#E7B866] hover:border-[#D8A24A] cursor-pointer"
                    title="Editar preço"
                  >
                    <span>{formatBRL(item.price)}</span>
                    <Edit3 className="h-3 w-3 opacity-70" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleAvailability(item.id)}
                    className={`rounded-md border px-2.5 py-1.5 text-[11px] font-bold transition cursor-pointer ${
                      item.available
                        ? "border-emerald-500/40 bg-emerald-950/60 text-emerald-300"
                        : "border-red-500/40 bg-red-950/60 text-red-300"
                    }`}
                  >
                    {item.available ? "Disponível" : "Esgotado"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
