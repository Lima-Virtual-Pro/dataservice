# Implantação — Dataservice Condutor Enterprise 6.0

## 1. Ambiente Supabase conectado

Projeto: **Lima Redator**  
Project ref: `xacuawtdrdqjoyxmkykg`  
Região: `ca-central-1` (Canadá)  
Bucket: `dataservice-condutor-enterprise` (privado)  
Edge Function ativa: `dc5-share`

As migrações `dataservice_condutor_enterprise_6_0` e `dataservice_condutor_security_hardening_1` já foram aplicadas. O schema de dados está instalado. Não reaplique os scripts nesse projeto.

**Importante:** durante homologação, use apenas dados fictícios. Antes de armazenar documentos reais de clientes, avalie transferência internacional de dados e requisitos LGPD, pois a região do banco é o Canadá.

## 2. Configuração do front-end

`config.js` já aponta para a URL do projeto e contém apenas a chave publicável `sb_publishable_*`. Essa chave pode ficar no navegador; a segurança depende das permissões e RLS. Nunca copie para o front-end chaves `sb_secret_*`, `service_role` ou senhas administrativas.

A aplicação está publicada em `https://lima-virtual-pro.github.io/dataservice/`. A allowlist CORS da Edge Function já autoriza a origem `https://lima-virtual-pro.github.io` (o cabeçalho Origin não inclui o caminho `/dataservice/`).

## 3. Função de compartilhamento

O código está em `functions/dc5-share/index.ts`. A Edge Function `dc5-share` está implantada e ativa com `verify_jwt=false`, pois a rota `consume` aceita links públicos com token forte. As operações administrativas (`create`, `list`, `revoke`) validam o JWT do usuário dentro da função e verificam sua associação à organização.

CORS está limitado à origem HTTPS `https://lima-virtual-pro.github.io`; não use `*`. O runtime recebe as credenciais de servidor por variáveis gerenciadas pelo Supabase. Elas nunca entram em `config.js` ou no repositório público.

O nome `dc5-share` foi escolhido para não sobrescrever nenhuma das Edge Functions já existentes no projeto.

## 4. Autenticação Google e equipe

A interface mantém e-mail/senha e inclui **Continuar com Google**. O fluxo Google usa Authorization Code com PKCE: o navegador gera e guarda o verificador na sessão, envia o desafio ao Supabase e troca o código retornado por uma sessão. Nenhum Client Secret do Google fica no front-end.

### Configuração do provedor

1. No Google Cloud Console, crie um OAuth Client ID do tipo **Web application**.
2. Em **Authorized JavaScript origins**, adicione `https://lima-virtual-pro.github.io`.
3. Em **Authorized redirect URIs**, adicione `https://xacuawtdrdqjoyxmkykg.supabase.co/auth/v1/callback`.
4. No Supabase Dashboard, abra Authentication → Providers → Google, habilite Google e cadastre Client ID e Client Secret.
5. Em Authentication → URL Configuration, acrescente `https://lima-virtual-pro.github.io/dataservice/` à lista de Redirect URLs. Não remova endereços já cadastrados, pois o projeto Lima Redator é compartilhado com outras aplicações.
6. Faça o teste em HTTPS, no mesmo navegador e aba em que o fluxo foi iniciado.

### Autorização do Dataservice

Autenticar com Google não concede automaticamente acesso aos documentos. O usuário precisa ter associação ativa em `dc5_members`.

A allowlist inicial do proprietário fica em `dc5_private.dc5_bootstrap_admin_emails`, schema privado, sem acesso pelo navegador. Ela está vazia até que o administrador confirme o e-mail Google que será o primeiro proprietário. A política `dc5_ws_create` permite criação de organização apenas para e-mails liberados ou membros com papel `owner`/`admin`. Outros usuários precisam ser adicionados por um administrador a uma organização existente.

A ativação do provedor Google é uma configuração do projeto Supabase compartilhado. Não altere os demais provedores, URLs globais ou opções de Auth usados por outros aplicativos.

## 5. Storage e limites

O bucket `dataservice-condutor-enterprise` é privado. As políticas Storage permitem upload apenas com reserva de metadados válida e download apenas para membros ativos da organização. Não há política de atualização ou exclusão direta de objetos pelo navegador.

Limites atuais:
- Até 50 MB por arquivo.
- Cota padrão de 1 GB por organização, ajustável administrativamente.
- Até 5.000 registros por análise Smart Clean.
- Smart Clean não apaga, move, restaura nem coloca arquivos em quarentena.

Os buckets existentes `Arquivos` e `divulgacerto-private` não foram reutilizados nem modificados.

## 6. Roteiro de homologação ainda pendente

1. Definir a origem HTTPS do front-end e concluir CORS.
2. Implantar `dc5-share` sem substituir funções existentes.
3. Criar/usar uma conta de teste no Auth e associá-la a uma organização Dataservice.
4. Testar isolamento entre dois usuários e duas organizações.
5. Testar upload/download de arquivos fictícios, limites, lixeira e restauração.
6. Testar links com expiração, limite de downloads e revogação.
7. Testar Smart Clean com duplicados e arquivos temporários fictícios.
8. Fazer ensaio de backup e restauração do banco e dos objetos Storage.
9. Revisar Security Advisor, autenticação multifator e proteção contra senhas vazadas.
10. Só depois avaliar liberação de documentos reais.

## 7. Aviso sobre repositório e versionamento

O Storage é um repositório de objetos/documentos, não um Git. A 6.0 guarda arquivos e metadados, mas não mantém histórico de versões documentais. Backups de Postgres e dos objetos Storage precisam ser planejados separadamente; um backup do banco não substitui cópia dos arquivos binários.
