'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import Script from 'next/script';
import { usePathname, useSearchParams } from 'next/navigation';
import {
  captureAttributionFromLocation,
  trackMetaPageView,
} from '@/lib/meta-attribution';

const ENV_META_PIXEL_ID = (process.env.NEXT_PUBLIC_META_PIXEL_ID || '')
  .replace(/\D/g, '')
  .trim();

function MetaRouteTracker({ pixelReady }: { pixelReady: boolean }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const lastTrackedUrlRef = useRef<string>('');

  useEffect(() => {
    // Sempre captura UTMs / fbclid / _fbp / _fbc na entrada, mesmo antes do Pixel configurar
    captureAttributionFromLocation();

    if (!pathname || pathname.startsWith('/admin')) {
      return;
    }

    const query = searchParams?.toString();
    const currentUrl = `${window.location.origin}${pathname}${query ? `?${query}` : ''}`;

    if (lastTrackedUrlRef.current === currentUrl) {
      return;
    }

    if (pixelReady) {
      lastTrackedUrlRef.current = currentUrl;
      trackMetaPageView(currentUrl);
    }
  }, [pathname, searchParams, pixelReady]);

  return null;
}

export function MetaPixel() {
  const pathname = usePathname();
  const [pixelId, setPixelId] = useState<string | null>(
    ENV_META_PIXEL_ID.length >= 8 ? ENV_META_PIXEL_ID : null
  );
  const [scriptLoaded, setScriptLoaded] = useState(false);

  useEffect(() => {
    captureAttributionFromLocation();

    let active = true;
    fetch('/api/marketing/public-config', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (data.pixelEnabled === false) {
          setPixelId(null);
          return;
        }
        if (typeof data.metaPixelId === 'string' && data.metaPixelId.length >= 8) {
          setPixelId(data.metaPixelId);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const isAdminRoute = Boolean(pathname?.startsWith('/admin'));

  return (
    <>
      <Suspense fallback={null}>
        <MetaRouteTracker pixelReady={Boolean(pixelId) && (scriptLoaded || typeof window !== 'undefined' && typeof window.fbq === 'function')} />
      </Suspense>

      {pixelId && !isAdminRoute && (
        <>
          <Script
            id={`evorah-meta-pixel-${pixelId}`}
            strategy="afterInteractive"
            onReady={() => setScriptLoaded(true)}
            dangerouslySetInnerHTML={{
              __html: `
                !function(f,b,e,v,n,t,s)
                {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
                n.callMethod.apply(n,arguments):n.queue.push(arguments)};
                if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
                n.queue=[];t=b.createElement(e);t.async=!0;
                t.src=v;s=b.getElementsByTagName(e)[0];
                s.parentNode.insertBefore(t,s)}(window, document,'script',
                'https://connect.facebook.net/en_US/fbevents.js');
                fbq('init', '${pixelId}');
              `,
            }}
          />
          <noscript>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              height="1"
              width="1"
              style={{ display: 'none' }}
              alt=""
              src={`https://www.facebook.com/tr?id=${pixelId}&ev=PageView&noscript=1`}
            />
          </noscript>
        </>
      )}
    </>
  );
}
