# Termos de Uso — Dataservice Condutor Enterprise 6.1.0

**Versão preliminar:** 1.1 · **Data:** 09/12/2026  
**Canal de contato:** onsite.limavirtual@gmail.com

> **Aviso de publicação:** este texto é uma minuta operacional. Antes de comercializar, completar a identificação jurídica do fornecedor (razão social, CNPJ, endereço e representante), revisar com advogado, definir foro e anexar a proposta comercial/DPA. Não utilizar como contrato final sem essa validação.

## 1. Identificação e objeto

O Dataservice Condutor Enterprise é disponibilizado sob a marca Lima Virtual. O serviço consiste em aplicação web para armazenamento e organização de arquivos por organização, gestão de membros e permissões, cotas, links temporários de compartilhamento, registros operacionais e análise Smart Clean.

A identificação jurídica completa do fornecedor e os dados do cliente contratante deverão constar do contrato ou proposta comercial.

## 2. Aceite e elegibilidade

Ao acessar ou utilizar o serviço, o usuário declara ter autorização da organização contratante e concordar com estes termos e com a Política de Privacidade. O acesso é destinado a pessoas autorizadas. A criação de contas e associações depende das configurações de autenticação e das permissões do ambiente.

## 3. Contas, organizações e papéis

Cada usuário deve utilizar sua própria conta e proteger suas credenciais. A autenticação pode ocorrer por Google ou e-mail/senha, conforme a configuração ativa. A autenticação não concede, por si só, acesso aos documentos. Quando disponível, a recuperação de senha é solicitada por e-mail e exige a utilização do link de uso único no mesmo navegador/dispositivo que iniciou o pedido. O usuário deve manter acesso seguro à sua caixa postal e não compartilhar links de recuperação.

Não há cadastro público aberto. Um owner/admin pode convidar um novo e-mail; a pessoa recebe um link, confirma a titularidade do endereço e cria a própria senha. O administrador não define nem conhece a senha do convidado. Contas Auth já existentes devem ser associadas pelo fluxo específico de e-mail confirmado, sem criação de nova conta ou alteração de credenciais. A associação convidada permanece pendente e sem acesso até a confirmação do e-mail e a aceitação no primeiro acesso. A validade do link segue a configuração do Supabase Auth.

A criação de organização é restrita a contas incluídas na allowlist de bootstrap ou a usuários com papel owner/admin ativo. O criador autorizado recebe papel owner. O proprietário administra os membros e os papéis dentro dos limites do sistema. O cliente é responsável por revisar acessos, remover usuários desligados e informar incidentes. Cancelar convite ou remover membro encerra somente o vínculo com aquela organização; não exclui a conta global do Supabase Auth nem afeta outras aplicações Lima Virtual.

## 4. Licença, preço e limites

A licença, prazo, preço, número de usuários, cota de armazenamento, implantação, suporte e serviços adicionais serão definidos na proposta comercial ou contrato. Não existe SLA, disponibilidade garantida, armazenamento ilimitado ou suporte prioritário implícito.

Limites técnicos atuais da versão 6.1:
- tamanho máximo por arquivo: 50 MiB;
- cota padrão inicial: 1 GiB por organização, sujeita a ajuste;
- links de compartilhamento: e-mail autorizado obrigatório, validade de 1 a 168 horas e limite de 1 a 25 downloads;
- Smart Clean: inventário de até 5.000 registros, 300 arquivos candidatos e 512 MB transferidos por análise.

Os limites podem ser alterados por atualização técnica ou por plano contratado, desde que comunicados e formalizados.

## 5. Uso permitido e conteúdo

O cliente declara que possui direitos, autorização e base legal para armazenar, tratar e compartilhar os documentos e dados inseridos. É vedado:
- utilizar o serviço para finalidade ilícita, fraude, violação de direitos ou distribuição de malware;
- tentar acessar organizações, contas, arquivos ou funções sem autorização;
- contornar cotas, limites, autenticação, RLS ou mecanismos de compartilhamento;
- inserir conteúdo que viole direitos de terceiros ou obrigações legais;
- compartilhar credenciais ou tokens de forma insegura.

