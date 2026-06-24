-- Roles
CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

-- Help center
CREATE TABLE public.help_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text,
  icon text,
  sort_order int NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.help_categories TO anon, authenticated;
GRANT ALL ON public.help_categories TO service_role;
ALTER TABLE public.help_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read published categories" ON public.help_categories
  FOR SELECT TO anon, authenticated USING (is_published = true OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin manages categories" ON public.help_categories
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.help_articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.help_categories(id) ON DELETE CASCADE,
  slug text NOT NULL,
  title text NOT NULL,
  excerpt text,
  content text NOT NULL,
  is_published boolean NOT NULL DEFAULT true,
  views int NOT NULL DEFAULT 0,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (category_id, slug)
);
CREATE INDEX help_articles_category_idx ON public.help_articles(category_id);
GRANT SELECT ON public.help_articles TO anon, authenticated;
GRANT ALL ON public.help_articles TO service_role;
ALTER TABLE public.help_articles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read published articles" ON public.help_articles
  FOR SELECT TO anon, authenticated USING (is_published = true OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin manages articles" ON public.help_articles
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER set_help_categories_updated_at BEFORE UPDATE ON public.help_categories
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER set_help_articles_updated_at BEFORE UPDATE ON public.help_articles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Seed initial content
INSERT INTO public.help_categories (slug, name, description, icon, sort_order) VALUES
  ('comecando', 'Começando', 'Primeiros passos na Gl1tch Store', 'Rocket', 1),
  ('pedidos-pagamentos', 'Pedidos e Pagamentos', 'Dúvidas sobre compras, métodos e reembolsos', 'CreditCard', 2),
  ('keys-produtos', 'Keys e Produtos', 'Como receber, ativar e usar suas keys', 'Key', 3),
  ('conta-seguranca', 'Conta e Segurança', 'Login, senha e proteção da sua conta', 'Shield', 4),
  ('suporte', 'Suporte', 'Como abrir chamados e falar com o time', 'LifeBuoy', 5);

INSERT INTO public.help_articles (category_id, slug, title, excerpt, content, sort_order) VALUES
  ((SELECT id FROM public.help_categories WHERE slug='comecando'), 'como-criar-conta', 'Como criar minha conta', 'Passo a passo para criar sua conta na Gl1tch.', E'Acesse a página de login e clique em **Entrar com Google**. Em poucos segundos sua conta estará pronta e você poderá acessar pedidos, keys e suporte.', 1),
  ((SELECT id FROM public.help_categories WHERE slug='pedidos-pagamentos'), 'metodos-de-pagamento', 'Quais métodos de pagamento são aceitos?', 'PIX, cartão e mais.', E'Aceitamos **PIX**, **cartão de crédito** e demais métodos disponíveis no checkout. O PIX é confirmado em segundos.', 1),
  ((SELECT id FROM public.help_categories WHERE slug='keys-produtos'), 'onde-encontrar-keys', 'Onde encontro minhas keys?', 'Suas keys ficam em /keys após a aprovação.', E'Assim que o pagamento for aprovado, suas keys aparecem em **Minhas Keys**. Você pode copiá-las e ver a validade.', 1),
  ((SELECT id FROM public.help_categories WHERE slug='conta-seguranca'), 'esqueci-minha-senha', 'Esqueci minha senha', 'Como recuperar acesso.', E'Como usamos login com **Google**, basta entrar novamente com sua conta Google. Não há senha local para recuperar.', 1),
  ((SELECT id FROM public.help_categories WHERE slug='suporte'), 'como-abrir-chamado', 'Como abrir um chamado de suporte', 'Use a área de suporte.', E'Vá em **Suporte**, clique em **Abrir chamado**, descreva o problema e o time responderá pelo chat em tempo real.', 1);