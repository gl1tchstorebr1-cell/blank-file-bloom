
-- 1) Como criar minha conta
UPDATE public.help_articles SET excerpt = 'Passo a passo completo para criar sua conta na Gl1tch Store, ativar o e-mail e proteger seu acesso desde o primeiro login.', content = $A$
## Por que ter uma conta?

A conta na **Gl1tch Store** é o seu painel central. É por ela que você acompanha pedidos, recebe suas keys, abre chamados de suporte, acessa cupons e mantém o histórico das suas compras digitais em um único lugar.

Sem uma conta, você até consegue navegar pela loja, mas **não consegue receber produtos digitais com segurança**, já que a entrega passa pelo painel do cliente.

## Passo a passo para criar sua conta

1. Acesse a página inicial da **Gl1tch Store** e clique em **"Entrar"** no topo direito.
2. Clique em **"Criar conta"** para abrir o formulário de cadastro.
3. Informe **nome completo**, **e-mail válido** e uma **senha forte** (mínimo 8 caracteres, com letras, números e um símbolo).
4. Aceite os **Termos de Serviço** e a **Política de Privacidade**.
5. Clique em **"Criar conta"** e aguarde o redirecionamento para o seu painel.

> **Importante:** use um e-mail que você realmente acessa. É por ele que enviamos confirmação de pedido, recuperação de senha e avisos importantes sobre suas keys.

## Boas práticas de segurança

- Use uma **senha exclusiva** para a Gl1tch Store — nunca repita senhas de outros sites.
- Nunca compartilhe seu login com terceiros. Sua conta é **pessoal e intransferível**.
- Se perceber acessos estranhos, troque a senha imediatamente em **Configurações → Segurança**.

## E se eu já tiver conta?

Basta clicar em **"Entrar"**, informar e-mail e senha. Se esqueceu a senha, veja o artigo **"Esqueci minha senha"** na categoria *Conta e Segurança*.
$A$ WHERE slug = 'como-criar-conta';

-- 2) Métodos de pagamento
UPDATE public.help_articles SET excerpt = 'Veja todas as formas de pagamento aceitas, prazos de compensação e o que fazer se o pagamento ficar pendente.', content = $A$
## Formas de pagamento aceitas

A **Gl1tch Store** trabalha com os principais meios de pagamento digitais do Brasil para que você compre da forma mais conveniente:

- **PIX** — aprovação instantânea, disponível 24h, 7 dias por semana.
- **Cartão de crédito** — Visa, Mastercard, Elo e Hiper, com parcelamento conforme o produto.
- **Boleto bancário** — compensação em até 2 dias úteis.
- **Carteiras digitais** — quando habilitadas pelo provedor de pagamento.

## Prazos de aprovação

- **PIX:** liberação automática em segundos após a confirmação.
- **Cartão de crédito:** análise antifraude em poucos minutos na maioria dos casos.
- **Boleto:** o produto só é liberado após a **confirmação bancária**, que pode levar até 2 dias úteis.

> Enquanto o pagamento estiver **pendente**, o pedido fica reservado, mas a key **não é entregue**.

## Segurança das transações

Todos os pagamentos são processados por **gateways certificados (PCI-DSS)**. A Gl1tch Store **não armazena dados de cartão** nos seus servidores — todas as informações sensíveis ficam apenas com o provedor de pagamento.

## E se o pagamento não for aprovado?

1. Verifique se há **limite disponível** no cartão e se os dados foram digitados corretamente.
2. No PIX, confirme se a chave/QR Code utilizado é o gerado para **aquele pedido específico**.
3. Aguarde até **30 minutos**. Se continuar pendente, abra um chamado em **Suporte** com o número do pedido.

## Posso pagar fora da plataforma?

**Não.** Qualquer cobrança fora do checkout oficial é **golpe**. A Gl1tch Store nunca pede pagamento por DM, WhatsApp pessoal ou links externos não publicados no site.
$A$ WHERE slug = 'metodos-de-pagamento';

-- 3) Onde encontrar keys
UPDATE public.help_articles SET excerpt = 'Aprenda onde encontrar suas keys, como copiá-las com segurança e o que fazer caso a entrega demore.', content = $A$
## Acessando suas keys

