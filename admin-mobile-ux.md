# Painel Admin Mobile-First — EVORAH

## Goal
Tornar 100% das telas e modais do `/admin` confortáveis e livres de bugs em celulares (360px–430px), eliminando overflow horizontal, modais cortados, zoom automático no teclado iOS e cabeçalho/rodapé duplicados da loja.

## Tasks
- [x] Task 1: Criar `StorefrontShell` (`src/components/layout/storefront-shell.tsx`) e conectar em `layout.tsx` para ocultar `TopBar`, `Header`, `MiniCartHost` e `Footer` da loja nas rotas `/admin/*` → Verify: `/admin/*` renderiza apenas o chrome administrativo.
- [x] Task 2: Criar componente reutilizável `AdminModal` (`src/components/admin/admin-modal.tsx`) com comportamento bottom-sheet/tela-cheia no mobile (`max-h-[94dvh]`), cabeçalho sticky (título + fechar `40px`), corpo rolável (`overscroll-contain`), rodapé sticky para botões Salvar/Cancelar e trava de scroll no `body` → Verify: Todos os modais do admin usam `AdminModal` (`LEGACY_ADMIN_MODALS=0`).
- [x] Task 3: Refatorar `admin/layout.tsx` com barra superior mobile compacta (`h-14`), gaveta de conta (`Senha`, `Ver loja`, `Sair`), barra fixa inferior de 5 abas estilo app (`Produtos`, `Pedidos`, `Fornec.`, `Kits`, `Tráfego`) com safe-area iOS e `pb-24 md:pb-8 overflow-x-clip` → Verify: Zero overflow horizontal em 360px.
- [x] Task 4: Otimizar `admin/produtos/page.tsx` e `admin/pedidos/page.tsx` para mobile (filtros roláveis na horizontal, inputs `text-base sm:text-xs` sem zoom no iOS, `inputMode="decimal"`, botões `h-10 sm:h-8`, `×` de remoção de foto sempre visível no toque, toasts acima da barra inferior e modais via `AdminModal`) → Verify: Todos os fluxos de cadastro/edição/envio funcionam com o polegar.
- [x] Task 5: Otimizar `admin/fornecedores/page.tsx`, `admin/kits/page.tsx`, `admin/marketing/page.tsx` e `admin/login/page.tsx` (`AdminModal`, `min-h-[100dvh]`, grids e botões full-width no mobile, inputs `text-base sm:text-xs`) → Verify: Zero quebra de layout em telas estreitas.
- [x] Task 6: Validar estaticamente todos os imports `@/`, conformidade com `DESIGN.md` (zero roxo) e ausência de erros de sintaxe → Verify: `BROKEN_IMPORTS=0`, `LEGACY_ADMIN_MODALS=0`, `MIN_H_SCREEN_IN_ADMIN=0`, `PURPLE_HITS=0`.

## Done When
- [x] Todas as 6 telas e todos os modais do `/admin` operam sem overflow horizontal, sem corte de modais e sem zoom forçado no teclado mobile.
