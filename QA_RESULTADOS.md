# QA — Dataservice Condutor Enterprise 6.2.0 — Lima Redator

**Atualização:** 26/12/2026  
**Status geral:** homologação funcional ampliada, ainda parcial para produção comercial. Além dos testes SQL da autorização, o usuário confirmou testes do fluxo de restauração da lixeira, download por link de arquivo e controle de quantidade/limite de downloads. Permanecem pendentes os demais testes E2E e gates de segurança, privacidade e operação.

## 1. Ambiente confirmado

| Verificação | Resultado |
|---|---|
| Projeto Supabase | Lima Redator — xacuawtdrdqjoyxmkykg |
| Região | ca-central-1 (Canadá) |
| Migração Enterprise 6.0 | Aplicada |
| Security hardening | Aplicado |
| Bootstrap Google/allowlist | Aplicado |
| RPC de criação de organização | Aplicada |
| Hardening da RPC | Aplicado |
| Tabelas dc5_* | 6 tabelas com RLS |
| Bucket dedicado | dataservice-condutor-enterprise, privado |
| Limite de objeto | 50 MiB |
| Edge Function dc5-share | Ativa, verify_jwt=false com validação interna para operações administrativas |
| Edge Function dc5-invite | Ativa v4, verify_jwt=false com validação interna de JWT, papel e organização |
| CORS | Limitado a https://lima-virtual-pro.github.io |
| Migrações 6.1 | Convites, privacidade de membros e aceitação idempotente aplicadas |
| Colunas de convite em dc5_members | invitation_pending, invite_sent_at, invite_accepted_at e invited_by verificadas |
| RLS dc5_member_read | Própria linha para membro comum; equipe completa apenas owner/admin |
| Contagem após os testes iniciais | Zero; transações revertidas naquele momento |

## 2. Autenticação e autorização

- O usuário informou que o login Google está funcionando na interface.
- A conta onsite.limavirtual@gmail.com existe no Supabase Auth, está confirmada e possui identidade Google vinculada.
- O endereço está ativo na allowlist privada dc5_private.dc5_bootstrap_admin_emails.
- Teste SQL com claims simulados da conta autorizada: is_bootstrap_admin() retornou true.
- Não foi realizado login de navegador pelo agente; o teste E2E real permanece pendente.

## 3. Correção de criação de organização

Foi identificada fragilidade no fluxo de INSERT direto pela interface com retorno de representação. A operação foi migrada para uma RPC dedicada:

- public.dc5_create_workspace(text): wrapper SECURITY INVOKER exposto à API.
- dc5_private.create_workspace(text): helper SECURITY DEFINER no schema privado, com validação de auth.uid(), nome e papel/allowlist.
- Gatilho dc5_bootstrap_owner: associa o criador como owner na mesma transação.
- anon não possui EXECUTE na RPC pública.
- A verificação de segurança deixou de reportar a RPC pública como SECURITY DEFINER após o hardening.

### Testes executados no banco

| Cenário | Resultado |
|---|---|
| Conta allowlisted executa RPC | PASSOU |
| Organização criada no teste | 1 dentro da transação |
| Associação owner ativa criada pelo gatilho | 1 dentro da transação |
| Conta simulada não autorizada | Bloqueada |
| Rollback do teste | Confirmado |
| Contagens finais de organizações e membros | 0 |

**Limite:** são testes SQL com claims simulados, não prova de funcionamento da sessão Google real no navegador.

## 4. Interface e publicação

Foram enviados ao GitHub:
- chamada da RPC dedicada em createWorkspace;
- atualização do cache do service worker;
- rolagem independente da área de navegação;
- drawer mobile sobreposto com scrim e bloqueio da rolagem do corpo;
- contato de suporte no menu;
- Termos de Uso e Política de Privacidade ampliados na interface.

O GitHub Actions deve concluir a publicação do commit mais recente. O teste visual e funcional no endereço público deve ser repetido após a publicação. A captura do usuário ainda mostra “Nenhuma organização”; portanto, a liberação final da criação não deve ser declarada até o teste real confirmar a criação.

