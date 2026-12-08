# DATASERVICE CONDUTOR — ENTERPRISE 5.0

**Aplicação web empresarial para arquivos, equipes e compartilhamento, sem Python no computador ou no Android.**

**Copyright © Nailson Lima.** Interface e identidade visual Dataservice Condutor.

## Status real

Entrega de **código instalável para implantação e homologação**. Testes locais de interface foram executados com respostas simuladas; **não foi realizada implantação no seu Supabase, nem homologação de produção, pentest ou teste de carga**. Não carregue dados reais de clientes antes das verificações do documento `CHECKLIST_PRODUCAO.md`.

## Recursos presentes

- Organizações isoladas por `workspace_id` e políticas RLS verificadas no servidor.
- Perfis: proprietário (*owner*), administrador (*admin*), editor e leitor.
- Pastas; upload/download; edição de nome, descrição e pasta de destino; lixeira com restauração.
- Cotas por organização, com **reserva atômica pré-upload** e checagem do tamanho real na finalização; limite de 50 MB por arquivo.
- Links por token aleatório, validade de 1 a 168 horas, máximo de 1 a 25 **tentativas autorizadas de download**; revogação. Arquivo servido via Edge Function, sem URLs assinadas reutilizáveis no navegador.
- Logs gravados por gatilhos no banco para operações com arquivos, pastas e membros; auditoria consultável por administradores.
- Painel responsivo em português, logomarca original, manifesto PWA para Android e desktop.

## Não incluído nesta edição

Antivírus/antimalware; criptografia de ponta a ponta; versionamento histórico de conteúdo; retenção imutável de logs; transferência de pastas completas; gestão de convites por e-mail pelo painel; upload resumível; upload acima de 50 MB; backup automático; SSO empresarial; homologação LGPD; escalabilidade medida em milhares de acessos. As cotas dos espaços são ajustadas pelo administrador da infraestrutura no Supabase. Arquivos em `uploading` interrompidos exigem rotina de limpeza administrativa.

## Arquitetura

- `index.html` + `assets/*` + `sw.js`: front-end estático com JavaScript nativo, sem framework externo.
- `config.js`: URL do Supabase, chave publicável e nome da Edge Function, **sem segredos**.
- `sql/01_SCHEMA_ENTERPRISE.sql`: tabelas `dc5_*` isoladas, políticas RLS, funções de reserva e finalização, auditoria, bucket privado.
- `functions/share/index.ts`: Supabase Edge Function para criação, consulta e revogação de links e downloads por proxy.
- `MANUAL_DE_USO.md`: passo a passo de operações.
- `GUIA_IMPLANTACAO.md`: instruções de publicação e configuração.
- `CHECKLIST_PRODUCAO.md`: controles de segurança/escala e aceitação.
- `QA_RESULTADOS.md`: resultados executados e pendências.
- `tests/`: teste visual com mocks e inspeções estáticas.

**Importantíssimo:** 5.0 não migra automaticamente arquivos da 4.0 e não altera as tabelas `dc4_*`. Não substitua a aplicação 4.0 em produção sem plano de migração, testes e backup independente. Os dois ambientes podem coexistir em caminhos/domínios diferentes.

## Instalação resumida

1. Crie um **projeto Supabase de homologação** (ou aprove um projeto existente depois de revisar impactos).
2. No SQL Editor execute `sql/01_SCHEMA_ENTERPRISE.sql`, confira sucesso e inspecione os *Security Advisors*.
3. No Supabase Auth, desative cadastro público, habilite confirmação de e-mail e crie os usuários autorizados; habilite MFA conforme política organizacional.
4. Publique a Edge Function `share` com verificação JWT do gateway desabilitada, pois o código valida o JWT nas rotas administrativas e permite token público apenas na rota `consume`.
5. Defina a variável secreta `ALLOWED_ORIGINS` com a origem exata da página, por exemplo `https://arquivos.seudominio.com`. **Não** defina o segredo `SUPABASE_SERVICE_ROLE_KEY` no repositório ou HTML.
6. Em `config.js`, preencha apenas a URL HTTPS, a chave **publishable** do projeto e o nome da função; publique front-end por HTTPS (GitHub Pages/UOL/Nginx). Configure cabeçalhos de segurança na hospedagem.
7. Acesse com uma conta do Auth, crie uma organização no menu lateral; associe membros previamente cadastrados usando o UUID da conta, pela tela **Equipe e permissões**.
8. Faça os testes do checklist **com dados fictícios** antes de liberar documentos empresariais.

Leia `GUIA_IMPLANTACAO.md` e `CHECKLIST_PRODUCAO.md` antes de uso público.

## Chaves de API (2026)

A Edge Function usa preferencialmente as chaves rotacionáveis `SUPABASE_SECRET_KEYS` e `SUPABASE_PUBLISHABLE_KEYS` (variáveis JSON do ambiente do Supabase); só utiliza as chaves legadas `SUPABASE_SERVICE_ROLE_KEY` e `SUPABASE_ANON_KEY` como alternativa. Segredos nunca são enviados ao navegador.
