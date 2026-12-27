## 6.2.9 — 27/12/2026

### Unidades de tamanho em MB/GB
- Tela, Termos, manuais e mensagens passam a usar MB/GB.
- A exibição de tamanhos usa conversão decimal (1 MB = 1.000.000 de bytes; 1 GB = 1.000.000.000 de bytes), e os limites do navegador foram alinhados: upload até 50 MB por arquivo e Smart Clean até 512 MB por análise.
- Cache do service worker incrementado para a 6.2.9.

## 6.2.8 — 27/12/2026

### Contas órfãs de convites antigos destravadas
- A limpeza de conta órfã exigia o metadado de proveniência, que só existe nos convites novos; contas de convites antigos (antes da 6.2.4) nunca eram limpas e o reconvite sempre acusava "conta já existe".
- Agora, conta com `invited_at` e e-mail nunca confirmado, sem associação, sem login social e sem organização própria também é elegível para exclusão segura (cancelar convite e reconvite).
- Conta antiga já confirmada, sem nenhuma associação: não é apagada (pode ter senha em outro sistema); o reconvite envia link de criação de senha pela página de confirmação e grava a associação pendente.
- Deploy: workflow `deploy-dc5-invite.yml` (Run workflow novo, sem Re-run) — um único deploy cobre a 6.2.7 e a 6.2.8. Cache do service worker incrementado para a 6.2.8.

## 6.2.7 — 27/12/2026

### Convite com página de confirmação (proteção contra pré-busca de e-mail)
- O e-mail de convite não leva mais o link direto de verificação: gateways de e-mail corporativo (antivírus/Safe Links) abrem links automaticamente e consumiam o token de uso único antes do clique, fazendo o link mais recente chegar "inválido, expirado ou já usado".
- Agora o link abre a página de confirmação do Dataservice ("Confirmar convite e criar senha"); o token (`token_hash` do `generate_link`) só é consumido no clique do botão, via `POST /auth/v1/verify` (type=invite), e então abre a tela de criar senha. Abrir o e-mail ou pré-carregar a página não consome o convite.
- Deploy: workflow `deploy-dc5-invite.yml` (Run workflow novo, sem Re-run). Cache do service worker incrementado para a 6.2.7.

## 6.2.6 — 27/12/2026

### Cancelar convite exclui a conta de login órfã
- Cancelar um convite pendente agora passa pela `dc5-invite` (ação `deleteMember`): se a conta foi criada por convite do Dataservice, não tem associação em nenhuma outra organização, não usa login social e não criou organização, a conta de autenticação é excluída junto e o e-mail pode ser convidado do zero.
- Membro ativo/bloqueado ou conta de outra origem (projeto compartilhado com o SWIRI): só a associação é removida e a tela explica que a conta foi mantida, com o caminho “Associar conta existente” / “Esqueci minha senha”.
- Conta órfã de convite já cancelado anteriormente é limpa automaticamente ao reconvidar o mesmo e-mail, com os mesmos critérios; remoções e limpezas ficam na trilha de auditoria.
- Deploy: workflow `deploy-dc5-invite.yml` (Run workflow novo, sem Re-run). Cache do service worker incrementado para a 6.2.6.

## 6.2.5 — 27/12/2026

### Primeiro acesso pelo convite não cai mais no login comum
- Retorno de link de convite inválido, expirado ou já usado (erro no hash, sem `type=invite`) agora mostra mensagem clara e persistente na tela de login, orientando reenvio do convite ou “Esqueci minha senha”, em vez de cair silenciosamente no login.
- A pré-checagem da associação pendente deixou de bloquear a tela de criar senha (a RLS pode ocultar a linha pendente do próprio convidado); quem valida o convite é a RPC de aceitação após a senha criada. Se a aceitação falhar, a senha fica criada e a tela orienta entrar e pedir a associação ao administrador.
- Cache do service worker incrementado para a 6.2.5. Sem alterações de Edge Functions, SQL ou segredos.

## 6.2.4 — 27/12/2026

### Convite enviado pela própria função (dc5-invite)
- O link de convite passa a ser gerado via Auth Admin `generate_link` (type=invite) e enviado pela `dc5-invite` via SMTP com os segredos `DC5_SMTP_*` (remetente institucional), sem depender do e-mail global do Auth do projeto compartilhado.
- Falha de envio vira erro visível e a associação pendente só é gravada após o SMTP aceitar a mensagem; reenvio de convite pendente gera link novo. O link nunca é registrado em log nem devolvido na resposta.
- Deploy: workflow `deploy-dc5-invite.yml`. Sem alterações de front, SQL ou segredos.

### Linguagem simples nas telas
- Removido o aviso técnico da tela de login; a orientação passa a ser apenas entrar com conta habilitada ou aceitar convite.
- Mensagens de erro e telas internas sem nomes de infraestrutura (Supabase, config.js, RLS), substituídos por texto simples para o usuário. Termos e Privacidade mantêm a identificação dos provedores, por transparência.
- Cache do service worker incrementado para a 6.2.4. Sem alterações de lógica, allowlist, Edge Functions, SQL ou segredos.

