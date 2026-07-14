-- 1) settings: remover leitura pública (expunha token do Mercado Pago)
DROP POLICY IF EXISTS "Public read settings" ON public.settings;
-- (a policy "Admin manages settings" já cobre leitura/escrita para admins;
--  Edge/webhook usa service_role, que ignora RLS)
REVOKE SELECT ON public.settings FROM anon;

-- 2) SECURITY DEFINER: revogar EXECUTE de public/anon.
--    has_role é chamado apenas dentro de policies (rodam como o definer).
--    handle_new_user e set_ticket_code são triggers — não precisam de EXECUTE público.
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.set_ticket_code() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM PUBLIC, anon, authenticated;