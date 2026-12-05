'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import Script from 'next/script';
import { usePathname, useSearchParams } from 'next/navigation';
import {
  captureAttributionFromLocation,
  trackMetaPageView,
} from '@/lib/meta-attribution';
import {
  isMarketingConsentAllowed,
  subscribeCookieConsent,
} from '@/lib/cookie-consent';

const ENV_META_PIXEL_ID = (process.env.NEXT_PUBLIC_META_PIXEL_ID || '')
  .replace(/\D/g, '')
  .trim();

function MetaRouteTracker({
  pixelReady,
  marketingAllowed,
}: {
  pixelReady: boolean;
  marketingAllowed: boolean;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const lastTrackedUrlRef = useRef<string>('');

  useEffect(() => {
    if (!marketingAllowed) {
      lastTrackedUrlRef.current = '';
      return;
    }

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
  }, [pathname, searchParams, pixelReady, marketingAllowed]);

  return null;
}

export function MetaPixel() {
  const pathname = usePathname();
  const [pixelId, setPixelId] = useState<string | null>(
    ENV_META_PIXEL_ID.length >= 8 ? ENV_META_PIXEL_ID : null
  );
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const [marketingAllowed, setMarketingAllowed] = useState<boolean>(true);

  useEffect(() => {
    const initialAllowed = isMarketingConsentAllowed();
    setMarketingAllowed(initialAllowed);
    if (initialAllowed) {
      captureAttributionFromLocation();
    }

    const unsubscribe = subscribeCookieConsent((consent) => {
      setMarketingAllowed(consent.marketing);
      if (consent.marketing) {
        captureAttributionFromLocation();
      }
    });

    let active = true;
    const loadPublicConfig = () => {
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
    };

    let idleId: number | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    if ('requestIdleCallback' in window) {
      idleId = window.requestIdleCallback(loadPublicConfig, { timeout: 2500 });
    } else {
      timer = setTimeout(loadPublicConfig, 1500);
    }

    return () => {
      active = false;
      if (idleId !== null) window.cancelIdleCallback(idleId);
      if (timer !== null) clearTimeout(timer);
      unsubscribe();
    };
  }, []);

  const isAdminRoute = Boolean(pathname?.startsWith('/admin'));
  const canLoadPixel = Boolean(pixelId && !isAdminRoute && marketingAllowed);

  return (
    <>
      <Suspense fallback={null}>
        <MetaRouteTracker
          marketingAllowed={marketingAllowed}
          pixelReady={
            canLoadPixel &&
            (scriptLoaded || (typeof window !== 'undefined' && typeof window.fbq === 'function'))
          }
        />
      </Suspense>

      {canLoadPixel && pixelId && (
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
                fbq('consent', 'grant');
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
