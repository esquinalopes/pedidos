# Esquina Lopes Petiscaria — Sistema de Pedidos & Comandas (PWA + Supabase Realtime)

Sistema mobile-first de gestão de mesas, pedidos, produção (Churrasqueira/Cozinha e Bar) e fechamento de caixa em tempo real para a **Esquina Lopes Petiscaria**.

## Acesso da Equipe
- **Login:** `elivando`
- **Senha:** `elisa2026`

## Recursos Principais
- **Instalação imediata como App (PWA):** banner em destaque logo ao abrir o link com suporte a instalação nativa no Android/Chrome e guia rápido no iPhone/Safari.
- **Sincronização em Tempo Real (Supabase Realtime):** todos os garçons, a cozinha/churrasqueira, o bar e o caixa visualizam e atualizam qualquer mesa instantaneamente.
- **Cardápio Completo (50 itens):** todos os espetos, porções, acompanhamentos, jantinhas, cervejas, sem álcool e doses/vinho pré-cadastrados com preços editáveis e controle de item esgotado.
- **Comanda Prática:** abertura rápida por número da mesa, observações/sabores em 1 toque, botão `+1 Igual` para repetir rodada, fechamento com taxa de 10% opcional, desconto, divisão por pessoas, cálculo de troco, recibo para WhatsApp e impressão térmica 80mm.

## Como colocar no ar (Supabase + Vercel)
1. **No Supabase:** abra o **SQL Editor**, cole o conteúdo completo de `supabase/schema.sql` e clique em **Run**.
2. **Na Vercel:** importe este projeto e configure as duas variáveis de ambiente:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. Faça o deploy e compartilhe o link com a equipe — assim que abrirem, basta clicar em **"Instalar App no Celular"**.
