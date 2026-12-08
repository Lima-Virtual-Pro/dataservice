# Avaliação comercial e valor de mercado — Dataservice Condutor Enterprise 6.0

**Data de referência:** 08/12/2026  
**Natureza:** estimativa indicativa do ativo de software e hipótese de preço. Não é laudo independente nem avaliação de empresa com receita.

## 1. Posicionamento

O Dataservice é um repositório empresarial de arquivos com multi-organização, papéis de acesso, cotas, pastas, upload/download, links temporários, auditoria operacional e Smart Clean somente leitura.

O posicionamento mais defensável é **gestão e compartilhamento controlado de arquivos para pequenas equipes**, com governança básica. Não deve ser apresentado como substituto completo de SharePoint, Google Drive ou GED/ECM corporativo: ainda não possui OCR, workflow, assinatura digital, versionamento histórico, antivírus, DLP, retenção regulatória automatizada, SSO empresarial ou auditoria imutável.

## 2. Referências de preços públicos

Valores observados em páginas oficiais consultadas em dezembro de 2026. Planos, promoções, impostos, moeda e ciclo de cobrança podem mudar.

| Solução | Referência pública observada | Comparabilidade |
|---|---:|---|
| Google Workspace Business Starter | R$ 40,90 por usuário/mês no anual ou R$ 49 no flexível | Suíte de produtividade, e-mail e Drive; não é GED puro |
| Microsoft 365 Business Basic | R$ 33,40 por usuário/mês no anual ou R$ 40,08 mensal, antes de impostos | Inclui produtividade, e-mail e armazenamento; não é comparação direta |
| Dropbox Standard | US$ 15 por usuário/mês | Armazenamento e colaboração em equipe |
| Dropbox Advanced | US$ 24 por usuário/mês | Mais controles administrativos e recursos avançados |

Esses preços são referências de posicionamento, não equivalência funcional. A proposta do Dataservice precisa demonstrar valor em permissões por organização, compartilhamento com prazo/limite, administração e operação local em português.

## 3. Hipótese de preço para pilotos

Os valores abaixo são **hipóteses para teste comercial**, não planos já automatizados no software. A versão atual não possui checkout, assinatura, bloqueio por inadimplência ou limites de usuários/armazenamento vinculados automaticamente ao plano.

| Plano piloto a validar | Escopo comercial sugerido | Preço de teste sugerido |
|---|---|---:|
| Essencial | Até 5 usuários e 50 GB, após implementar cota de plano | R$ 99–149/mês |
| Equipe | Até 15 usuários e 200 GB, após implementar cota de plano | R$ 199–299/mês |
| Profissional | Até 30 usuários e 500 GB, após implementar cota de plano | R$ 399–599/mês |
| Corporativo | Implantação, suporte, ambiente e limites sob medida | Sob proposta |

Implantação, migração, treinamento, suporte prioritário, backup independente e armazenamento adicional devem ser orçados separadamente. Não publicar SLA 99,9%, recuperação garantida ou certificação de segurança sem implementação, medição e contrato.

## 4. Custo de infraestrutura

A página oficial do Supabase informa plano Pro a partir de US$ 25/mês, 100 GB de Storage e 250 GB de egress incluídos, com cobrança adicional publicada de US$ 0,0213 por GB/mês de armazenamento e US$ 0,09 por GB de egress não cacheado acima da franquia. A computação por projeto, impostos, domínio, suporte, monitoramento, backup independente e operação podem gerar custos adicionais.

O projeto atual é compartilhado com outros aplicativos. Portanto, não é correto atribuir todo o custo do projeto Supabase ao Dataservice sem medição de consumo por aplicação. Smart Clean baixa temporariamente candidatos para calcular hashes e pode gerar egress; o limite atual é 512 MB por análise.

Antes de definir margem, medir por cliente: armazenamento médio, downloads/egress, número de usuários ativos, uploads, chamadas Edge, compute, suporte e custo de backup/restauração.

## 5. Estimativa indicativa de valor do software

**Faixa preliminar sugerida para o ativo de software atual: R$ 15.000 a R$ 35.000.**

Essa faixa considera código, interface, arquitetura, controles RLS, integração Supabase, login Google PKCE, armazenamento privado, compartilhamento controlado, Smart Clean e documentação. É uma estimativa de negociação do ativo tecnológico, não valor de uma empresa SaaS em operação.

Fatores que limitam o valor hoje:
- criação de organização ainda depende de validação real no navegador com a conta Google;
- testes SQL simulados aprovam a lógica da RPC, mas não substituem E2E com sessão real;
- ausência de clientes pagantes, MRR/ARR, churn, CAC, LTV e histórico de retenção;
- ausência de pentest, teste de carga e backup/restauração comprovados;
- pendências LGPD e transferência internacional;
- cobrança, planos e limites comerciais não estão integrados.

**Não aplicar múltiplos de ARR ou lucro sem receita comprovada.** Quando houver clientes e recorrência, a avaliação deve considerar MRR/ARR, margem bruta, churn, CAC, LTV, crescimento, concentração de clientes, custo de infraestrutura e risco técnico.

## 6. O que elevaria o valor

1. Concluir login, criação de organização, upload/download e compartilhamento em navegador real.
2. Demonstrar isolamento entre organizações com testes automatizados.
3. Realizar pentest e análise de dependências.
4. Testar backup e restauração do banco e dos objetos.
5. Formalizar LGPD, transferência internacional, DPA, termos e política de privacidade.
6. Implementar cobrança, planos, limites de usuários e armazenamento, gestão de assinatura e cancelamento.
7. Obter 5–10 clientes-piloto e medir ativação, uso, suporte, churn e margem.
8. Adicionar antivírus, versionamento, retenção, quarentena reversível e dupla aprovação se o mercado-alvo exigir.

## 7. Fontes públicas consultadas

- Google Workspace Brasil: https://workspace.google.com/intl/pt-BR/business/
- Google Workspace — comparação de cobrança: https://knowledge.workspace.google.com/admin/billing/compare-flexible-and-annual-fixed-term-payment-plans?hl=pt-br
- Microsoft 365 Business Basic: https://www.microsoft.com/pt-br/microsoft-365/business/microsoft-365-business-basic/
- Dropbox Business: https://www.dropbox.com/pt_BR/business/plans-comparison
- Supabase Pricing: https://supabase.com/pricing
- Supabase Storage Pricing: https://supabase.com/docs/guides/storage/pricing
- Supabase Egress: https://supabase.com/docs/guides/platform/manage-your-usage/egress

**Conclusão comercial:** há um ativo de software com funcionalidades diferenciadas e potencial de venda para pequenas equipes, mas a liberação comercial deve permanecer condicionada à homologação E2E, segurança, LGPD, transferência internacional, billing, suporte e documentação contratual.
