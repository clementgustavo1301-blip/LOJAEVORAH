-- ============================================================================
-- MIGRAÇÃO: Sistema de Avaliações Reais + Trigger Automático de Média/Contagem
-- ============================================================================

ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'approved' CHECK (status IN ('pending', 'approved', 'rejected'));
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'store';

CREATE INDEX IF NOT EXISTS idx_reviews_product_status_created
  ON public.reviews (product_id, status, created_at DESC);

CREATE OR REPLACE FUNCTION private.sync_product_review_stats()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  target_product_id TEXT;
BEGIN
  target_product_id := COALESCE(NEW.product_id, OLD.product_id);

  IF target_product_id IS NOT NULL THEN
    UPDATE public.products p
    SET
      reviews_count = stats.cnt,
      rating = stats.avg_rating
    FROM (
      SELECT
        COUNT(*)::INTEGER AS cnt,
        COALESCE(ROUND(AVG(r.rating)::NUMERIC, 2), 0.00) AS avg_rating
      FROM public.reviews r
      WHERE r.product_id = target_product_id
        AND r.status = 'approved'
    ) stats
    WHERE p.id = target_product_id;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.product_id IS DISTINCT FROM NEW.product_id THEN
    UPDATE public.products p
    SET
      reviews_count = stats.cnt,
      rating = stats.avg_rating
    FROM (
      SELECT
        COUNT(*)::INTEGER AS cnt,
        COALESCE(ROUND(AVG(r.rating)::NUMERIC, 2), 0.00) AS avg_rating
      FROM public.reviews r
      WHERE r.product_id = OLD.product_id
        AND r.status = 'approved'
    ) stats
    WHERE p.id = OLD.product_id;
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$;

REVOKE ALL ON FUNCTION private.sync_product_review_stats() FROM PUBLIC;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'trg_reviews_sync_product_stats'
  ) THEN
    CREATE TRIGGER trg_reviews_sync_product_stats
      AFTER INSERT OR UPDATE OR DELETE ON public.reviews
      FOR EACH ROW EXECUTE FUNCTION private.sync_product_review_stats();
  END IF;
END $$;

GRANT SELECT ON public.reviews TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.reviews TO authenticated;

ALTER POLICY "Leitura pública de avaliações"
  ON public.reviews
  USING (status = 'approved' OR (SELECT private.is_admin()));

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'reviews'
      AND policyname = 'Admin insercao de avaliacoes'
  ) THEN
    CREATE POLICY "Admin insercao de avaliacoes"
      ON public.reviews
      FOR INSERT
      TO authenticated
      WITH CHECK ((SELECT private.is_admin()));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'reviews'
      AND policyname = 'Admin atualizacao de avaliacoes'
  ) THEN
    CREATE POLICY "Admin atualizacao de avaliacoes"
      ON public.reviews
      FOR UPDATE
      TO authenticated
      USING ((SELECT private.is_admin()))
      WITH CHECK ((SELECT private.is_admin()));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'reviews'
      AND policyname = 'Admin exclusao de avaliacoes'
  ) THEN
    CREATE POLICY "Admin exclusao de avaliacoes"
      ON public.reviews
      FOR DELETE
      TO authenticated
      USING ((SELECT private.is_admin()));
  END IF;
END $$;

UPDATE public.products p
SET
  reviews_count = COALESCE(stats.cnt, 0),
  rating = COALESCE(stats.avg_rating, 0.00)
FROM (
  SELECT
    p2.id,
    COUNT(r.id)::INTEGER AS cnt,
    COALESCE(ROUND(AVG(r.rating)::NUMERIC, 2), 0.00) AS avg_rating
  FROM public.products p2
  LEFT JOIN public.reviews r
    ON r.product_id = p2.id
   AND r.status = 'approved'
  GROUP BY p2.id
) stats
WHERE p.id = stats.id;

ALTER TABLE public.products ALTER COLUMN rating SET DEFAULT 0.00;
ALTER TABLE public.products ALTER COLUMN reviews_count SET DEFAULT 0;
