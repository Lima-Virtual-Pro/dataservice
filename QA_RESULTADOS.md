# QA — Dataservice Condutor Enterprise 6.0 — Lima Redator

**Atualização:** 08/12/2026  
**Status geral:** homologação parcial. A lógica de criação de organização foi corrigida e testada no banco; a publicação da última interface e o teste com sessão Google real ainda precisam ser confirmados. Não liberar documentos reais de clientes.

## 1. Ambiente confirmado

| Verificação | Resultado |
|---|---|
| Projeto Supabase | Lima Redator — xacuawtdrdqjoyxmkykg |
| Região | ca-central-1 (Canadá) |
| Migração Enterprise 6.0 | Aplicada |
| Security hardening | Aplicado |
| Bootstrap Google/allowlist | Aplicado |
| RPC de criação de organização | Aplicada |
| Hardening da RPC | Aplicado |
| Tabelas dc5_* | 6 tabelas com RLS |
| Bucket dedicado | dataservice-condutor-enterprise, privado |
| Limite de objeto | 50 MiB |
| Edge Function dc5-share | Ativa, verify_jwt=false com validação interna para operações administrativas |
| CORS | Limitado a https://lima-virtual-pro.github.io |
| Contagem de organizações/membros/arquivos após testes | Zero; transações de teste revertidas |

## 2. Autenticação e autorização

- O usuário informou que o login Google está funcionando na interface.
- A conta onsite.limavirtual@gmail.com existe no Supabase Auth, está confirmada e possui identidade Google vinculada.
- O endereço está ativo na allowlist privada dc5_private.dc5_bootstrap_admin_emails.
- Teste SQL com claims simulados da conta autorizada: is_bootstrap_admin() retornou true.
- Não foi realizado login de navegador pelo agente; o teste E2E real permanece pendente.

## 3. Correção de criação de organização

Foi identificada fragilidade no fluxo de INSERT direto pela interface com retorno de representação. A operação foi migrada para uma RPC dedicada:

- public.dc5_create_workspace(text): wrapper SECURITY INVOKER exposto à API.
- dc5_private.create_workspace(text): helper SECURITY DEFINER no schema privado, com validação de auth.uid(), nome e papel/allowlist.
- Gatilho dc5_bootstrap_owner: associa o criador como owner na mesma transação.
- anon não possui EXECUTE na RPC pública.
- A verificação de segurança deixou de reportar a RPC pública como SECURITY DEFINER após o hardening.

### Testes executados no banco

| Cenário | Resultado |
|---|---|
| Conta allowlisted executa RPC | PASSOU |
| Organização criada no teste | 1 dentro da transação |
| Associação owner ativa criada pelo gatilho | 1 dentro da transação |
| Conta simulada não autorizada | Bloqueada |
| Rollback do teste | Confirmado |
| Contagens finais de organizações e membros | 0 |

**Limite:** são testes SQL com claims simulados, não prova de funcionamento da sessão Google real no navegador.

## 4. Interface e publicação

Foram enviados ao GitHub:
- chamada da RPC dedicada em createWorkspace;
- atualização do cache do service worker;
- rolagem independente da área de navegação;
- drawer mobile sobreposto com scrim e bloqueio da rolagem do corpo;
- contato de suporte no menu;
- Termos de Uso e Política de Privacidade ampliados na interface.

O GitHub Actions deve concluir a publicação do commit mais recente. O teste visual e funcional no endereço público deve ser repetido após a publicação. A captura do usuário ainda mostra “Nenhuma organização”; portanto, a liberação final da criação não deve ser declarada até o teste real confirmar a criação.

## 5. Security Advisor

Avisos ativos no projeto Supabase compartilhado:
- opções de MFA insuficientes;
- proteção contra senhas vazadas desativada.

Os avisos são de configuração Auth do projeto compartilhado. Não foram alterados para evitar impacto em outras aplicações. A decisão e a configuração de produção precisam ser tratadas pelo administrador do projeto.

## 6. Recursos implantados

- Autenticação Supabase com fluxo Google PKCE na interface.
- Organizações e papéis com RLS.
- Storage privado dedicado.
- Upload com reserva/finalização/cancelamento.
- Compartilhamento por token e Edge Function.
- Lixeira e restauração.
- Auditoria operacional.
- Smart Clean somente leitura.
- PWA e interface responsiva.

## 7. Testes ainda pendentes

- [ ] Login Google real no domínio publicado, com confirmação do e-mail retornado.
- [ ] Criar organização pelo botão usando a conta administradora real.
- [ ] Confirmar seletor de organização e papel owner após criação.
- [ ] Tentar criar organização com usuário sem allowlist e sem papel admin/owner.
- [ ] Isolamento entre duas organizações e duas contas.
- [ ] Upload/download real, concorrência, limite de 50 MiB e falha de rede.
- [ ] Compartilhamento real: validade, limite, revogação e token expirado.
- [ ] Smart Clean em acervo fictício e medição de egress/memória.
- [ ] Teste Android físico e desktop após publicação.
- [ ] Pentest e análise de dependências.
- [ ] Teste de carga e observabilidade.
- [ ] Backup e restauração do banco e dos objetos Storage.
- [ ] Revisão jurídica LGPD, DPA, transferência internacional e retenção.
- [ ] Implementação de billing, planos e limites comerciais.
- [ ] Aceite formal de produção.

## 8. Conclusão

A infraestrutura Supabase e o mecanismo de autorização de criação foram reforçados e passaram nos testes SQL simulados. O login Google foi reportado como funcional pelo usuário. A criação de organização ainda não está homologada no navegador real, e a captura mais recente indica que o problema permanece no ambiente do usuário. O produto permanece em **homologação parcial**, não em produção comercial plenamente validada.