### Testes funcionais reportados pelo usuário — 08/12/2026

| Cenário | Resultado | Evidência/escopo |
|---|---|---|
| Recuperar arquivo da lixeira | **Aprovado pelo usuário** | Arquivos enviados à lixeira puderam ser recuperados. |
| Download por link de arquivo | **Testado pelo usuário** | O link gerado permitiu baixar o arquivo. |
| Quantidade/limite de downloads | **Testado pelo usuário** | O controle de quantidade de downloads foi exercitado no ambiente. O comportamento em cenários de expiração e revogação ainda precisa de teste separado. |

Esses resultados foram informados pelo usuário; não foram executados diretamente pelo agente. Não implicam aprovação de upload de 50 MiB, concorrência, expiração, revogação ou isolamento entre organizações.

## 4.1 Gestão de membros por e-mail — patch 6.0.1

### Implementação
- Associação de conta existente pelo e-mail, sem exigir UUID do Supabase Auth.
- Consulta dos e-mails da equipe restrita a owner/admin.
- Owner pode atribuir admin/editor/viewer; admin apenas editor/viewer.
- Edição/bloqueio e remoção de membros não proprietários na interface.
- Contas inexistentes, excluídas ou sem e-mail confirmado são recusadas; não há convite automático.

### Testes SQL executados nesta atualização
| Cenário | Resultado |
|---|---|
| Owner associa conta secundária existente por e-mail | **PASSOU** |
| Listagem retorna e-mail, papel e status para owner | **PASSOU** |
| Viewer tenta adicionar membro | **BLOQUEADO** |
| Viewer tenta consultar e-mails da equipe | **BLOQUEADO** |
| Rollback da transação de QA | **CONFIRMADO** |

O teste utilizou uma organização e contas Auth já existentes em transação revertida. Snapshot do banco após a operação: 1 organização e 1 associação owner ativa; nenhum membro de teste permaneceu. Não houve alteração persistente em memberships reais.

**Pendente:** teste E2E da interface publicada com duas contas reais, incluindo edição, bloqueio, remoção e confirmação de que a segunda conta visualiza apenas a organização em que foi associada.

## 4.2 Compartilhamento condicionado a e-mail — patch 6.0.2

### Implementação aplicada
- A criação do link exige e-mail do destinatário e persiste o endereço normalizado em `dc5_shares.recipient_email`.
- A página pública exige que o destinatário digite o mesmo endereço.
- A Edge Function `dc5-share` foi implantada na versão 2.
- A RPC antiga `dc5_consume_share(text)` foi removida; a nova `dc5_consume_share(text,text)` recebe hash do token e e-mail.
- EXECUTE da RPC nova foi concedido somente a `service_role`; `anon` e `authenticated` foram verificados sem permissão.
- Os 2 links antigos ainda utilizáveis foram revogados. Após a migração, a consulta confirmou zero links legados utilizáveis.
- O cache do service worker foi atualizado para forçar a versão 6.0.4 do front-end.

### QA executado no banco
| Cenário | Resultado |
|---|---|
| RPC antiga removida | **PASSOU** |
| RPC nova presente | **PASSOU** |
| anon/authenticated sem EXECUTE | **PASSOU** |
| service_role com EXECUTE | **PASSOU** |
| Links antigos utilizáveis após migração | **0** |
| E-mail divergente não autoriza | **PASSOU** |
| E-mail correto com espaços e caixa diferente é normalizado | **PASSOU** |
| Limite de downloads continua atômico | **PASSOU** |
| Rollback do registro/arquivo fictício de QA | **CONFIRMADO** |

O teste transacional usou arquivo e compartilhamento fictícios, com rollback; nenhum arquivo ou compartilhamento de cliente foi criado. A função de banco foi testada, mas não foi realizado download HTTP real pela Edge Function nesta sessão.