Todas as keys compradas ficam disponíveis no seu painel, em **"Minhas Keys"**. Cada key é vinculada ao pedido que a originou.

1. Faça login na sua conta.
2. No menu lateral, clique em **"Minhas Keys"**.
3. Localize o produto desejado e clique em **"Revelar key"**.
4. Use o botão **"Copiar"** para enviar a chave para a área de transferência.

## Como funciona a entrega?

A entrega é **100% digital** e, na maioria dos casos, **automática e imediata** após a confirmação do pagamento. Em situações específicas, pode levar até **72 horas úteis**, conforme nossos Termos de Serviço.

O envio pode acontecer por:

- **Painel do cliente** (forma padrão);
- **E-mail cadastrado** na conta;
- **Discord** ou outro canal acordado, quando aplicável.

## Tipos de produto digital

- **Código de Ativação:** chave que libera funções, licenças ou benefícios.
- **Acesso Compartilhado:** login coletivo, sem permissão para alterar dados.
- **Acesso Exclusivo (Full Access):** conta individual, com permissão para trocar senha e e-mail.
- **Acesso via Convite:** convite digital ativado diretamente em sua conta.
- **Produto Aleatório:** itens de caixas misteriosas com conteúdo imprevisível.

> **Atenção:** em produtos de acesso compartilhado, **é proibido alterar senha, e-mail ou idioma**. O descumprimento pode causar **perda do acesso sem reembolso**.

## A key não chegou. E agora?

1. Confirme se o pagamento foi **aprovado** em **"Meus Pedidos"**.
2. Verifique a aba **"Minhas Keys"** e o **e-mail cadastrado** (inclusive spam).
3. Se passou de 72 horas úteis, abra um chamado em **Suporte** anexando o número do pedido.

## Boas práticas

- Teste o produto **assim que receber a key** — a garantia começa a contar a partir da entrega.
- Em caso de problema, **grave um vídeo de tela sem cortes** mostrando o erro. Prints também são aceitos.
- Nunca compartilhe sua key publicamente: ela é **pessoal e de uso único**.
$A$ WHERE slug = 'onde-encontrar-keys';

-- 4) Esqueci minha senha
UPDATE public.help_articles SET excerpt = 'Como recuperar o acesso à sua conta de forma segura, mesmo sem lembrar a senha atual.', content = $A$
## Recuperação de senha em 4 passos

1. Na tela de login, clique em **"Esqueci minha senha"**.
2. Informe o **e-mail cadastrado** na sua conta.
3. Você receberá um **link de redefinição** em poucos minutos. O link é válido por **1 hora**.
4. Clique no link, cadastre uma **nova senha** e confirme.

> Se o e-mail não aparecer, verifique a caixa de **spam** ou **promoções**. Adicione `nao-responda@gl1tch.store` aos seus contatos confiáveis.

## Não tenho mais acesso ao e-mail

Se você perdeu o acesso ao e-mail cadastrado, **não é possível recuperar a senha automaticamente**. Nesse caso:

1. Abra um chamado em **Suporte**.
2. Informe seu **nome completo**, **e-mails antigos**, **últimos pedidos** e qualquer dado que comprove ser o titular.
3. Nosso time fará a verificação manual antes de liberar uma nova forma de acesso.

## Por que minha senha foi recusada?

- A nova senha deve ter **pelo menos 8 caracteres**.
- Recomendamos combinar **letras maiúsculas, minúsculas, números e um símbolo**.
- Evite senhas óbvias como `123456`, datas de nascimento ou o seu próprio nome.

## Dica de segurança

Após redefinir a senha, faça **logout em todos os dispositivos** em **Configurações → Sessões ativas** se você suspeitar que sua conta foi acessada por terceiros.
$A$ WHERE slug = 'esqueci-minha-senha';

-- 5) Como abrir chamado
UPDATE public.help_articles SET excerpt = 'O guia oficial para abrir um chamado de suporte de forma que nosso time resolva o seu caso o mais rápido possível.', content = $A$
## Quando abrir um chamado

Abra um chamado sempre que:

- Sua key **não foi entregue** após o prazo informado;
- O produto **não funciona** conforme o anunciado;
- Você suspeita de **acesso indevido** à sua conta;
- Tem dúvidas sobre **garantia, reembolso ou troca**.

