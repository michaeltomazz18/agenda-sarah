# Minha Agenda: como colocar no ar (Supabase + Vercel + Discord)

Arquivos desta pasta:
- `index.html`: o site.
- `config.js`: onde ficam a URL e a chave pública (anon) do Supabase.
- `schema.sql`: cria as tabelas e as regras de acesso (RLS).
- `scripts/notify.js` e `.github/workflows/notify.yml`: avisos no Discord via GitHub Actions (precisam ficar nessas pastas).

## 1. Supabase
1. Crie um projeto em supabase.com.
2. SQL Editor → cole e rode `schema.sql`.
3. Project Settings → API: copie **Project URL** e a chave **anon** para `config.js`.
4. Abra o site, crie sua conta (e-mail/senha). Depois, em Authentication → Sign In / Providers, **desative novos cadastros** para ninguém mais criar conta.

## 2. GitHub
Suba esta pasta para um repositório. Em Settings → Secrets and variables → Actions, crie:
- `SUPABASE_URL` = a Project URL
- `SUPABASE_SERVICE_ROLE_KEY` = chave **service_role** (Project Settings → API). **Nunca** coloque essa chave no site.

## 3. Vercel
Importe o repositório (Framework: Other, sem build). O site é servido direto da raiz.

## 4. Discord
No site, seção "Notificações no Discord": cole a URL do webhook, ative, ajuste fuso/horários e clique em "Enviar teste".
Os avisos saem pelo GitHub Actions a cada ~5 min, com o site fechado. Pode haver atraso de alguns minutos; em repositório público o GitHub pausa agendamentos após 60 dias sem atividade (basta um commit ou rodar manualmente em Actions → notify-discord → Run workflow).
