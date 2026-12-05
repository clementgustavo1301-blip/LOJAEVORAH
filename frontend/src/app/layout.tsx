import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { AuthProvider } from '@/context/auth-context';
import { CartProvider } from '@/context/cart-context';
import { StorefrontShell } from '@/components/layout/storefront-shell';
import { NavigationProgress } from '@/components/layout/navigation-progress';
import { MetaPixel } from '@/components/analytics/meta-pixel';
import { getPublicMarketingConfig } from '@/lib/marketing-config-server';
import {
  buildStoreGraphJsonLd,
  getSiteUrl,
  getSiteUrlObject,
  serializeJsonLd,
} from '@/lib/site-seo';

const manrope = localFont({
  src: './fonts/manrope-latin.woff2',
  variable: '--font-manrope',
  weight: '300 700',
  display: 'swap',
});

const cormorant = localFont({
  src: './fonts/cormorant-garamond-latin.woff2',
  variable: '--font-serif',
  weight: '400 700',
  display: 'swap',
});

export async function generateMetadata(): Promise<Metadata> {
  const marketing = await getPublicMarketingConfig();

  return {
    metadataBase: getSiteUrlObject(),
    applicationName: 'EVORAH EXPERIENCE',
    title: {
      default: 'EVORAH EXPERIENCE | Joias em Aço Cirúrgico 316L & Prata 925',
      template: '%s | EVORAH',
    },
    description:
      'Joias contemporâneas em Prata 925 e Aço Cirúrgico 316L. Correntes, anéis, pulseiras e pingentes à prova d\'água com garantia vitalícia contra oxidação e frete grátis.',
    keywords: [
      'evorah',
      'evorah experience',
      'joias em aço cirúrgico 316l',
      'joias em aço inox 316l',
      'prata 925',
      'correntes masculinas',
      'pulseira masculina aço 316l',
      'anéis de aço cirúrgico',
      'joias à prova d\'água',
      'joias hipoalergênicas',
    ],
    openGraph: {
      type: 'website',
      locale: 'pt_BR',
      siteName: 'EVORAH EXPERIENCE',
      title: 'EVORAH EXPERIENCE | Joias em Aço Cirúrgico 316L & Prata 925',
      description:
        'Joalheria contemporânea em Aço Cirúrgico 316L e Prata 925 à prova d\'água, hipoalergênica e com garantia vitalícia.',
      images: [
        {
          url: '/images/hero-campaign-1.jpg',
          width: 1408,
          height: 768,
          alt: 'EVORAH Joalheria Contemporânea em Prata 925 e Aço Cirúrgico 316L',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: 'EVORAH EXPERIENCE | Joias em Aço Cirúrgico 316L & Prata 925',
      description:
        'Joias contemporâneas à prova d\'água e hipoalergênicas com garantia vitalícia contra oxidação.',
      images: ['/images/hero-campaign-1.jpg'],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    icons: {
      icon: [
        { url: '/icon.svg', type: 'image/svg+xml' },
        { url: '/brand/evorah-logo-square.png', type: 'image/png', sizes: '512x512' },
      ],
      apple: [
        { url: '/brand/evorah-logo-square.png', sizes: '512x512', type: 'image/png' },
      ],
    },
    verification: marketing.googleSiteVerification
      ? { google: marketing.googleSiteVerification }
      : undefined,
    other: marketing.metaDomainVerification
      ? { 'facebook-domain-verification': marketing.metaDomainVerification }
      : undefined,
  };
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const storeStructuredData = serializeJsonLd(buildStoreGraphJsonLd(getSiteUrl()));

  return (
    <html
      lang="pt-BR"
      className={`${manrope.variable} ${cormorant.variable}`}
    >
      <head>
        <link rel="ard" href="/.well-known/ard.json" />
      </head>
      <body className="bg-brand-background text-brand-text min-h-screen flex flex-col antialiased selection:bg-brand-gold selection:text-brand-text">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: storeStructuredData }}
        />
        <AuthProvider>
          <CartProvider>
            <MetaPixel />
            <NavigationProgress />
            <StorefrontShell>{children}</StorefrontShell>
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
