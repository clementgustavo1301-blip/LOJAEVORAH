import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { getAuthorizedAdminDb } from '@/lib/admin-api-auth';
import { invalidateProductsCache } from '@/lib/api';

const VALID_STATUSES = new Set(['pending', 'approved', 'rejected']);
const VALID_SOURCES = new Set(['store', 'verified_order', 'whatsapp', 'instagram']);

function revalidateStorefrontReviews(productSlug?: string | null) {
  invalidateProductsCache();
  revalidateTag('products');
  revalidatePath('/', 'layout');
  revalidatePath('/');
  revalidatePath('/produtos');
  revalidatePath('/produto/[slug]', 'page');
  if (productSlug) {
    revalidatePath(`/produto/${productSlug}`);
  }
}

export async function GET() {
  try {
    const { db, error: authError } = await getAuthorizedAdminDb();
    if (authError || !db) return authError!;

    const [reviewsRes, productsRes] = await Promise.all([
      db
        .from('reviews')
        .select(
          'id, product_id, author_name, rating, comment, verified, status, source, created_at, product:products(id, name, slug)'
        )
        .order('created_at', { ascending: false })
        .limit(200),
      db
        .from('products')
        .select('id, name, slug, rating, reviews_count')
        .order('created_at', { ascending: false }),
    ]);

    if (reviewsRes.error) {
      return NextResponse.json({ error: reviewsRes.error.message }, { status: 500 });
    }

    const reviews = (reviewsRes.data || []).map((row) => {
      const r = row as {
        id: string;
        product_id: string;
        author_name: string;
        rating: number;
        comment?: string | null;
        verified?: boolean;
        status?: string;
        source?: string;
        created_at: string;
        product?: { id?: string; name?: string; slug?: string } | Array<{ id?: string; name?: string; slug?: string }> | null;
      };
      const prodObj = Array.isArray(r.product) ? r.product[0] : r.product;
      return {
        id: String(r.id),
        productId: String(r.product_id),
        productName: prodObj?.name ? String(prodObj.name) : 'Produto',
        productSlug: prodObj?.slug ? String(prodObj.slug) : '',
        authorName: String(r.author_name || 'Cliente'),
        rating: Number(r.rating || 5),
        comment: String(r.comment || ''),
        verified: Boolean(r.verified),
        status: String(r.status || 'approved'),
        source: String(r.source || 'store'),
        createdAt: String(r.created_at),
      };
    });

    const products = (productsRes.data || []).map((p) => ({
      id: String(p.id),
      name: String(p.name),
      slug: String(p.slug),
      rating: Number(p.rating || 0),
      reviewsCount: Number(p.reviews_count || 0),
    }));

    return NextResponse.json(
      { reviews, products },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erro ao listar avaliações.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const { db, error: authError } = await getAuthorizedAdminDb();
    if (authError || !db) return authError!;

    const body = await req.json().catch(() => null);
    const productId = String(body?.productId || '').trim();
    const authorName = String(body?.authorName || '').trim().slice(0, 60);
    const comment = String(body?.comment || '').trim().slice(0, 600);
    const rating = Math.floor(Number(body?.rating));
    const rawSource = String(body?.source || 'whatsapp').trim();
    const source = VALID_SOURCES.has(rawSource) ? rawSource : 'whatsapp';
    const verified = body?.verified !== false;

    if (!productId) {
      return NextResponse.json({ error: 'Selecione um produto.' }, { status: 400 });
    }
    if (authorName.length < 2) {
      return NextResponse.json({ error: 'Informe o nome do cliente.' }, { status: 400 });
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return NextResponse.json({ error: 'Nota inválida (1 a 5).' }, { status: 400 });
    }
    if (comment.length < 5) {
      return NextResponse.json({ error: 'Informe o comentário da avaliação.' }, { status: 400 });
    }

    const insertPayload = {
      product_id: productId,
      user_id: null,
      author_name: authorName,
      rating,
      comment,
      verified,
      status: 'approved',
      source,
    };

    const { data, error } = await db
      .from('reviews')
      .insert(insertPayload)
      .select(
        'id, product_id, author_name, rating, comment, verified, status, source, created_at, product:products(id, name, slug)'
      )
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || 'Erro ao salvar avaliação.' },
        { status: 500 }
      );
    }

    const row = data as {
      id: string;
      product_id: string;
      author_name: string;
      rating: number;
      comment?: string | null;
      verified?: boolean;
      status?: string;
      source?: string;
      created_at: string;
      product?: { name?: string; slug?: string } | Array<{ name?: string; slug?: string }> | null;
    };
    const prodObj = Array.isArray(row.product) ? row.product[0] : row.product;

    revalidateStorefrontReviews(prodObj?.slug);

    return NextResponse.json(
      {
        review: {
          id: String(row.id),
          productId: String(row.product_id),
          productName: prodObj?.name ? String(prodObj.name) : 'Produto',
          productSlug: prodObj?.slug ? String(prodObj.slug) : '',
          authorName: String(row.author_name),
          rating: Number(row.rating),
          comment: String(row.comment || ''),
          verified: Boolean(row.verified),
          status: String(row.status || 'approved'),
          source: String(row.source || source),
          createdAt: String(row.created_at),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erro ao cadastrar avaliação.' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const { db, error: authError } = await getAuthorizedAdminDb();
    if (authError || !db) return authError!;

    const body = await req.json().catch(() => null);
    const id = String(body?.id || '').trim();
    if (!id) {
      return NextResponse.json({ error: 'ID da avaliação é obrigatório.' }, { status: 400 });
    }

    const updatePayload: Record<string, unknown> = {};
    if (typeof body?.status === 'string' && VALID_STATUSES.has(body.status)) {
      updatePayload.status = body.status;
    }
    if (typeof body?.verified === 'boolean') {
      updatePayload.verified = body.verified;
    }
    if (typeof body?.comment === 'string' && body.comment.trim().length >= 5) {
      updatePayload.comment = body.comment.trim().slice(0, 600);
    }
    if (typeof body?.rating === 'number' && Number.isInteger(body.rating) && body.rating >= 1 && body.rating <= 5) {
      updatePayload.rating = body.rating;
    }

    if (Object.keys(updatePayload).length === 0) {
      return NextResponse.json({ error: 'Nenhum campo válido enviado.' }, { status: 400 });
    }

    const { data, error } = await db
      .from('reviews')
      .update(updatePayload)
      .eq('id', id)
      .select('id, status, verified, product:products(slug)')
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!data) {
      return NextResponse.json({ error: 'Avaliação não encontrada.' }, { status: 404 });
    }

    const row = data as {
      id: string;
      status: string;
      verified: boolean;
      product?: { slug?: string } | Array<{ slug?: string }> | null;
    };
    const prodObj = Array.isArray(row.product) ? row.product[0] : row.product;

    revalidateStorefrontReviews(prodObj?.slug);

    return NextResponse.json({ updated: true, id: row.id, status: row.status, verified: row.verified });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erro ao atualizar avaliação.' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { db, error: authError } = await getAuthorizedAdminDb();
    if (authError || !db) return authError!;

    const queryId = req.nextUrl.searchParams.get('id');
    const body = queryId ? null : await req.json().catch(() => null);
    const id = String(queryId || body?.id || '').trim();

    if (!id) {
      return NextResponse.json({ error: 'ID da avaliação é obrigatório.' }, { status: 400 });
    }

    const { data, error } = await db
      .from('reviews')
      .delete()
      .eq('id', id)
      .select('id, product:products(slug)')
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!data) {
      return NextResponse.json({ error: 'Avaliação não encontrada.' }, { status: 404 });
    }

    const row = data as {
      id: string;
      product?: { slug?: string } | Array<{ slug?: string }> | null;
    };
    const prodObj = Array.isArray(row.product) ? row.product[0] : row.product;

    revalidateStorefrontReviews(prodObj?.slug);

    return NextResponse.json({ deleted: true, id: row.id });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erro ao excluir avaliação.' },
      { status: 500 }
    );
  }
}
