"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Clock,
  Flame,
  LayoutGrid,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  UserCheck,
  Wallet,
  Wifi,
  WifiOff,
} from "lucide-react";
import { usePosStore } from "@/hooks/usePosStore";
import { usePwaInstall } from "@/hooks/usePwaInstall";
import { clearSession, loadSession, saveSession, WAITER_PRESETS } from "@/lib/auth";
import { calcTabSubtotal, formatBRL, formatElapsed, getActiveItems } from "@/lib/format";
import { CartDraftItem, PaymentMethod, SessionUser, TabItem } from "@/types/pos";
import { CashierView } from "./CashierView";
import { CheckoutModal } from "./CheckoutModal";
import { InstallAppBanner } from "./InstallAppBanner";
import { KitchenView } from "./KitchenView";
import { LoginScreen } from "./LoginScreen";
import { NewTabModal } from "./NewTabModal";
import { TabDetailView } from "./TabDetailView";

export function PosApp() {
  const [session, setSession] = useState<SessionUser | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [activeNav, setActiveNav] = useState<"mesas" | "producao" | "caixa">("mesas");
  const [tableFilter, setTableFilter] = useState<"todas" | "minhas" | "prontas">("todas");
  const [tableSearch, setTableSearch] = useState("");
  const [selectedTabId, setSelectedTabId] = useState<string | null>(null);
  const [showNewTab, setShowNewTab] = useState(false);
  const [checkoutTabId, setCheckoutTabId] = useState<string | null>(null);
  const [showWaiterPicker, setShowWaiterPicker] = useState(false);
  const [customWaiter, setCustomWaiter] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const pwa = usePwaInstall();
  const store = usePosStore();

  useEffect(() => {
    const existing = loadSession();
    setSession(existing);
    setAuthReady(true);
  }, []);

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2800);
  };

  const selectedTab = useMemo(
    () => store.tabs.find((t) => t.id === selectedTabId && t.status === "open") || null,
    [store.tabs, selectedTabId]
  );

  const checkoutTab = useMemo(
    () => store.tabs.find((t) => t.id === checkoutTabId) || null,
    [store.tabs, checkoutTabId]
  );

  const pendingKitchenCount = useMemo(() => {
    let n = 0;
    for (const tab of store.openTabs) {
      for (const item of tab.items) {
        if (item.status === "pending" || item.status === "preparing") n++;
      }
    }
    return n;
  }, [store.openTabs]);

  const readyItemsCount = useMemo(() => {
    let n = 0;
    for (const tab of store.openTabs) {
      for (const item of tab.items) {
        if (item.status === "ready") n++;
      }
    }
    return n;
  }, [store.openTabs]);

  const filteredOpenTabs = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    return store.openTabs.filter((tab) => {
      if (tableFilter === "minhas" && session) {
        const mine =
          tab.opened_by.toLowerCase() === session.waiterName.toLowerCase() ||
          tab.items.some((i) => i.added_by.toLowerCase() === session.waiterName.toLowerCase());
        if (!mine) return false;
      }
      if (tableFilter === "prontas") {
        if (!tab.items.some((i) => i.status === "ready")) return false;
      }
      if (q) {
        return (
          tab.table_number.toLowerCase().includes(q) ||
          (tab.customer_name || "").toLowerCase().includes(q) ||
          tab.opened_by.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [store.openTabs, tableFilter, tableSearch, session]);

  if (!authReady) {
    return (
      <div className="min-h-[100dvh] bg-[#071713] flex items-center justify-center">
        <img src="/logo-esquina-lopes.png" alt="Esquina Lopes" className="h-20 w-auto opacity-80" />
      </div>
    );
  }

  if (!session) {
    return <LoginScreen onLoginSuccess={setSession} pwa={pwa} />;
  }

  // Tela interna da Mesa selecionada
  if (selectedTab) {
    return (
      <>
        <TabDetailView
          tab={selectedTab}
          menu={store.menu}
          waiterName={session.waiterName}
          onBack={() => setSelectedTabId(null)}
          onAddItems={async (drafts: CartDraftItem[]) => {
            const ok = await store.addItemsToTab(selectedTab.id, drafts, session.waiterName);
            if (ok) showToast(`Pedido enviado para a Mesa ${selectedTab.table_number}!`);
            return ok;
          }}
          onRepeatItem={async (item: TabItem) => {
            const ok = await store.repeatItem(selectedTab.id, item, session.waiterName);
            if (ok) showToast(`+1 ${item.item_name} adicionado na Mesa ${selectedTab.table_number}`);
            return ok;
          }}
          onUpdateItemStatus={store.updateItemStatus}
          onRemoveItem={async (id) => {
            await store.removeItem(id);
            showToast("Item cancelado da comanda.");
          }}
          onUpdateTabMeta={async (patch) => {
            await store.updateTabMeta(selectedTab.id, patch);
            showToast("Dados da mesa atualizados.");
          }}
          onOpenCheckout={() => setCheckoutTabId(selectedTab.id)}
        />

        {checkoutTab && (
          <CheckoutModal
            tab={checkoutTab}
            closedBy={session.waiterName}
            onClose={() => setCheckoutTabId(null)}
            onConfirmClose={async (opts: {
              paymentMethod: PaymentMethod;
              serviceFeeEnabled: boolean;
              discount: number;
              splitCount: number;
              closedBy: string;
            }) => {
              const ok = await store.closeTab(checkoutTab.id, opts);
              if (ok) {
                setSelectedTabId(null);
                showToast(`Mesa ${checkoutTab.table_number} fechada (${opts.paymentMethod})!`);
              }
              return ok;
            }}
          />
        )}

        {toast && (
          <div className="fixed top-4 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-emerald-400/50 bg-[#0A2920] px-4 py-2.5 text-xs font-bold text-emerald-200 shadow-xl flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            <span>{toast}</span>
          </div>
        )}
      </>
    );
  }

  const handleLogout = () => {
    clearSession();
    setSession(null);
  };

  const switchWaiter = (name: string) => {
    if (!name.trim()) return;
    const next = saveSession(name.trim());
    setSession(next);
    setShowWaiterPicker(false);
    setCustomWaiter("");
    showToast(`Atendendo como ${next.waiterName}`);
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#071713] pb-24">
      {/* TOP BAR */}
      <header className="sticky top-0 z-30 border-b border-[#D8A24A]/25 bg-[#0A221D]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/logo-esquina-lopes.png"
              alt="Esquina Lopes"
              className="h-10 w-auto shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate font-display text-sm font-bold tracking-wider text-[#F6EFE0]">
                  ESQUINA LOPES
                </h1>
                {/* Status Realtime */}
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                    store.syncState === "realtime"
                      ? "border-emerald-500/40 bg-emerald-950/70 text-emerald-300"
                      : store.syncState === "error"
                        ? "border-red-500/40 bg-red-950/70 text-red-300"
                        : "border-amber-500/40 bg-amber-950/70 text-amber-300"
                  }`}
                >
                  {store.syncState === "realtime" ? (
                    <>
                      <Wifi className="h-2.5 w-2.5" /> Ao vivo
                    </>
                  ) : store.syncState === "error" ? (
                    <>
                      <WifiOff className="h-2.5 w-2.5" /> Erro DB
                    </>
                  ) : (
                    <>
                      <Wifi className="h-2.5 w-2.5" /> Local
                    </>
                  )}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowWaiterPicker(true)}
                className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#C8BFA9] hover:text-[#E7B866] cursor-pointer"
              >
                <UserCheck className="h-3 w-3 text-[#D8A24A]" />
                <span>{session.waiterName}</span>
                <span className="text-[10px] text-[#8E8878]">(trocar)</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <InstallAppBanner
              canNativeInstall={pwa.canNativeInstall}
              isInstalled={pwa.isInstalled}
              isIos={pwa.isIos}
              showIosGuide={pwa.showIosGuide}
              setShowIosGuide={pwa.setShowIosGuide}
              installFeedback={pwa.installFeedback}
              onInstallClick={pwa.triggerInstall}
              variant="compact"
            />
            <button
              type="button"
              onClick={() => {
                store.refresh();
                showToast("Atualizado agora.");
              }}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#071713] text-[#C8BFA9] hover:border-[#D8A24A]/40 hover:text-white cursor-pointer"
              title="Atualizar dados"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#071713] text-[#C8BFA9] hover:border-red-500/40 hover:text-red-300 cursor-pointer"
              title="Sair"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-3 pt-4 space-y-4">
        {/* Banner de erro se banco estiver mal configurado */}
        {store.errorMessage && (
          <div className="flex items-start justify-between gap-3 rounded-xl border border-red-500/40 bg-red-950/60 p-3.5 text-xs text-red-100">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-red-400 mt-0.5" />
              <div>
                <strong className="block">Aviso de sincronização:</strong>
                <span>{store.errorMessage}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={store.clearError}
              className="text-red-300 underline cursor-pointer shrink-0"
            >
              Fechar
            </button>
          </div>
        )}

        {/* Alerta quando há pedidos PRONTOS para entregar */}
        {readyItemsCount > 0 && activeNav === "mesas" && (
          <button
            type="button"
            onClick={() => setTableFilter("prontas")}
            className="flex w-full items-center justify-between gap-2 rounded-xl border border-emerald-400/50 bg-emerald-950/55 px-4 py-3 text-left transition hover:bg-emerald-950/75 cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <BellRing className="h-5 w-5 text-emerald-400 shrink-0" />
              <div>
                <div className="text-xs font-extrabold text-emerald-200">
                  {readyItemsCount} {readyItemsCount === 1 ? "item pronto" : "itens prontos"} para retirar!
                </div>
                <div className="text-[11px] text-emerald-300/80">
                  Toque para ver as mesas com pedido pronto na cozinha/bar
                </div>
              </div>
            </div>
            <span className="rounded-md bg-emerald-400 px-2.5 py-1 text-[11px] font-extrabold text-[#051811]">
              Ver
            </span>
          </button>
        )}

        {activeNav === "mesas" && (
          <div className="space-y-4">
            {/* Ação principal + Busca */}
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => setShowNewTab(true)}
                className="flex items-center justify-center gap-2 rounded-xl bg-[#D8A24A] px-5 py-3.5 text-sm font-extrabold text-[#071713] shadow-lg shadow-black/30 transition hover:bg-[#E7B866] active:scale-[0.99] cursor-pointer sm:w-auto"
              >
                <Plus className="h-5 w-5 stroke-[2.5]" />
                <span>Nova Mesa / Comanda</span>
              </button>

              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9E9683]" />
                <input
                  type="text"
                  value={tableSearch}
                  onChange={(e) => setTableSearch(e.target.value)}
                  placeholder="Buscar mesa, cliente ou garçom..."
                  className="w-full rounded-xl border border-white/15 bg-[#0C221D] py-3.5 pl-9 pr-3 text-sm text-[#F6EFE0] placeholder:text-[#7D7768] focus:border-[#D8A24A] focus:outline-none"
                />
              </div>
            </div>

            {/* Filtros de Mesas */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-1.5">
                {[
                  { id: "todas", label: `Todas (${store.openTabs.length})` },
                  { id: "minhas", label: "Minhas" },
                  { id: "prontas", label: `Prontas (${readyItemsCount})` },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setTableFilter(f.id as "todas" | "minhas" | "prontas")}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                      tableFilter === f.id
                        ? "border-[#D8A24A] bg-[#D8A24A]/20 text-[#F2C97D]"
                        : "border-white/10 bg-[#0C221D] text-[#B9B09A]"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <span className="hidden sm:inline text-[11px] text-[#9E9683]">
                Todos os garçons veem e editam qualquer mesa em tempo real
              </span>
            </div>

            {/* Grade de Mesas Abertas */}
            {store.loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {[1, 2, 3].map((k) => (
                  <div
                    key={k}
                    className="h-36 animate-pulse rounded-xl border border-white/10 bg-[#0C221D]"
                  />
                ))}
              </div>
            ) : filteredOpenTabs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#D8A24A]/30 bg-[#0C221D] p-10 text-center">
                <LayoutGrid className="mx-auto h-10 w-10 text-[#D8A24A]/60" />
                <h3 className="mt-3 text-base font-bold text-[#F6EFE0]">
                  {store.openTabs.length === 0
                    ? "Nenhuma mesa aberta no momento"
                    : "Nenhuma mesa encontrada neste filtro"}
                </h3>
                <p className="mt-1 text-xs text-[#B9B09A]">
                  Toque em &ldquo;Nova Mesa / Comanda&rdquo;, informe o número da mesa e comece a lançar os pedidos.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredOpenTabs.map((tab) => {
                  const activeItems = getActiveItems(tab.items);
                  const subtotal = calcTabSubtotal(tab.items);
                  const qtyTotal = activeItems.reduce((s, i) => s + i.quantity, 0);
                  const hasReady = activeItems.some((i) => i.status === "ready");
                  const pendingCount = activeItems.filter(
                    (i) => i.status === "pending" || i.status === "preparing"
                  ).length;

                  return (
                    <div
                      key={tab.id}
                      onClick={() => setSelectedTabId(tab.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") setSelectedTabId(tab.id);
                      }}
                      className={`group rounded-xl border p-4 transition active:scale-[0.99] cursor-pointer ${
                        hasReady
                          ? "border-emerald-400/65 bg-[#0E2B22]"
                          : "border-[#D8A24A]/25 bg-[#0C221D] hover:border-[#D8A24A]/60"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="rounded-lg bg-[#D8A24A]/20 border border-[#D8A24A]/40 px-2.5 py-1 font-mono text-base font-extrabold text-[#F2C97D]">
                              Mesa {tab.table_number}
                            </span>
                            {hasReady && (
                              <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-extrabold text-[#051811]">
                                PRONTO
                              </span>
                            )}
                          </div>
                          {tab.customer_name && (
                            <div className="mt-1.5 text-sm font-bold text-[#F6EFE0] truncate">
                              {tab.customer_name}
                            </div>
                          )}
                        </div>

                        <div className="text-right">
                          <div className="font-mono text-lg font-extrabold text-[#E7B866]">
                            {formatBRL(subtotal)}
                          </div>
                          <div className="text-[11px] text-[#B9B09A]">
                            {qtyTotal} {qtyTotal === 1 ? "item" : "itens"}
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between text-[11px] text-[#9E9683] border-t border-white/8 pt-2.5">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {formatElapsed(tab.opened_at, nowMs)} •{" "}
                          {tab.opened_by}
                        </span>
                        {pendingCount > 0 ? (
                          <span className="font-bold text-amber-300">
                            {pendingCount} em preparo
                          </span>
                        ) : (
                          <span className="text-[#8E8878]">Toque p/ lançar</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeNav === "producao" && (
          <KitchenView
            openTabs={store.openTabs}
            onUpdateItemStatus={store.updateItemStatus}
          />
        )}

        {activeNav === "caixa" && (
          <CashierView
            closedTabs={store.closedTabs}
            openTabs={store.openTabs}
            menu={store.menu}
            onReopenTab={async (id) => {
              await store.reopenTab(id);
              showToast("Comanda reaberta!");
            }}
            onToggleAvailability={store.toggleMenuAvailability}
            onUpdatePrice={store.updateMenuPrice}
          />
        )}
      </main>

      {/* BOTTOM NAVIGATION BAR (Mobile-first) */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-[#D8A24A]/25 bg-[#0A221D]/98 backdrop-blur-sm pb-safe">
        <div className="mx-auto grid max-w-5xl grid-cols-3 px-2 pt-2">
          <button
            type="button"
            onClick={() => setActiveNav("mesas")}
            className={`flex flex-col items-center gap-1 rounded-lg py-1.5 text-[11px] font-bold transition cursor-pointer ${
              activeNav === "mesas" ? "text-[#E7B866]" : "text-[#9E9683]"
            }`}
          >
            <div className="relative">
              <LayoutGrid className="h-5 w-5" />
              {store.openTabs.length > 0 && (
                <span className="absolute -right-3 -top-1 rounded-full bg-[#D8A24A] px-1.5 font-mono text-[10px] font-extrabold text-[#071713]">
                  {store.openTabs.length}
                </span>
              )}
            </div>
            <span>Mesas</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveNav("producao")}
            className={`flex flex-col items-center gap-1 rounded-lg py-1.5 text-[11px] font-bold transition cursor-pointer ${
              activeNav === "producao" ? "text-[#E7B866]" : "text-[#9E9683]"
            }`}
          >
            <div className="relative">
              <Flame className="h-5 w-5" />
              {pendingKitchenCount > 0 && (
                <span className="absolute -right-3 -top-1 rounded-full bg-amber-400 px-1.5 font-mono text-[10px] font-extrabold text-[#071713]">
                  {pendingKitchenCount}
                </span>
              )}
            </div>
            <span>Cozinha / Bar</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveNav("caixa")}
            className={`flex flex-col items-center gap-1 rounded-lg py-1.5 text-[11px] font-bold transition cursor-pointer ${
              activeNav === "caixa" ? "text-[#E7B866]" : "text-[#9E9683]"
            }`}
          >
            <Wallet className="h-5 w-5" />
            <span>Caixa & Cardápio</span>
          </button>
        </div>
      </nav>

      {/* MODAL NOVA MESA */}
      {showNewTab && (
        <NewTabModal
          openTabs={store.openTabs}
          onClose={() => setShowNewTab(false)}
          onConfirm={async (tableNum, custName) => {
            const tab = await store.openTab(tableNum, custName, session.waiterName);
            setShowNewTab(false);
            if (tab) {
              setSelectedTabId(tab.id);
              showToast(`Mesa ${tab.table_number} aberta!`);
            }
          }}
        />
      )}

      {/* MODAL TROCAR NOME DO GARÇOM */}
      {showWaiterPicker && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setShowWaiterPicker(false)}
        >
          <div
            className="w-full max-w-sm rounded-xl border border-[#D8A24A]/35 bg-[#0D241F] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-[#F6EFE0]">Trocar Garçom / Operador</h3>
            <p className="mt-0.5 text-xs text-[#B9B09A]">
              Define quem aparece como responsável nos próximos pedidos lançados.
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {WAITER_PRESETS.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => switchWaiter(name)}
                  className={`rounded-lg border px-3 py-2 text-xs font-bold cursor-pointer ${
                    session.waiterName === name
                      ? "border-[#D8A24A] bg-[#D8A24A] text-[#071713]"
                      : "border-white/10 bg-[#071713] text-[#E6DEC8]"
                  }`}
                >
                  {name}
                </button>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={customWaiter}
                onChange={(e) => setCustomWaiter(e.target.value)}
                placeholder="Outro nome..."
                className="flex-1 rounded-lg border border-white/15 bg-[#071713] px-3 py-2 text-sm text-[#F6EFE0] focus:border-[#D8A24A] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => switchWaiter(customWaiter)}
                className="rounded-lg bg-[#D8A24A] px-3.5 py-2 text-xs font-extrabold text-[#071713] cursor-pointer"
              >
                Usar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TOAST */}
      {toast && (
        <div className="fixed top-4 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-emerald-400/50 bg-[#0A2920] px-4 py-2.5 text-xs font-bold text-emerald-200 shadow-xl flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
