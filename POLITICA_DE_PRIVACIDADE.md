# Política de Privacidade — Dataservice Condutor Enterprise 6.2.0

**Versão preliminar:** 1.2 · **Data:** 26/12/2026  
**Contato de privacidade e suporte:** onsite.limavirtual@gmail.com

> **Aviso de publicação:** esta política descreve a arquitetura atualmente conhecida. Antes da oferta comercial, identificar formalmente controlador, operador, suboperadores, razão social/CNPJ, endereço, encarregado quando aplicável, prazos de retenção e mecanismo de transferência internacional. Revisar juridicamente e alinhar ao contrato e ao tratamento real.

## 1. Escopo e papéis

O Dataservice Condutor Enterprise permite armazenar e organizar documentos de organizações e controlar o acesso de usuários. Em regra, o cliente contratante define os documentos, as finalidades e os usuários e atua como controlador desses dados. Lima Virtual poderá atuar como operador no tratamento realizado por instrução do cliente. Para cadastro, suporte, segurança e relacionamento comercial, os papéis devem ser definidos de acordo com a operação concreta e os contratos.

## 2. Categorias de dados

A aplicação pode tratar:
- dados de conta: e-mail, identificador UUID do usuário e dados básicos recebidos do provedor de autenticação;
- dados de organização: identificadores, nome da organização, associações, papéis e status de acesso;
- metadados de arquivos: nome, descrição, tipo, tamanho, caminho interno e datas de criação/alteração;
- conteúdo dos documentos enviados ao Storage;
- eventos operacionais de auditoria;
- metadados de compartilhamento: hash do token, arquivo, criador, prazo, limite, uso e revogação;
- e-mail autorizado do destinatário, armazenado de forma normalizada junto ao compartilhamento para comparação no momento do download;
- dados técnicos necessários à autenticação, hospedagem e funcionamento da infraestrutura, conforme logs dos provedores;
- solicitações de recuperação de senha e dados técnicos do fluxo PKCE, tratados pelo Supabase Auth; o verificador temporário fica armazenado localmente no navegador e não é gravado nas tabelas de negócio Dataservice;
- dados de convite de equipe: e-mail associado à conta Auth convidada, identificador da organização, papel atribuído, identificador do administrador que convidou, status pendente/aceito e datas de envio e aceitação. Esses metadados ficam vinculados à associação Dataservice em dc5_members. O UUID da organização também é enviado no user_metadata do Auth como dica técnica de roteamento do callback; não contém papel nem permissão e não é utilizado como fonte de autorização. A mensagem de convite é enviada pelo serviço de e-mail configurado no Supabase Auth.

Não inserir dados pessoais além do necessário à finalidade definida pelo controlador.

## 3. Finalidades do tratamento

Os dados são utilizados para:
- autenticar usuários e manter sessões;
- convidar usuários autorizados, confirmar a titularidade do e-mail e ativar a associação após o primeiro acesso;
- permitir a recuperação de acesso por e-mail e a atualização autenticada da senha;
- autorizar acesso por organização e papel;
- armazenar, organizar, consultar e baixar documentos;
- controlar cotas e integridade de uploads;
- criar, limitar, listar e revogar links temporários;
- comparar o e-mail informado pelo destinatário com o endereço autorizado pelo criador do link antes de liberar o download;
- registrar eventos operacionais e apoiar investigação de incidentes;
- manter a segurança, disponibilidade e suporte;
- cumprir obrigações legais e executar contratos.

## 4. Bases legais e instruções

A base legal aplicável depende da finalidade e do contexto definidos pelo controlador. O cliente deve identificar e documentar a base legal para os documentos e usuários que inserir, inclusive quando houver dados pessoais sensíveis. O fornecedor deve tratar dados de acordo com o contrato, instruções documentadas e hipóteses legais aplicáveis, sem reutilizar documentos do cliente para finalidades incompatíveis.

## 5. Provedores, suboperadores e localização

Componentes conhecidos:
- GitHub Pages: hospedagem dos arquivos estáticos do front-end;
- Supabase: autenticação, banco PostgreSQL, Storage e Edge Functions;
- Google: provedor de identidade quando o usuário escolhe login Google.

O projeto Supabase conectado está na região ca-central-1, Canadá. A localização do processamento e do armazenamento deve ser considerada na avaliação de transferência internacional de dados pessoais. A transferência deve estar amparada por hipótese legal e mecanismo válido previsto na LGPD e na Resolução CD/ANPD nº 19/2024, como cláusulas-padrão contratuais aprovadas pela ANPD quando aplicáveis, ou outro mecanismo legal válido. O controlador deve informar país de destino, finalidade, agentes, salvaguardas e direitos dos titulares.

**Não utilizar documentos reais de clientes neste ambiente até formalizar a avaliação de transferência internacional e os instrumentos necessários.**

## 6. Compartilhamento