## 6.2.3 — 27/12/2026

### Atualização do service worker sem prender versão antiga
- HTML/JS/CSS passam a network-first (cache só como reserva offline); instalação busca os arquivos ignorando o cache HTTP.
- A página verifica atualização do service worker ao abrir e recarrega uma única vez quando a nova versão assume o controle.
- Sem alterações em allowlist, Edge Functions, SQL ou segredos.

## 6.2.2 — 27/12/2026

### E-mail institucional de suporte
- O canal de suporte/contato exibido (rodapé, Termos, Privacidade e manuais) passa a ser contato@limavirtual.com.br.
- Cache do service worker incrementado para a 6.2.2. Sem alterações em allowlist, Edge Functions, SQL ou segredos.

## 6.2.1 — 27/12/2026

### Escolha explícita de conta no login
- O login Google passa a enviar `prompt=select_account`, exibindo sempre o seletor de contas em vez de reutilizar silenciosamente a conta ativa no aparelho.
- O login por e-mail/senha limpa a sessão anterior antes de autenticar e recusa, com erro explícito, se o servidor retornar uma conta diferente da informada.
- A identidade exibida após o login é revalidada em `/auth/v1/user` antes de ser mostrada.
- Cache do service worker incrementado para a 6.2.1. Sem alterações em Edge Functions, SQL ou segredos.

## 6.2.0 — 26/12/2026

### OTP por e-mail no download compartilhado
- O download por link agora exige, além do token e do e-mail autorizado, um código de 6 dígitos enviado a esse e-mail, comprovando posse da caixa postal.
- Código com validade de 10 minutos, uso único, máximo de 5 tentativas, reenvio com espera de 60 segundos e no máximo 5 códigos por hora e por link; somente o hash HMAC é gravado (`dc5_share_otps`, RLS sem policies).
- A resposta ao visitante é genérica e não confirma se o e-mail informado é o autorizado; tentativas e sucesso são auditados sem expor o código (`share.otp_requested`, `share.otp_verify_failed`, `share.download`).
- A RPC de consumo sem código foi removida: nenhum caminho antigo libera o arquivo sem OTP.
- O código-fonte completo da Edge Function `dc5-share` passa a ser versionado em `supabase/functions/dc5-share/index.ts` (ações create/list/revoke/requestOtp/consume), com envio por SMTP (`DC5_SMTP_*`) ou Resend (`RESEND_API_KEY`), sempre com `DC5_MAIL_FROM` nos segredos da função.
- Correções do Lote 1 incorporadas: CSV protegido contra fórmula no Excel e versão consistente nos Termos/Privacidade internos.
- **Ativação pendente do responsável:** executar a migração `20261226230000_dataservice_6_2_share_email_otp`, configurar os segredos de envio e implantar a nova `dc5-share` (mantendo `verify_jwt=false`); até lá, o download compartilhado fica indisponível de forma explícita (falha fechada). E2E com e-mail real pendente.

## 6.1.0 — 09/12/2026

### Convites de equipe e primeiro acesso
- Adicionada a ação **Convidar novo usuário** para owner/admin, separada de **Associar conta existente**.
- A Edge Function `dc5-invite` v4 usa Auth Admin somente no servidor, valida a sessão, o papel e a organização, e aplica as restrições: owner pode convidar admin/editor/viewer; admin apenas editor/viewer.
- O convite cria uma associação `dc5_members` `active=false` e `invitation_pending=true`; o convidado não acessa os arquivos antes de confirmar o e-mail e concluir a criação da senha.
- O link de convite retorna à aplicação; a tela de primeiro acesso valida a sessão, solicita uma senha pessoal com pelo menos 8 caracteres e chama a RPC de aceitação.
- A RPC `dc5_accept_workspace_invitation(uuid)` só ativa a associação do próprio usuário autenticado com e-mail confirmado e é idempotente para retomadas após falhas de rede.
- Contas já existentes continuam pelo fluxo de associação por e-mail confirmado; a nova funcionalidade não tenta sobrescrever senhas nem criar contas duplicadas.
- Cancelar um convite remove apenas o vínculo do Dataservice; não apaga a conta Auth nem afeta outros aplicativos Lima Virtual.

### Privacidade e autorização da equipe
- A política `dc5_member_read` foi restringida: cada membro comum lê apenas sua própria associação; somente owner/admin podem consultar a equipe.
- A lista administrativa continua usando a RPC restrita a owner/admin; editores e visualizadores não recebem e-mails ou IDs de outros membros.
- A interface distingue **Ativo**, **Bloqueado** e **Convite pendente**, e apresenta a matriz de permissões dos quatro perfis.
- Migrações aplicadas: `20261210024729_dataservice_6_1_invites_and_member_privacy`, `20261210024835_dataservice_6_1_invitation_acceptance_idempotency` e `20261210025314_dataservice_6_1_invited_by_index`.
- A Edge Function `dc5-invite` está ativa (v4, `verify_jwt=false` com validação interna de JWT, CORS limitado ao domínio GitHub Pages). A chave administrativa permanece somente no servidor.
- O redirect usa o caminho base já utilizado pelo Dataservice; nenhuma configuração global de Auth, SMTP, templates ou redirect allowlist foi alterada. Nenhum convite real foi enviado durante esta atualização.

