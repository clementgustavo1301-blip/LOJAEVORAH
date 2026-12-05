'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { TopBar } from '@/components/layout/top-bar';
import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { MiniCartHost } from '@/components/cart/mini-cart-host';
import { CookieConsentBanner } from '@/components/privacy/cookie-consent-banner';
import { WebMcpTools } from '@/components/agentic/webmcp-tools';

export function StorefrontShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdminRoute = Boolean(pathname?.startsWith('/admin'));

  if (isAdminRoute) {
    return <main className="flex-1 flex flex-col min-h-[100dvh]">{children}</main>;
  }

  return (
    <>
      <WebMcpTools />
      <TopBar />
      <Header />
      <MiniCartHost />
      <main className="flex-1 flex flex-col min-h-[100dvh]">{children}</main>
      <Footer />
      <CookieConsentBanner />
    </>
  );
}
