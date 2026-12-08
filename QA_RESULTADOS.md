# QA — Dataservice Condutor Enterprise 5.0

**Data da execução:** 20/10/2026. **Status:** candidata para implantação controlada; **não homologada para produção empresarial**.

## Evidências executadas neste ambiente

| Verificação | Método | Resultado |
|---|---|---|
| Sintaxe do cliente | `node --check assets/app.js` | PASSOU |
| Sintaxe/tipos da função de compartilhamento | `tsc --noEmit --target es2022 --lib es2022,dom` com declaração de `Deno` somente para verificação estática | PASSOU |
| Segurança estática | `python tests/test_static_security.py` | 13 verificações PASSARAM |
| Interface em desktop | Chromium/Playwright, HTML/CSS carregados em ambiente simulado, respostas Supabase simuladas | PASSOU |
| Interface em Android (390 px) | Chromium/Playwright no viewport móvel simulado; largura horizontal conferida | PASSOU |
| Fluxos simulados | Login, listar organização, membros, criar pasta, reservar/upload/finalizar arquivo, gerar link, abrir painel de auditoria | PASSOU |
| JavaScript runtime em cenários simulados | Exceções do navegador monitoradas | Nenhuma exceção observada |
| PDF do manual | ReportLab, renderização em imagem para inspeção | Criado e inspecionado (2 páginas) |

**Limitação da execução visual:** as navegações do navegador automatizado para destinos locais/exteriores são bloqueadas pela política deste ambiente. Para o teste, HTML e JS foram injetados em uma página controlada e as chamadas HTTP foram interceptadas por um mock. **Isto não valida** HTTP real, Storage, Auth, RLS, Postgres ou a infraestrutura de produção.

## Ações ainda NÃO executadas

- O SQL **não** foi executado em uma instância Supabase e as políticas RLS **não** foram testadas no banco real.
- A Edge Function **não** foi publicada, invocada em produção nem validada em ambiente Deno.
- A cota concorrente e o contador de compartilhamentos dependem de transações reais; foram inspecionados estaticamente, não testados contra Postgres real.
- Não houve teste de carga com centenas/milhares de usuários, pentest, revisão jurídica, backups ou restauração.
- Não houve ensaio físico em Android nem avaliação de acessibilidade assistiva.
- A migração dos dados da 4.0 não foi feita.
- Não houve validação do plano/custos de armazenamento, rede, funções, transferência nem backups.

## Riscos e limites residuais

1. **Reserva de cota** protege concorrência na criação de uploads, mas operações interrompidas podem deixar reservas e objetos órfãos que exigem limpeza controlada pela infraestrutura.
2. **Compartilhamento:** o contador registra tentativas autorizadas, não confirma bytes integralmente recebidos. Transferências já iniciadas podem continuar após a revogação.
3. **Auditoria:** gravada por triggers, mas não imutável e não cobre todas as leituras autenticadas. Para exigências de auditoria formal, implantar logs de acesso, retenção e SIEM.
4. **Disponibilidade:** depende do projeto Supabase, plano, limites e Edge Functions; falhas de rede podem interromper transferências. Não há upload resumível.
5. **Limites de interface:** consulta de até 1.000 arquivos e pastas por organização (sem paginação); o produto não foi projetado para alta escala nesta edição.
6. **Governança:** contas são habilitadas em Supabase Auth; associação à equipe usa UID, não há convite automático. Termos e política precisam de revisão pela organização.
7. **PWA:** cacheia só aplicação estática, jamais documentos privados; não é modo offline de arquivos.

## Critério de liberação

Tratar como **bloqueador** qualquer falha em RLS, autorização por papel, segregação de organizações, reserva de cotas, download e revogação, inspeção de segredos, backup/restauração. Seguir `CHECKLIST_PRODUCAO.md`. Nenhuma garantia de segurança ou prontidão comercial é declarada sem essa evidência.
