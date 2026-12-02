"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  Edit3,
  MessageSquarePlus,
  Minus,
  Plus,
  Receipt,
  Repeat,
  Search,
  Send,
  Trash2,
  UtensilsCrossed,
  Wine,
  X,
} from "lucide-react";
import { MENU_CATEGORIES, QUICK_NOTES_BY_CATEGORY } from "@/data/menu";
import { calcTabSubtotal, formatBRL, formatElapsed, formatTime, getActiveItems } from "@/lib/format";
import { CartDraftItem, ItemStatus, MenuCategory, MenuItem, Tab, TabItem } from "@/types/pos";

interface TabDetailViewProps {
  tab: Tab;
  menu: MenuItem[];
  waiterName: string;
  onBack: () => void;
  onAddItems: (drafts: CartDraftItem[]) => Promise<boolean>;
  onRepeatItem: (item: TabItem) => Promise<boolean>;
  onUpdateItemStatus: (itemId: string, status: ItemStatus) => Promise<void>;
  onRemoveItem: (itemId: string) => Promise<void>;
  onUpdateTabMeta: (patch: { table_number?: string; customer_name?: string | null }) => Promise<void>;
  onOpenCheckout: () => void;
}

const STATUS_META: Record<ItemStatus, { label: string; cls: string }> = {
  pending: { label: "Na fila", cls: "border-amber-500/40 bg-amber-500/15 text-amber-300" },
  preparing: { label: "Preparando", cls: "border-sky-500/40 bg-sky-500/15 text-sky-300" },
  ready: { label: "Pronto!", cls: "border-emerald-400/60 bg-emerald-500/20 text-emerald-300" },
  delivered: { label: "Entregue", cls: "border-white/15 bg-white/5 text-[#A7A08E]" },
  cancelled: { label: "Cancelado", cls: "border-red-500/30 bg-red-950/50 text-red-300 line-through" },
};

