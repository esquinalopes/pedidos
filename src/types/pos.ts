export type Station = "churrasqueira" | "cozinha" | "bar";

export type MenuCategory =
  | "Espetos"
  | "Porções / Petiscos"
  | "Acompanhamentos"
  | "Jantinha"
  | "Cervejas"
  | "Sem Álcool"
  | "Doses & Vinho";

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  subcategory?: string | null;
  description?: string | null;
  price: number;
  station: Station;
  available: boolean;
  sort_order: number;
}

export type TabStatus = "open" | "closed" | "cancelled";
export type ItemStatus = "pending" | "preparing" | "ready" | "delivered" | "cancelled";
export type PaymentMethod = "Pix" | "Cartão Crédito" | "Cartão Débito" | "Dinheiro";

export interface TabItem {
  id: string;
  tab_id: string;
  menu_item_id: string | null;
  item_name: string;
  category: string;
  station: Station;
  unit_price: number;
  quantity: number;
  notes?: string | null;
  added_by: string;
  status: ItemStatus;
  created_at: string;
  updated_at?: string;
}

export interface Tab {
  id: string;
  table_number: string;
  customer_name?: string | null;
  opened_by: string;
  status: TabStatus;
  service_fee_enabled: boolean;
  discount: number;
  payment_method?: PaymentMethod | string | null;
  split_count: number;
  subtotal: number;
  total: number;
  opened_at: string;
  closed_at?: string | null;
  closed_by?: string | null;
  items: TabItem[];
}

export interface CartDraftItem {
  draftId: string;
  menuItem: MenuItem;
  quantity: number;
  notes: string;
}

export interface SessionUser {
  username: string;
  waiterName: string;
  loggedAt: string;
}
