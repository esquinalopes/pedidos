-- ============================================================================
-- ESQUINA LOPES PETISCARIA — Schema Supabase + Realtime + Cardápio Completo
-- Execute este script inteiro uma única vez no SQL Editor do Supabase.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. CARDÁPIO (menu_items)
CREATE TABLE IF NOT EXISTS public.menu_items (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  subcategory TEXT,
  description TEXT,
  price NUMERIC(10, 2) NOT NULL,
  station TEXT NOT NULL DEFAULT 'cozinha' CHECK (station IN ('churrasqueira', 'cozinha', 'bar')),
  available BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. COMANDAS / MESAS (tabs)
CREATE TABLE IF NOT EXISTS public.tabs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_number TEXT NOT NULL,
  customer_name TEXT,
  opened_by TEXT NOT NULL DEFAULT 'Garçom',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed', 'cancelled')),
  service_fee_enabled BOOLEAN NOT NULL DEFAULT false,
  discount NUMERIC(10, 2) NOT NULL DEFAULT 0,
  payment_method TEXT,
  split_count INTEGER NOT NULL DEFAULT 1,
  subtotal NUMERIC(10, 2) NOT NULL DEFAULT 0,
  total NUMERIC(10, 2) NOT NULL DEFAULT 0,
  opened_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  closed_at TIMESTAMPTZ,
  closed_by TEXT
);

-- 3. ITENS DA COMANDA (tab_items)
CREATE TABLE IF NOT EXISTS public.tab_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tab_id UUID NOT NULL REFERENCES public.tabs(id) ON DELETE CASCADE,
  menu_item_id TEXT,
  item_name TEXT NOT NULL,
  category TEXT NOT NULL,
  station TEXT NOT NULL DEFAULT 'cozinha' CHECK (station IN ('churrasqueira', 'cozinha', 'bar')),
  unit_price NUMERIC(10, 2) NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  notes TEXT,
  added_by TEXT NOT NULL DEFAULT 'Garçom',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'preparing', 'ready', 'delivered', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_tabs_status ON public.tabs(status, opened_at DESC);
