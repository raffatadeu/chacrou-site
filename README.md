# Chacrou — site público

Primeira versão pública do marketplace de aluguel de chácaras para `chacrou.com.br`.
Hospedagem: Render Free. Banco/Auth/Fotos: Supabase projeto `chacrou` (sa-east-1),
URL `https://ffoybnyaroiiikfbbmse.supabase.co`.

## Rodar local
```bash
npm start
# http://localhost:3000
```

## Deploy no Render
1. Subir esta pasta para um repositório Git (GitHub) da conta do Rafael.
2. No Render: **New → Blueprint** (usa `render.yaml`) ou **New → Web Service** apontando para o repositório.
   - Runtime: Node · Plano: Free · Build: `npm install --omit=dev` · Start: `npm start`
   - Nome do serviço: `chacrou` → URL temporária esperada: `https://chacrou.onrender.com`
     (se o nome estiver ocupado, o Render gera outro subdomínio; usar o que ele mostrar).
3. Variáveis de ambiente no Render:
   - `SUPABASE_URL=https://ffoybnyaroiiikfbbmse.supabase.co`
   - `SUPABASE_ANON_KEY=` (chave pública anon/publishable do projeto, em Supabase → Settings → API; nunca a service_role)
   - `ADMIN_EMAIL=` (e-mail do Rafael; só ele vê a aba Admin)
   - `FREE_UNTIL=2027-03-28` · `FEE_PERCENT=5`
4. No Supabase: SQL Editor → executar `supabase/schema.sql`; Storage → criar bucket público `listing-photos`.
5. No Render: Settings → Custom Domains → adicionar `chacrou.com.br` e `www.chacrou.com.br`.

## DNS no Registro.br
No Registro.br → chacrou.com.br → DNS → Configurar endereçamento → Modo Avançado →
Configurar Zona DNS → Nova Entrada:
- Tipo **A**, nome em branco (raiz `@`), endereço **216.24.57.1**
- Tipo **CNAME**, nome **www**, servidor **chacrou.onrender.com**
  (trocar pelo subdomínio real que o Render mostrar, se for diferente)
- Apagar entrada **AAAA** se existir. Salvar. Propagação: minutos a 24h; HTTPS é automático no Render.

## O que já funciona
Busca/filtros/ordenação Recomendadas, grade de anúncios, curtir/Amei com ranking,
favoritar + aba Favoritos, detalhe com compartilhar WhatsApp/Facebook/copiar p/ grupos e Status,
agendar visita, reserva com cálculo, contrato assinado digitando o nome, cancelamento 72h,
avaliação aguardando OK do dono ou publicação em 15 dias, anunciar com até 8 fotos,
modo noturno, banner 90 dias grátis e depois 5% do anunciante, Admin só para `ADMIN_EMAIL`.

## Simulado / aguardando integração oficial
Pagamento Mercado Pago e retenção/liberação, envio real de código por WhatsApp/e-mail,
login Google/Facebook em produção, impulsionamento externo (Instagram/Facebook/sites)
e cobrança de anúncios de empresas. Nada disso é cobrado de verdade nesta versão.
Sem `SUPABASE_ANON_KEY`, os dados ficam no navegador (localStorage) com anúncios de exemplo.
