import { NextResponse } from 'next/server';
import { fetchProducts } from '@/lib/api';
import { CATEGORY_SEO_MAP, getSiteUrl, sanitizeSeoText } from '@/lib/site-seo';

export const dynamic = 'force-dynamic';

export async function GET() {
  const siteUrl = getSiteUrl();
  const products = await fetchProducts().catch(() => []);

  const categoryLines = Object.values(CATEGORY_SEO_MAP).map(
    (cat) =>
      `- [${cat.name}](${siteUrl}/produtos?category=${cat.slug}): ${sanitizeSeoText(cat.editorialIntro, 140)}`
  );

  const productLines = products
    .filter((product) => Boolean(product.slug && product.name))
    .slice(0, 30)
    .map((product) => {
      const effectivePrice = Number(product.promotionalPrice || product.price || 0)
        .toFixed(2)
        .replace('.', ',');
      const material = product.material || 'Aço Cirúrgico 316L';
      return `- [${product.name}](${siteUrl}/produto/${encodeURIComponent(product.slug)}): R$ ${effectivePrice} — ${material}.`;
    });

  const sections = [
    '# EVORAH EXPERIENCE',
    '',
    '> Joalheria contemporânea brasileira especializada em joias à prova d\'água e hipoalergênicas em Aço Cirúrgico 316L e Prata 925, com Garantia Vitalícia contra oxidação, frete grátis para todo o Brasil, 1ª troca gratuita em até 30 dias e 5% OFF no PIX.',
    '',
    '## Páginas Principais',
    `- [Página Inicial](${siteUrl}/): Vitrine oficial, mais vendidos, coleção dourada e manifesto do Atelier EVORAH.`,
    `- [Catálogo Completo](${siteUrl}/produtos): Todas as peças com filtros por categoria, acabamento (Prateado, Dourado, Ônix, Bicolor) e busca.`,
    `- [Monte seu Kit](${siteUrl}/monte-seu-kit): Combine de 2 a 5 peças e desbloqueie desconto progressivo automático de até 10% OFF.`,
    `- [Garantia Vitalícia](${siteUrl}/garantia): Cobertura vitalícia contra oxidação, escurecimento e descascamento em Aço Cirúrgico 316L.`,
    `- [Trocas e Devoluções](${siteUrl}/trocas-e-devolucoes): Direito de arrependimento (7 dias CDC) e primeira troca grátis em até 30 dias.`,
    `- [Privacidade e LGPD](${siteUrl}/privacidade): Política de proteção de dados e segurança de pagamentos via Mercado Pago.`,
    '',
    '## Categorias',
    ...categoryLines,
    '',
    ...(productLines.length > 0
      ? ['## Catálogo em Destaque', ...productLines, '']
      : []),
    '## Políticas & Benefícios',
    '- Frete grátis segurado para todo o Brasil em todas as compras.',
    '- 5% de desconto adicional no pagamento via PIX ou parcelamento em até 6x sem juros no cartão.',
    '- Joias em Aço Cirúrgico 316L 100% à prova d\'água (mar, piscina, banho e treino) e livres de níquel reativo.',
    '- Primeira troca gratuita em até 30 dias corridos após o recebimento.',
    '',
    '## Feeds & Descoberta para Agentes',
    `- [Agentic Resource Discovery (ARD)](${siteUrl}/.well-known/ard.json): Manifesto JSON-LD de descoberta de recursos agênticos.`,
    `- [Feed XML de Produtos](${siteUrl}/api/feeds/meta): Catálogo estruturado RSS/XML compatível com Google Shopping e Meta.`,
    `- [Sitemap XML](${siteUrl}/sitemap.xml): Mapa completo e dinâmico das páginas públicas da loja.`,
    `- [Robots.txt](${siteUrl}/robots.txt): Diretivas de rastreamento para buscadores e agentes de IA.`,
    '',
  ];

  return new NextResponse(sections.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
