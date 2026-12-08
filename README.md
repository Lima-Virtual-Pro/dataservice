# DATASERVICE CONDUTOR — ENTERPRISE 6.0.1

Aplicação web para repositório documental privado, multi-organização, equipes, cotas, pastas, compartilhamento temporário, auditoria operacional e análise Smart Clean somente leitura.

## Estado da implantação — 08/12/2026

- Supabase Lima Redator conectado: xacuawtdrdqjoyxmkykg, região ca-central-1 (Canadá).
- Seis tabelas dc5_* com RLS e schema interno dc5_private.
- Bucket privado dedicado dataservice-condutor-enterprise.
- Edge Function dc5-share ativa; CORS restrito ao domínio GitHub Pages.
- Login Google com PKCE implementado, além de e-mail/senha.
- Allowlist privada do primeiro proprietário configurada para onsite.limavirtual@gmail.com.
- RPC de criação de organização com wrapper SECURITY INVOKER e helper privado SECURITY DEFINER.
- Gestão de membros por e-mail: RPCs SECURITY INVOKER com helpers privados, consulta de e-mails restrita a owner/admin e associação apenas de contas Auth confirmadas.
- Patch SQL `sql/05_MEMBER_MANAGEMENT_BY_EMAIL.sql` aplicado; sem nova tabela e sem alteração de Auth global.
- Testes SQL transacionais da criação e da gestão de membros aprovados; cada transação de QA foi revertida.
- Snapshot atual verificado após uso do produto: 1 organização e 1 associação owner ativa; nenhum membro de teste persistido.
- O usuário informou login Google funcional. Criação de organização ainda exige validação E2E em navegador real.
- A interface recebeu correção de rolagem independente do menu e drawer mobile; publicação mais recente deve ser conferida no GitHub Pages Actions.
- O usuário confirmou teste de recuperação da lixeira, download por link e controle de quantidade/limite de downloads.
- Upload de 50 MiB, expiração/revogação, isolamento, criação de organização com JWT real e demais gates continuam pendentes.
- O produto permanece em homologação parcial, não liberado para documentos reais.

## Documentação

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

- Organizações e papéis owner/admin/editor/viewer.
- Upload até 50 MiB por arquivo; cota inicial padrão de 1 GiB por organização.
- Compartilhamento com validade de 1–168 horas e limite de 1–25 tentativas.
- Smart Clean: até 5.000 registros, 300 candidatos e 512 MB por análise; somente leitura.
- Não possui OCR, antivírus, E2EE, versionamento documental, workflow, assinatura digital, DLP, billing integrado ou expurgo definitivo.

## Segurança e privacidade

O projeto Supabase está no Canadá. Use dados fictícios até formalizar LGPD e transferência internacional. Não publicar chaves secretas. O projeto é compartilhado com outras aplicações Lima Virtual; não alterar configurações globais sem avaliação de impacto.

## Contato

onsite.limavirtual@gmail.com
