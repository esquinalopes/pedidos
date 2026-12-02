"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, ChefHat, Clock, Flame, Wine } from "lucide-react";
import { formatElapsed } from "@/lib/format";
import { ItemStatus, Tab, TabItem } from "@/types/pos";

interface KitchenViewProps {
  openTabs: Tab[];
  onUpdateItemStatus: (itemId: string, status: ItemStatus) => Promise<void>;
}

interface QueueEntry {
  tabId: string;
  tableNumber: string;
  customerName?: string | null;
  item: TabItem;
}

export function KitchenView({ openTabs, onUpdateItemStatus }: KitchenViewProps) {
  const [stationFilter, setStationFilter] = useState<"all" | "food" | "bar">("all");
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  const entries = useMemo(() => {
    const list: QueueEntry[] = [];
    for (const tab of openTabs) {
      for (const item of tab.items) {
        if (item.status === "delivered" || item.status === "cancelled") continue;
        if (stationFilter === "food" && item.station === "bar") continue;
        if (stationFilter === "bar" && item.station !== "bar") continue;
        list.push({
          tabId: tab.id,
          tableNumber: tab.table_number,
          customerName: tab.customer_name,
          item,
        });
      }
    }
    // Oldest orders first so nothing gets forgotten!
    return list.sort(
      (a, b) => new Date(a.item.created_at).getTime() - new Date(b.item.created_at).getTime()
    );
  }, [openTabs, stationFilter]);

  const counts = useMemo(() => {
    let food = 0;
    let bar = 0;
    for (const tab of openTabs) {
      for (const item of tab.items) {
        if (item.status === "delivered" || item.status === "cancelled") continue;
        if (item.station === "bar") bar++;
        else food++;
      }
    }
    return { total: food + bar, food, bar };
  }, [openTabs]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-extrabold text-[#F6EFE0]">Fila de Produção</h2>
          <p className="text-xs text-[#B9B09A]">
            Pedidos entram aqui automaticamente assim que qualquer garçom envia
          </p>
        </div>

        <div className="flex gap-1.5">
          {[
            { id: "all", label: `Todos (${counts.total})` },
            { id: "food", label: `Churrasqueira/Cozinha (${counts.food})` },
            { id: "bar", label: `Bar (${counts.bar})` },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStationFilter(f.id as "all" | "food" | "bar")}
              className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                stationFilter === f.id
                  ? "border-[#D8A24A] bg-[#D8A24A] text-[#071713]"
                  : "border-white/10 bg-[#0C221D] text-[#C8BFA9]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/15 bg-[#0C221D] p-10 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400/70" />
          <h3 className="mt-3 text-base font-bold text-[#F6EFE0]">Tudo em dia!</h3>
          <p className="mt-1 text-xs text-[#B9B09A]">
            Nenhum pedido pendente na fila no momento.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {entries.map(({ tableNumber, customerName, item }) => {
            const elapsedMin = Math.floor((nowMs - new Date(item.created_at).getTime()) / 60000);
            const urgent = elapsedMin >= 15 && item.status !== "ready";
            return (
              <div
                key={item.id}
                className={`rounded-xl border p-4 transition ${
                  item.status === "ready"
                    ? "border-emerald-400/60 bg-emerald-950/35"
                    : urgent
                      ? "border-red-500/60 bg-red-950/25"
                      : item.status === "preparing"
                        ? "border-sky-500/45 bg-[#0D2722]"
                        : "border-[#D8A24A]/35 bg-[#0C221D]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-[#D8A24A] px-2.5 py-1 font-mono text-sm font-extrabold text-[#071713]">
                      Mesa {tableNumber}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#071713] px-2 py-1 text-[11px] font-semibold text-[#C8BFA9]">
                      {item.station === "bar" ? (
                        <Wine className="h-3.5 w-3.5 text-[#E7B866]" />
                      ) : item.station === "churrasqueira" ? (
                        <Flame className="h-3.5 w-3.5 text-amber-400" />
                      ) : (
                        <ChefHat className="h-3.5 w-3.5 text-[#E7B866]" />
                      )}
                      {item.station === "bar"
                        ? "Bar"
                        : item.station === "churrasqueira"
                          ? "Churrasqueira"
                          : "Cozinha"}
                    </span>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 font-mono text-xs font-bold ${
                      urgent ? "text-red-400" : "text-[#B9B09A]"
                    }`}
                  >
                    <Clock className="h-3.5 w-3.5" />
                    {formatElapsed(item.created_at, nowMs)}
                  </span>
                </div>

                <div className="mt-3">
                  <div className="text-base font-extrabold text-[#F6EFE0]">
                    <span className="font-mono text-[#E7B866] mr-1.5">{item.quantity}x</span>
                    {item.item_name}
                  </div>
                  {item.notes && (
                    <div className="mt-1.5 rounded-md border border-[#D8A24A]/35 bg-[#071713] px-2.5 py-1.5 text-xs font-semibold text-[#F2C97D]">
                      Obs: {item.notes}
                    </div>
                  )}
                  <div className="mt-1.5 text-[11px] text-[#9E9683]">
                    Garçom: {item.added_by}
                    {customerName ? ` • ${customerName}` : ""}
                  </div>
                </div>

                <div className="mt-3.5 flex gap-2">
                  {item.status === "pending" && (
                    <button
                      type="button"
                      onClick={() => onUpdateItemStatus(item.id, "preparing")}
                      className="flex-1 rounded-lg bg-sky-500/20 border border-sky-400/50 py-2.5 text-xs font-extrabold text-sky-200 hover:bg-sky-500/30 cursor-pointer"
                    >
                      Iniciar Preparo
                    </button>
                  )}
                  {item.status !== "ready" && (
                    <button
                      type="button"
                      onClick={() => onUpdateItemStatus(item.id, "ready")}
                      className="flex-1 rounded-lg bg-emerald-500 py-2.5 text-xs font-extrabold text-[#051811] hover:bg-emerald-400 cursor-pointer"
                    >
                      Marcar Pronto
                    </button>
                  )}
                  {item.status === "ready" && (
                    <button
                      type="button"
                      onClick={() => onUpdateItemStatus(item.id, "delivered")}
                      className="flex-1 rounded-lg border border-emerald-400/50 bg-emerald-950/60 py-2.5 text-xs font-extrabold text-emerald-200 hover:bg-emerald-900/60 cursor-pointer"
                    >
                      Confirmar Entregue na Mesa
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