export function TabDetailView({
  tab,
  menu,
  onBack,
  onAddItems,
  onRepeatItem,
  onUpdateItemStatus,
  onRemoveItem,
  onUpdateTabMeta,
  onOpenCheckout,
}: TabDetailViewProps) {
  const activeItems = useMemo(() => getActiveItems(tab.items), [tab.items]);
  const [innerTab, setInnerTab] = useState<"menu" | "comanda">(activeItems.length === 0 ? "menu" : "comanda");
  const [selectedCategory, setSelectedCategory] = useState<MenuCategory | "Todos">("Espetos");
  const [search, setSearch] = useState("");
  const [drafts, setDrafts] = useState<CartDraftItem[]>([]);
  const [sending, setSending] = useState(false);

  // Quick note / flavor customization modal
  const [noteTarget, setNoteTarget] = useState<MenuItem | null>(null);
  const [noteQty, setNoteQty] = useState(1);
  const [noteText, setNoteText] = useState("");

  // Edit table number / customer modal
  const [editingMeta, setEditingMeta] = useState(false);
  const [editTableNum, setEditTableNum] = useState(tab.table_number);
  const [editCustomer, setEditCustomer] = useState(tab.customer_name || "");

  const subtotal = useMemo(() => calcTabSubtotal(tab.items), [tab.items]);
  const draftCount = useMemo(() => drafts.reduce((s, d) => s + d.quantity, 0), [drafts]);
  const draftTotal = useMemo(
    () => drafts.reduce((s, d) => s + d.menuItem.price * d.quantity, 0),
    [drafts]
  );

  const filteredMenu = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menu.filter((item) => {
      if (q) {
        return (
          item.name.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          (item.subcategory || "").toLowerCase().includes(q) ||
          (item.description || "").toLowerCase().includes(q)
        );
      }
      if (selectedCategory === "Todos") return true;
      return item.category === selectedCategory;
    });
  }, [menu, search, selectedCategory]);

  const quickAdd = (item: MenuItem) => {
    if (!item.available) return;
    // For Jantinha or Refri Lata, offer fast 1-tap flavor/espeto sheet or direct add
    setDrafts((prev) => {
      const idx = prev.findIndex((d) => d.menuItem.id === item.id && !d.notes);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + 1 };
        return copy;
      }
      return [...prev, { draftId: `${item.id}-${Date.now()}`, menuItem: item, quantity: 1, notes: "" }];
    });
  };

  const quickDecrement = (itemId: string) => {
    setDrafts((prev) => {
      const idx = prev.findLastIndex((d) => d.menuItem.id === itemId);
      if (idx < 0) return prev;
      const copy = [...prev];
      if (copy[idx].quantity <= 1) {
        copy.splice(idx, 1);
      } else {
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity - 1 };
      }
      return copy;
    });
  };

  const getDraftQty = (itemId: string) =>
    drafts.filter((d) => d.menuItem.id === itemId).reduce((s, d) => s + d.quantity, 0);

  const openNoteModal = (item: MenuItem) => {
    if (!item.available) return;
    setNoteTarget(item);
    setNoteQty(1);
    setNoteText("");
  };

  const confirmNoteAdd = () => {
    if (!noteTarget) return;
    const cleanNotes = noteText.trim();
    setDrafts((prev) => [
      ...prev,
      {
        draftId: `${noteTarget.id}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        menuItem: noteTarget,
        quantity: noteQty,
        notes: cleanNotes,
      },
    ]);
    setNoteTarget(null);
    setNoteText("");
  };

  const handleSendOrder = async () => {
    if (drafts.length === 0 || sending) return;
    setSending(true);
    const ok = await onAddItems(drafts);
    setSending(false);
    if (ok) {
      setDrafts([]);
      setInnerTab("comanda");
    }
  };

  const saveMeta = async () => {
    if (!editTableNum.trim()) return;
    await onUpdateTabMeta({
      table_number: editTableNum.trim(),
      customer_name: editCustomer.trim() || null,
    });
    setEditingMeta(false);
  };

  const readyCount = activeItems.filter((i) => i.status === "ready").length;

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[#071713]">
      {/* Sticky Top Header da Mesa */}
      <header className="sticky top-0 z-30 border-b border-[#D8A24A]/25 bg-[#0A221D]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-3 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-[#071713] text-[#F6EFE0] hover:border-[#D8A24A]/50 active:scale-95 cursor-pointer"
              aria-label="Voltar para mesas"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="truncate text-base font-extrabold text-[#F6EFE0]">
                  Mesa <span className="font-mono text-[#E7B866]">{tab.table_number}</span>
                </h1>
                <button
                  type="button"
                  onClick={() => {
                    setEditTableNum(tab.table_number);
                    setEditCustomer(tab.customer_name || "");
                    setEditingMeta(true);
                  }}
                  className="rounded p-1 text-[#9E9683] hover:bg-white/10 hover:text-[#E7B866] cursor-pointer"
                  title="Alterar número da mesa ou cliente"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="truncate text-[11px] text-[#B9B09A]">
                {tab.customer_name ? `${tab.customer_name} • ` : ""}
                Aberta há {formatElapsed(tab.opened_at)} por {tab.opened_by}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:block text-right mr-1">
              <div className="text-[10px] uppercase tracking-wider text-[#B9B09A]">Total parcial</div>
              <div className="font-mono text-base font-bold text-[#E7B866]">{formatBRL(subtotal)}</div>
            </div>
            <button
              type="button"
              onClick={onOpenCheckout}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#D8A24A] px-3.5 py-2.5 text-xs font-extrabold text-[#071713] transition hover:bg-[#E7B866] active:scale-[0.98] cursor-pointer"
            >
              <Receipt className="h-4 w-4" />
              <span>Fechar</span>
            </button>
          </div>
        </div>

        {/* Switcher rápido: Lançar no Cardápio vs Itens da Comanda */}
        <div className="mx-auto grid max-w-4xl grid-cols-2 gap-2 px-3 pb-2.5">
          <button
            type="button"
            onClick={() => setInnerTab("menu")}
            className={`flex items-center justify-center gap-2 rounded-lg border py-2 text-xs font-bold transition cursor-pointer ${
              innerTab === "menu"
                ? "border-[#D8A24A] bg-[#D8A24A]/20 text-[#F2C97D]"
                : "border-white/10 bg-[#071713] text-[#B9B09A]"
            }`}
          >
            <Plus className="h-4 w-4" />
            <span>Adicionar Itens</span>
            {draftCount > 0 && (
              <span className="rounded-full bg-[#D8A24A] px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-[#071713]">
                {draftCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setInnerTab("comanda")}
            className={`flex items-center justify-center gap-2 rounded-lg border py-2 text-xs font-bold transition cursor-pointer ${
              innerTab === "comanda"
                ? "border-[#D8A24A] bg-[#D8A24A]/20 text-[#F2C97D]"
                : "border-white/10 bg-[#071713] text-[#B9B09A]"
            }`}
          >
            <Receipt className="h-4 w-4" />
            <span>Comanda ({activeItems.reduce((s, i) => s + i.quantity, 0)})</span>
            <span className="font-mono text-[#E7B866]">{formatBRL(subtotal)}</span>
            {readyCount > 0 && (
              <span className="h-2 w-2 rounded-full bg-emerald-400" title="Itens prontos" />
            )}
          </button>
        </div>
      </header>

      {/* BODY */}
      <div className="mx-auto w-full max-w-4xl flex-1 px-3 pt-3 pb-32">
        {innerTab === "menu" ? (
          <div className="space-y-3">
            {/* Busca instantânea */}
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9E9683]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar espeto, porção, cerveja, dose..."
                className="w-full rounded-lg border border-white/15 bg-[#0C221D] py-2.5 pl-9 pr-9 text-sm text-[#F6EFE0] placeholder:text-[#7D7768] focus:border-[#D8A24A] focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#9E9683] hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Categorias horizontais */}
            {!search && (
              <div className="no-scrollbar -mx-3 flex gap-1.5 overflow-x-auto px-3 pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategory("Todos")}
                  className={`shrink-0 rounded-lg border px-3 py-2 text-xs font-bold transition cursor-pointer ${
                    selectedCategory === "Todos"
                      ? "border-[#D8A24A] bg-[#D8A24A] text-[#071713]"
                      : "border-white/10 bg-[#0C221D] text-[#C8BFA9]"
                  }`}
                >
                  Todos
                </button>
                {MENU_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`shrink-0 rounded-lg border px-3 py-2 text-xs font-bold transition cursor-pointer ${
                      selectedCategory === cat
                        ? "border-[#D8A24A] bg-[#D8A24A] text-[#071713]"
                        : "border-white/10 bg-[#0C221D] text-[#C8BFA9]"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}

            {/* Lista de Itens do Cardápio */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {filteredMenu.map((item) => {
                const qty = getDraftQty(item.id);
                return (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between gap-2 rounded-lg border p-3 transition ${
                      !item.available
                        ? "border-white/5 bg-[#091A16] opacity-50"
                        : qty > 0
                          ? "border-[#D8A24A]/65 bg-[#12312A]"
                          : "border-white/10 bg-[#0C221D] hover:border-white/20"
                    }`}
                  >
                    <button
                      type="button"
                      disabled={!item.available}
                      onClick={() => openNoteModal(item)}
                      className="min-w-0 flex-1 text-left cursor-pointer disabled:cursor-not-allowed"
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-bold text-[#F6EFE0]">{item.name}</span>
                        {item.subcategory && (
                          <span className="shrink-0 rounded bg-white/8 px-1.5 py-0.5 text-[10px] font-medium text-[#B9B09A]">
                            {item.subcategory}
                          </span>
                        )}
                      </div>
                      {item.description && (
                        <p className="mt-0.5 truncate text-[11px] text-[#A8A08E]">{item.description}</p>
                      )}
                      <div className="mt-1 flex items-center gap-2">
                        <span className="font-mono text-sm font-bold text-[#E7B866]">
                          {formatBRL(item.price)}
                        </span>
                        {!item.available ? (
                          <span className="rounded bg-red-950/80 px-1.5 py-0.5 text-[10px] font-bold text-red-300">
                            Esgotado
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] text-[#8E8878]">
                            <MessageSquarePlus className="h-3 w-3" /> Obs/Sabor
                          </span>
                        )}
                      </div>
                    </button>

                    {item.available && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        {qty > 0 && (
                          <>
                            <button
                              type="button"
                              onClick={() => quickDecrement(item.id)}
                              className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-[#071713] text-[#F6EFE0] active:scale-95 cursor-pointer"
                              aria-label="Remover 1"
                            >
                              <Minus className="h-4 w-4" />
                            </button>
                            <span className="w-6 text-center font-mono text-sm font-extrabold text-[#F2C97D]">
                              {qty}
                            </span>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => quickAdd(item)}
                          className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#D8A24A] text-[#071713] hover:bg-[#E7B866] active:scale-95 cursor-pointer"
                          aria-label={`Adicionar ${item.name}`}
                        >
                          <Plus className="h-5 w-5 stroke-[2.5]" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {filteredMenu.length === 0 && (
              <div className="rounded-xl border border-white/10 bg-[#0C221D] p-8 text-center text-sm text-[#B9B09A]">
                Nenhum item encontrado para &ldquo;{search}&rdquo;.
              </div>
            )}
          </div>
        ) : (
          /* ABA COMANDA: ITENS JÁ LANÇADOS */
          <div className="space-y-3">
            {activeItems.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#D8A24A]/35 bg-[#0C221D] p-8 text-center">
                <UtensilsCrossed className="mx-auto h-9 w-9 text-[#D8A24A]/65" />
                <h3 className="mt-3 text-base font-bold text-[#F6EFE0]">Comanda aberta sem itens</h3>
                <p className="mt-1 text-xs text-[#B9B09A]">
                  Toque abaixo para lançar espetos, porções ou bebidas nesta mesa.
                </p>
                <button
                  type="button"
                  onClick={() => setInnerTab("menu")}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#D8A24A] px-5 py-2.5 text-sm font-bold text-[#071713] hover:bg-[#E7B866] cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Abrir Cardápio</span>
                </button>
              </div>
            ) : (
              <>
                {activeItems.map((item) => {
                  const st = STATUS_META[item.status];
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-white/10 bg-[#0C221D] p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded bg-[#D8A24A]/20 px-1.5 py-0.5 font-mono text-xs font-extrabold text-[#F2C97D]">
                              {item.quantity}x
                            </span>
                            <span className="text-sm font-bold text-[#F6EFE0]">{item.item_name}</span>
                            <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${st.cls}`}>
                              {st.label}
                            </span>
                          </div>

                          {item.notes && (
                            <p className="mt-1.5 rounded-md border border-[#D8A24A]/25 bg-[#081915] px-2.5 py-1 text-xs text-[#E7B866]">
                              Obs: {item.notes}
                            </p>
                          )}

                          <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-[#9E9683]">
                            <span className="inline-flex items-center gap-1">
                              {item.station === "bar" ? (
                                <Wine className="h-3 w-3 text-[#D8A24A]" />
                              ) : (
                                <ChefHat className="h-3 w-3 text-[#D8A24A]" />
                              )}
                              {item.station === "bar"
                                ? "Bar"
                                : item.station === "churrasqueira"
                                  ? "Churrasqueira"
                                  : "Cozinha"}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" /> {formatTime(item.created_at)}
                            </span>
                            <span>por {item.added_by}</span>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="font-mono text-sm font-bold text-[#F6EFE0]">
                            {formatBRL(item.unit_price * item.quantity)}
                          </div>
                          {item.quantity > 1 && (
                            <div className="font-mono text-[10px] text-[#8E8878]">
                              {formatBRL(item.unit_price)} un.
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Ações rápidas do garçom no item */}
                      <div className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-white/8 pt-2.5">
                        {item.status !== "delivered" && (
                          <button
                            type="button"
                            onClick={() => onUpdateItemStatus(item.id, "delivered")}
                            className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-950/60 px-2.5 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-900/60 cursor-pointer"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Entregue</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onRepeatItem(item)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#D8A24A]/35 bg-[#D8A24A]/15 px-2.5 py-1.5 text-xs font-bold text-[#F2C97D] hover:bg-[#D8A24A]/25 cursor-pointer"
                        >
                          <Repeat className="h-3.5 w-3.5" />
                          <span>+1 Igual</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Cancelar ${item.quantity}x ${item.item_name} desta comanda?`)) {
                              onRemoveItem(item.id);
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-red-500/30 bg-red-950/40 px-2.5 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-950/75 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Cancelar</span>
                        </button>
                      </div>
                    </div>
                  );
                })}

                {/* Card resumo inferior da comanda */}
                <div className="rounded-xl border border-[#D8A24A]/35 bg-[#0E2923] p-4 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs uppercase tracking-wider text-[#B9B09A]">Subtotal da Mesa {tab.table_number}</div>
                    <div className="font-mono text-2xl font-extrabold text-[#E7B866]">{formatBRL(subtotal)}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setInnerTab("menu")}
                      className="rounded-lg border border-white/15 bg-[#071713] px-3.5 py-2.5 text-xs font-bold text-[#F6EFE0] hover:border-[#D8A24A]/40 cursor-pointer"
                    >
                      + Mais itens
                    </button>
                    <button
                      type="button"
                      onClick={onOpenCheckout}
                      className="rounded-lg bg-[#D8A24A] px-4 py-2.5 text-xs font-extrabold text-[#071713] hover:bg-[#E7B866] cursor-pointer"
                    >
                      Fechar Comanda
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* BARRA FLUTUANTE DE ENVIO DE PEDIDO (quando há itens selecionados no rascunho) */}
      {draftCount > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#D8A24A]/45 bg-[#0A221D]/98 px-3 pt-3 pb-safe shadow-[0_-10px_30px_rgba(0,0,0,0.6)]">
          <div className="mx-auto max-w-4xl space-y-2">
            {/* Resumo compacto dos itens no rascunho */}
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
              {drafts.map((d) => (
                <span
                  key={d.draftId}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#D8A24A]/35 bg-[#071713] px-2 py-1 text-[11px] text-[#F6EFE0]"
                >
                  <strong className="font-mono text-[#E7B866]">{d.quantity}x</strong>
                  <span>{d.menuItem.name}</span>
                  {d.notes && <span className="text-[#B9B09A]">({d.notes})</span>}
                  <button
                    type="button"
                    onClick={() => setDrafts((prev) => prev.filter((x) => x.draftId !== d.draftId))}
                    className="ml-0.5 text-[#8E8878] hover:text-red-300 cursor-pointer"
                    aria-label="Remover"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDrafts([])}
                className="rounded-lg border border-white/15 bg-[#071713] px-3 py-3.5 text-xs font-bold text-[#C8BFA9] hover:text-white cursor-pointer"
              >
                Limpar
              </button>
              <button
                type="button"
                disabled={sending}
                onClick={handleSendOrder}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#D8A24A] py-3.5 px-4 text-sm font-extrabold text-[#071713] transition hover:bg-[#E7B866] active:scale-[0.99] disabled:opacity-60 cursor-pointer"
              >
                <Send className="h-4 w-4 stroke-[2.5]" />
                <span>
                  {sending
                    ? "Enviando pedido..."
                    : `Enviar ${draftCount} ${draftCount === 1 ? "item" : "itens"} • ${formatBRL(draftTotal)}`}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE OBSERVAÇÃO / SABOR / PONTO DO ITEM */}
      {noteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4"
          onClick={() => setNoteTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-t-2xl sm:rounded-xl border border-[#D8A24A]/40 bg-[#0D241F] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-[#F6EFE0]">{noteTarget.name}</h3>
                <p className="font-mono text-sm font-bold text-[#E7B866]">{formatBRL(noteTarget.price)}</p>
              </div>
              <button
                type="button"
                onClick={() => setNoteTarget(null)}
                className="rounded-lg p-1 text-[#C8BFA9] hover:bg-white/10 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#B9B09A] mb-2">
                Toque rápido (sabor / ponto / obs)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(QUICK_NOTES_BY_CATEGORY[noteTarget.category] || []).map((chip) => {
                  const active = noteText.includes(chip);
                  return (
                    <button
                      key={chip}
                      type="button"
                      onClick={() =>
                        setNoteText((prev) =>
                          prev.includes(chip)
                            ? prev
                                .split(", ")
                                .filter((p) => p !== chip)
                                .join(", ")
                            : prev
                              ? `${prev}, ${chip}`
                              : chip
                        )
                      }
                      className={`rounded-md border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                        active
                          ? "border-[#D8A24A] bg-[#D8A24A]/25 text-[#F2C97D]"
                          : "border-white/10 bg-[#071713] text-[#C8BFA9]"
                      }`}
                    >
                      {chip}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-3">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#B9B09A]">
                Observação personalizada
              </label>
              <input
                type="text"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Ex.: Sem cebola, dividir em 2 pratos..."
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#071713] px-3 py-2.5 text-sm text-[#F6EFE0] placeholder:text-[#6E6A5E] focus:border-[#D8A24A] focus:outline-none"
              />
            </div>

            <div className="mt-4 flex items-center gap-3">
              <div className="flex items-center gap-2 rounded-lg border border-white/15 bg-[#071713] p-1">
                <button
                  type="button"
                  onClick={() => setNoteQty((q) => Math.max(1, q - 1))}
                  className="flex h-9 w-9 items-center justify-center rounded-md text-[#F6EFE0] hover:bg-white/10 cursor-pointer"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-7 text-center font-mono text-base font-bold text-[#F2C97D]">{noteQty}</span>
                <button
                  type="button"
                  onClick={() => setNoteQty((q) => q + 1)}
                  className="flex h-9 w-9 items-center justify-center rounded-md text-[#F6EFE0] hover:bg-white/10 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={confirmNoteAdd}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#D8A24A] py-3 text-sm font-extrabold text-[#071713] hover:bg-[#E7B866] cursor-pointer"
              >
                <Check className="h-4 w-4 stroke-[2.5]" />
                <span>Adicionar • {formatBRL(noteTarget.price * noteQty)}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL EDITAR NÚMERO DA MESA / CLIENTE */}
      {editingMeta && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setEditingMeta(false)}
        >
          <div
            className="w-full max-w-sm rounded-xl border border-[#D8A24A]/35 bg-[#0D241F] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-[#F6EFE0]">Editar Mesa / Cliente</h3>
            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#B9B09A]">
                  Número da Mesa
                </label>
                <input
                  type="text"
                  value={editTableNum}
                  onChange={(e) => setEditTableNum(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#071713] px-3 py-2.5 font-mono text-base font-bold text-[#F6EFE0] focus:border-[#D8A24A] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#B9B09A]">
                  Nome do Cliente (opcional)
                </label>
                <input
                  type="text"
                  value={editCustomer}
                  onChange={(e) => setEditCustomer(e.target.value)}
                  placeholder="Ex.: Mesa do João"
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#071713] px-3 py-2.5 text-sm text-[#F6EFE0] focus:border-[#D8A24A] focus:outline-none"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingMeta(false)}
                  className="flex-1 rounded-lg border border-white/15 bg-[#071713] py-2.5 text-xs font-bold text-[#C8BFA9] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={saveMeta}
                  className="flex-1 rounded-lg bg-[#D8A24A] py-2.5 text-xs font-extrabold text-[#071713] cursor-pointer"
                >
                  Salvar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
