'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

function NavRouteReset({ onRouteSettled }: { onRouteSettled: () => void }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchKey = searchParams.toString();

  useEffect(() => {
    onRouteSettled();
  }, [pathname, searchKey, onRouteSettled]);

  return null;
}

export function NavigationProgress() {
  const [navigating, setNavigating] = useState(false);

  const handleRouteSettled = useCallback(() => {
    setNavigating(false);
  }, []);

  // Timeout de segurança para a barra nunca ficar presa em caso de cancelamento de rota
  useEffect(() => {
    if (!navigating) return;
    const safetyTimer = setTimeout(() => setNavigating(false), 4000);
    const onPopState = () => setNavigating(false);
    window.addEventListener('popstate', onPopState);
    return () => {
      clearTimeout(safetyTimer);
      window.removeEventListener('popstate', onPopState);
    };
  }, [navigating]);

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        !(event.target instanceof Element)
      ) {
        return;
      }

      if (event.target.closest('button, [role="button"], input, select, textarea')) {
        return;
      }

      const target = event.target.closest<HTMLAnchorElement>('a[href]');
      if (!target) return;
      const href = target.getAttribute('href');
      if (
        !href ||
        href.startsWith('#') ||
        target.hasAttribute('download') ||
        target.target === '_blank'
      ) {
        return;
      }

      try {
        const dest = new URL(target.href, window.location.href);
        if (dest.origin !== window.location.origin) return;
        const current = `${window.location.pathname}${window.location.search}`;
        const next = `${dest.pathname}${dest.search}`;
        if (current !== next) {
          setNavigating(true);
        }
      } catch {
        // Ignore malformed URLs
      }
    };

    document.addEventListener('click', handleClick, { capture: true });
    return () => {
      document.removeEventListener('click', handleClick, { capture: true });
    };
  }, []);

  return (
    <>
      <Suspense fallback={null}>
        <NavRouteReset onRouteSettled={handleRouteSettled} />
      </Suspense>
      {navigating && (
        <div
          aria-hidden="true"
          className="fixed top-0 inset-x-0 z-[100] h-[2px] bg-brand-gold/25 overflow-hidden pointer-events-none"
        >
          <div className="h-full w-1/2 bg-brand-gold animate-[pulse_0.9s_ease-in-out_infinite] origin-left" />
        </div>
      )}
    </>
  );
}
