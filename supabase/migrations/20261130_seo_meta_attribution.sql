-- ============================================================================
-- MIGRAÇÃO: Atribuição UTM / Meta Ads + Configurações de Pixel, CAPI e SEO
-- ============================================================================

ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS attribution JSONB;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS meta_purchase_sent_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_orders_meta_purchase_pending
  ON public.orders (payment_status)
  WHERE meta_purchase_sent_at IS NULL;

CREATE TABLE IF NOT EXISTS public.marketing_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  pixel_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  meta_pixel_id TEXT,
  meta_domain_verification TEXT,
  google_site_verification TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

GRANT SELECT ON public.marketing_settings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.marketing_settings TO authenticated;
ALTER TABLE public.marketing_settings ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'trg_marketing_settings_updated_at'
  ) THEN
    CREATE TRIGGER trg_marketing_settings_updated_at
      BEFORE UPDATE ON public.marketing_settings
      FOR EACH ROW EXECUTE FUNCTION private.touch_updated_at();
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'marketing_settings'
      AND policyname = 'Leitura publica de marketing_settings'
  ) THEN
    CREATE POLICY "Leitura publica de marketing_settings"
      ON public.marketing_settings
      FOR SELECT
      TO anon, authenticated
      USING (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'marketing_settings'
      AND policyname = 'Admin insercao de marketing_settings'
  ) THEN
    CREATE POLICY "Admin insercao de marketing_settings"
      ON public.marketing_settings
      FOR INSERT
      TO authenticated
      WITH CHECK ((SELECT private.is_admin()));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'marketing_settings'
      AND policyname = 'Admin atualizacao de marketing_settings'
  ) THEN
    CREATE POLICY "Admin atualizacao de marketing_settings"
      ON public.marketing_settings
      FOR UPDATE
      TO authenticated
      USING ((SELECT private.is_admin()))
      WITH CHECK ((SELECT private.is_admin()));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'marketing_settings'
      AND policyname = 'Admin exclusao de marketing_settings'
  ) THEN
    CREATE POLICY "Admin exclusao de marketing_settings"
      ON public.marketing_settings
      FOR DELETE
      TO authenticated
      USING ((SELECT private.is_admin()));
  END IF;
END $$;

INSERT INTO public.marketing_settings (id)
VALUES ('default')
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.marketing_secrets (
  id TEXT PRIMARY KEY DEFAULT 'default',
  meta_capi_access_token TEXT,
  meta_test_event_code TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

REVOKE ALL ON public.marketing_secrets FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.marketing_secrets TO service_role;
ALTER TABLE public.marketing_secrets ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'trg_marketing_secrets_updated_at'
  ) THEN
    CREATE TRIGGER trg_marketing_secrets_updated_at
      BEFORE UPDATE ON public.marketing_secrets
      FOR EACH ROW EXECUTE FUNCTION private.touch_updated_at();
  END IF;
END $$;

INSERT INTO public.marketing_secrets (id)
VALUES ('default')
ON CONFLICT (id) DO NOTHING;
