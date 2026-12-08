# Implantação — Dataservice Condutor Enterprise 6.0

## 1. Ambiente Supabase conectado

Projeto: **Lima Redator**  
Project ref: `xacuawtdrdqjoyxmkykg`  
Região: `ca-central-1` (Canadá)  
Bucket: `dataservice-condutor-enterprise` (privado)  
Função planejada: `dc5-share`

As migrações `dataservice_condutor_enterprise_6_0` e `dataservice_condutor_security_hardening_1` já foram aplicadas. O schema de dados está instalado. Não reaplique os scripts nesse projeto.

**Importante:** durante homologação, use apenas dados fictícios. Antes de armazenar documentos reais de clientes, avalie transferência internacional de dados e requisitos LGPD, pois a região do banco é o Canadá.

## 2. Configuração do front-end

`config.js` já aponta para a URL do projeto e contém apenas a chave publicável `sb_publishable_*`. Essa chave pode ficar no navegador; a segurança depende das permissões e RLS. Nunca copie para o front-end chaves `sb_secret_*`, `service_role` ou senhas administrativas.

Publique `index.html`, `assets/`, `config.js`, `manifest.webmanifest` e `sw.js` em uma origem HTTPS. Informe a origem exata (por exemplo, `https://arquivos.seudominio.com`) para concluir a allowlist CORS da função.

## 3. Função de compartilhamento

O código está em `functions/dc5-share/index.ts`. A função deve ser implantada com `verify_jwt=false`, pois a rota `consume` aceita links públicos com token forte. As operações administrativas (`create`, `list`, `revoke`) validam o JWT do usuário dentro da função e verificam sua associação à organização.

Antes de implantar, configure `ALLOWED_ORIGINS` com a origem HTTPS exata do front-end. Não use `*`. O runtime da Edge Function deve receber `SUPABASE_URL`, chave de servidor e chave publicável por variáveis gerenciadas pelo Supabase; essas credenciais nunca entram em `config.js` ou no ZIP público.

O nome `dc5-share` foi escolhido para não sobrescrever nenhuma das Edge Functions já existentes no projeto.

## 4. Autenticação e equipe

O Dataservice usa o Supabase Auth existente no projeto Lima Redator, mas a autorização aos documentos é independente: cada pessoa também precisa estar associada à organização em `dc5_members`. O login isoladamente não concede acesso aos arquivos de uma organização.

Não alteramos provedores, configurações globais do Auth, usuários ou sessões das outras aplicações do projeto. A interface atual usa e-mail e senha; login Google ainda não foi incluído nesta edição.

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
