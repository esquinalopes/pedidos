"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { INITIAL_MENU } from "@/data/menu";
import { calcTabSubtotal, calcTabTotals } from "@/lib/format";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { CartDraftItem, ItemStatus, MenuItem, PaymentMethod, Tab, TabItem } from "@/types/pos";

const LOCAL_TABS_KEY = "esquina_lopes_tabs_v1";
const LOCAL_MENU_KEY = "esquina_lopes_menu_v1";
const CHANNEL_NAME = "esquina-lopes-pos-sync";

function makeId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function loadLocalTabs(): Tab[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_TABS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Tab[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadLocalMenu(): MenuItem[] {
  if (typeof window === "undefined") return INITIAL_MENU;
  try {
    const raw = window.localStorage.getItem(LOCAL_MENU_KEY);
    if (!raw) return INITIAL_MENU;
    const parsed = JSON.parse(raw) as MenuItem[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_MENU;
  } catch {
    return INITIAL_MENU;
  }
}

export function usePosStore() {
  const [tabs, setTabs] = useState<Tab[]>([]);
  const [menu, setMenu] = useState<MenuItem[]>(INITIAL_MENU);
  const [loading, setLoading] = useState(true);
  const [syncState, setSyncState] = useState<"realtime" | "connecting" | "local" | "error">(
    isSupabaseConfigured ? "connecting" : "local"
  );
  const [lastSyncAt, setLastSyncAt] = useState<Date | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const bcRef = useRef<BroadcastChannel | null>(null);

  const persistLocal = useCallback((nextTabs: Tab[], nextMenu?: MenuItem[]) => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(LOCAL_TABS_KEY, JSON.stringify(nextTabs));
    if (nextMenu) {
      window.localStorage.setItem(LOCAL_MENU_KEY, JSON.stringify(nextMenu));
    }
    bcRef.current?.postMessage({ type: "sync", ts: Date.now() });
  }, []);

  const fetchFromSupabase = useCallback(async () => {
    const sb = getSupabaseClient();
    if (!sb) {
      setTabs(loadLocalTabs());
      setMenu(loadLocalMenu());
      setSyncState("local");
      setLoading(false);
      setLastSyncAt(new Date());
      return;
    }

    try {
      const [menuRes, tabsRes, itemsRes] = await Promise.all([
        sb.from("menu_items").select("*").order("sort_order", { ascending: true }),
        sb.from("tabs").select("*").order("opened_at", { ascending: false }).limit(120),
        sb.from("tab_items").select("*").order("created_at", { ascending: true }).limit(1200),
      ]);

      if (menuRes.error || tabsRes.error || itemsRes.error) {
        const msg =
          menuRes.error?.message || tabsRes.error?.message || itemsRes.error?.message || "Erro ao consultar banco.";
        throw new Error(msg);
      }

      const menuRows: MenuItem[] =
        menuRes.data && menuRes.data.length > 0
          ? menuRes.data.map((m) => ({
              ...m,
              price: Number(m.price),
              sort_order: Number(m.sort_order ?? 0),
            }))
          : INITIAL_MENU;

      const itemsByTab = new Map<string, TabItem[]>();
      for (const rawItem of itemsRes.data || []) {
        const item: TabItem = {
          ...rawItem,
          unit_price: Number(rawItem.unit_price),
          quantity: Number(rawItem.quantity),
        };
        const arr = itemsByTab.get(item.tab_id) || [];
        arr.push(item);
        itemsByTab.set(item.tab_id, arr);
      }

      const hydratedTabs: Tab[] = (tabsRes.data || []).map((t) => {
        const items = itemsByTab.get(t.id) || [];
        const subtotal = calcTabSubtotal(items);
        const totals = calcTabTotals(items, Boolean(t.service_fee_enabled), Number(t.discount || 0));
        return {
          ...t,
          discount: Number(t.discount || 0),
          split_count: Number(t.split_count || 1),
          subtotal: t.status === "closed" ? Number(t.subtotal || subtotal) : totals.subtotal,
          total: t.status === "closed" ? Number(t.total || totals.total) : totals.total,
          items,
        };
      });

      setMenu(menuRows);
      setTabs(hydratedTabs);
      setErrorMessage(null);
      setSyncState("realtime");
      setLastSyncAt(new Date());
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Falha na conexão com o Supabase";
      setErrorMessage(msg);
      setSyncState("error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFromSupabase();

    if (!isSupabaseConfigured) {
      // Sync seamlessly across browser tabs in local demo mode
      if (typeof window !== "undefined" && "BroadcastChannel" in window) {
        const bc = new BroadcastChannel(CHANNEL_NAME);
        bcRef.current = bc;
        bc.onmessage = () => {
          setTabs(loadLocalTabs());
          setMenu(loadLocalMenu());
          setLastSyncAt(new Date());
        };
        return () => bc.close();
      }
      return;
    }

    const sb = getSupabaseClient();
    if (!sb) return;

    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    const scheduleRefresh = () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        fetchFromSupabase();
      }, 180);
    };

    const channel = sb
      .channel("esquina-lopes-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "tabs" }, scheduleRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "tab_items" }, scheduleRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "menu_items" }, scheduleRefresh)
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          setSyncState("realtime");
        }
      });

    // Safety lightweight poll every 25s in case mobile OS suspends WebSocket on screen lock
    const fallbackPoll = setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchFromSupabase();
      }
    }, 25000);

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        fetchFromSupabase();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      clearInterval(fallbackPoll);
      document.removeEventListener("visibilitychange", onVisibility);
      sb.removeChannel(channel);
    };
  }, [fetchFromSupabase]);

  const openTab = useCallback(
    async (tableNumber: string, customerName: string, openedBy: string): Promise<Tab | null> => {
      const cleanTable = tableNumber.trim();
      if (!cleanTable) return null;

      // If table is already open, return existing open tab so two waiters never duplicate the same table
      const existing = tabs.find(
        (t) => t.status === "open" && t.table_number.toLowerCase() === cleanTable.toLowerCase()
      );
      if (existing) return existing;

      const sb = getSupabaseClient();
      if (!sb) {
        const created: Tab = {
          id: makeId(),
          table_number: cleanTable,
          customer_name: customerName.trim() || null,
          opened_by: openedBy,
          status: "open",
          service_fee_enabled: false,
          discount: 0,
          payment_method: null,
          split_count: 1,
          subtotal: 0,
          total: 0,
          opened_at: new Date().toISOString(),
          closed_at: null,
          closed_by: null,
          items: [],
        };
        const next = [created, ...tabs];
        setTabs(next);
        persistLocal(next);
        return created;
      }

      const { data, error } = await sb
        .from("tabs")
        .insert({
          table_number: cleanTable,
          customer_name: customerName.trim() || null,
          opened_by: openedBy,
          status: "open",
        })
        .select("*")
        .single();

      if (error || !data) {
        setErrorMessage(error?.message || "Erro ao abrir comanda.");
        return null;
      }

      const created: Tab = {
        ...data,
        discount: Number(data.discount || 0),
        split_count: Number(data.split_count || 1),
        subtotal: 0,
        total: 0,
        items: [],
      };
      setTabs((prev) => [created, ...prev.filter((t) => t.id !== created.id)]);
      return created;
    },
    [tabs, persistLocal]
  );

  const addItemsToTab = useCallback(
    async (tabId: string, drafts: CartDraftItem[], addedBy: string): Promise<boolean> => {
      if (drafts.length === 0) return false;
      const sb = getSupabaseClient();

      if (!sb) {
        const now = new Date().toISOString();
        const newItems: TabItem[] = drafts.map((d) => ({
          id: makeId(),
          tab_id: tabId,
          menu_item_id: d.menuItem.id,
          item_name: d.menuItem.name,
          category: d.menuItem.category,
          station: d.menuItem.station,
          unit_price: d.menuItem.price,
          quantity: d.quantity,
          notes: d.notes.trim() || null,
          added_by: addedBy,
          status: "pending",
          created_at: now,
          updated_at: now,
        }));
        const next = tabs.map((t) => {
          if (t.id !== tabId) return t;
          const items = [...t.items, ...newItems];
          const totals = calcTabTotals(items, t.service_fee_enabled, t.discount);
          return { ...t, items, subtotal: totals.subtotal, total: totals.total };
        });
        setTabs(next);
        persistLocal(next);
        return true;
      }

      const rows = drafts.map((d) => ({
        tab_id: tabId,
        menu_item_id: d.menuItem.id,
        item_name: d.menuItem.name,
        category: d.menuItem.category,
        station: d.menuItem.station,
        unit_price: d.menuItem.price,
        quantity: d.quantity,
        notes: d.notes.trim() || null,
        added_by: addedBy,
        status: "pending",
      }));

      const { error } = await sb.from("tab_items").insert(rows);
      if (error) {
        setErrorMessage(error.message);
        return false;
      }
      await fetchFromSupabase();
      return true;
    },
    [tabs, persistLocal, fetchFromSupabase]
  );

  const repeatItem = useCallback(
    async (tabId: string, sourceItem: TabItem, addedBy: string): Promise<boolean> => {
      const sb = getSupabaseClient();
      if (!sb) {
        const now = new Date().toISOString();
        const clone: TabItem = {
          ...sourceItem,
          id: makeId(),
          quantity: 1,
          added_by: addedBy,
          status: "pending",
          created_at: now,
          updated_at: now,
        };
        const next = tabs.map((t) => {
          if (t.id !== tabId) return t;
          const items = [...t.items, clone];
          const totals = calcTabTotals(items, t.service_fee_enabled, t.discount);
          return { ...t, items, subtotal: totals.subtotal, total: totals.total };
        });
        setTabs(next);
        persistLocal(next);
        return true;
      }

      const { error } = await sb.from("tab_items").insert({
        tab_id: tabId,
        menu_item_id: sourceItem.menu_item_id,
        item_name: sourceItem.item_name,
        category: sourceItem.category,
        station: sourceItem.station,
        unit_price: sourceItem.unit_price,
        quantity: 1,
        notes: sourceItem.notes || null,
        added_by: addedBy,
        status: "pending",
      });

      if (error) {
        setErrorMessage(error.message);
        return false;
      }
      await fetchFromSupabase();
      return true;
    },
    [tabs, persistLocal, fetchFromSupabase]
  );

  const updateItemStatus = useCallback(
    async (itemId: string, status: ItemStatus): Promise<void> => {
      const sb = getSupabaseClient();
      const now = new Date().toISOString();

      // Optimistic local state update
      setTabs((prev) => {
        const next = prev.map((t) => {
          if (!t.items.some((i) => i.id === itemId)) return t;
          const items = t.items.map((i) => (i.id === itemId ? { ...i, status, updated_at: now } : i));
          const totals = calcTabTotals(items, t.service_fee_enabled, t.discount);
          return { ...t, items, subtotal: totals.subtotal, total: totals.total };
        });
        if (!sb) persistLocal(next);
        return next;
      });

      if (sb) {
        const { error } = await sb
          .from("tab_items")
          .update({ status, updated_at: now })
          .eq("id", itemId);
        if (error) setErrorMessage(error.message);
      }
    },
    [persistLocal]
  );

  const removeItem = useCallback(
    async (itemId: string): Promise<void> => {
      await updateItemStatus(itemId, "cancelled");
    },
    [updateItemStatus]
  );

  const updateTabMeta = useCallback(
    async (tabId: string, patch: { table_number?: string; customer_name?: string | null }): Promise<void> => {
      const sb = getSupabaseClient();
      setTabs((prev) => {
        const next = prev.map((t) => (t.id === tabId ? { ...t, ...patch } : t));
        if (!sb) persistLocal(next);
        return next;
      });

      if (sb) {
        const { error } = await sb.from("tabs").update(patch).eq("id", tabId);
        if (error) setErrorMessage(error.message);
      }
    },
    [persistLocal]
  );

  const closeTab = useCallback(
    async (
      tabId: string,
      opts: {
        paymentMethod: PaymentMethod;
        serviceFeeEnabled: boolean;
        discount: number;
        splitCount: number;
        closedBy: string;
      }
    ): Promise<boolean> => {
      const target = tabs.find((t) => t.id === tabId);
      if (!target) return false;
      const totals = calcTabTotals(target.items, opts.serviceFeeEnabled, opts.discount);
      const closedAt = new Date().toISOString();

      const sb = getSupabaseClient();
      if (!sb) {
        const next = tabs.map((t) =>
          t.id === tabId
            ? {
                ...t,
                status: "closed" as const,
                payment_method: opts.paymentMethod,
                service_fee_enabled: opts.serviceFeeEnabled,
                discount: totals.discount,
                split_count: Math.max(1, opts.splitCount),
                subtotal: totals.subtotal,
                total: totals.total,
                closed_at: closedAt,
                closed_by: opts.closedBy,
              }
            : t
        );
        setTabs(next);
        persistLocal(next);
        return true;
      }

      const { error } = await sb
        .from("tabs")
        .update({
          status: "closed",
          payment_method: opts.paymentMethod,
          service_fee_enabled: opts.serviceFeeEnabled,
          discount: totals.discount,
          split_count: Math.max(1, opts.splitCount),
          subtotal: totals.subtotal,
          total: totals.total,
          closed_at: closedAt,
          closed_by: opts.closedBy,
        })
        .eq("id", tabId);

      if (error) {
        setErrorMessage(error.message);
        return false;
      }
      await fetchFromSupabase();
      return true;
    },
    [tabs, persistLocal, fetchFromSupabase]
  );

  const reopenTab = useCallback(
    async (tabId: string): Promise<void> => {
      const sb = getSupabaseClient();
      setTabs((prev) => {
        const next = prev.map((t) =>
          t.id === tabId ? { ...t, status: "open" as const, closed_at: null } : t
        );
        if (!sb) persistLocal(next);
        return next;
      });
      if (sb) {
        const { error } = await sb
          .from("tabs")
          .update({ status: "open", closed_at: null })
          .eq("id", tabId);
        if (error) setErrorMessage(error.message);
      }
    },
    [persistLocal]
  );

  const toggleMenuAvailability = useCallback(
    async (menuItemId: string): Promise<void> => {
      const target = menu.find((m) => m.id === menuItemId);
      if (!target) return;
      const nextAvail = !target.available;
      const sb = getSupabaseClient();

      setMenu((prev) => {
        const next = prev.map((m) => (m.id === menuItemId ? { ...m, available: nextAvail } : m));
        if (!sb) persistLocal(tabs, next);
        return next;
      });

      if (sb) {
        const { error } = await sb
          .from("menu_items")
          .update({ available: nextAvail, updated_at: new Date().toISOString() })
          .eq("id", menuItemId);
        if (error) setErrorMessage(error.message);
      }
    },
    [menu, tabs, persistLocal]
  );

  const updateMenuPrice = useCallback(
    async (menuItemId: string, nextPrice: number): Promise<void> => {
      if (isNaN(nextPrice) || nextPrice < 0) return;
      const sb = getSupabaseClient();

      setMenu((prev) => {
        const next = prev.map((m) => (m.id === menuItemId ? { ...m, price: nextPrice } : m));
        if (!sb) persistLocal(tabs, next);
        return next;
      });

      if (sb) {
        const { error } = await sb
          .from("menu_items")
          .update({ price: nextPrice, updated_at: new Date().toISOString() })
          .eq("id", menuItemId);
        if (error) setErrorMessage(error.message);
      }
    },
    [tabs, persistLocal]
  );

  const openTabs = useMemo(() => tabs.filter((t) => t.status === "open"), [tabs]);
  const closedTabs = useMemo(() => tabs.filter((t) => t.status === "closed"), [tabs]);

  return {
    tabs,
    openTabs,
    closedTabs,
    menu,
    loading,
    syncState,
    lastSyncAt,
    errorMessage,
    clearError: () => setErrorMessage(null),
    refresh: fetchFromSupabase,
    openTab,
    addItemsToTab,
    repeatItem,
    updateItemStatus,
    removeItem,
    updateTabMeta,
    closeTab,
    reopenTab,
    toggleMenuAvailability,
    updateMenuPrice,
  };
}