O cliente deve classificar os documentos, limitar os dados ao mínimo necessário e instruir seus usuários.

## 6. Arquivos e compartilhamentos

O serviço armazena documentos no bucket privado e metadados no banco. O cliente deve manter cópias independentes dos documentos e verificar suas obrigações de retenção.

Links externos são vinculados a um e-mail autorizado escolhido pelo usuário que cria o compartilhamento. Ao abrir o link, o destinatário deve digitar o mesmo endereço; a validação é realizada no servidor antes do download. O sistema não envia e-mail, código ou OTP e não comprova a posse da caixa postal. Quem tiver o link e conhecer o e-mail autorizado ainda poderá tentar acessar o documento. A revogação impede novos downloads, mas não apaga cópias já baixadas. O cliente é responsável por escolher prazo, limite, e-mail e canal de envio apropriados.

## 7. Smart Clean

Smart Clean é uma ferramenta de análise somente leitura. Pode identificar duplicados exatos por SHA-256, nomes indicativos de arquivos auxiliares e itens na lixeira. Não exclui, move, restaura, coloca em quarentena ou altera documentos. Os resultados são sugestões para revisão humana, não autorização automática de descarte.

## 8. Segurança e limitações

A versão 6.0.4 utiliza autenticação Supabase, papéis, políticas RLS, bucket privado e links com token controlado. Não possui criptografia ponta a ponta, antivírus/antimalware incorporado, histórico de versões documentais, OCR, assinatura digital, workflow de aprovação, DLP ou auditoria imutável.

O cliente não deve inserir dados de alta sensibilidade até concluir a homologação, avaliação de riscos, contratos e controles adicionais exigidos pelo seu contexto.

## 9. Serviços de terceiros e disponibilidade

O funcionamento depende de provedores de hospedagem, autenticação, banco de dados, armazenamento e infraestrutura de nuvem. Indisponibilidade, manutenção, limites ou alterações desses provedores podem afetar o serviço. O compromisso de disponibilidade, suporte, resposta a incidentes, RPO/RTO e SLA só existe quando expresso em contrato.

## 10. Privacidade e proteção de dados

As partes deverão definir seus papéis de controlador e operador conforme as finalidades efetivas e formalizar instruções de tratamento, medidas de segurança, suboperadores, retenção, incidentes e transferência internacional em instrumento apropriado. A Política de Privacidade descreve o ambiente conhecido e as pendências atuais.

O projeto Supabase conectado está localizado na região ca-central-1 (Canadá). Dados pessoais não devem ser inseridos para uso comercial antes de formalizar a avaliação e o mecanismo válido de transferência internacional aplicável.

## 11. Retenção, exportação e encerramento

O cliente deve planejar e executar a exportação dos documentos antes do encerramento da licença. A interface atual não possui exclusão definitiva de arquivos. Prazos de retenção, devolução, eliminação, backups e tratamento de cópias deverão ser definidos em contrato e executados por procedimento documentado, respeitando obrigações legais e ordens de preservação.

## 12. Propriedade intelectual

A aplicação, marca, código e materiais do Dataservice permanecem sujeitos aos direitos de seus respectivos titulares. O cliente mantém os direitos sobre seus próprios documentos e conteúdos. A licença de uso não transfere propriedade intelectual do software.

## 13. Suspensão e encerramento

O acesso poderá ser suspenso diante de risco de segurança, uso ilícito, violação contratual, inadimplência ou exigência legal, respeitados os direitos e deveres previstos no contrato. Sempre que viável, o cliente será comunicado e terá oportunidade de regularização ou exportação dos dados.

## 14. Alterações e contato

Alterações relevantes serão comunicadas pelo canal contratual ou pela aplicação. Solicitações, dúvidas e suporte: onsite.limavirtual@gmail.com.

**Minuta de 08/12/2026.** A versão comercial final depende de revisão jurídica, identificação empresarial completa, definição de preços e SLA, contrato de tratamento de dados, mecanismo de transferência internacional e procedimento de encerramento/exportação.
