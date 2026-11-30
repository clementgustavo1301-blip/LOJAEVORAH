import { NextResponse } from 'next/server';
import { getPublicMarketingConfig } from '@/lib/marketing-config-server';

export async function GET() {
  const cfg = await getPublicMarketingConfig();

  return NextResponse.json(
    {
      pixelEnabled: cfg.pixelEnabled,
      metaPixelId: cfg.pixelEnabled ? cfg.metaPixelId : null,
    },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
      },
    }
  );
}