CREATE INDEX IF NOT EXISTS idx_tab_items_tab_id ON public.tab_items(tab_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_tab_items_status ON public.tab_items(status, created_at ASC);

-- Habilitar RLS e políticas de operação para a equipe autenticada no app
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tabs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tab_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "allow_all_menu_items" ON public.menu_items;
CREATE POLICY "allow_all_menu_items" ON public.menu_items FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "allow_all_tabs" ON public.tabs;
CREATE POLICY "allow_all_tabs" ON public.tabs FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "allow_all_tab_items" ON public.tab_items;
CREATE POLICY "allow_all_tab_items" ON public.tab_items FOR ALL USING (true) WITH CHECK (true);

-- Ativar Realtime para sincronização instantânea entre garçons, cozinha e caixa
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'tabs'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.tabs;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'tab_items'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.tab_items;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'menu_items'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.menu_items;
  END IF;
END $$;

-- Garantir replica identity full para eventos UPDATE/DELETE no Realtime
ALTER TABLE public.tabs REPLICA IDENTITY FULL;
ALTER TABLE public.tab_items REPLICA IDENTITY FULL;
ALTER TABLE public.menu_items REPLICA IDENTITY FULL;

-- ============================================================================
-- SEED: CARDÁPIO OFICIAL ESQUINA LOPES PETISCARIA (50 ITENS)
-- ============================================================================
INSERT INTO public.menu_items (id, name, category, subcategory, description, price, station, available, sort_order)
VALUES
  -- ESPETOS
  ('esp-boi', 'Boi', 'Espetos', NULL, NULL, 8.00, 'churrasqueira', true, 1),
  ('esp-boi-bacon', 'Boi c/ Bacon', 'Espetos', NULL, NULL, 9.00, 'churrasqueira', true, 2),
  ('esp-boi-queijo', 'Boi c/ Queijo', 'Espetos', NULL, NULL, 9.00, 'churrasqueira', true, 3),
  ('esp-coracao', 'Coração de Frango', 'Espetos', NULL, NULL, 7.00, 'churrasqueira', true, 4),
  ('esp-file-frango', 'Filé de Frango', 'Espetos', NULL, NULL, 7.00, 'churrasqueira', true, 5),
  ('esp-frango-bacon', 'Frango c/ Bacon', 'Espetos', NULL, NULL, 8.00, 'churrasqueira', true, 6),
  ('esp-ling-frango', 'Linguiça de Frango', 'Espetos', NULL, NULL, 6.00, 'churrasqueira', true, 7),
  ('esp-ling-toscana', 'Linguiça Toscana', 'Espetos', NULL, NULL, 6.00, 'churrasqueira', true, 8),
  ('esp-pao-alho', 'Pão de Alho', 'Espetos', NULL, NULL, 4.00, 'churrasqueira', true, 9),
  ('esp-porco', 'Porco', 'Espetos', NULL, NULL, 7.00, 'churrasqueira', true, 10),
  ('esp-queijo-coalho', 'Queijo Coalho', 'Espetos', NULL, NULL, 7.00, 'churrasqueira', true, 11),
  ('esp-romeu-julieta', 'Romeu e Julieta', 'Espetos', NULL, 'Queijo, goiabada e bacon', 9.00, 'churrasqueira', true, 12),

  -- PORÇÕES / PETISCOS
  ('por-asinha', 'Asinha de Frango', 'Porções / Petiscos', NULL, NULL, 12.00, 'cozinha', true, 20),
  ('por-batata', 'Batata Frita', 'Porções / Petiscos', NULL, NULL, 12.00, 'cozinha', true, 21),
  ('por-calabresa', 'Calabresa Acebolada', 'Porções / Petiscos', NULL, NULL, 14.00, 'cozinha', true, 22),
  ('por-carne-sol', 'Carne de Sol c/ Macaxeira', 'Porções / Petiscos', NULL, NULL, 26.00, 'cozinha', true, 23),
  ('por-ovo-codorna', 'Ovo de Codorna', 'Porções / Petiscos', NULL, NULL, 6.00, 'cozinha', true, 24),
  ('por-torresmo', 'Torresmo', 'Porções / Petiscos', NULL, NULL, 10.00, 'cozinha', true, 25),

  -- ACOMPANHAMENTOS
  ('aco-arroz', 'Arroz Branco', 'Acompanhamentos', NULL, NULL, 7.00, 'cozinha', true, 30),
  ('aco-baiao-cremoso', 'Baião Cremoso', 'Acompanhamentos', NULL, NULL, 12.00, 'cozinha', true, 31),
  ('aco-baiao-enxuto', 'Baião Enxuto', 'Acompanhamentos', NULL, NULL, 10.00, 'cozinha', true, 32),

  -- JANTINHA
  ('jan-arroz', 'Jantinha com Arroz Branco', 'Jantinha', NULL, 'Espeto + farofa + vinagrete', 13.00, 'churrasqueira', true, 40),
  ('jan-baiao-cremoso', 'Jantinha com Baião Cremoso', 'Jantinha', NULL, 'Espeto + farofa + vinagrete', 15.00, 'churrasqueira', true, 41),
  ('jan-baiao-enxuto', 'Jantinha com Baião Enxuto', 'Jantinha', NULL, 'Espeto + farofa + vinagrete', 14.00, 'churrasqueira', true, 42),

  -- CERVEJAS
  ('cer-antarctica', 'Antarctica Original', 'Cervejas', NULL, NULL, 5.50, 'bar', true, 50),
  ('cer-bohemia', 'Bohemia 300ml', 'Cervejas', NULL, NULL, 4.50, 'bar', true, 51),
  ('cer-budweiser', 'Budweiser Long Neck', 'Cervejas', NULL, NULL, 9.00, 'bar', true, 52),
  ('cer-devassa', 'Devassa 300ml', 'Cervejas', NULL, NULL, 4.50, 'bar', true, 53),
  ('cer-eisenbahn', 'Eisenbahn de Trigo', 'Cervejas', NULL, NULL, 11.00, 'bar', true, 54),
  ('cer-heineken-600', 'Heineken 600ml', 'Cervejas', NULL, NULL, 16.00, 'bar', true, 55),
  ('cer-heineken-ln', 'Heineken Long Neck', 'Cervejas', NULL, NULL, 10.00, 'bar', true, 56),
  ('cer-skol', 'Skol 300ml', 'Cervejas', NULL, NULL, 4.50, 'bar', true, 57),
  ('cer-spaten', 'Spaten Long Neck', 'Cervejas', NULL, NULL, 9.00, 'bar', true, 58),

  -- SEM ÁLCOOL
  ('sem-cajuina', 'Cajuína 1 Litro', 'Sem Álcool', 'Refrigerantes', NULL, 10.00, 'bar', true, 60),
  ('sem-coca-1l', 'Coca-Cola 1 Litro', 'Sem Álcool', 'Refrigerantes', NULL, 10.00, 'bar', true, 61),
  ('sem-refri-lata', 'Refrigerante Lata', 'Sem Álcool', 'Refrigerantes', 'Coca, Sprite ou Fanta', 5.00, 'bar', true, 62),
  ('sem-agua-gas', 'Água com Gás', 'Sem Álcool', 'Águas', NULL, 5.00, 'bar', true, 63),
  ('sem-agua-sem', 'Água sem Gás', 'Sem Álcool', 'Águas', NULL, 3.00, 'bar', true, 64),
  ('sem-redbull', 'Red Bull', 'Sem Álcool', 'Energético', NULL, 12.00, 'bar', true, 65),

  -- DOSES & VINHO
  ('dos-black-white', 'Black & White', 'Doses & Vinho', 'Whisky', NULL, 8.00, 'bar', true, 70),
  ('dos-old-parr', 'Old Parr', 'Doses & Vinho', 'Whisky', NULL, 15.00, 'bar', true, 71),
  ('dos-red-label', 'Red Label', 'Doses & Vinho', 'Whisky', NULL, 10.00, 'bar', true, 72),
  ('dos-dreher', 'Conhaque Dreher', 'Doses & Vinho', 'Conhaque', NULL, 4.00, 'bar', true, 73),
  ('dos-sao-joao', 'São João da Barra', 'Doses & Vinho', 'Conhaque', NULL, 4.00, 'bar', true, 74),
  ('dos-campari', 'Campari', 'Doses & Vinho', 'Vodka e Aperitivo', NULL, 7.50, 'bar', true, 75),
  ('dos-orloff', 'Vodka Orloff', 'Doses & Vinho', 'Vodka e Aperitivo', NULL, 5.50, 'bar', true, 76),
  ('dos-ypioca-150', 'Ypióca 150', 'Doses & Vinho', 'Cachaça', NULL, 8.00, 'bar', true, 77),
  ('dos-ypioca-ouro', 'Ypióca Ouro', 'Doses & Vinho', 'Cachaça', NULL, 3.00, 'bar', true, 78),
  ('dos-ypioca-prata', 'Ypióca Prata', 'Doses & Vinho', 'Cachaça', NULL, 3.00, 'bar', true, 79),
  ('dos-vinho', 'Vinho Quinta do Morgado', 'Doses & Vinho', 'Vinho', NULL, 25.00, 'bar', true, 80)
ON CONFLICT (id) DO NOTHING;