## Como abrir um chamado

1. Acesse **"Suporte"** no menu lateral do seu painel.
2. Clique em **"Novo chamado"**.
3. Escolha a **categoria** (Pedido, Key, Conta, Pagamento, Outro).
4. Vincule o **pedido relacionado**, quando aplicável.
5. Descreva o problema com o máximo de detalhes e **anexe evidências**.
6. Clique em **"Enviar"**. Você receberá um número de protocolo.

## O que enviar para acelerar o atendimento

- **Número do pedido** ou e-mail usado na compra.
- **Print da tela** ou **vídeo curto sem cortes** mostrando o problema.
- **Data e hora** aproximadas em que o erro aconteceu.
- Qual **dispositivo, sistema e navegador** você usou (quando relevante).

> Conforme nossos Termos, o cliente é responsável por **comprovar o erro**. Vídeos sem corte são a forma mais rápida de validarmos uma falha.

## Prazo de resposta

- **Primeira resposta:** geralmente em até **24 horas** dentro do horário de atendimento.
- **Casos simples** (entrega pendente, key revelada): resolução no mesmo dia.
- **Casos complexos** (análise de garantia, reembolso): podem exigir até **7 dias úteis** para conclusão.

## O que não é coberto pelo suporte

De acordo com os Termos de Serviço, **não cobrimos**:

- Bloqueios feitos por terceiros (plataformas, fornecedores externos);
- Mudanças em políticas dos serviços de origem;
- Erros causados por **mau uso** ou tentativa de modificação indevida do produto;
- Pedidos feitos **fora dos canais oficiais** da Gl1tch Store.
$A$ WHERE slug = 'como-abrir-chamado';

-- ===== Novos artigos detalhados =====

