# Manual Técnico — Dataservice Condutor Enterprise 6.0.4

**Atualização:** 08/12/2026  
**Repositório:** https://github.com/Lima-Virtual-Pro/dataservice  
**Aplicação:** https://lima-virtual-pro.github.io/dataservice/  
**Contato técnico:** onsite.limavirtual@gmail.com

## 1. Visão geral da arquitetura

A solução é uma aplicação web estática/PWA com backend gerenciado pelo Supabase:

- **Front-end:** HTML, CSS e JavaScript sem framework obrigatório, publicado no GitHub Pages.
- **PWA:** manifest.webmanifest e sw.js para instalação e cache de recursos estáticos.
- **Autenticação:** Supabase Auth, e-mail/senha e Google OAuth Authorization Code + PKCE.
- **Banco:** PostgreSQL gerenciado pelo Supabase, com tabelas dc5_*, políticas RLS e helpers no schema privado dc5_private.
- **Arquivos:** Supabase Storage em bucket privado dataservice-condutor-enterprise.
- **Compartilhamento:** Edge Function dc5-share, que valida sessão para ações administrativas e entrega arquivos públicos por streaming mediante token.
- **Smart Clean:** análise no navegador com SHA-256, somente leitura.

## 2. Ambiente implantado

| Item | Valor |
|---|---|
| Projeto Supabase | Lima Redator |
| Project ref | xacuawtdrdqjoyxmkykg |
| Região | ca-central-1 — Canadá |
| URL API | https://xacuawtdrdqjoyxmkykg.supabase.co |
| Front-end | https://lima-virtual-pro.github.io/dataservice/ |
| Bucket | dataservice-condutor-enterprise — privado |
| Limite por arquivo | 50 MiB |
| Cota inicial por organização | 1 GiB |
| Edge Function | dc5-share — ativa, verify_jwt=false com validação interna de JWT nas ações administrativas |

O projeto Supabase é compartilhado com outros aplicativos Lima Virtual. Migrações, tabelas e bucket Dataservice usam nomes dedicados. Não alterar configurações globais de Auth, buckets, funções ou políticas de outras aplicações sem análise e autorização específicas.

## 3. Estrutura de dados

Tabelas principais:

- public.dc5_workspaces: organizações e cota.
- public.dc5_members: associação entre usuário e organização, papel e status ativo.
- public.dc5_folders: estrutura de pastas.
- public.dc5_files: metadados, status, tamanho e caminho do objeto no Storage.
- public.dc5_shares: hash do token, e-mail autorizado normalizado, validade, limite, uso e revogação.
- public.dc5_audit: eventos operacionais.

O schema dc5_private mantém helpers privilegiados e a allowlist de bootstrap. A tabela dc5_private.dc5_bootstrap_admin_emails não é legível pelo navegador. O endereço onsite.limavirtual@gmail.com foi incluído e confirmado como ativo para o primeiro proprietário.

## 4. Autorização e isolamento

- RLS está habilitado nas tabelas de negócio Dataservice.
- As políticas vinculam leitura e escrita a membros ativos e seus papéis.
- O cliente usa somente a chave publicável do Supabase em config.js.
- Chaves sb_secret, service_role e segredos Google não devem ser publicados.
- A função pública dc5_create_workspace(text) é SECURITY INVOKER; delega a operação a dc5_private.create_workspace(text), helper SECURITY DEFINER no schema privado.
- O helper valida auth.uid(), nome e condição owner/admin ou allowlist antes do INSERT.
- O gatilho dc5_bootstrap_owner cria a associação owner na mesma transação.
- anon não pode executar a função pública de criação.

### Criação de organização

Fluxo: front-end chama /rest/v1/rpc/dc5_create_workspace → wrapper SECURITY INVOKER → helper privado valida usuário → INSERT em dc5_workspaces → trigger cria dc5_members com role owner → resposta JSON retorna dados mínimos da organização.

Testes SQL iniciais em 08/12/2026: sessão simulada da conta autorizada criou organização e associação owner; sessão não autorizada foi recusada; a transação foi revertida. Em snapshot posterior do projeto, já havia 1 organização e 1 associação owner ativa criadas no uso do produto. A execução de QA desta versão também foi transacional e revertida, sem deixar membro de teste persistido. Os testes SQL não substituem o teste do navegador com JWT real.

