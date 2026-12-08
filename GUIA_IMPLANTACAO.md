# Implantação — Dataservice Condutor Enterprise 6.0

## 1. Ambiente Supabase conectado

Projeto: **Lima Redator**  
Project ref: xacuawtdrdqjoyxmkykg  
Região: ca-central-1 (Canadá)  
Bucket: dataservice-condutor-enterprise (privado)  
Edge Function: dc5-share (ativa; verify_jwt=false com validação interna para ações administrativas)

Migrações Dataservice aplicadas:
- dataservice_condutor_enterprise_6_0
- dataservice_condutor_security_hardening_1
- dataservice_google_oauth_bootstrap_access
- dataservice_workspace_creation_authorized_rpc
- dataservice_workspace_creation_rpc_security_hardening

Não reaplicar scripts antigos no projeto conectado sem revisar o histórico de migrações.

## 2. Front-end e publicação

URL: https://lima-virtual-pro.github.io/dataservice/  
Repositório: https://github.com/Lima-Virtual-Pro/dataservice

config.js contém a URL e a chave publicável do Supabase. Essa chave é destinada ao navegador; a segurança depende de RLS e funções validadas. Nunca adicionar sb_secret, service_role, senha administrativa ou Google Client Secret ao repositório.

O service worker mantém cache dos recursos estáticos. Ao atualizar o front-end, incrementar o identificador de cache em sw.js e verificar o status do GitHub Pages Actions.

## 3. Google OAuth

1. No Google Cloud Console, configure cliente OAuth do tipo Web application.
2. Authorized JavaScript origin: https://lima-virtual-pro.github.io
3. Authorized redirect URI: https://xacuawtdrdqjoyxmkykg.supabase.co/auth/v1/callback
4. No Supabase Authentication → Providers → Google, mantenha Client ID e Client Secret configurados diretamente no painel.
5. Em Authentication → URL Configuration, inclua https://lima-virtual-pro.github.io/dataservice/ na lista de Redirect URLs.
6. Não remova URLs já cadastradas: o projeto Supabase é compartilhado com outros aplicativos.
7. Faça o teste em HTTPS e no mesmo navegador/aba do início do fluxo.

O código utiliza Authorization Code + PKCE. O segredo do cliente Google não fica no front-end.

## 4. Autorização do primeiro proprietário

O login não concede acesso automático a arquivos. A primeira conta de proprietário está autorizada pela tabela privada dc5_private.dc5_bootstrap_admin_emails. O e-mail onsite.limavirtual@gmail.com foi confirmado como ativo.

A criação é realizada pela RPC public.dc5_create_workspace(text), wrapper SECURITY INVOKER que chama helper privilegiado no schema privado. O helper valida auth.uid(), allowlist ou papel owner/admin ativo e o nome da organização. O gatilho dc5_bootstrap_owner cria a associação owner na mesma transação.

Não conceder EXECUTE a anon nem expor a tabela privada de allowlist.

## 5. Banco e isolamento

Tabelas de negócio:
- dc5_workspaces
- dc5_members
- dc5_folders
- dc5_files
- dc5_shares
- dc5_audit

RLS está habilitado. Helpers privilegiados ficam em dc5_private. Não usar service_role no navegador. Não remover ou ampliar políticas sem teste de isolamento entre organizações.

## 6. Storage e limites

Bucket dataservice-condutor-enterprise é privado.
- 50 MiB por arquivo.
- Cota padrão de 1 GiB por organização.
- Upload passa por reserva e finalização via RPC.
- Arquivos na lixeira continuam ocupando cota.
- Exclusão definitiva não está disponível na interface.

Buckets preexistentes de outros aplicativos não devem ser reutilizados nem modificados.

## 7. Compartilhamento

A Edge Function dc5-share está ativa com verify_jwt=false para permitir consumo público por token. A função valida JWT no próprio handler para create/list/revoke. CORS está limitado à origem https://lima-virtual-pro.github.io. O token é aleatório, seu hash é persistido e o arquivo é entregue por streaming.

Não substituir a função nem alterar a validação de JWT/CORS sem revisão de segurança.

## 8. Região, LGPD e dados reais

O banco está em ca-central-1 (Canadá). Antes de documentos reais, avaliar transferência internacional, base legal, mecanismo válido da ANPD, transparência, suboperadores e contratos. Durante homologação, usar dados fictícios.

## 9. Homologação e produção

Consultar QA_RESULTADOS.md e CHECKLIST_PRODUCAO.md. Os testes SQL de criação de organização simulam claims e foram revertidos; não substituem login real e E2E no navegador. Ainda são necessários testes de isolamento, upload/download, compartilhamento, Smart Clean, pentest, carga e backup/restauração.

O projeto Supabase é compartilhado. Os avisos globais de MFA insuficiente e proteção contra senhas vazadas desativada devem ser avaliados sem afetar os demais aplicativos.