**Pendente:** teste E2E no navegador publicado: gerar link com um e-mail, tentar baixar com e-mail diferente (deve falhar), repetir com o e-mail correto (deve baixar), conferir contador e revogar o link. O teste precisa ser feito com um arquivo de homologação, não com documento real sensível.

**Limitação explícita:** o recurso compara o texto do e-mail digitado e não comprova a posse da caixa postal. Não envia código ou OTP e não equivale a autenticação de identidade.

## 5. Security Advisor

Avisos ativos no projeto Supabase compartilhado, verificados novamente em 09/12/2026:
- opções de MFA insuficientes;
- proteção contra senhas vazadas desativada;
- a função pública `swiri_register_public_access(uuid)` aparece como SECURITY DEFINER executável por anon e authenticated; pertence a outro aplicativo e não foi alterada neste escopo;
- linter INFO de RLS sem policy inclui a tabela privada `dc5_private.dc5_bootstrap_admin_emails` (RLS sem policies é intencional, com acesso restrito no schema privado) e tabelas de outros produtos.

O Advisor não apontou novo warning de SECURITY DEFINER para as funções públicas dc5_* nem para a RPC de aceitação. Os avisos de MFA/proteção contra senhas vazadas são configurações globais de Auth; não foram alterados para evitar impacto nas demais aplicações.

### Performance Advisor — verificação 6.1
- O novo FK `dc5_members.invited_by` recebeu índice dedicado `dc5_members_invited_by_idx`.
- Após o índice, o relatório não listou FK dc5_* sem cobertura; as 12 FKs sem índice restantes pertencem a outros objetos do projeto compartilhado.
- O Advisor ainda reporta índices dc5_* pouco utilizados, inclusive o novo índice, esperado em ambiente de baixo volume; ele foi mantido para suportar a FK.
- Nenhuma política ou índice de outros aplicativos foi alterado.

## 6. Recursos implantados

- Autenticação Supabase com fluxo Google PKCE na interface.
- Organizações e papéis com RLS.
- Storage privado dedicado.
- Upload com reserva/finalização/cancelamento.
- Compartilhamento por token e Edge Function.
- Lixeira e restauração.
- Auditoria operacional.
- Smart Clean somente leitura.
- Gestão de equipe por e-mail com autorização no banco.
- PWA e interface responsiva.

## 7. Testes ainda pendentes

- [ ] Login Google real no domínio publicado, com confirmação do e-mail retornado.
- [ ] Criar organização pelo botão usando a conta administradora real.
- [ ] Confirmar seletor de organização e papel owner após criação.
- [ ] Tentar criar organização com usuário sem allowlist e sem papel admin/owner.
- [ ] Isolamento entre duas organizações e duas contas.
- [ ] E2E no navegador: associar, editar, bloquear e remover membro usando duas contas reais.
- [x] Download por link de arquivo — testado pelo usuário.
- [x] Controle de quantidade/limite de downloads — testado pelo usuário.
- [x] Recuperação de arquivos da lixeira — testada pelo usuário.
- [ ] Upload real, limite de 50 MiB, concorrência de cota e recuperação após falha de rede.
- [ ] Compartilhamento: validade/expiração, revogação e token expirado (além dos testes de download já reportados).
- [ ] Smart Clean em acervo fictício e medição de egress/memória.
- [ ] Teste Android físico e desktop após publicação.
- [ ] Pentest e análise de dependências.
- [ ] Teste de carga e observabilidade.
- [ ] Backup e restauração do banco e dos objetos Storage.
- [ ] Revisão jurídica LGPD, DPA, transferência internacional e retenção.
- [ ] Implementação de billing, planos e limites comerciais.
- [ ] Aceite formal de produção.

## 8. Conclusão