### Gestão de membros — patch 6.0.1

- O front-end usa as RPCs públicas `dc5_list_workspace_members(uuid)` e `dc5_add_workspace_member_by_email(uuid,text,text)`.
- Os wrappers públicos são `SECURITY INVOKER`; delegam a helpers em `dc5_private`, com `SECURITY DEFINER`, `search_path` vazio e validação de `auth.uid()`.
- A consulta de e-mails da equipe é restrita a owner/admin; membros comuns recebem apenas a indicação de membro autorizado.
- A associação procura uma conta Auth existente, não excluída e com e-mail confirmado. A interface não cria contas nem envia convites.
- Owner pode atribuir admin/editor/viewer; admin pode atribuir apenas editor/viewer. Nenhum destes fluxos concede o papel owner.
- O trigger de auditoria de `dc5_members` registra inclusão, atualização e remoção. A interface permite editar/bloquear e remover membros não proprietários, conforme o papel.
- As funções não usam nem expõem `service_role`; não houve criação de tabela ou alteração das políticas RLS das demais aplicações.

Teste transacional no banco: owner associou uma conta secundária por e-mail; a consulta retornou e-mail/papel/status; a conta viewer foi impedida de adicionar membros e de consultar e-mails. A transação foi revertida. A validação E2E no navegador com duas contas reais ainda está pendente.

## 5. Autenticação Google

- Fluxo OAuth Authorization Code + PKCE.
- O navegador gera code_verifier e code_challenge S256.
- Supabase Auth encaminha ao Google e recebe o retorno.
- A aplicação troca o código por sessão no endpoint PKCE.
- O segredo do cliente Google fica no Supabase, nunca em config.js.
- Redirect URI do provedor Google: https://xacuawtdrdqjoyxmkykg.supabase.co/auth/v1/callback.
- Redirect URL permitido no Supabase: https://lima-virtual-pro.github.io/dataservice/.
- Origem JavaScript: https://lima-virtual-pro.github.io.

Login não equivale a autorização. A conta precisa estar associada a uma organização ou, para bootstrap, constar na allowlist privada.

## 6. Pipeline de upload

1. Front-end valida nome e tamanho (máximo 50 MiB).
2. RPC dc5_reserve_upload valida papel, cota e pasta e cria reserva de metadados/caminho.
3. Browser envia objeto ao bucket privado com JWT.
4. RPC dc5_finalize_upload valida objeto e conclui o registro.
5. Em falha, dc5_cancel_upload tenta cancelar a reserva.

Downloads autenticados usam endpoint de objeto privado. Itens na lixeira continuam consumindo cota. Arquivos não possuem exclusão definitiva pelo painel. O envio de arquivos à Lixeira exige três etapas (clique inicial, confirmação de nome/localização e digitação de `EXCLUIR`). Pastas possuem ação de exclusão permanente apenas quando vazias; a interface calcula arquivos vinculados e subpastas, bloqueia exclusão em cascata e bloqueia a operação se o inventário estiver truncado. A exclusão de pasta usa a política RLS `dc5_folders_delete`, é protegida pelas chaves estrangeiras `NO ACTION` e dispara o gatilho `dc5_folder_audit`.

## 7. Compartilhamento temporário com e-mail autorizado

A Edge Function `dc5-share` (versão 2):
- limita CORS à origem https://lima-virtual-pro.github.io;
- valida JWT no próprio handler para ações administrativas;
- na criação, exige `recipientEmail`, normaliza com trim/lowercase e grava em `dc5_shares.recipient_email`;
- cria token aleatório de 256 bits e armazena somente SHA-256;
- limita validade a 1–168 horas e downloads a 1–25;
- no consumo, exige token e e-mail informado pelo destinatário;
- chama a RPC atômica `dc5_consume_share(text,text)`, que compara o e-mail normalizado, confirma o membro criador ainda ativo e o arquivo ativo, incrementa o contador sob lock e grava auditoria;
- faz streaming do objeto privado sem emitir URL assinada reutilizável;
- não revela token completo novamente após a criação.

