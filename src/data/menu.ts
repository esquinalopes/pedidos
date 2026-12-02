import { MenuCategory, MenuItem } from "@/types/pos";

export const MENU_CATEGORIES: MenuCategory[] = [
  "Espetos",
  "Porções / Petiscos",
  "Acompanhamentos",
  "Jantinha",
  "Cervejas",
  "Sem Álcool",
  "Doses & Vinho",
];

export const INITIAL_MENU: MenuItem[] = [
  // ESPETOS
  { id: "esp-boi", name: "Boi", category: "Espetos", price: 8.0, station: "churrasqueira", available: true, sort_order: 1 },
  { id: "esp-boi-bacon", name: "Boi c/ Bacon", category: "Espetos", price: 9.0, station: "churrasqueira", available: true, sort_order: 2 },
  { id: "esp-boi-queijo", name: "Boi c/ Queijo", category: "Espetos", price: 9.0, station: "churrasqueira", available: true, sort_order: 3 },
  { id: "esp-coracao", name: "Coração de Frango", category: "Espetos", price: 7.0, station: "churrasqueira", available: true, sort_order: 4 },
  { id: "esp-file-frango", name: "Filé de Frango", category: "Espetos", price: 7.0, station: "churrasqueira", available: true, sort_order: 5 },
  { id: "esp-frango-bacon", name: "Frango c/ Bacon", category: "Espetos", price: 8.0, station: "churrasqueira", available: true, sort_order: 6 },
  { id: "esp-ling-frango", name: "Linguiça de Frango", category: "Espetos", price: 6.0, station: "churrasqueira", available: true, sort_order: 7 },
  { id: "esp-ling-toscana", name: "Linguiça Toscana", category: "Espetos", price: 6.0, station: "churrasqueira", available: true, sort_order: 8 },
  { id: "esp-pao-alho", name: "Pão de Alho", category: "Espetos", price: 4.0, station: "churrasqueira", available: true, sort_order: 9 },
  { id: "esp-porco", name: "Porco", category: "Espetos", price: 7.0, station: "churrasqueira", available: true, sort_order: 10 },
  { id: "esp-queijo-coalho", name: "Queijo Coalho", category: "Espetos", price: 7.0, station: "churrasqueira", available: true, sort_order: 11 },
  {
    id: "esp-romeu-julieta",
    name: "Romeu e Julieta",
    category: "Espetos",
    description: "Queijo, goiabada e bacon",
    price: 9.0,
    station: "churrasqueira",
    available: true,
    sort_order: 12,
  },

  // PORÇÕES / PETISCOS
  { id: "por-asinha", name: "Asinha de Frango", category: "Porções / Petiscos", price: 12.0, station: "cozinha", available: true, sort_order: 20 },
  { id: "por-batata", name: "Batata Frita", category: "Porções / Petiscos", price: 12.0, station: "cozinha", available: true, sort_order: 21 },
  { id: "por-calabresa", name: "Calabresa Acebolada", category: "Porções / Petiscos", price: 14.0, station: "cozinha", available: true, sort_order: 22 },
  { id: "por-carne-sol", name: "Carne de Sol c/ Macaxeira", category: "Porções / Petiscos", price: 26.0, station: "cozinha", available: true, sort_order: 23 },
  { id: "por-ovo-codorna", name: "Ovo de Codorna", category: "Porções / Petiscos", price: 6.0, station: "cozinha", available: true, sort_order: 24 },
  { id: "por-torresmo", name: "Torresmo", category: "Porções / Petiscos", price: 10.0, station: "cozinha", available: true, sort_order: 25 },

  // ACOMPANHAMENTOS
  { id: "aco-arroz", name: "Arroz Branco", category: "Acompanhamentos", price: 7.0, station: "cozinha", available: true, sort_order: 30 },
  { id: "aco-baiao-cremoso", name: "Baião Cremoso", category: "Acompanhamentos", price: 12.0, station: "cozinha", available: true, sort_order: 31 },
  { id: "aco-baiao-enxuto", name: "Baião Enxuto", category: "Acompanhamentos", price: 10.0, station: "cozinha", available: true, sort_order: 32 },

  // JANTINHA
  {
    id: "jan-arroz",
    name: "Jantinha com Arroz Branco",
    category: "Jantinha",
    description: "Espeto + farofa + vinagrete",
    price: 13.0,
    station: "churrasqueira",
    available: true,
    sort_order: 40,
  },
  {
    id: "jan-baiao-cremoso",
    name: "Jantinha com Baião Cremoso",
    category: "Jantinha",
    description: "Espeto + farofa + vinagrete",
    price: 15.0,
    station: "churrasqueira",
    available: true,
    sort_order: 41,
  },
  {
    id: "jan-baiao-enxuto",
    name: "Jantinha com Baião Enxuto",
    category: "Jantinha",
    description: "Espeto + farofa + vinagrete",
    price: 14.0,
    station: "churrasqueira",
    available: true,
    sort_order: 42,
  },

  // CERVEJAS
  { id: "cer-antarctica", name: "Antarctica Original", category: "Cervejas", price: 5.5, station: "bar", available: true, sort_order: 50 },
  { id: "cer-bohemia", name: "Bohemia 300ml", category: "Cervejas", price: 4.5, station: "bar", available: true, sort_order: 51 },
  { id: "cer-budweiser", name: "Budweiser Long Neck", category: "Cervejas", price: 9.0, station: "bar", available: true, sort_order: 52 },
  { id: "cer-devassa", name: "Devassa 300ml", category: "Cervejas", price: 4.5, station: "bar", available: true, sort_order: 53 },
  { id: "cer-eisenbahn", name: "Eisenbahn de Trigo", category: "Cervejas", price: 11.0, station: "bar", available: true, sort_order: 54 },
  { id: "cer-heineken-600", name: "Heineken 600ml", category: "Cervejas", price: 16.0, station: "bar", available: true, sort_order: 55 },
  { id: "cer-heineken-ln", name: "Heineken Long Neck", category: "Cervejas", price: 10.0, station: "bar", available: true, sort_order: 56 },
  { id: "cer-skol", name: "Skol 300ml", category: "Cervejas", price: 4.5, station: "bar", available: true, sort_order: 57 },
  { id: "cer-spaten", name: "Spaten Long Neck", category: "Cervejas", price: 9.0, station: "bar", available: true, sort_order: 58 },

  // SEM ÁLCOOL
  { id: "sem-cajuina", name: "Cajuína 1 Litro", category: "Sem Álcool", subcategory: "Refrigerantes", price: 10.0, station: "bar", available: true, sort_order: 60 },
  { id: "sem-coca-1l", name: "Coca-Cola 1 Litro", category: "Sem Álcool", subcategory: "Refrigerantes", price: 10.0, station: "bar", available: true, sort_order: 61 },
  {
    id: "sem-refri-lata",
    name: "Refrigerante Lata",
    category: "Sem Álcool",
    subcategory: "Refrigerantes",
    description: "Coca, Sprite ou Fanta",
    price: 5.0,
    station: "bar",
    available: true,
    sort_order: 62,
  },
  { id: "sem-agua-gas", name: "Água com Gás", category: "Sem Álcool", subcategory: "Águas", price: 5.0, station: "bar", available: true, sort_order: 63 },
  { id: "sem-agua-sem", name: "Água sem Gás", category: "Sem Álcool", subcategory: "Águas", price: 3.0, station: "bar", available: true, sort_order: 64 },
  { id: "sem-redbull", name: "Red Bull", category: "Sem Álcool", subcategory: "Energético", price: 12.0, station: "bar", available: true, sort_order: 65 },

  // DOSES & VINHO
  { id: "dos-black-white", name: "Black & White", category: "Doses & Vinho", subcategory: "Whisky", price: 8.0, station: "bar", available: true, sort_order: 70 },
  { id: "dos-old-parr", name: "Old Parr", category: "Doses & Vinho", subcategory: "Whisky", price: 15.0, station: "bar", available: true, sort_order: 71 },
  { id: "dos-red-label", name: "Red Label", category: "Doses & Vinho", subcategory: "Whisky", price: 10.0, station: "bar", available: true, sort_order: 72 },
  { id: "dos-dreher", name: "Conhaque Dreher", category: "Doses & Vinho", subcategory: "Conhaque", price: 4.0, station: "bar", available: true, sort_order: 73 },
  { id: "dos-sao-joao", name: "São João da Barra", category: "Doses & Vinho", subcategory: "Conhaque", price: 4.0, station: "bar", available: true, sort_order: 74 },
  { id: "dos-campari", name: "Campari", category: "Doses & Vinho", subcategory: "Vodka e Aperitivo", price: 7.5, station: "bar", available: true, sort_order: 75 },
  { id: "dos-orloff", name: "Vodka Orloff", category: "Doses & Vinho", subcategory: "Vodka e Aperitivo", price: 5.5, station: "bar", available: true, sort_order: 76 },
  { id: "dos-ypioca-150", name: "Ypióca 150", category: "Doses & Vinho", subcategory: "Cachaça", price: 8.0, station: "bar", available: true, sort_order: 77 },
  { id: "dos-ypioca-ouro", name: "Ypióca Ouro", category: "Doses & Vinho", subcategory: "Cachaça", price: 3.0, station: "bar", available: true, sort_order: 78 },
  { id: "dos-ypioca-prata", name: "Ypióca Prata", category: "Doses & Vinho", subcategory: "Cachaça", price: 3.0, station: "bar", available: true, sort_order: 79 },
  { id: "dos-vinho", name: "Vinho Quinta do Morgado", category: "Doses & Vinho", subcategory: "Vinho", price: 25.0, station: "bar", available: true, sort_order: 80 },
];

export const QUICK_NOTES_BY_CATEGORY: Record<MenuCategory, string[]> = {
  Espetos: ["Ao ponto", "Bem passado", "Mal passado", "Sem sal", "Com farofa"],
  "Porções / Petiscos": ["Sem cebola", "Bem crocante", "Com limão", "Sem sal", "Meia porção"],
  Acompanhamentos: ["Sem cebolinha", "Bem quente", "Sem coentro"],
  Jantinha: [
    "Espeto: Boi",
    "Espeto: Boi c/ Bacon",
    "Espeto: Frango",
    "Espeto: Toscana",
    "Espeto: Porco",
    "Sem vinagrete",
    "Sem farofa",
  ],
  Cervejas: ["Trincando", "Com 2 copos", "Com 4 copos", "Com gelo e limão"],
  "Sem Álcool": ["Coca-Cola", "Sprite", "Fanta", "Com gelo e limão", "Sem gelo"],
  "Doses & Vinho": ["Com gelo", "Com gelo e limão", "Pura", "Com taças"],
};

export const TABLE_PRESETS = [
  "01", "02", "03", "04", "05",
  "06", "07", "08", "09", "10",
  "11", "12", "13", "14", "15",
  "16", "17", "18", "Balcão", "Calçada",
];
