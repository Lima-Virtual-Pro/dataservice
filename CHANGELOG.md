# Changelog — Dataservice Condutor Enterprise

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