A antiga RPC `dc5_consume_share(text)` foi removida. A nova RPC concede EXECUTE somente a `service_role`; `anon` e `authenticated` não podem chamá-la diretamente. Os dois links antigos que ainda estavam válidos foram revogados; demais registros históricos sem e-mail permanecem inutilizáveis pelo contrato novo.

O front-end solicita o e-mail no momento da criação e apresenta um campo na página pública de download. O navegador envia o valor ao Edge Function, mas a comparação decisiva ocorre no banco, no servidor. E-mail é dado pessoal e fica armazenado associado ao compartilhamento, acessível na listagem somente aos perfis com permissão para administrar links.

**Limitação de segurança:** não há envio de mensagem, OTP, magic link ou comprovação de posse da caixa postal. A regra confirma apenas que o texto digitado corresponde ao endereço armazenado. Uma pessoa que obtenha o link e conheça o e-mail autorizado ainda pode acessar. Para requisitos de identidade mais fortes, deve-se adicionar OTP ou autenticação do destinatário.

`verify_jwt=false` continua intencional para permitir a rota pública de consumo; ações administrativas validam o JWT dentro da função. Não alterar essa configuração sem revisar o fluxo.

## 8. Smart Clean 6.0

O módulo é acessível apenas a owner/admin. Inventaria até 5.000 registros, agrupa arquivos ativos de mesmo tamanho e baixa apenas grupos elegíveis dentro dos limites de 300 arquivos/512 MB para calcular SHA-256 localmente.

Identifica duplicados exatos, nomes/extensões indicativos de arquivos auxiliares e itens na lixeira. Compartilhamentos ativos ou indisponíveis excluem itens da estimativa conservadora.

**Não há exclusão, movimentação, restauração, quarentena ou alteração de metadados no Smart Clean.** A estimativa não é uma ordem de descarte. A análise pode gerar egress e consumo de memória.

## 9. PWA e navegação responsiva

O service worker armazena recursos estáticos, com versionamento de cache. config.js não é incluído no cache. Os documentos privados não ficam disponíveis offline.

No layout responsivo, a barra lateral é um painel fixo/aderente; o bloco de navegação possui rolagem própria. No mobile, o painel é um drawer sobreposto com fundo de bloqueio e rolagem do corpo suspensa enquanto aberto. A área principal permanece independente.

## 10. Observabilidade, backup e recuperação

A auditoria da aplicação é básica e não substitui SIEM. Logs do provedor e monitoramento externo devem ser definidos conforme risco e plano contratado.

Banco e objetos Storage exigem proteção e restauração conjunta. Um backup de PostgreSQL não recupera o conteúdo binário do bucket. Antes de produção, documentar RPO/RTO, retenção, cópia independente, teste de restauração, alertas, incidentes e responsáveis.

## 11. Limitações conhecidas

- Sem histórico de versões documentais.
- Sem antivírus/antimalware incorporado.
- Sem OCR, workflow, assinatura digital ou DLP.
- Sem criptografia ponta a ponta.
- Sem retenção legal/hold automatizados.
- Sem expurgo definitivo pela interface.
- Sem convite automático por e-mail; a associação é feita por e-mail de conta já cadastrada.
- Sem cobrança/licenciamento e limites de plano integrados ao produto.
- Sem pentest, teste de carga ou restauração real comprovados.
- Projeto Supabase em região canadense; transferência internacional requer avaliação LGPD e mecanismo válido.
- Security Advisor do projeto compartilhado ainda sinaliza MFA com opções insuficientes e proteção contra senhas vazadas desativada. Não alterar configuração global sem avaliar os outros aplicativos.

## 12. Migrações Dataservice

Migrações aplicadas no projeto:
- dataservice_condutor_enterprise_6_0
- dataservice_condutor_security_hardening_1
- dataservice_google_oauth_bootstrap_access
- dataservice_workspace_creation_authorized_rpc
- dataservice_workspace_creation_rpc_security_hardening

Patch SQL aplicado em 08/12/2026 (sem registro de migração Supabase separado): `sql/05_MEMBER_MANAGEMENT_BY_EMAIL.sql`.

Não reaplicar scripts antigos em produção. Consultar o histórico de migrações antes de qualquer atualização.

## 13. Checklist mínimo de produção

