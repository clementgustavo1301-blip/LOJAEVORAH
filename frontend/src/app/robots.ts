import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/site-seo';

const PUBLIC_ALLOW = [
  '/',
  '/produtos',
  '/produto/',
  '/monte-seu-kit',
  '/garantia',
  '/trocas-e-devolucoes',
  '/privacidade',
  '/llms.txt',
  '/.well-known/',
  '/api/feeds/',
];

const PRIVATE_DISALLOW = [
  '/admin/',
  '/api/',
  '/checkout',
  '/carrinho',
  '/rastreio',
  '/favoritos',
  '/design-system',
  '/conta',
  '/entrar',
  '/cadastro',
  '/recuperar-senha',
  '/redefinir-senha',
];

export const dynamic = 'force-dynamic';

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: '*',
        allow: PUBLIC_ALLOW,
        disallow: PRIVATE_DISALLOW,
      },
      {
        userAgent: [
          'Googlebot',
          'Googlebot-Image',
          'Storebot-Google',
          'facebookexternalhit',
          'Facebot',
          'meta-externalagent',
          'GPTBot',
          'OAI-SearchBot',
          'PerplexityBot',
          'ClaudeBot',
        ],
        allow: PUBLIC_ALLOW,
        disallow: PRIVATE_DISALLOW,
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