A infraestrutura Supabase, a autorização de criação e a gestão de membros por e-mail passaram nos testes SQL transacionais. O usuário também reportou a recuperação da lixeira, o download por link e o teste do limite/quantidade de downloads. O login Google foi reportado como funcional. A criação pela sessão real, o upload e os testes E2E da nova tela de equipe ainda precisam ser confirmados. O produto permanece em **homologação parcial**, não em produção comercial plenamente validada.


## 4.3 Proteção contra exclusão acidental — patch 6.0.3

### Implementação
- Arquivos: botão de exclusão indica etapa 1/3; etapa 2 mostra nome, localização e tamanho; etapa 3 exige digitar exatamente `EXCLUIR`. A operação continua sendo envio à Lixeira, com possibilidade de restauração.
- Pastas: botão de exclusão indica etapa 1/3; etapa 2 apresenta localização e contagem de arquivos/subpastas; etapa 3 exige digitar exatamente `EXCLUIR`.
- Exclusão permanente de pasta é permitida apenas quando não há arquivos vinculados (inclusive na Lixeira) nem subpastas.
- Se o inventário de pastas ou arquivos alcançar 1.000 registros, a operação é bloqueada para evitar contagem incompleta.
- A sessão bloqueia operações simultâneas enquanto uma exclusão está em andamento.

### Verificações realizadas
| Verificação | Resultado |
|---|---|
| Política RLS `dc5_folders_delete` limitada a owner/admin/editor | **VERIFICADO** |
| FKs de pasta/arquivo com regra `NO ACTION` | **VERIFICADO** |
| Trigger `dc5_folder_audit` para INSERT/UPDATE/DELETE | **VERIFICADO** |
| Fluxo de arquivo preserva RPC existente de envio à Lixeira | **VERIFICADO NO CÓDIGO** |
| Pasta não vazia bloqueada antes da chamada DELETE | **VERIFICADO NO CÓDIGO** |
| Bloqueio quando inventário atinge 1.000 linhas | **VERIFICADO NO CÓDIGO** |
| Teste isolado da contagem: pasta vazia, arquivo na Lixeira, subpasta/arquivo aninhado e inventário truncado | **PASSOU** |
| Sintaxe JavaScript de `assets/app.js` e `sw.js` (`node --check` e parser V8) | **PASSOU** |
| Teste E2E visual no navegador publicado (arquivo, pasta vazia, pasta não vazia e cancelamento) | **PENDENTE** |

Nenhum arquivo ou pasta real foi excluído durante esta atualização. Não foi executada mutação no banco de dados para esta funcionalidade.


## 4.4 Recuperação de senha por e-mail — patch 6.0.4

| Verificação | Resultado |
|---|---|
| Botão **Esqueci minha senha** e validação do e-mail | **VERIFICADO NO CÓDIGO** |
| Geração do verificador/desafio PKCE S256 | **VERIFICADO NO CÓDIGO** |
| Solicitação `POST /auth/v1/recover` com redirect | **VERIFICADO NO CÓDIGO** |
| Troca do código via `grant_type=pkce` | **VERIFICADO NO CÓDIGO** |
| Nova senha e confirmação com mínimo de 8 caracteres | **VERIFICADO NO CÓDIGO** |
| Atualização autenticada via `PUT /auth/v1/user` | **VERIFICADO NO CÓDIGO** |
| Mensagem não revela se o e-mail existe | **VERIFICADO NO CÓDIGO** |
| Nenhuma alteração de banco, Edge Function ou Auth global | **CONFIRMADO PELO ESCOPO DA ALTERAÇÃO** |
| Sintaxe JavaScript após implementação | **PASSOU** |
| Entrega real do e-mail/SMTP e template de recuperação | **PENDENTE** |
| E2E: solicitar, abrir link no mesmo navegador, trocar senha e autenticar com nova senha | **PENDENTE** |
| Teste de link expirado/reutilizado e link aberto em outro dispositivo | **PENDENTE** |

A funcionalidade está implementada no front-end, mas não deve ser considerada homologada até que o SMTP/template e o fluxo real de e-mail sejam testados com conta de teste.

