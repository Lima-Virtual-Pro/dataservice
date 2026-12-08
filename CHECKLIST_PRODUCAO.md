# Liberação para produção — matriz de aceite

**Status nesta entrega: NÃO HOMOLOGADO EM AMBIENTE REAL.** Itens abaixo exigem evidência local e assinatura do responsável técnico antes de dados de terceiros.

## Segurança e autorização

- [ ] Projeto Supabase de homologação configurado; SQL executado sem erros.
- [ ] Security Advisor e Performance Advisor examinados e achados corrigidos.
- [ ] Bucket privado; RLS aplicado às tabelas e Storage; negar acessos entre organizações A e B.
- [ ] Proprietário não pode perder papel por ação de administrador; administrador não pode elevar permissões indevidas.
- [ ] Editor consegue trabalhar; leitor não consegue alterar, excluir, subir arquivos nem gerar link.
- [ ] JWT inválido/expirado e usuário bloqueado não conseguem operar dados.
- [ ] Chave secreta não aparece no repositório, nas requisições web ou no HTML.
- [ ] CORS da Edge Function limitado a origens aprovadas; HTTP de produção redirecionado para HTTPS.
- [ ] Cadastro público desabilitado, MFA e políticas Auth configuradas.
- [ ] Política de retenção, LGPD, contato do controlador e termos revisados juridicamente.

## Arquivos e concorrência

- [ ] Upload/baixar arquivos pequenos e de 50 MB (teste de fronteira); acima do limite bloqueado.
- [ ] Upload concorrente de contas distintas no mesmo workspace reserva cota sem excedê-la.
- [ ] Testar falha de rede/objeto órfão e o procedimento operacional de limpeza e liberação de cota.
- [ ] Arquivos `uploading` e `trashed` respeitam status; somente ativos baixáveis.
- [ ] Mover/renomear/restaurar arquivo preserva consistência e autorização.
- [ ] Busca e paginação dimensionadas ao número real de arquivos (interface atual limita listagens).
- [ ] Teste de carga com usuários, perfis, tamanho dos documentos e orçamento previstos — medir p95, erros 429/5xx, throughput, limites de Edge/Storage e recuperação.

## Compartilhamento e auditoria

- [ ] Expiração, revogação e limite concorrente de tentativas de download validados no banco real.
- [ ] Link compartilhado não expõe JWT nem chave de serviço; download é streaming via função e sem URL reutilizável.
- [ ] Tentativa por link após a revogação é negada; arquivo já baixado não é revogável.
- [ ] Logs de alterações de arquivos/pastas/membros verificáveis e protegidos de edição pelo cliente.
- [ ] Logs de acesso autenticado, retenção e monitoramento externo definidos se exigidos pela organização.

## Operação e continuidade

- [ ] Backup automatizado e **restauração testada** para banco E objetos.
- [ ] Monitoramento, alarmes, limitação de taxa por IP/token e plano de incidentes definidos.
- [ ] Contas de suporte/recuperação, procedimentos de senha e suporte documentados.
- [ ] Teste em Android físico e desktop; PWA e navegação por HTTPS.
- [ ] Revisão e aceite formal por TI, Segurança, Jurídico/Privacidade e operação.


## Smart Clean — Enterprise 6.0 (somente leitura)

- [ ] Menu Smart Clean aparece apenas para proprietário e administrador.
- [ ] Inventário paginado limita-se a 5.000 registros e avisa quando truncado.
- [ ] Hash SHA-256 confere objetos com mesmo tamanho; grupos que excedem 300 itens/512 MB são ignorados e informados.
- [ ] Falhas de download não geram falsos positivos de duplicidade.
- [ ] Links ativos e lista de compartilhamentos indisponível são tratados conservadoramente e excluídos da estimativa.
- [ ] Exportação CSV corresponde ao relatório apresentado.
- [ ] Inspeção de rede confirma somente leitura: nenhum DELETE, RPC de expurgo ou alteração de Storage/metadados.
- [ ] Responsável valida retenção legal, necessidade operacional e backup antes de qualquer ação futura.
- [ ] Custo de egress e impacto de memória do navegador foram medidos com volumes reais.
