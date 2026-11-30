import { NextResponse } from 'next/server';
import { fetchProducts } from '@/lib/api';
import { getSiteUrl, sanitizeSeoText, toAbsoluteUrl } from '@/lib/site-seo';

export const dynamic = 'force-dynamic';

function escapeXml(raw: string | number | undefined | null): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Feed XML Oficial (RSS 2.0 + namespace Google/Meta `g:`) para:
 * - Meta Commerce Manager (Advantage+ Catalog Ads, Remarketing Dinâmico e Instagram Shopping)
 * - Google Merchant Center (Shopping Orgânico e Performance Max)
 */
export async function GET() {
  const siteUrl = getSiteUrl();
  const products = await fetchProducts({ fresh: true }).catch(() => []);

  const itemsXml = products
    .filter((product) => Boolean(product.id && product.slug && product.name))
    .map((product) => {
      const regularPrice = Number(product.price || 0);
      const promoPrice =
        product.promotionalPrice && product.promotionalPrice < regularPrice
          ? Number(product.promotionalPrice)
          : null;

      const productUrl = `${siteUrl}/produto/${encodeURIComponent(product.slug)}`;
      const images = (product.images?.length ? product.images : ['/images/hero-campaign-1.jpg']).map(
        (img) => toAbsoluteUrl(img, siteUrl)
      );
      const primaryImage = images[0];
      const additionalImages = images.slice(1, 10);

      const description =
        sanitizeSeoText(product.description, 900) ||
        `${product.name} em ${product.material || 'Aço Cirúrgico 316L'} à prova d'água, hipoalergênica e com Garantia Vitalícia EVORAH.`;

      const categoryLabel = product.category?.name || 'Joias em Aço Cirúrgico 316L';

      return `    <item>
      <g:id>${escapeXml(product.id)}</g:id>
      <g:item_group_id>${escapeXml(product.id)}</g:item_group_id>
      <g:title>${escapeXml(product.name.slice(0, 150))}</g:title>
      <g:description>${escapeXml(description)}</g:description>
      <g:link>${escapeXml(productUrl)}</g:link>
      <g:image_link>${escapeXml(primaryImage)}</g:image_link>
${additionalImages
  .map((img) => `      <g:additional_image_link>${escapeXml(img)}</g:additional_image_link>`)
  .join('\n')}
      <g:brand>EVORAH</g:brand>
      <g:condition>new</g:condition>
      <g:availability>in stock</g:availability>
      <g:identifier_exists>no</g:identifier_exists>
      <g:google_product_category>Apparel &amp; Accessories &gt; Jewelry</g:google_product_category>
      <g:product_type>${escapeXml(`Joias > ${categoryLabel}`)}</g:product_type>
      <g:material>${escapeXml(product.material || 'Aço Cirúrgico 316L')}</g:material>
      <g:age_group>adult</g:age_group>
      <g:gender>unisex</g:gender>
      <g:price>${regularPrice.toFixed(2)} BRL</g:price>
${promoPrice ? `      <g:sale_price>${promoPrice.toFixed(2)} BRL</g:sale_price>\n` : ''}      <g:shipping>
        <g:country>BR</g:country>
        <g:service>Expresso Segurado</g:service>
        <g:price>0.00 BRL</g:price>
      </g:shipping>
      <g:custom_label_0>${product.isBestSeller ? 'best_seller' : 'catalog'}</g:custom_label_0>
      <g:custom_label_1>${product.isNew ? 'new_arrival' : 'permanent'}</g:custom_label_1>
    </item>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>EVORAH EXPERIENCE — Catálogo Oficial de Joias</title>
    <link>${escapeXml(siteUrl)}</link>
    <description>Joias contemporâneas em Aço Cirúrgico 316L e Prata 925 à prova d&apos;água com Garantia Vitalícia.</description>
${itemsXml}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=3600',
    },
  });
}