### QA desta atualização
- Migrações, colunas, índice da FK, política RLS e privilégios da RPC verificados no banco.
- Sintaxe JavaScript verificada no parser V8; HTML, interface e cache PWA atualizados.
- Permanecem pendentes: recebimento real do e-mail de convite, confirmação no navegador, criação de senha, ativação da associação e E2E com duas contas reais. O fluxo depende do template de convite, SMTP e redirect allowlist existentes.
- O produto continua em homologação parcial e não deve receber documentos reais até concluir os gates de segurança, privacidade, transferência internacional e backup/restauração.

# Changelog — Dataservice Condutor Enterprise

## 6.0.4 — 08/12/2026

### Recuperação de senha por e-mail
- Incluído o botão **Esqueci minha senha** no login.
- Solicitação usa Supabase Auth `POST /auth/v1/recover` com PKCE S256 e redirect para a página do Dataservice.
- Verificador PKCE é guardado localmente por prazo limitado e usado uma única vez para trocar o código de retorno por sessão.
- Tela de nova senha exige no mínimo 8 caracteres e confirmação idêntica; a atualização ocorre com sessão de recuperação autenticada.
- Após atualizar, a sessão de recuperação é encerrada e o usuário volta ao login.
- Resposta da solicitação não revela se o e-mail existe, evitando enumeração de contas.
- Nenhuma tabela, função SQL, Edge Function, chave secreta ou configuração global do Supabase Auth foi alterada.
- Entrega de e-mail depende do SMTP e do template/redirect allowlist existentes; E2E real permanece pendente.

### QA desta atualização
- Sintaxe JavaScript, fluxo de PKCE e referências de interface verificadas no código.
- Envio real de e-mail, clique do link, troca de senha e login posterior ainda precisam de teste E2E com conta de teste.


## 6.0.3 — 08/12/2026

### Proteção contra exclusão acidental
- A ação de enviar arquivo à Lixeira exige três etapas: clique inicial, confirmação com nome/localização/tamanho e digitação exata de EXCLUIR.
- A exclusão de pastas vazias também exige três etapas; a confirmação informa a localização e as quantidades de arquivos e subpastas afetados.
- Pastas com arquivos vinculados (inclusive itens na Lixeira) ou subpastas não podem ser excluídas; a interface bloqueia a operação para evitar exclusão em cascata.
- Se o inventário alcançar o limite de 1.000 registros, a exclusão da pasta é bloqueada porque não é possível garantir a contagem completa.
- A exclusão de pasta é registrada pelo gatilho de auditoria existente.
- Duplo clique/execução concorrente na mesma sessão é bloqueado durante a operação.
- O cache do service worker foi incrementado para 6.0.3.

### QA desta atualização
- Política RLS de exclusão de pastas e restrições de chave estrangeira verificadas no banco.
- Gatilho de auditoria de pastas verificado.
- Sintaxe JavaScript de `assets/app.js` e `sw.js` validada; teste visual E2E no navegador publicado permanece pendente.

## 6.0.2 — 08/12/2026

### Compartilhamento vinculado a e-mail
- A criação de links agora exige o e-mail autorizado do destinatário.
- O e-mail é normalizado (espaços externos removidos e letras convertidas para minúsculas) e armazenado em `dc5_shares.recipient_email`.
- A página pública solicita o mesmo endereço antes de iniciar o download.
- A Edge Function `dc5-share` foi atualizada para a versão 2.
- A RPC antiga `dc5_consume_share(text)` foi removida; a nova `dc5_consume_share(text,text)` compara token e e-mail no banco, sob lock transacional.
- O contador só é incrementado quando o token, o e-mail, a validade, o estado do criador, o arquivo e o limite são válidos.
- A nova RPC é executável somente por `service_role`; `anon` e `authenticated` não têm permissão.
- Os dois links antigos que ainda estavam utilizáveis foram revogados.
- A listagem de compartilhamentos passou a mostrar o e-mail autorizado.
- Manual de uso, manual técnico, QA, checklist, Termos de Uso e Política de Privacidade atualizados.
- Cache do service worker incrementado para substituir os recursos estáticos.

### Limitação de segurança
- O mecanismo compara o texto do e-mail informado; não comprova posse da caixa postal.
- Não envia e-mail, OTP ou código e não exige conta do Dataservice.
- Quem tiver o link e conhecer o e-mail autorizado ainda poderá tentar o download.
- E2E no navegador publicado permanece pendente.

### QA desta atualização
- Migração SQL aplicada.
- Links antigos utilizáveis após migração: zero.
- RPC antiga removida e RPC nova presente.
- Privilégios: anon/authenticated bloqueados; service_role autorizado.
- Teste transacional: e-mail incorreto bloqueado; endereço correto com variação de caixa e espaços autorizado; limite de downloads respeitado; rollback confirmado.
- JavaScript do front-end e service worker passaram na verificação de sintaxe.
- Não foi executado download HTTP real nem teste visual E2E nesta sessão.