-- Helper: pegar IDs de categorias
WITH cats AS (
  SELECT slug, id FROM public.help_categories
)
INSERT INTO public.help_articles (category_id, slug, title, excerpt, content, is_published, sort_order)
SELECT c.id, x.slug, x.title, x.excerpt, x.content, true, x.sort_order
FROM cats c
JOIN (
  VALUES
  ('comecando', 'sobre-a-gl1tch', 'Sobre a Gl1tch Store',
   'Quem somos, o que vendemos e como funciona o ecossistema digital da Gl1tch Store.',
   $A$
## O que é a Gl1tch Store

A **Gl1tch Store** é uma loja digital especializada em **produtos intangíveis**: códigos de ativação, contas, licenças, convites e acessos para plataformas de streaming, jogos, ferramentas e serviços online.

Atuamos como **fornecedora e distribuidora**, conectando você diretamente às soluções tecnológicas que precisa, com **entrega digital rápida** e suporte dedicado.

## O que você encontra na loja

- **Keys de jogos e softwares** com ativação imediata.
- **Acessos compartilhados** para serviços de streaming, com preço reduzido.
- **Contas Full Access** com permissão total de personalização.
- **Convites e códigos exclusivos** para plataformas selecionadas.
- **Caixas misteriosas** com produtos digitais aleatórios.

## Como funciona a entrega

Tudo é **100% digital**. Após o pagamento confirmado, sua key aparece automaticamente no painel **"Minhas Keys"** e/ou é enviada para o e-mail cadastrado. Em casos específicos, o prazo pode ir até **72 horas úteis**.

## Compromissos com você

- **Transparência:** descrições claras, preços visíveis, termos disponíveis.
- **Suporte humano:** time real, em canais oficiais, com prazo definido.
- **Garantia padrão de 7 dias** para falhas comprovadas no acesso inicial.

> A Gl1tch Store **não tem vínculo** com as marcas dos produtos revendidos (Netflix, Discord, Xbox e outras). Atuamos como intermediária da entrega.
$A$, 2),

  ('pedidos-e-pagamentos', 'prazo-de-entrega', 'Prazo de entrega dos produtos',
   'Entenda quando sua key será liberada, o que conta como entrega imediata e quais situações estendem o prazo.',
   $A$
## Entrega 100% digital

Todos os produtos da **Gl1tch Store** são digitais. Nada é enviado pelos Correios. A entrega acontece por:

- **Painel do cliente** (forma padrão e mais rápida);
- **E-mail cadastrado**;
- **Discord** ou outro canal previamente acordado, quando aplicável.

## Prazos oficiais

- **Entrega imediata:** liberação automática logo após a confirmação do pagamento, na grande maioria dos produtos.
- **Prazo máximo:** **72 horas úteis** após o pagamento confirmado, conforme **Cláusula 2** dos Termos de Serviço.

## Por que alguns pedidos demoram mais?

- O produto exige **ativação manual** pelo time (acessos compartilhados, convites raros).
- Estoque temporariamente esgotado, aguardando reposição.
- Validação antifraude adicional em compras de alto valor.

> Você é responsável por **verificar o recebimento e o funcionamento** assim que o produto for entregue. Testes feitos com semanas de atraso podem perder a janela de garantia.

## Atrasos: o que fazer

1. Confirme em **"Meus Pedidos"** se o pagamento aparece como **Aprovado**.
2. Verifique **"Minhas Keys"** e a caixa de entrada (incluindo spam).
3. Se passar das **72 horas úteis**, abra um chamado em **Suporte** com o número do pedido.
$A$, 2),

  ('pedidos-e-pagamentos', 'politica-de-reembolso', 'Política de reembolso',
   'Quando o reembolso é permitido, o que diz o Código de Defesa do Consumidor e como solicitar a análise do seu caso.',
   $A$
## Base legal

O **Art. 49 do Código de Defesa do Consumidor** garante o direito de arrependimento em até **7 dias** após a compra, **desde que o produto não tenha sido utilizado**.

## A regra para produtos digitais

Conforme a **Cláusula 5** dos Termos de Serviço:

- Em produtos com **entrega imediata**, o serviço é considerado **executado no momento do envio**.
- Ao acessar/validar a key entregue, o cliente **renuncia ao direito de arrependimento** sobre aquele produto específico.

> Em outras palavras: depois que a key foi revelada/usada, o reembolso por desistência não se aplica — apenas reembolso por falha comprovada.

## Quando você tem direito a reembolso

- Produto **não entregue** dentro do prazo de 72 horas úteis e sem solução pelo suporte.
- **Falha comprovada** de acesso inicial dentro dos **7 dias de garantia**.
- Falhas que **não foram causadas por mau uso** ou por bloqueio de terceiros.

## Como solicitar

1. Abra um chamado em **Suporte** dentro do prazo de garantia.
2. Envie **vídeo sem cortes** mostrando o erro e o pedido.
3. Aguarde a análise — casos simples são resolvidos em poucos dias úteis.
4. Se aprovado, o estorno acontece pelo **mesmo método de pagamento** utilizado.

## Não geram reembolso

- Mudanças nas políticas da plataforma de origem (Netflix, Xbox etc.);
- Bloqueios feitos por terceiros sem culpa da Gl1tch;
- Tentativas de **modificação indevida** do produto (troca de senha em conta compartilhada, por exemplo);
- Arrependimento após a key ter sido **revelada e validada**.
$A$, 3),

  ('keys-e-produtos', 'tipos-de-produto', 'Tipos de produto digital',
   'Conheça em detalhes cada categoria de produto vendida na Gl1tch Store e o que esperar de cada uma.',
   $A$
## Os 5 tipos de produto digital

Conforme a **Cláusula 1** dos nossos Termos, todo produto vendido se encaixa em uma destas categorias:

### 1. Acesso Compartilhado
Conta com **login coletivo**. Você recebe um usuário e senha para usar normalmente, mas **não pode alterar nenhum dado** (senha, e-mail, idioma, foto).

> Alterar dados de conta compartilhada pode causar **perda imediata do acesso, sem reembolso**.

### 2. Acesso Exclusivo (Full Access)
Conta **individual**, em que você tem total liberdade para alterar **senha, e-mail e demais informações**. A responsabilidade pela segurança passa a ser sua a partir da entrega.

### 3. Código de Ativação
A clássica **key**: uma sequência que libera licenças, funções ou benefícios em uma plataforma externa. Resgatável uma única vez.

### 4. Produto Aleatório
Itens entregues por **sorteio ou caixa misteriosa**, com conteúdo imprevisível. Ao comprar, você concorda com a aleatoriedade do resultado.

### 5. Acesso via Convite
Um **link de convite** enviado diretamente para a conta que você indicar. O convite é ativado e fica permanentemente vinculado àquela conta.

## Qual escolher?

- Quer **economia máxima**? Acesso Compartilhado.
- Quer **liberdade total**? Full Access.
- Quer **emoção**? Produto Aleatório.
- Precisa de uma **licença pontual**? Código de Ativação.
- Convite específico? **Acesso via Convite**.
$A$, 2),

  ('keys-e-produtos', 'garantia-dos-produtos', 'Garantia dos produtos',
   'O que a garantia padrão de 7 dias da Gl1tch Store cobre, o que não cobre e como ativá-la.',
   $A$
## Garantia padrão de 7 dias

Todos os produtos têm **garantia de 7 dias corridos**, contados a partir da **data de entrega** registrada no seu painel — conforme **Cláusula 4** dos Termos de Serviço.

## O que está coberto

- Falhas no **acesso inicial** comprovadas com vídeo/print.
- Keys **inválidas, já utilizadas** ou bloqueadas na origem antes do uso.
- Acessos compartilhados que **não funcionam** na primeira tentativa, dentro das regras de uso.

## O que NÃO está coberto

- **Bloqueios por terceiros** (plataformas, provedores externos, parceiros).
- Mudanças nas **políticas das plataformas** (ex.: Netflix mudou regra de compartilhamento).
- Erros causados por **mau uso**, modificação indevida ou tentativa de transferir o produto.
- Problemas reportados **fora do prazo** de 7 dias.

## Como acionar a garantia

1. Abra um chamado em **Suporte** dentro de 7 dias após a entrega.
2. Anexe **vídeo de tela sem cortes** mostrando o erro de ponta a ponta.
3. Informe o número do pedido e descreva o que tentou fazer.
4. Aguarde a análise — substituições simples costumam sair em horas.

> Dica: **teste o produto assim que receber**. Quanto antes o problema for reportado, mais rápida e tranquila será a análise.
$A$, 3),

  ('conta-e-seguranca', 'proibicoes-e-penalidades', 'Proibições e penalidades',
   'O que é estritamente proibido na Gl1tch Store e quais as consequências de violar nossos Termos.',
   $A$
## Condutas estritamente proibidas

Conforme a **Cláusula 6** dos Termos de Serviço, é proibido:

- **Alterar dados** (senha, e-mail, idioma, foto) de **contas compartilhadas**.
- Praticar **fraudes**, golpes ou abrir chamados com **relatos falsos**.
- **Revender, compartilhar ou modificar** indevidamente produtos adquiridos.
- **Desrespeitar a equipe** ou prejudicar outros usuários da plataforma.
- Usar **chargeback** indevido após receber e validar o produto.

## Penalidades aplicáveis

A Gl1tch Store reserva-se o direito de:

1. **Bloquear o acesso** à sua conta sem aviso prévio;
2. **Negar atendimento** futuro;
3. **Banir definitivamente** o usuário da plataforma;
4. **Cancelar a garantia** dos produtos envolvidos;
5. Em casos graves, **acionar medidas legais** cabíveis.

> O cumprimento dos Termos protege a comunidade inteira — usuários honestos, fornecedores e equipe. Pedimos sua colaboração.

## Discordo de uma penalidade. E agora?

Se você acredita que foi penalizado injustamente, abra um chamado em **Suporte** explicando seu lado com evidências. Toda decisão pode ser **reavaliada manualmente** pelo time responsável.
$A$, 2),

  ('conta-e-seguranca', 'isencao-de-responsabilidade', 'Isenção de responsabilidade',
   'O papel da Gl1tch Store como intermediária, os limites de responsabilidade e o que cabe a você como cliente.',
   $A$
## Nosso papel

A Gl1tch Store atua como **intermediária de distribuição digital**. Isso significa que:

- **Não temos vínculo** com as marcas e plataformas dos produtos revendidos (ex.: Netflix, Discord, Xbox, Steam, entre outras).
- Garantimos **apenas o funcionamento inicial** e o cumprimento da entrega.
- O uso contínuo do produto está sujeito às **regras da plataforma de origem**.

## Sua responsabilidade

- Cumprir as **regras de cada plataforma** ao usar o produto adquirido.
- **Não modificar** dados de contas compartilhadas.
- **Manter sua conta segura** com senha forte e exclusiva.
- **Testar o produto** assim que recebido para acionar a garantia, se necessário.

## Casos em que NÃO somos responsáveis

- Banimentos aplicados pela plataforma de origem por mau uso.
- Mudanças unilaterais de política dos serviços externos.
- Problemas de internet, dispositivo ou software do cliente.
- Compartilhamento da sua key/conta com terceiros.

> A relação entre você e a plataforma de origem (Netflix, Xbox etc.) **não passa pela Gl1tch Store**. Atuamos apenas na entrega do acesso digital.
$A$, 3),

  ('suporte', 'horarios-e-canais', 'Horários e canais oficiais',
   'Onde falar com a Gl1tch Store de forma segura e quais são os horários de atendimento.',
   $A$
## Canais oficiais

O atendimento da **Gl1tch Store** acontece **exclusivamente** pelos canais publicados no nosso site:

- **Chamados pelo painel:** menu **Suporte → Novo chamado** (forma preferida).
- **E-mail oficial** publicado na página de contato.
- **Discord oficial** da loja, divulgado dentro do painel.

> Qualquer pessoa que entre em contato fora desses canais **não é a Gl1tch Store**. Desconfie de DMs e cobranças por WhatsApp pessoal.

## Horário de atendimento

O time de suporte responde em **horário comercial estendido**. Chamados abertos fora do horário entram na fila e são respondidos no próximo turno.

- **Primeira resposta:** geralmente em até **24 horas**.
- **Resolução de casos simples:** no mesmo dia.
- **Casos complexos (garantia, reembolso):** até **7 dias úteis**.

## Como falar com a gente sem perder tempo

1. Sempre **vincule o número do pedido** ao chamado.
2. Envie **vídeo sem corte** quando o problema for funcional.
3. Use **um chamado por assunto** — não misture problemas diferentes em um único tópico.
$A$, 2),

  ('suporte', 'termos-de-servico', 'Termos de Serviço — resumo',
   'Um resumo amigável dos principais pontos dos nossos Termos de Serviço para você ter a visão completa antes de comprar.',
   $A$
## Por que ler os termos?

Ao **finalizar uma compra**, **realizar um pagamento** ou **usar qualquer produto** da Gl1tch Store, você confirma que **leu, entendeu e concorda** integralmente com nossos Termos (Cláusula 8).

Este artigo é um **resumo amigável** — para o texto oficial, consulte sempre a página de Termos no rodapé do site.

## Pontos principais

### 1. Produtos digitais
Tudo é intangível: acessos, codes, convites, contas Full Access ou caixas aleatórias.

### 2. Entrega
**100% digital**, geralmente imediata, com prazo máximo de **72 horas úteis** após o pagamento confirmado.

### 3. Garantia
**7 dias corridos** para falhas comprovadas de acesso inicial. Não cobre bloqueios de terceiros nem mudanças de política das plataformas.

### 4. Reembolso
Só em **casos comprovados** dentro da garantia. Produtos com entrega imediata, depois de revelados e validados, **renunciam ao direito de arrependimento** do Art. 49 do CDC.

### 5. Obrigações do cliente
- Testar o produto assim que recebido;
- Comprovar problemas com **vídeo sem cortes**;
- **Não alterar** dados de contas compartilhadas;
- Cuidar da segurança das contas Full Access.

### 6. Proibições
Fraudes, revenda, modificação indevida e desrespeito à equipe geram **bloqueio sem reembolso**.

### 7. Isenção
A Gl1tch Store **não tem vínculo** com as marcas revendidas e responde apenas pelo funcionamento inicial.

### 8. Aceitação
Comprar = concordar. Os Termos podem mudar a qualquer momento e o uso continuado significa aceitação das atualizações.

> Texto oficial e completo está sempre disponível na página de **Termos de Serviço**, no rodapé da loja.
$A$, 3)
) AS x(cat_slug, slug, title, excerpt, content, sort_order) ON x.cat_slug = c.slug
ON CONFLICT DO NOTHING;
