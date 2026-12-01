import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { createSupabaseAdminClient, createSupabaseServerClient } from '@/lib/supabase/server';
import { invalidateProductsCache } from '@/lib/api';
import {
  checkRateLimit,
  getClientIp,
  isHoneypotTripped,
  isTrustedSameOrigin,
  rateLimitExceededResponse,
  verifyTurnstileToken,
} from '@/lib/security-guard';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const cleanSlug = decodeURIComponent(slug || '').trim();
  if (!cleanSlug) {
    return NextResponse.json({ reviews: [], average: 0, count: 0 }, { status: 400 });
  }

  const db = createSupabaseAdminClient() || (await createSupabaseServerClient());
  if (!db) {
    return NextResponse.json({ reviews: [], average: 0, count: 0 });
  }

  const { data: product } = await db
    .from('products')
    .select('id, rating, reviews_count')
    .eq('slug', cleanSlug)
    .maybeSingle();

  if (!product) {
    return NextResponse.json({ reviews: [], average: 0, count: 0 }, { status: 404 });
  }

  const { data: rows } = await db
    .from('reviews')
    .select('id, product_id, author_name, rating, comment, verified, status, source, created_at')
    .eq('product_id', product.id)
    .eq('status', 'approved')
    .order('created_at', { ascending: false })
    .limit(50);

  const reviews = (rows || []).map((r) => ({
    id: String(r.id),
    productId: String(r.product_id),
    authorName: String(r.author_name || 'Cliente EVORAH'),
    rating: Math.max(1, Math.min(5, Number(r.rating || 5))),
    comment: String(r.comment || ''),
    verified: Boolean(r.verified),
    status: String(r.status || 'approved'),
    source: String(r.source || 'store'),
    createdAt: String(r.created_at),
  }));

  return NextResponse.json(
    {
      reviews,
      average: Number(product.rating || 0),
      count: Number(product.reviews_count || reviews.length),
    },
    { headers: { 'Cache-Control': 'no-store, max-age=0' } }
  );
}

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  if (!isTrustedSameOrigin(req)) {
    return NextResponse.json({ error: 'Origem da requisição não autorizada.' }, { status: 403 });
  }

  const clientIp = getClientIp(req);
  const rate = checkRateLimit({
    scope: 'product_reviews_post',
    identifier: clientIp,
    limit: 5,
    windowMs: 30 * 60 * 1000,
  });
  if (!rate.allowed) {
    return rateLimitExceededResponse(
      rate.retryAfterSeconds,
      'Muitas avaliações enviadas em sequência. Tente novamente em alguns minutos.'
    );
  }

  try {
    const { slug } = await context.params;
    const cleanSlug = decodeURIComponent(slug || '').trim();
    const body = await req.json().catch(() => null);

    if (!body || isHoneypotTripped(body)) {
      return NextResponse.json({ error: 'Requisição bloqueada pela proteção anti-robô.' }, { status: 400 });
    }

    const turnstile = await verifyTurnstileToken(body.captchaToken, clientIp);
    if (!turnstile.ok) {
      return NextResponse.json(
        { error: turnstile.error || 'Complete a verificação anti-robô.' },
        { status: 400 }
      );
    }

    const authorName = String(body.authorName || '').trim().slice(0, 60);
    const comment = String(body.comment || '').trim().slice(0, 600);
    const rating = Math.floor(Number(body.rating));

    if (authorName.length < 2) {
      return NextResponse.json({ error: 'Informe seu nome (mínimo 2 caracteres).' }, { status: 400 });
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return NextResponse.json({ error: 'Selecione uma nota entre 1 e 5 estrelas.' }, { status: 400 });
    }
    if (comment.length < 10) {
      return NextResponse.json(
        { error: 'Escreva um breve comentário (mínimo 10 caracteres).' },
        { status: 400 }
      );
    }

    const adminDb = createSupabaseAdminClient();
    if (!adminDb) {
      return NextResponse.json({ error: 'Serviço de avaliações indisponível.' }, { status: 503 });
    }

    const { data: product } = await adminDb
      .from('products')
      .select('id, slug')
      .eq('slug', cleanSlug)
      .maybeSingle();

    if (!product) {
      return NextResponse.json({ error: 'Produto não encontrado.' }, { status: 404 });
    }

    // Verifica se o cliente está autenticado e tem pedido pago com este produto
    let userId: string | null = null;
    let verifiedBuyer = false;

    try {
      const serverClient = await createSupabaseServerClient();
      const authRes = serverClient ? await serverClient.auth.getUser() : null;
      const authUser = authRes?.data?.user || null;
      if (authUser) {
        userId = authUser.id;
        const { data: paidOrders } = await adminDb
          .from('orders')
          .select('id, items:order_items(product_id)')
          .eq('payment_status', 'PAID')
          .or(
            authUser.email
              ? `user_id.eq.${authUser.id},customer_email.ilike.${authUser.email}`
              : `user_id.eq.${authUser.id}`
          )
          .limit(25);

        if (Array.isArray(paidOrders)) {
          verifiedBuyer = paidOrders.some((ord) => {
            const items = (ord as { items?: Array<{ product_id?: string | null }> }).items;
            return Array.isArray(items) && items.some((it) => it.product_id === product.id);
          });
        }
      }
    } catch {
      verifiedBuyer = false;
    }

    const nextStatus = verifiedBuyer ? 'approved' : 'pending';
    const nextSource = verifiedBuyer ? 'verified_order' : 'store';

    const insertPayload = {
      product_id: product.id,
      user_id: userId,
      author_name: authorName,
      rating,
      comment,
      verified: verifiedBuyer,
      status: nextStatus,
      source: nextSource,
    };

    const { data: inserted, error } = await adminDb
      .from('reviews')
      .insert(insertPayload)
      .select('id, product_id, author_name, rating, comment, verified, status, source, created_at')
      .single();

    if (error || !inserted) {
      return NextResponse.json(
        { error: error?.message || 'Não foi possível salvar sua avaliação.' },
        { status: 500 }
      );
    }

    if (nextStatus === 'approved') {
      invalidateProductsCache();
      revalidateTag('products');
      revalidatePath('/');
      revalidatePath('/produtos');
      revalidatePath(`/produto/${product.slug}`);
    }

    return NextResponse.json(
      {
        published: nextStatus === 'approved',
        review: {
          id: String(inserted.id),
          productId: String(inserted.product_id),
          authorName: String(inserted.author_name),
          rating: Number(inserted.rating),
          comment: String(inserted.comment || ''),
          verified: Boolean(inserted.verified),
          status: String(inserted.status),
          source: String(inserted.source),
          createdAt: String(inserted.created_at),
        },
        message:
          nextStatus === 'approved'
            ? 'Avaliação verificada publicada com sucesso!'
            : 'Avaliação enviada! Assim que for aprovada pela curadoria EVORAH ela aparecerá aqui.',
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erro ao enviar avaliação.' },
      { status: 500 }
    );
  }
}
