'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Package,
  Store,
  Truck,
  Layers,
  Megaphone,
  Star,
  MoreHorizontal,
  LogOut,
  KeyRound,
  ExternalLink,
  Check,
  UserCog,
} from 'lucide-react';
import { AdminModal } from '@/components/admin/admin-modal';

const ADMIN_NAV_ITEMS = [
  {
    href: '/admin/produtos',
    label: 'Produtos',
    shortLabel: 'Produtos',
    icon: Package,
  },
  {
    href: '/admin/pedidos',
    label: 'Pedidos',
    shortLabel: 'Pedidos',
    icon: Truck,
  },
  {
    href: '/admin/avaliacoes',
    label: 'Avaliações',
    shortLabel: 'Avaliações',
    icon: Star,
  },
  {
    href: '/admin/fornecedores',
    label: 'Fornecedores',
    shortLabel: 'Fornec.',
    icon: Store,
  },
  {
    href: '/admin/kits',
    label: 'Kits',
    shortLabel: 'Kits',
    icon: Layers,
  },
  {
    href: '/admin/marketing',
    label: 'Tráfego & SEO',
    shortLabel: 'Tráfego',
    icon: Megaphone,
  },
] as const;

const MOBILE_PRIMARY_TABS = [
  ADMIN_NAV_ITEMS[0], // Produtos
  ADMIN_NAV_ITEMS[1], // Pedidos
  ADMIN_NAV_ITEMS[2], // Avaliações
  ADMIN_NAV_ITEMS[5], // Tráfego
] as const;

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isLoginPage = pathname === '/admin/login';

  const [checkingAuth, setCheckingAuth] = useState(!isLoginPage);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [passwordStatus, setPasswordStatus] = useState<string | null>(null);

  useEffect(() => {
    if (isLoginPage) {
      setCheckingAuth(false);
      return;
    }

    let mounted = true;
    let unsubscribe: (() => void) | undefined;

    import('@/lib/supabase/client').then(({ getSupabaseBrowserClient, isSupabaseConfigured }) => {
      if (!isSupabaseConfigured()) {
        if (mounted) {
          if (process.env.NODE_ENV === 'development') {
            setUserEmail('admin@inox316l.com.br');
            setCheckingAuth(false);
          } else {
            router.replace('/admin/login');
          }
        }
        return;
      }

      const supabase = getSupabaseBrowserClient();
      if (!supabase || !mounted) {
        if (mounted) router.replace('/admin/login');
        return;
      }

      fetch('/api/auth/me', { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .then((me) => {
          if (!mounted) return;
          if (!me?.authenticated) {
            router.replace('/admin/login');
          } else if (!me.isAdmin) {
            router.replace('/conta');
          } else {
            setUserEmail(me.user?.email || 'Admin');
            setCheckingAuth(false);
          }
        })
        .catch(() => {
          if (mounted) {
            if (process.env.NODE_ENV !== 'production') {
              setCheckingAuth(false);
            } else {
              router.replace('/admin/login');
            }
          }
        });

      const { data: listener } = supabase.auth.onAuthStateChange(
        (_event: string, session: { user?: { email?: string } } | null) => {
          if (!session?.user && !isLoginPage) {
            router.replace('/admin/login');
          }
        }
      );
      unsubscribe = () => listener.subscription.unsubscribe();
    });

    return () => {
      mounted = false;
      unsubscribe?.();
    };
  }, [isLoginPage, router]);

  const handleLogout = async () => {
    setMoreSheetOpen(false);
    const { getSupabaseBrowserClient } = await import('@/lib/supabase/client');
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.replace('/admin/login');
    router.refresh();
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordStatus(null);
    if (newPassword.length < 6) {
      setPasswordStatus('A nova senha deve ter no mínimo 6 caracteres.');
      return;
    }
    const { getSupabaseBrowserClient } = await import('@/lib/supabase/client');
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      setPasswordStatus(`Erro: ${error.message}`);
    } else {
      setPasswordStatus('Senha atualizada com sucesso.');
      setNewPassword('');
      setTimeout(() => {
        setPasswordModalOpen(false);
        setPasswordStatus(null);
      }, 1500);
    }
  };

  if (isLoginPage) {
    return <>{children}</>;
  }

  if (checkingAuth) {
    return (
      <div className="min-h-[100dvh] bg-brand-background flex items-center justify-center px-4">
        <span className="text-xs text-brand-textMuted">Carregando painel...</span>
      </div>
    );
  }

  const activeNav =
    ADMIN_NAV_ITEMS.find((item) => pathname?.startsWith(item.href)) || ADMIN_NAV_ITEMS[0];
  const isMoreActive = Boolean(
    pathname?.startsWith('/admin/fornecedores') || pathname?.startsWith('/admin/kits')
  );

  return (
    <div className="min-h-[100dvh] bg-brand-background flex flex-col overflow-x-clip">
      {/* Cabeçalho Administrativo Fixo (Mobile compacto + Desktop completo) */}
      <header className="sticky top-0 z-40 bg-[#0A0A0A] text-white border-b border-white/15 select-none">
        <div className="max-w-6xl mx-auto w-full h-14 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          {/* Esquerda: Marca + Seção ativa (mobile) / Nav completa (desktop) */}
          <div className="flex items-center gap-3 lg:gap-5 min-w-0">
            <Link
              href="/admin/produtos"
              className="flex items-center gap-2 shrink-0"
            >
              <span className="font-serif text-base tracking-[0.18em] text-[#C9A452] font-medium">
                EVORAH
              </span>
              <span className="hidden lg:inline-block text-[10px] uppercase tracking-[0.16em] text-white/50 border-l border-white/20 pl-2">
                Admin
              </span>
            </Link>

            {/* Título da seção ativa no celular */}
            <span className="md:hidden text-xs font-medium text-white/90 border-l border-white/20 pl-3 truncate">
              {activeNav.label}
            </span>

            {/* Navegação Desktop (md+) */}
            <nav
              className="hidden md:flex items-center gap-0.5 lg:gap-1 text-xs"
              aria-label="Navegação administrativa"
            >
              {ADMIN_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = Boolean(pathname?.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`px-2.5 py-1.5 rounded-sm transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                      active
                        ? 'bg-white/15 text-[#C9A452] font-semibold'
                        : 'text-white/75 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Direita Desktop: Senha, Loja, Sair */}
          <div className="hidden md:flex items-center gap-2 text-xs shrink-0">
            <button
              type="button"
              onClick={() => setPasswordModalOpen(true)}
              className="h-8 px-2.5 rounded-sm bg-white/10 hover:bg-white/20 text-white transition-colors flex items-center gap-1.5"
              title="Alterar senha"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Senha</span>
            </button>
            <Link
              href="/"
              className="h-8 px-2.5 rounded-sm bg-white/10 hover:bg-white/20 text-white transition-colors flex items-center gap-1.5"
              title="Ver loja"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Loja</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="h-8 px-2.5 rounded-sm bg-red-500/20 hover:bg-red-500/30 text-red-200 transition-colors flex items-center gap-1.5"
              title="Sair"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sair</span>
            </button>
          </div>

          {/* Direita Mobile: Loja + Conta Admin */}
          <div className="flex md:hidden items-center gap-1.5 shrink-0">
            <Link
              href="/"
              aria-label="Abrir loja"
              className="h-9 px-2.5 bg-white/10 active:bg-white/20 text-white text-[11px] font-medium flex items-center gap-1.5 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#C9A452]" />
              <span>Loja</span>
            </Link>
            <button
              type="button"
              onClick={() => setMoreSheetOpen(true)}
              aria-label="Mais opções e conta administradora"
              className="w-9 h-9 bg-white/10 active:bg-white/20 text-white flex items-center justify-center transition-colors"
            >
              <UserCog className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Conteúdo com respiro seguro acima da barra inferior mobile */}
      <main className="flex-1 pb-24 md:pb-8 overflow-x-clip">{children}</main>

      {/* Barra Fixa Inferior Estilo App (Mobile < md) */}
      <nav
        aria-label="Navegação rápida mobile do painel"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0A0A0A] border-t border-white/15 pb-[env(safe-area-inset-bottom)] select-none"
      >
        <div className="grid grid-cols-5 h-16">
          {MOBILE_PRIMARY_TABS.map((item) => {
            const Icon = item.icon;
            const active = Boolean(pathname?.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex flex-col items-center justify-center gap-1 px-1 transition-colors ${
                  active
                    ? 'text-[#C9A452]'
                    : 'text-white/65 active:text-white'
                }`}
              >
                {active && (
                  <span className="absolute top-0 inset-x-3 h-[2px] bg-[#C9A452]" />
                )}
                <Icon className="w-[18px] h-[18px] shrink-0 stroke-[1.75]" />
                <span className="text-[10px] font-medium leading-none tracking-wide truncate max-w-full">
                  {item.shortLabel}
                </span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setMoreSheetOpen(true)}
            className={`relative flex flex-col items-center justify-center gap-1 px-1 transition-colors ${
              isMoreActive || moreSheetOpen
                ? 'text-[#C9A452]'
                : 'text-white/65 active:text-white'
            }`}
          >
            {isMoreActive && (
              <span className="absolute top-0 inset-x-3 h-[2px] bg-[#C9A452]" />
            )}
            <MoreHorizontal className="w-[18px] h-[18px] shrink-0 stroke-[1.75]" />
            <span className="text-[10px] font-medium leading-none tracking-wide">
              Mais
            </span>
          </button>
        </div>
      </nav>

      {/* Bottom Sheet "Mais" & Conta Admin (Mobile) */}
      <AdminModal
        open={moreSheetOpen}
        onClose={() => setMoreSheetOpen(false)}
        title="Menu & Conta Admin"
        subtitle={userEmail || 'Administrador EVORAH'}
        maxWidthClass="sm:max-w-sm"
      >
        <div className="space-y-2.5">
          <Link
            href="/admin/fornecedores"
            onClick={() => setMoreSheetOpen(false)}
            className={`w-full h-12 px-4 border text-sm font-medium flex items-center justify-between transition-colors ${
              pathname?.startsWith('/admin/fornecedores')
                ? 'bg-[#0A0A0A] border-[#0A0A0A] text-[#C9A452]'
                : 'bg-brand-background border-brand-border text-brand-text active:border-brand-text'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Store className="w-4 h-4 text-brand-gold" />
              <span>Fornecedores &amp; Parceiros</span>
            </span>
          </Link>

          <Link
            href="/admin/kits"
            onClick={() => setMoreSheetOpen(false)}
            className={`w-full h-12 px-4 border text-sm font-medium flex items-center justify-between transition-colors ${
              pathname?.startsWith('/admin/kits')
                ? 'bg-[#0A0A0A] border-[#0A0A0A] text-[#C9A452]'
                : 'bg-brand-background border-brand-border text-brand-text active:border-brand-text'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Layers className="w-4 h-4 text-brand-gold" />
              <span>Configurar Monte seu Kit</span>
            </span>
          </Link>

          <div className="pt-2 mt-2 border-t border-brand-border space-y-2.5">
            <button
              type="button"
              onClick={() => {
                setMoreSheetOpen(false);
                setPasswordModalOpen(true);
              }}
              className="w-full h-12 px-4 bg-white border border-brand-border active:border-brand-text text-sm font-medium text-brand-text flex items-center justify-between transition-colors"
            >
              <span className="flex items-center gap-2.5">
                <KeyRound className="w-4 h-4 text-brand-gold" />
                <span>Alterar senha de acesso</span>
              </span>
            </button>

            <Link
              href="/"
              onClick={() => setMoreSheetOpen(false)}
              className="w-full h-12 px-4 bg-white border border-brand-border active:border-brand-text text-sm font-medium text-brand-text flex items-center justify-between transition-colors"
            >
              <span className="flex items-center gap-2.5">
                <ExternalLink className="w-4 h-4 text-brand-gold" />
                <span>Visualizar loja pública</span>
              </span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="w-full h-12 px-4 bg-red-50 border border-red-200 active:bg-red-100 text-sm font-semibold text-red-700 flex items-center justify-center gap-2 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Sair do painel</span>
            </button>
          </div>
        </div>
      </AdminModal>

      {/* Modal Alterar Senha */}
      <AdminModal
        open={passwordModalOpen}
        onClose={() => setPasswordModalOpen(false)}
        title="Alterar Senha"
        subtitle={userEmail || undefined}
        maxWidthClass="sm:max-w-sm"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setPasswordModalOpen(false)}
              className="flex-1 sm:flex-none h-11 sm:h-10 px-4 bg-brand-background hover:bg-brand-elevated text-xs font-medium text-brand-text transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="admin-change-password-form"
              className="flex-1 sm:flex-none h-11 sm:h-10 px-5 bg-[#0A0A0A] text-white text-xs font-semibold uppercase tracking-wider hover:bg-brand-gold hover:text-[#0A0A0A] transition-colors"
            >
              Salvar senha
            </button>
          </div>
        }
      >
        <form id="admin-change-password-form" onSubmit={handleUpdatePassword} className="space-y-3">
          <div>
            <label
              htmlFor="admin-new-password"
              className="block text-xs font-medium text-brand-text mb-1.5"
            >
              Nova senha (mínimo 6 caracteres)
            </label>
            <input
              id="admin-new-password"
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Digite a nova senha"
              className="w-full h-11 sm:h-10 px-3 border border-brand-border text-base sm:text-xs text-brand-text focus:border-brand-text outline-none"
            />
          </div>
          {passwordStatus && (
            <p className="text-xs text-brand-text flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>{passwordStatus}</span>
            </p>
          )}
        </form>
      </AdminModal>
    </div>
  );
}
