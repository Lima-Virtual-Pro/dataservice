# Implantação — Dataservice Condutor Enterprise 5.0

## 0. Requisitos

Um projeto **Supabase** com acesso administrativo ao SQL Editor, Storage, Auth e Edge Functions, além de uma hospedagem HTTPS para arquivos estáticos. Computadores Windows e celulares Android precisam apenas de navegador moderno. **Windows 7 de 32 bits não é homologado para dados empresariais** (sistema e navegadores sem suporte).

O projeto usa serviços de terceiros sujeitos a preços/cotas: armazenamento, operações, transferência, Edge Functions e backups. Não é solução de custo zero garantido.

## 1. Primeiro, utilize ambiente de homologação

No Supabase Dashboard, selecione **um projeto de teste** e faça backup antes de qualquer SQL. Não instale sobre a 4.0 sem revisar. O script cria objetos `dc5_*` na schema `public`, a schema auxiliar `dc5_private` e o bucket privado `dataservice-condutor-enterprise`. Não altera os registros de arquivos 4.0, não cria usuários de teste nem copia documentos anteriores.

Abra **SQL Editor → New query**, cole e execute `sql/01_SCHEMA_ENTERPRISE.sql`. Confira ausência de erros e consulte **Database → Security Advisors**. Teste RLS com duas contas em organizações diferentes. A existência do script **não comprova** que ele executou corretamente no seu ambiente.

## 2. Autenticação e equipe

No **Authentication → Providers / Settings**, desabilite autoinscrição pública se o acesso for corporativo fechado, exija confirmação de e-mail, configure política de senhas e MFA conforme as políticas da organização. Em **Authentication → Users**, adicione ou convide usuários autorizados. Copie o UID de cada usuário. No painel, o proprietário da organização poderá associá-los em **Equipe e permissões** pelo UID.

Nunca use `user_metadata` para decisões de autorização. A fonte de verdade da permissão é a tabela `dc5_members` protegida por RLS. O login **não basta** para acesso a uma organização.

## 3. Função de compartilhamento

Publique `functions/share/index.ts` como Edge Function de nome `share`, utilizando os recursos de Supabase Functions (Dashboard ou CLI). Caso utilize CLI, consulte a ajuda atual (`supabase functions deploy --help`) e a documentação de instalação. A função pública deve estar com **verificação JWT do gateway desligada** porque permite consumo de tokens por visitantes sem login. O código realiza validação do JWT com Supabase Auth nas rotas de gestão (`create`, `list`, `revoke`) e restringe `consume` a tokens fortes com expiração, revogação e contador no banco. O próprio serviço faz o streaming do arquivo: nenhum link assinado reutilizável é enviado ao visitante.

Em **Edge Functions → Secrets** (ou configuração equivalente) defina:

```
ALLOWED_ORIGINS=https://arquivos.seudominio.com
```

Use a origem exata do front-end (sem barra final). Múltiplas origens podem ser separadas por vírgulas. O runtime precisa de `SUPABASE_URL` e das chaves **somente no ambiente da função**. Preferencialmente use as variáveis JSON disponibilizadas pelo Supabase `SUPABASE_SECRET_KEYS` e `SUPABASE_PUBLISHABLE_KEYS`; há fallback legado para `SUPABASE_SERVICE_ROLE_KEY` e `SUPABASE_ANON_KEY`. A função usa a chave secreta somente como `apikey` quando é `sb_secret_*`, nunca como JWT. Revise os segredos em **Edge Functions → Secrets**. Não inclua essas credenciais no ZIP hospedado ou em `config.js`. Revise os logs sem publicar JWTs ou tokens.

## 4. Configure o front-end e publique

Edite somente `config.js`:

```js
window.DC5_CONFIG = Object.freeze({
  supabaseUrl: 'https://SEU-PROJETO.supabase.co',
  publishableKey: 'sb_publishable_CHAVE_PUBLICA',
  shareFunction: 'share'
});
```

A chave `sb_publishable_*` é pública e deve funcionar junto às políticas RLS. Não use `sb_secret_*`, `service_role` ou senha administrativa no navegador.

Publique `index.html`, `assets/`, `config.js`, `manifest.webmanifest` e `sw.js` em HTTPS, por exemplo em `https://arquivos.seudominio.com`. Para GitHub Pages, mantenha tudo na mesma pasta de publicação; o PWA opera somente na origem e escopo publicados. Configure na hospedagem (nível de cabeçalho HTTP, não só meta tag): `Strict-Transport-Security`, `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, `Content-Security-Policy` ajustada ao domínio Supabase e `frame-ancestors 'none'` ou `X-Frame-Options: DENY`. Garanta que `config.js` não fique imutavelmente armazenado em cache após atualizações.

**Atenção:** o front-end atual é compatível com PWA e navegadores recentes, mas não substitui uma API robusta para uploads muito grandes ou centenas de milhares de itens. Listagens no cliente estão limitadas a 1.000 arquivos/pastas por organização: implemente paginação antes de escalar além disso.

## 5. Aceitação antes do público

Execute o roteiro `CHECKLIST_PRODUCAO.md` integralmente com ao menos: dois usuários, dois espaços, perfis diferentes, quota de teste reduzida, upload simultâneo, download, restauração, links revogáveis, exportação de auditoria, falha de rede, backups e restauração de ponta a ponta. Repita os testes no Android físico.

## 6. Recuperação e manutenção

Agende cópias e procedimentos de restauração do **Postgres** e do **Storage** (objetos binários). Políticas de retenção dependem do plano contratado. Antes de limpar reservas `uploading` ou arquivos órfãos, cruze tabelas `dc5_files` com o bucket e use a API administrativa de Storage; não apague registros diretamente de `storage.objects`. Arquivos na lixeira ainda entram na cota; adote uma política organizacional para expurgo por operação privilegiada em rotina separada.

## 7. Migração 4.0 → 5.0

**Não é automática.** Metadados, buckets e modelos de autorização são diferentes. Planeje extração autenticada, mapeamento de contas para organizações, importação sob validação SHA-256 e comparação de contagens/tamanhos. Mantenha a 4.0 intacta até a conferência. Não execute SQL indiscriminado no projeto de produção atual.