## 4.5 Convites de equipe e primeiro acesso — patch 6.1.0

### Implementação aplicada
- Edge Function `dc5-invite` implantada e ativa na versão 4; `verify_jwt=false` com validação manual do bearer JWT via Auth `/user`, CORS restrito ao domínio GitHub Pages.
- A função verifica papel ativo e organização; owner pode convidar admin/editor/viewer; admin apenas editor/viewer.
- Auth Admin é chamado exclusivamente no servidor; a chave administrativa não é enviada ao front-end.
- Convite cria associação inativa com `invitation_pending=true`; o convidado não acessa arquivos antes da confirmação do e-mail e da aceitação.
- Primeiro acesso valida a sessão recebida no fragmento, exige senha com mínimo de 8 caracteres e chama `dc5_accept_workspace_invitation(uuid)`.
- RPC de aceitação exige usuário autenticado e e-mail confirmado, ativa somente a própria associação e é idempotente.
- A política `dc5_member_read` foi endurecida: membro comum só lê a própria linha; owner/admin consultam a equipe.
- Interface separa **Convidar novo usuário** de **Associar conta existente**, exibe convite pendente e apresenta regras dos papéis.
- Cancelar convite remove somente a associação do Dataservice; não exclui a conta global Auth.

### Verificações realizadas
| Verificação | Resultado |
|---|---|
| Migrações 6.1, quatro colunas de convite e índice da FK em dc5_members | **APLICADA E VERIFICADA** |
| Índice da FK dc5_members.invited_by | **APLICADO E VERIFICADO** |
| Política RLS dc5_member_read (self ou owner/admin) | **APLICADA E VERIFICADA** |
| RPC pública de aceitação: authenticated EXECUTE / anon sem EXECUTE | **VERIFICADO** |
| Helper privado de aceitação e search_path vazio | **VERIFICADO NO BANCO** |
| Aceitação idempotente após retry | **IMPLEMENTADA; E2E PENDENTE** |
| Edge Function dc5-invite ativa v4 | **VERIFICADO** |
| Segredo administrativo ausente do front-end | **VERIFICADO NO CÓDIGO** |
| Sintaxe JavaScript no parser V8 | **PASSOU** |
| Convite real, recebimento e clique no e-mail | **PENDENTE — nenhum convite real enviado no QA** |
| Callback do convite, criação de senha e ativação da associação | **PENDENTE DE E2E** |
| E2E com duas contas reais e papéis owner/admin/editor/viewer | **PENDENTE** |
| SMTP, template de convite e redirect allowlist | **PENDENTE; nenhuma configuração global foi alterada** |

Não foi criado usuário Auth de teste nem enviado e-mail nesta atualização. A implantação de código e banco não equivale à homologação completa do fluxo de e-mail.


## 4.6 OTP por e-mail no download compartilhado — 6.2.0 (26/12/2026)

| Verificação | Resultado |
|---|---|
| Front 6.2.0 em duas etapas (e-mail → código), cache SW novo | **PUBLICADO; conferência no ar registrada na entrega** |
| Código-fonte completo da dc5-share versionado no repo | **FEITO** (`supabase/functions/dc5-share/index.ts`) |
| Testes isolados do handler (mocks, sem produção): emissão, genérico p/ e-mail errado, código errado/expirado/reusado/bloqueado, reenvio limitado, hash sem código em texto puro, create/list/revoke com papéis | **PASSOU** (ver pacote de entrega otp-v620) |
| Migração `20261226230000_dataservice_6_2_share_email_otp` no banco | **PENDENTE — execução do responsável** |
| Segredos de envio (SMTP ou Resend) + implantação da nova dc5-share | **PENDENTE — responsável; manter verify_jwt=false** |
| E2E real: receber código, baixar, reusar, expirar, reenviar | **PENDENTE** |

Até a migração + implantação, o download compartilhado responde erro explícito (falha fechada); nenhum caminho antigo libera arquivo sem código após a migração.