1. Teste real de login Google no domínio publicado.
2. Teste real de criação de organização pela conta allowlisted.
3. Teste negativo com conta não autorizada.
4. Teste de isolamento entre duas organizações e dois usuários.
5. Upload/download, limites, falhas e concorrência.
6. Links com expiração, limite e revogação.
7. Teste Smart Clean com dados fictícios.
8. Pentest, análise de dependências e teste de carga.
9. Backup/restauração de banco e objetos.
10. Revisão jurídica LGPD, transferência internacional, DPA, termos e privacidade.
11. Definição de planos, cobrança, suporte, SLA e operação.
12. Aceite formal de Segurança, TI, Jurídico/Privacidade e negócio.

---
Este manual descreve a arquitetura e o estado conhecido em 08/12/2026. Atualizar após cada migração ou mudança de infraestrutura.


## 12. Proteção contra exclusão acidental — patch 6.0.4

- A primeira confirmação é o clique explícito no botão de exclusão.
- A segunda confirmação exibe nome e localização; em pastas, inclui a contagem de arquivos (inclusive na Lixeira) e subpastas.
- A terceira confirmação exige a digitação exata de `EXCLUIR`.
- Arquivos são marcados como `trashed` pela RPC existente `dc5_set_file_trashed`; não há expurgo definitivo de arquivos.
- Pastas só são excluídas quando não existem arquivos referenciando a pasta ou suas descendentes e não existem subpastas. As FKs existentes usam `NO ACTION`, fornecendo uma segunda barreira no banco.
- A contagem usa o inventário carregado; se qualquer tabela atingir o limite de 1.000 linhas, a exclusão de pastas é bloqueada por segurança.
- A política RLS `dc5_folders_delete` autoriza apenas papéis owner/admin/editor. O trigger `dc5_folder_audit` registra exclusões.
- O estado local `S.deleting` impede execuções simultâneas por duplo clique na mesma sessão.

A validação de navegador E2E permanece pendente; não declarar a experiência visual como homologada até testar arquivo, pasta vazia, pasta não vazia e cancelamento nas etapas 2 e 3.


## 14. Recuperação de senha por e-mail — patch 6.0.4

### Fluxo
1. A interface gera um verificador aleatório e seu desafio SHA-256 (PKCE S256).
2. O verificador fica em `localStorage` sob a chave `dc5_password_recovery_pkce`, acompanhado do instante de criação e com validade local máxima de 24 horas. Nenhum e-mail ou senha é gravado nessa chave.
3. A solicitação é enviada a `POST /auth/v1/recover?redirect_to=<URL do Dataservice>`, com `email`, `code_challenge` e `code_challenge_method: s256`.
4. O retorno do link fornece um código de autorização. O navegador troca esse código por sessão em `POST /auth/v1/token?grant_type=pkce`, enviando `auth_code` e o verificador original.
5. Com a sessão de recuperação, a interface atualiza a senha via `PUT /auth/v1/user` e encerra a sessão, retornando ao login.

### Controles e limites
- A solicitação não revela se o e-mail existe; o Supabase não envia mensagem para endereços sem conta elegível.
- O verificador é removido após troca bem-sucedida, falha de troca ou cancelamento; iniciar login Google também limpa um estado de recuperação pendente para evitar confusão entre fluxos.
- O front-end exige senha com pelo menos 8 caracteres e confirmação idêntica. A política efetiva do projeto Auth continua sendo aplicada pelo servidor.
- Usa somente a chave publicável e endpoints oficiais Auth; não expõe `service_role`, não cria RPC e não altera configurações globais de Auth.
- Requer redirect URL permitido para `https://lima-virtual-pro.github.io/dataservice/`, template de recuperação compatível com o fluxo PKCE e serviço SMTP operacional.
- A troca PKCE precisa ocorrer no mesmo navegador/dispositivo que iniciou a solicitação. Um link aberto em outro navegador não possui o verificador e deve ser solicitado novamente.
- O projeto é compartilhado com outros aplicativos; nenhuma URL global de Auth, SMTP ou template foi modificada nesta atualização.

### Verificação
A sintaxe do JavaScript e os identificadores dos formulários foram verificados. O envio de e-mail, a troca do código de recuperação, a atualização real da senha e o login posterior ainda precisam de E2E com uma conta de teste. Não foram feitas alterações no banco ou em usuários.
