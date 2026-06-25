# Plano: trazer a loja gl1tchstore para dentro do projeto Lovable

Hoje você tem dois sistemas separados:
- **Mginex** (`gl1tchstore.mginex.site`) — vitrine pública da loja (template Delux V2.0, gerado pelo "Gerar código (Editor Local)").
- **Lovable** (este projeto) — painel admin + área do cliente + backend (Lovable Cloud / Supabase) que já fizemos juntos.

A ideia é unificar tudo aqui: a vitrine vira **rotas públicas** deste projeto, lendo direto do mesmo banco que o admin já usa. Mginex deixa de existir no fluxo.

## Sobre o "Gerar código local" da Mginex

O botão exporta os arquivos do template (HTML/CSS/JS estáticos nas pastas `components/`, `layouts/`, `pages/`, `scripts/`, `styles/` que aparecem no print). **Não dá pra colar isso aqui como está** — este projeto é TanStack Start + React + Tailwind v4, não HTML estático. Mas serve perfeitamente como **referência visual**: a gente reconstrói o mesmo layout em React, ligado ao banco real.

## Etapas

### 1. Exportar o template da Mginex (você faz)
Clica em **Gerar código (Editor Local)** no template "Delux V2.0", baixa o ZIP e me manda aqui. Vou usar para replicar:
- Paleta de cores, tipografia, espaçamentos
- Layout da home, página de produto, carrinho, checkout
- Componentes (header, footer, cards de produto, banners)

### 2. Criar as rotas públicas da loja
Novas rotas em `src/routes/` (públicas, sem `_authenticated`):
- `/` — virá a home da loja (substitui a landing atual)
- `/loja` ou `/produtos` — catálogo com filtros por categoria
- `/produto/$slug` — página de detalhe do produto
- `/carrinho` — carrinho (localStorage até o checkout)
- `/checkout` — finaliza pagamento via Mercado Pago (webhook já existe em `api/public/webhooks/mercadopago`)

Header/footer compartilhados num layout público novo.

### 3. Reaproveitar o backend existente
Não precisa mexer no banco — já temos:
- `products`, `product_categories`, `keys`, `coupons`, `orders`, `user_coupons`
- Webhook do Mercado Pago entregando keys automaticamente
- Sistema de cupons, reviews, indicações

A vitrine só vai **ler** desses dados via Supabase client (com policies `anon` SELECT nos produtos ativos).

### 4. Migrar conteúdo da Mginex
- Produtos, imagens, preços, descrições → importados pra tabela `products` (faço script de seed se você me passar um export/JSON, ou cadastro manual pelo admin).
- Categorias → `product_categories`.

### 5. Apontar o domínio
Quando estiver pronto, publicamos aqui no Lovable e você aponta `gl1tchstore.com.br` (ou o domínio que usar) pra este projeto. A Mginex pode ser desativada.

## O que preciso de você agora

1. **Exporta o ZIP** do "Delux V2.0" pelo botão *Gerar código (Editor Local)* e anexa aqui.
2. Confirma: a home atual do Lovable (landing institucional) pode ser **substituída** pela home da loja? Ou quer manter as duas (ex.: `/` institucional, `/loja` vitrine)?
3. Tem export dos produtos/categorias da Mginex (CSV, JSON, print do admin), ou começamos do zero cadastrando pelo painel admin daqui?

Assim que mandar o ZIP + responder essas duas perguntas, eu começo pela **Etapa 2** (estrutura das rotas + layout público replicando o visual do template).