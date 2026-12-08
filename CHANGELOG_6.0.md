# Changelog — Enterprise 6.0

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
