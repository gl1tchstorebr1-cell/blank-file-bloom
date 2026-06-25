
-- 1. Blacklist de clientes
CREATE TABLE public.customer_blacklist (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT,
  cpf TEXT,
  reason TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'block' CHECK (severity IN ('warn','block')),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT customer_blacklist_email_or_cpf CHECK (email IS NOT NULL OR cpf IS NOT NULL)
);
CREATE UNIQUE INDEX customer_blacklist_email_uidx ON public.customer_blacklist (lower(email)) WHERE email IS NOT NULL;
CREATE UNIQUE INDEX customer_blacklist_cpf_uidx ON public.customer_blacklist (cpf) WHERE cpf IS NOT NULL;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.customer_blacklist TO authenticated;
GRANT ALL ON public.customer_blacklist TO service_role;
ALTER TABLE public.customer_blacklist ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin manages blacklist" ON public.customer_blacklist FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER set_customer_blacklist_updated_at BEFORE UPDATE ON public.customer_blacklist
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 2. Saúde de contas compartilhadas
CREATE TABLE public.account_health_events (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  key_id UUID NOT NULL REFERENCES public.product_keys(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('password_changed','simultaneous_access','needs_replacement','replaced','ok')),
  notes TEXT,
  reported_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX account_health_key_idx ON public.account_health_events (key_id);
CREATE INDEX account_health_unresolved_idx ON public.account_health_events (created_at DESC) WHERE resolved_at IS NULL;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.account_health_events TO authenticated;
GRANT ALL ON public.account_health_events TO service_role;
ALTER TABLE public.account_health_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin manages account health" ON public.account_health_events FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER set_account_health_updated_at BEFORE UPDATE ON public.account_health_events
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 3. Settings padrão para alertas e webhook
INSERT INTO public.settings (key, value) VALUES
  ('alerts', jsonb_build_object('discord_webhook_url','', 'low_stock_threshold', 5, 'enabled', true)),
  ('mercadopago', jsonb_build_object('access_token','', 'webhook_secret',''))
ON CONFLICT (key) DO NOTHING;
