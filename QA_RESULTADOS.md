# QA — Dataservice Condutor Enterprise 6.0 — Lima Redator

**Data:** 08/12/2026  
**Status:** homologação parcial de infraestrutura Supabase. Não liberado para documentos reais.

## Implantação confirmada no Supabase

| Verificação | Resultado |
|---|---|
| Migração `dataservice_condutor_enterprise_6_0` | Aplicada com sucesso |
| Migração `dataservice_condutor_security_hardening_1` | Aplicada com sucesso |
| Tabelas `dc5_*` | 6 criadas |
| RLS | Ativado nas 6 tabelas |
| Políticas nas tabelas Dataservice | 16 |
| Políticas específicas em `storage.objects` | 2 |
| Bucket `dataservice-condutor-enterprise` | Criado, privado |
| Limite por objeto | 52.428.800 bytes (50 MiB) |
| Funções privilegiadas | Implementações em `dc5_private`; wrappers públicos `SECURITY INVOKER` |
| Acesso direto anônimo às tabelas | Negado nas verificações de privilégios |
| Inserção direta de arquivos por `authenticated` | Negada; reserva via RPC autorizada |
| Acesso direto de `authenticated` a `dc5_shares` | Negado |
| Compartilhamento via Edge Function | Pendente de CORS/origem e implantação |

## Integridade de dados

Após a implantação, as contagens de `dc5_workspaces`, `dc5_members`, `dc5_folders`, `dc5_files`, `dc5_shares`, `dc5_audit` e objetos no bucket dedicado estavam todas em zero. Nenhum dado de outras aplicações ou bucket existente foi migrado ou alterado intencionalmente.

## Security Advisor — estado observado

Após o hardening, o Security Advisor deixou de reportar os quatro RPCs `SECURITY DEFINER` públicos do Dataservice e deixou de reportar `dc5_shares` sem política. Permanecem avisos preexistentes do projeto:
- MFA com opções insuficientes.
- Proteção contra senhas vazadas desativada.
- Uma tabela preexistente `public.divulgacerto_conversion_events` com RLS ativo e sem políticas.

Esses avisos são do projeto compartilhado e exigem avaliação própria; não foram alterados para evitar impacto em Lima Redator.

## Testes locais herdados da edição 6.0

| Verificação | Resultado declarado nos testes locais anteriores |
|---|---|
| Sintaxe JavaScript | PASSOU |
| 18 verificações estáticas | PASSARAM |
| Algoritmos Smart Clean e vetor SHA-256 | PASSARAM |
| Fluxos de UI simulados desktop/mobile | PASSARAM |
| Runtime errors nos fluxos simulados | Nenhuma exceção observada |

## Não executado / pendências

- Implantação da Edge Function `dc5-share` (aguarda origem HTTPS para CORS).
- Teste de login com usuário real e teste de isolamento entre contas.
- Upload/download real no Storage.
- Links públicos com expiração, limite e revogação.
- Teste de ponta a ponta de Smart Clean sobre objetos reais de homologação.
- Pentest, teste de carga, backup/restauração real e análise de dependências.
- Revisão LGPD e transferência internacional de dados.
- Login Google; a interface atual usa e-mail/senha.

**Conclusão:** o schema, as permissões e o bucket privado foram instalados e verificados. A homologação funcional ainda está incompleta; não usar com documentos reais ou dados sensíveis até concluir as pendências.
