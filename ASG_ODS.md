# Matriz preliminar ASG e ODS — Dataservice Condutor Enterprise 6.0

**Data:** 08/12/2026 · **Escopo:** avaliação documental e funcional preliminar  
**Contato:** onsite.limavirtual@gmail.com

## 1. Conclusão executiva

O Dataservice possui **alinhamento potencial e parcial** com alguns temas ASG e Objetivos de Desenvolvimento Sustentável (ODS), principalmente produtividade, inovação, governança de acesso e consumo responsável de armazenamento.

**Não é possível afirmar conformidade integral ASG, certificação ESG, atendimento comprovado às metas ODS ou impacto socioambiental positivo mensurado.** O software, isoladamente, não comprova resultados ambientais ou sociais. É necessário medir resultados, formalizar políticas e obter evidências.

## 2. Matriz ambiental, social e de governança

| Pilar | Elementos existentes | Lacunas e evidências necessárias | Avaliação preliminar |
|---|---|---|---|
| **Ambiental (E)** | Digitalização e análise de arquivos duplicados/temporários podem apoiar organização e uso eficiente do armazenamento. | Não há medição de papel evitado, energia, emissões, água, origem renovável do data center ou ciclo de vida dos equipamentos. Smart Clean não exclui arquivos. | Potencial, sem impacto comprovado |
| **Social (S)** | Acesso por papéis, interface responsiva e organização por equipes. | Não há auditoria de acessibilidade, política de diversidade, indicadores de inclusão, avaliação de condições de trabalho ou programa social documentado. | Parcial e não mensurado |
| **Governança (G)** | RLS, papéis owner/admin/editor/viewer, bucket privado, links temporários, allowlist de bootstrap e registros operacionais. | Auditoria não é imutável; não há pentest, MFA robusto confirmado, DPA final, plano de incidentes aprovado, política de retenção completa ou homologação E2E. | Base técnica existente, governança incompleta |

## 3. Relação com os ODS

| ODS | Relação possível com o produto | O que falta para declarar contribuição comprovada |
|---|---|---|
| **ODS 8 — Trabalho decente e crescimento econômico** | Organizar documentos e permissões pode reduzir tarefas administrativas e apoiar produtividade de equipes e pequenos negócios. | Medir horas economizadas, produtividade, qualidade do trabalho, adoção e benefícios aos usuários. |
| **ODS 9 — Indústria, inovação e infraestrutura** | Aplicação em nuvem, multi-organização e controles de acesso representam digitalização de processos. | Testes de resiliência, continuidade, acessibilidade, disponibilidade e indicadores de inovação/adoção. |
| **ODS 12 — Consumo e produção responsáveis** | Smart Clean identifica duplicados e itens na lixeira, apoiando revisão do uso de armazenamento. | Medir redução efetiva de armazenamento, energia ou custo; atualmente o módulo é somente leitura e não realiza expurgo. |
| **ODS 16 — Paz, justiça e instituições eficazes** | Controle de acesso por papel e registros de auditoria podem apoiar prestação de contas e governança documental. | Logs mais completos e protegidos, política de acesso, gestão de incidentes, evidências de conformidade e controles independentes. |
| **ODS 5 e 10 — Igualdade de gênero e redução das desigualdades** | Nenhuma contribuição direta foi demonstrada pela versão atual. | Acessibilidade validada, métricas de inclusão e políticas institucionais. |
| **ODS 13 — Ação climática** | Digitalização pode reduzir deslocamentos e papel em determinados fluxos, mas isso não foi medido. | Inventário de emissões, consumo energético, fatores de emissão e metas de redução. |
| **ODS 17 — Parcerias** | Integração com provedores de nuvem e identidade. | Parcerias formais e indicadores de cooperação com impacto verificável. |

## 4. Evidências e indicadores recomendados

### Ambiental
- volume de documentos digitais e papel efetivamente evitado;
- armazenamento total por organização e taxa de duplicidade;
- GB removidos somente após procedimento futuro aprovado e medido;
- consumo/egress e estimativa de energia/emissões fornecida pelos provedores;
- política de compras e descarte de equipamentos, se houver operação própria.

### Social
- percentual de telas que passam em auditoria WCAG 2.2 AA;
- taxa de sucesso de uso em celular e tecnologias assistivas;
- incidentes de privacidade e tempo de resposta;
- treinamento de usuários e política de tratamento respeitoso.

### Governança
- percentual de usuários com MFA;
- revisão trimestral de acessos;
- tempo para revogar conta e link;
- percentual de testes de isolamento aprovados;
- cobertura de backup/restauração testada;
- incidentes por severidade e prazo de tratamento;
- revisão anual de contratos, suboperadores e transferência internacional.

## 5. Plano de evolução

1. Formalizar política de privacidade, termos, DPA e mecanismo de transferência internacional de dados.
2. Corrigir avisos de MFA e proteção contra senhas vazadas, após avaliar o impacto nos demais aplicativos do projeto Supabase compartilhado.
3. Concluir testes de segurança, isolamento, pentest e backup/restauração.
4. Implementar acessibilidade e realizar auditoria WCAG.
5. Medir egress, armazenamento e resultados reais do Smart Clean.
6. Publicar indicadores ASG somente quando houver fonte, método, período e responsável pela medição.

## 6. Referência metodológica

Os ODS fazem parte da Agenda 2030 das Nações Unidas. A relação do Dataservice com os ODS nesta matriz é uma hipótese de contribuição, não uma declaração de que o software cumpre metas nacionais ou internacionais.

Fonte institucional: https://sdgs.un.org/goals

**Conclusão:** o Dataservice pode ser apresentado como solução com potencial de apoiar digitalização, governança documental e uso consciente de armazenamento. Não deve ser anunciado como “certificado ESG”, “100% sustentável” ou “em conformidade com todos os ODS” sem auditoria e evidências mensuráveis.
