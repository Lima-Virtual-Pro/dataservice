# DATASERVICE CONDUTOR — ENTERPRISE 6.0 (LIMA REDATOR / HOMOLOGAÇÃO)

Aplicação web para repositório documental privado, equipes, cotas, pastas, compartilhamento controlado e análise de armazenamento.

## Estado real da implantação — 08/12/2026

- As migrações `dataservice_condutor_enterprise_6_0` e `dataservice_condutor_security_hardening_1` foram aplicadas ao projeto Supabase **Lima Redator** (`xacuawtdrdqjoyxmkykg`).
- Foram criadas 6 tabelas `dc5_*`, todas com RLS, schema interno `dc5_private`, políticas específicas no Storage e bucket privado `dataservice-condutor-enterprise`.
- O bucket foi criado privado e limita uploads a 50 MB por arquivo.
- A função de compartilhamento `dc5-share` ainda aguarda a origem HTTPS definitiva do front-end para configurar CORS e ser implantada.
- Não foram criadas organizações, usuários, pastas, arquivos ou compartilhamentos. Nenhum objeto foi enviado ao Storage.
- Ainda não houve teste ponta a ponta com uma sessão real de usuário, upload/download real ou link público de compartilhamento. Portanto, esta versão está em **homologação parcial**, não liberada para dados reais de clientes.

## Região e privacidade

O projeto Supabase existente está na região `ca-central-1` (Canadá). Use somente dados fictícios durante a homologação. Antes de armazenar documentos reais, avalie transferência internacional de dados, bases legais, contratos e avisos de privacidade conforme LGPD.

## Novidade 6.0 — Smart Clean

- Detecção de duplicados por hash SHA-256 em grupos de arquivos de mesmo tamanho.
- Identificação indicativa de arquivos temporários/auxiliares por nome/extensão.
- Identificação de itens na lixeira que continuam consumindo cota.
- Relatório com contagem, volume potencial, classificação e exportação CSV.
- Acesso restrito aos papéis `owner` e `admin`.
- Proteção: itens com compartilhamento ativo ou compartilhamentos não verificáveis não entram na estimativa de recuperação.
- Nenhuma exclusão automática ou definitiva.

## Repositório documental: limites atuais

O Supabase Storage guarda objetos binários e o Postgres guarda metadados, pastas, cotas, membros, compartilhamentos e auditoria. A 6.0 não possui histórico de versões documentais, antivírus, criptografia ponta a ponta, retenção imutável, OCR, workflow, assinatura digital ou backup/restauração ensaiados. O Storage não é um Git nem um repositório de código-fonte.

## Instalação reproduzível

1. `sql/01_SCHEMA_ENTERPRISE_LIMA_REDATOR.sql` — estrutura inicial, políticas e bucket.
2. `sql/02_SECURITY_HARDENING.sql` — índices, política explícita de negação para clientes em `dc5_shares` e wrappers `SECURITY INVOKER` com implementações privilegiadas em `dc5_private`.
3. `functions/dc5-share/index.ts` — função de compartilhamento; configurar `ALLOWED_ORIGINS` com a origem HTTPS exata do front-end antes de uso.
4. `config.js` — contém somente URL e chave publicável do Supabase. Nunca adicionar `sb_secret`, `service_role` ou credenciais administrativas.

O projeto Lima Redator já recebeu as duas migrações. Não execute os scripts novamente nele sem revisar o histórico de migrações.
