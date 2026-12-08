# Avaliação comercial — Dataservice Condutor Enterprise 6.0

**Data de referência: 7 de dezembro de 2026.** Valores em reais são recomendações comerciais preliminares, não cotação oficial nem laudo de avaliação.

## 1. Posicionamento atual

O produto se posiciona como repositório empresarial de arquivos com multi-organização, perfis de acesso, cotas, compartilhamento controlado, auditoria básica e análise de duplicados/arquivos candidatos. É mais especializado em governança de arquivos do que um drive pessoal, mas ainda não é um GED/ECM completo: não possui OCR, workflow de aprovação, assinatura digital, versionamento histórico, retenção regulatória automatizada, SSO corporativo, antivírus ou SLA medido.

## 2. Referências públicas de preços

| Solução consultada | Preço público observado | Observação de comparabilidade |
|---|---:|---|
| Google Workspace Business Starter | R$ 32,72/usuário/mês no anual (preço promocional exibido) ou R$ 39,20; 30 GB por usuário | Suíte de produtividade, e-mail e Drive; não é GED puro. |
| Microsoft 365 Business Basic | R$ 33,40/usuário/mês no anual | Inclui OneDrive/SharePoint e produtividade; não é comparação direta. |
| NuvDoc Essencial | R$ 199,90/mês no anual (ou R$ 249,90 mensal) | Página informa até 150 usuários e 10 GB; posicionamento de gestão documental. |
| Wedoks Essential | R$ 497/mês | Página informa 2 usuários e 10 GB, com módulos opcionais. |
| Coestar DocStar PRO Essencial | R$ 590/mês | Até 5 usuários e 300 GB, com OCR e controle de acesso. |
| Sistema Gerenciar Light | A partir de R$ 89/mês | Preço indicado para 1 usuário e 1 GB. |

As páginas e valores podem mudar; confirmar diretamente antes de publicar tabela comercial. As ofertas não são equivalentes em armazenamento, suporte, OCR, assinatura, workflow, segurança e implantação.

## 3. Proposta de preço para lançamento controlado

| Plano proposto | Limite inicial sugerido | Preço mensal sugerido |
|---|---|---:|
| Essencial | Até 5 usuários, 50 GB | **R$ 129** |
| Equipe | Até 15 usuários, 200 GB | **R$ 249** |
| Profissional | Até 30 usuários, 500 GB | **R$ 499** |
| Corporativo | Mais usuários, armazenamento e implantação sob medida | **A partir de R$ 899** |

Recomendação: cobrar implantação/migração separadamente, a partir de R$ 490, após diagnóstico. Armazenamento adicional, suporte prioritário e ambiente dedicado devem ser precificados depois de medir o custo real de infraestrutura, transferência, backup, suporte e impostos. Não anunciar SLA 99,9%, retenção legal ou segurança certificada sem implementar e medir esses compromissos.

## 4. Custos de infraestrutura e margem

A página oficial do Supabase consultada informa plano Pro a partir de US$ 25/mês, com 100 GB de Storage e 250 GB de egress incluídos; excedentes publicados incluem US$ 0,0213/GB/mês de Storage e US$ 0,09/GB de egress não cacheado (ver links). Há também custos de compute por projeto, backups, domínio, monitoramento, suporte, impostos e operação. A cota é compartilhada na organização Supabase, não por cliente final.

O scanner Smart Clean baixa temporariamente arquivos para calcular hashes no navegador e pode aumentar o egress; a versão atual limita a 512 MB por análise. O plano comercial precisa incluir limite de análises e política de uso razoável. Não é recomendável hospedar cada cliente em um projeto Supabase separado sem cobrar implantação/infraestrutura, pois o compute pode tornar os planos de entrada inviáveis.

## 5. Valor de mercado do software hoje

**Estimativa indicativa do ativo de software (código, interface, arquitetura e documentação), sem carteira de clientes e sem receita recorrente comprovada: R$ 15.000 a R$ 35.000.** Esta é uma faixa de negociação preliminar, não uma avaliação independente. A faixa aplica desconto relevante porque a versão 6.0 ainda não foi conectada e homologada em Supabase real, não tem pentest, teste de carga, operação monitorada, clientes pagantes ou evidência de retenção. O Smart Clean é somente leitura e não representa ainda um motor de limpeza automatizada.

Não confundir este valor com o valor de uma empresa SaaS em operação. Sem MRR/ARR, churn, margem bruta, CAC, LTV e crescimento, não é adequado aplicar um múltiplo de receita ao Dataservice. Quando houver receita recorrente e retenção, a avaliação deverá usar fluxo de caixa e múltiplos de ARR/SDE comparáveis, ajustados ao porte e ao risco.

Como referência internacional, a Array Capital resume mediana privada de 3,1x receita em Q1 2026, citando dados da Aventis; a Acquire.com reporta mediana de 3,9x lucro para SaaS vendidos em 2024 e 2025 em seu marketplace. Esses números descrevem negócios com receita e/ou lucro, não código pré-receita, e não devem ser aplicados diretamente ao valor atual do software.

### Como aumentar o valor de forma defensável

1. Implantar em ambiente separado de homologação e concluir testes reais de RLS, isolamento entre organizações, Storage, Auth, Edge Functions e recuperação de backup.
2. Adicionar antivírus, versionamento, retenção configurável, quarentena reversível, aprovação dupla e auditoria de expurgo antes de oferecer limpeza efetiva.
3. Fazer pentest, revisão LGPD, termos/contratos, política de retenção, DPA e plano de incidentes.
4. Obter 5–10 clientes-piloto, medir ativação, uso, churn, suporte e custo por GB/cliente.
5. Converter pilotos em MRR recorrente e publicar SLA apenas com observabilidade e capacidade comprovadas.

## 6. Fontes públicas consultadas

- Google Workspace Brasil: https://workspace.google.com/intl/pt-BR/business/
- Microsoft 365 Brasil: https://www.microsoft.com/pt-br/microsoft-365/business
- NuvDoc: https://nuvdoc.com.br/
- Wedoks: https://wedoks.com.br/
- Coestar DocStar PRO: https://www.coestarsoftwares.com.br/planos
- Sistema Gerenciar: https://grupogerenciar.com.br/sistema-gerenciar/
- Supabase Pricing: https://supabase.com/pricing
- Supabase Storage Pricing: https://supabase.com/docs/guides/storage/pricing
- Supabase Billing: https://supabase.com/docs/guides/platform/billing-on-supabase
- Array Capital — SaaS valuation multiples: https://www.arraycapital.com/insights/saas-valuation-multiples/
- Acquire.com — January 2026 acquisition multiples report: https://blog.acquire.com/acquire-com-biannual-acquisition-multiples-report-jan-2026/
