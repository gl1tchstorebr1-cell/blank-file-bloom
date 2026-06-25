
DROP POLICY IF EXISTS "Anyone can subscribe to restock" ON public.restock_notifications;
CREATE POLICY "Anyone can subscribe to restock" ON public.restock_notifications
  FOR INSERT TO anon, authenticated
  WITH CHECK (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' AND notified_at IS NULL);
