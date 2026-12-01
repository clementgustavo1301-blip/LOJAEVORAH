# Sistema de Avaliações Reais & Moderação — EVORAH

## Goal
Substituir o padrão fixo `5.0 (12)` por um sistema real de avaliações de clientes na página do produto (`/produto/[slug]`) com recálculo automático no PostgreSQL e painel mobile-first de moderação/registro de depoimentos reais (`/admin/avaliacoes`).

## Tasks
- [x] Task 1: Aplicar migração aditiva no Supabase (`20261201_real_product_reviews.sql`) adicionando `user_id`, `status` (`pending`/`approved`/`rejected`) e `source` em `public.reviews`, trigger `private.sync_product_review_stats()` para atualizar `products.rating` e `products.reviews_count`, RLS atualizada e limpeza dos placeholders `5.0 (12)` sem reviews reais → Verify: `supabase_mcp.apply_migration` retornou `{"success":true}`.
- [x] Task 2: Remover defaults fixos `5.0 / 12` em `api.ts` e `api/admin/products/route.ts`; ocultar estrelas vazias quando `reviewsCount === 0` em `ProductCard` e `ProductDetailClient`; enriquecer JSON-LD `Product` com avaliações aprovadas reais → Verify: Produtos sem avaliações não exibem notas artificiais.
- [x] Task 3: Criar `GET/POST /api/products/[slug]/reviews` (rate limit, same-origin, honeypot, Turnstile, auto-aprovação apenas para compradores verificados com pedido pago e fila de moderação para visitantes) e componente editorial `ProductReviewsSection` em `/produto/[slug]` → Verify: Página do produto exibe distribuição de notas, lista de reviews e formulário funcional.
- [x] Task 4: Criar `GET/POST/PATCH/DELETE /api/admin/reviews` e tela mobile-first `/admin/avaliacoes` (com `AdminModal` para cadastrar depoimentos reais de WhatsApp/Instagram e 1 clique para aprovar/rejeitar/excluir) + integrar no menu do `AdminLayout` → Verify: Admin gerencia avaliações confortavelmente no celular e desktop.
- [x] Task 5: Validar estaticamente imports `@/`, advisors de segurança Supabase e conformidade visual (`DESIGN.md`) → Verify: `BROKEN_IMPORTS=0`, `PURPLE_HITS=0` e zero alertas de RLS.

## Done When
- [x] Cada produto reflete exclusivamente sua nota média e contagem real de avaliações aprovadas, com experiência completa para clientes avaliarem e admin moderar/registrar depoimentos reais.
