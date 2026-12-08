# Changelog — Enterprise 6.0

## Patch 6.0.1 — Gestão de equipe por e-mail (08/12/2026)
- Substituída a associação manual por UUID por associação via e-mail de conta Auth existente e confirmada.
- Incluídas RPCs públicas `dc5_list_workspace_members` e `dc5_add_workspace_member_by_email`, ambas `SECURITY INVOKER`, com helpers privados `SECURITY DEFINER` e validação de `auth.uid()`/papel.
- E-mails da equipe retornados somente para owner/admin; viewer/editor não recebem e-mails por esta interface.
- Owner pode atribuir admin/editor/viewer; admin somente editor/viewer. Papel owner não pode ser concedido, removido ou rebaixado pelo fluxo.
- Adicionadas ações de edição/bloqueio e remoção de membros não proprietários, mantendo as políticas RLS existentes.
- Teste SQL transacional: associação por e-mail aprovada; viewer impedido de adicionar membros e consultar e-mails; rollback confirmado.
- Cache PWA atualizado para `dataservice-condutor-enterprise-v6-7-member-email`.
- QA de navegador real com duas contas continua pendente; não declarar liberação comercial plena.


## Adicionado
- Módulo Smart Clean, restrito a owner/admin.
- Comparação SHA-256 local de grupos de arquivos ativos com o mesmo tamanho.
- Sinalização indicativa de arquivos temporários e contabilização da lixeira.
- Estimativa conservadora de espaço potencial e exportação CSV.
- Limites de 300 arquivos candidatos, 512 MB transferidos e 5.000 registros de inventário por análise.
- Avisos explícitos de egress, retenção, limitações e necessidade de revisão humana.

## Segurança e compatibilidade
- Smart Clean não executa exclusão, restauração, movimentação ou alteração de metadados.
- Não houve alteração do schema SQL, do bucket ou da Edge Function de compartilhamento.
- Mantida compatibilidade com `DC5_CONFIG`, `dc5_*` e bucket Enterprise 5.0.
- Atualizado cache estático do PWA para v6.

## QA
- 18 verificações estáticas aprovadas.
- Fluxos de navegador com mock aprovados em desktop e viewport móvel.
- Integração real Supabase e publicação ainda pendentes.


## Homologação Supabase — 08/12/2026
- Instalado no projeto Lima Redator (`xacuawtdrdqjoyxmkykg`, região `ca-central-1`).
- Criadas 6 tabelas `dc5_*`, RLS, schema interno `dc5_private` e bucket privado dedicado.
- Aplicado hardening: funções privilegiadas movidas para schema interno com wrappers públicos `SECURITY INVOKER`; índices de FKs e política de negação de acesso direto a `dc5_shares`.
- A função `dc5-share` e os testes de ponta a ponta aguardam a origem HTTPS definitiva do front-end.

## Ajustes de homologação e documentação — 08/12/2026

- Adicionada RPC dedicada de criação de organização, com wrapper público SECURITY INVOKER e helper privilegiado no schema privado.
- Autorização validada por allowlist de bootstrap ou papel owner/admin ativo.
- Gatilho atribui papel owner ao criador.
- Testes SQL simulados: cenário autorizado aprovado, cenário não autorizado bloqueado; transações revertidas.
- Menu lateral atualizado com rolagem independente da navegação, drawer mobile com scrim e bloqueio da rolagem de fundo.
- Atualizados Termos de Uso e Política de Privacidade na interface, com contato de suporte.
- Publicados Manual do Usuário 6.0, Casos de Uso, Manual Técnico, minutas legais, matriz ASG/ODS, avaliação comercial e checklist de produção.
- A homologação E2E real no navegador, teste de criação pela conta Google e demais gates de produção continuam pendentes.


## Testes funcionais reportados pelo usuário — 08/12/2026
- Recuperação de arquivos enviados à lixeira: testada e aprovada pelo usuário.
- Download de arquivo por link: testado pelo usuário.
- Controle de quantidade/limite de downloads: testado pelo usuário.
- Os resultados acima são validações informadas pelo usuário; não foram executados diretamente pelo agente.
- Upload de arquivo, limite de 50 MiB, expiração/revogação de links, isolamento multi-organização e demais gates E2E permanecem pendentes.