Dados podem ser processados por provedores necessários à hospedagem, autenticação, banco, armazenamento e entrega de documentos. Dentro de cada organização, usuários com associação ativa acessam dados conforme o papel. Links temporários ficam associados a um e-mail autorizado informado pelo criador. Para baixar, a pessoa que recebeu o link informa esse endereço, recebe um código de 6 dígitos nele e digita o código; a validação é feita no servidor antes da liberação e do incremento do contador, comprovando posse da caixa postal. O código é armazenado apenas como hash, vale por 10 minutos, é de uso único e tentativas/sucesso são auditados sem expor o código. Registros de código são expurgados após 7 dias na emissão de um novo código para o mesmo link.

O e-mail associado é visível na gestão dos compartilhamentos para perfis com permissão. O cliente deve revisar os links, não publicá-los em canais abertos e revogá-los quando necessário. Revogação não remove cópias já baixadas.

Para gestão de equipe, owner/admin podem convidar um novo endereço por e-mail ou associar uma conta Auth já existente. O convite registra organização, papel, administrador responsável e estado de aceitação. A associação permanece inativa até a pessoa confirmar o e-mail e concluir a criação da senha. Membros comuns só podem consultar a própria associação; owner/admin podem consultar os dados da equipe. Cancelar convite ou remover membro exclui somente o vínculo Dataservice, não a conta global do Supabase Auth nem vínculos de outros aplicativos.

## 7. Retenção e eliminação

Prazos de retenção devem ser definidos pelo cliente controlador conforme finalidade, contrato, obrigações legais e políticas internas. A interface atual permite mover itens para a lixeira e restaurá-los, mas não oferece exclusão definitiva ou esvaziamento da lixeira. Itens na lixeira continuam ocupando cota. Procedimentos de exportação, eliminação e tratamento de backups precisam ser formalizados antes da produção.

Metadados de convite permanecem enquanto a associação estiver registrada. Ao cancelar convite ou remover membro, a associação e seus metadados operacionais são removidos; a trilha de auditoria mantém o evento conforme a política de retenção. A conta criada no Supabase Auth não é excluída automaticamente, pois pode ser utilizada por outros aplicativos Lima Virtual.

## 8. Segurança

Controles atualmente implementados incluem:
- autenticação Supabase e fluxo Google PKCE;
- recuperação de senha por e-mail via Supabase Auth com PKCE S256, sem expor chaves administrativas;
- convites via Edge Function dc5-invite, com Auth Admin somente no servidor, validação de JWT/papel/organização e segredo administrativo fora do navegador;
- associação de convite inicialmente inativa, ativada por RPC somente após autenticação e confirmação do e-mail;
- RLS da equipe restrita à própria associação para membros comuns e à equipe completa para owner/admin;
- políticas RLS nas tabelas Dataservice;
- bucket privado e autorização por organização/papel;
- validação server-side da criação de organizações;
- links temporários com token aleatório e hash persistido;
- código OTP por e-mail no download compartilhado, com hash, validade curta, uso único e limite de tentativas/reenvios;
- streaming de downloads compartilhados sem URL assinada reutilizável;
- chave publicável no front-end, sem segredo administrativo.

Limitações conhecidas: não há criptografia ponta a ponta, antivírus incorporado, histórico de versões, trilha imutável, DLP ou backup/restauração testados de ponta a ponta. O projeto Supabase compartilhado apresenta avisos de configuração de MFA insuficiente e proteção contra senhas vazadas desativada; essas configurações globais precisam de avaliação antes de produção, considerando os demais aplicativos do projeto.

## 9. Sessão e tecnologias do navegador

A aplicação mantém a sessão de autenticação em sessionStorage do navegador. O service worker mantém em cache recursos estáticos do aplicativo, não documentos privados. O uso de provedores externos pode envolver cookies ou tecnologias próprias, sujeitos às políticas desses provedores.

## 10. Direitos dos titulares

Os titulares podem exercer os direitos previstos na LGPD perante o controlador responsável. Solicitações relativas a documentos e usuários de uma organização devem ser encaminhadas ao cliente controlador. Para dados tratados diretamente pelo fornecedor, o canal de contato é onsite.limavirtual@gmail.com. O fornecedor apoiará o controlador nos limites do contrato e das informações disponíveis.

## 11. Incidentes de segurança

Suspeitas de acesso indevido, exposição de links ou comprometimento de conta devem ser comunicadas imediatamente ao contato onsite.limavirtual@gmail.com, com organização afetada, período, tipo de dado e evidências disponíveis. As partes devem seguir o plano de incidentes e os prazos legais/contratuais aplicáveis. O procedimento formal de resposta ainda deve ser aprovado antes da produção.

## 12. Atualizações e contato

Esta política poderá ser atualizada para refletir mudanças técnicas, legais ou contratuais. Dúvidas e solicitações: onsite.limavirtual@gmail.com.

**Minuta de 26/12/2026.** A publicação comercial depende de revisão jurídica, confirmação dos papéis de tratamento, inventário final de suboperadores, prazos de retenção, mecanismo de transferência internacional, identificação empresarial e canal formal do encarregado/controlador.
