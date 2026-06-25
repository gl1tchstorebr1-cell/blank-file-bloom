
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS is_paused boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS pause_reason text;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS customer_tag text CHECK (customer_tag IN ('vip','problematico','reincidente','confiavel'));

CREATE TABLE IF NOT EXISTS public.restock_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  email text NOT NULL,
  notified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_restock_notifications_product ON public.restock_notifications(product_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.restock_notifications TO authenticated;
GRANT INSERT ON public.restock_notifications TO anon;
GRANT ALL ON public.restock_notifications TO service_role;
ALTER TABLE public.restock_notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can subscribe to restock" ON public.restock_notifications
  FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Admins manage restock notifications" ON public.restock_notifications
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE IF NOT EXISTS public.key_replacements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  original_key_id uuid REFERENCES public.product_keys(id) ON DELETE SET NULL,
  new_key_id uuid REFERENCES public.product_keys(id) ON DELETE SET NULL,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  reason text,
  replaced_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_key_replacements_product ON public.key_replacements(product_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.key_replacements TO authenticated;
GRANT ALL ON public.key_replacements TO service_role;
ALTER TABLE public.key_replacements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage key replacements" ON public.key_replacements
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
