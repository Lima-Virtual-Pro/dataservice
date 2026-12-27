# DATASERVICE CONDUTOR — ENTERPRISE 6.2.1

Aplicação web para repositório documental privado, multi-organização, equipes, cotas, pastas, compartilhamento temporário, auditoria operacional e análise Smart Clean somente leitura.

## Estado da implantação — 27/12/2026

- Supabase Lima Redator conectado: xacuawtdrdqjoyxmkykg, região ca-central-1 (Canadá).
- Seis tabelas dc5_* com RLS e schema interno dc5_private.
- Bucket privado dedicado dataservice-condutor-enterprise.
- Edge Function dc5-share: código-fonte 6.2.0 versionado em `supabase/functions/dc5-share/`; CORS restrito ao domínio GitHub Pages. Implantação da nova versão e migração OTP pendentes do responsável (ver CHANGELOG 6.2.0).
- Compartilhamentos 6.2.0: e-mail autorizado obrigatório e código OTP de 6 dígitos enviado a esse endereço (10 minutos, uso único, 5 tentativas, reenvio limitado); somente o hash do código é gravado.
- RPCs de consumo/emissão de OTP restritas a service_role; a RPC de consumo sem código foi removida na migração 6.2.0.
- Login Google com PKCE implementado, além de e-mail/senha. Na 6.2.1, o Google sempre exibe o seletor de contas (`prompt=select_account`); o login por senha limpa a sessão anterior e confere o e-mail retornado, e a identidade exibida é revalidada no servidor.
- Recuperação de senha por e-mail com PKCE S256, troca de código no retorno e atualização autenticada da senha; não utiliza service_role nem altera configurações globais de Auth.
- Allowlist privada do primeiro proprietário configurada para onsite.limavirtual@gmail.com.
- RPC de criação de organização com wrapper SECURITY INVOKER e helper privado SECURITY DEFINER.
- Gestão de membros por e-mail: RPCs SECURITY INVOKER com helpers privados, consulta de e-mails restrita a owner/admin e associação apenas de contas Auth confirmadas.
- Convites 6.1: Edge Function `dc5-invite` v4 cria contas novas por e-mail no Auth, registra associação pendente e não libera acesso até a confirmação do e-mail e a definição da senha pelo próprio usuário.
- Contas já existentes continuam usando **Associar conta existente**; convites não alteram senha nem expõem chaves administrativas ao navegador.
- Privacidade da equipe 6.1: membros comuns só leem a própria associação; owner/admin consultam a equipe. A RPC `dc5_accept_workspace_invitation(uuid)` ativa somente o convite pendente da conta autenticada e confirmada.
- Migrações aplicadas: `20261210024729_dataservice_6_1_invites_and_member_privacy`, `20261210024835_dataservice_6_1_invitation_acceptance_idempotency` e `20261210025314_dataservice_6_1_invited_by_index`.
- Patch SQL `sql/05_MEMBER_MANAGEMENT_BY_EMAIL.sql` aplicado; sem alteração de Auth global.
- Patch SQL `sql/06_SHARE_EMAIL_GATE.sql` aplicado; revogação de links legados, RPC antiga removida e RPC de consumo vinculada ao e-mail.
- Testes SQL transacionais da criação e da gestão de membros aprovados; cada transação de QA foi revertida.
- Snapshot atual verificado após uso do produto: 1 organização e 1 associação owner ativa; nenhum membro de teste persistido.
- O usuário informou login Google funcional. Criação de organização ainda exige validação E2E em navegador real.
- A interface recebeu correção de rolagem independente do menu e drawer mobile; publicação mais recente deve ser conferida no GitHub Pages Actions.
- O usuário confirmou teste de recuperação da lixeira, download por link e controle de quantidade/limite de downloads.
- Upload de 50 MiB, expiração/revogação, isolamento, criação de organização com JWT real e demais gates continuam pendentes.
- O produto permanece em homologação parcial, não liberado para documentos reais.
- Recuperação de senha e primeiro acesso por convite implementados; envio real de e-mail, template de convite/recuperação, allowlist de redirecionamento e ativação E2E ainda precisam de homologação com contas de teste.
- A função `dc5-invite` v4 foi implantada no Supabase e validará JWT, papel e organização no servidor; não houve envio de convites durante o QA desta versão.

## Documentação

- [Changelog](CHANGELOG.md)

- [Manual do Usuário](MANUAL_DE_USO.md)
- [Casos de Uso](CASOS_DE_USO.md)
- [Manual Técnico](MANUAL_TECNICO.md)
- [Guia de Implantação](GUIA_IMPLANTACAO.md)
- [QA e Resultados](QA_RESULTADOS.md)
- [Checklist de Produção](CHECKLIST_PRODUCAO.md)
- [Termos de Uso](TERMOS_DE_USO.md)
- [Política de Privacidade](POLITICA_DE_PRIVACIDADE.md)
- [Matriz ASG/ODS](ASG_ODS.md)
- [Avaliação Comercial e Valor de Mercado](MARKET_AND_PRICING.md)
- [Smart Clean — Segurança e Limites](SMART_CLEAN_SEGURANCA.md)

## Recursos e limites

- Gestão de equipe: convite de novo usuário com primeiro acesso e senha criada pelo convidado; associação separada de conta existente; status ativo, bloqueado e convite pendente.

- Organizações e papéis owner/admin/editor/viewer.
- Upload até 50 MiB por arquivo; cota inicial padrão de 1 GiB por organização.
- Compartilhamento com e-mail autorizado, validade de 1–168 horas e limite de 1–25 downloads. O e-mail digitado não comprova posse da caixa postal.
- Exclusão protegida em três etapas: arquivos vão para a Lixeira e podem ser restaurados; pastas só podem ser excluídas quando vazias, com bloqueio se houver arquivos ou subpastas.
- Smart Clean: até 5.000 registros, 300 candidatos e 512 MB por análise; somente leitura.
- Não possui OCR, antivírus, E2EE, versionamento documental, workflow, assinatura digital, DLP, billing integrado ou expurgo definitivo.

## Segurança e privacidade

O projeto Supabase está no Canadá. Use dados fictícios até formalizar LGPD e transferência internacional. Não publicar chaves secretas. O projeto é compartilhado com outras aplicações Lima Virtual; não alterar configurações globais sem avaliação de impacto.

## Contato

onsite.limavirtual@gmail.com
