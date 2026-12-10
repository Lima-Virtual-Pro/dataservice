# Checklist de liberação comercial — Dataservice Condutor Enterprise 6.1.0

**Estado em 09/12/2026: NÃO LIBERADO PARA PRODUÇÃO COM DOCUMENTOS REAIS.**  
A implementação funcional está avançada, mas os itens críticos de homologação e governança ainda exigem evidência.

## 1. Autenticação e autorização

- [x] Login Google PKCE implementado na interface.
- [x] Conta administrativa confirmada no Supabase Auth e identidade Google vinculada.
- [x] E-mail de bootstrap ativo na allowlist privada.
- [x] RPC de criação com validação no backend.
- [x] Teste SQL autorizado cria workspace e associação owner.
- [x] Teste SQL não autorizado é bloqueado.
- [x] Associação por e-mail com autorização owner/admin no backend.
- [x] Teste transacional: owner associa; viewer não adiciona nem consulta e-mails.
- [ ] Login e criação confirmados em navegador real com JWT Google.
- [ ] E2E da gestão de equipe publicada com duas contas reais (associar, editar, bloquear e remover).
- [ ] Teste de isolamento entre organizações A e B.
- [ ] MFA e proteção contra senhas vazadas avaliadas/configuradas sem prejudicar outros apps.
- [x] Interface de recuperação de senha por e-mail com PKCE S256 implementada.
- [x] Atualização de senha protegida por sessão de recuperação e retorno ao login.
- [x] Convite de novo usuário por Edge Function dedicada, com verificação server-side de JWT, papel e organização.
- [x] Primeiro acesso com confirmação do e-mail, criação de senha pelo convidado e aceitação de associação pendente.
- [x] Associação de contas já existentes mantida em fluxo separado.
- [x] RLS da equipe restringida: membro comum lê somente a própria associação; owner/admin consultam a equipe.
- [x] Cancelamento de convite remove somente o vínculo Dataservice, sem apagar a conta Auth compartilhada.
- [ ] E2E real de convite: enviar, receber, abrir, confirmar e-mail, criar senha e entrar na organização.
- [ ] Verificar template de convite, SMTP e redirect allowlist sem alterar configurações globais compartilhadas.
- [ ] Testar convite de novo e-mail, associação de conta existente, convite já registrado e link expirado.
- [ ] Validar em navegador real a visibilidade de e-mails e a matriz owner/admin/editor/viewer.
- [ ] Confirmar redirect URL na allowlist do Supabase sem remover URLs de outros aplicativos.
- [ ] Verificar SMTP e template de recuperação sem alterar templates compartilhados sem autorização.
- [ ] E2E real: solicitar link, receber e-mail, abrir no mesmo navegador, trocar senha e autenticar novamente.
- [ ] Testar link expirado, reutilizado e aberto em outro navegador/dispositivo.
- [ ] Processo de recuperação e revogação de sessão documentado.

## 2. Arquivos e Storage

- [x] Bucket privado dedicado.
- [x] RLS nas tabelas Dataservice.
- [x] Limite técnico de 50 MiB por arquivo.
- [x] Pipeline de reserva, upload e finalização implementado.
- [x] Download de arquivo por link — testado pelo usuário.
- [x] Recuperação de arquivo enviado à lixeira — testada pelo usuário.
- [ ] Upload real em navegador.
- [ ] Teste de fronteira 50 MiB e rejeição acima do limite.
- [ ] Concorrência de cota entre usuários.
- [ ] Procedimento de objetos órfãos e reservas pendentes.
- [ ] Teste de isolamento entre duas organizações.
- [ ] Backup e restauração dos objetos Storage.

## 3. Compartilhamento e auditoria

- [x] Edge Function dc5-share ativa.
- [x] CORS limitado à origem do front-end.
- [x] Tokens fortes, hash persistido, validade e limite de tentativas.
- [x] Download por streaming sem URL assinada reutilizável.
- [x] E-mail autorizado obrigatório no compartilhamento e validado no servidor.
- [x] RPC antiga sem e-mail removida; RPC nova acessível somente por service_role.
- [x] Links legados ainda utilizáveis revogados.
- [x] QA transacional: e-mail divergente bloqueado, e-mail correto normalizado e limite preservado.
- [ ] E2E publicado: e-mail divergente bloqueado, e-mail correto baixa, contador e revogação.
- [x] Download por link e controle de quantidade/limite de downloads — testados pelo usuário.
- [ ] Teste de expiração, revogação e token expirado.
- [ ] Monitoramento e retenção de logs formalizados.
- [ ] Definir se auditoria precisa ser exportada para SIEM ou armazenamento imutável.

## 4. Smart Clean

- [x] Análise somente leitura.
- [x] Limites de 5.000 registros, 300 candidatos e 512 MB por análise.
- [x] Exportação CSV.
- [ ] Teste com acervo fictício e duplicados conhecidos.
- [ ] Medir egress, memória e tempo em volumes reais.
- [ ] Definir política de uso razoável e aviso de custo.

## 5. Interface e acessibilidade

- [x] Interface responsiva.
- [x] Correção enviada para rolagem independente do menu lateral.
- [x] Drawer mobile com scrim e bloqueio de rolagem de fundo.
- [x] Contato de suporte no menu.
- [ ] Validar no Android físico após publicação.
- [ ] Validar em desktop e tablet.
- [ ] Auditoria de acessibilidade WCAG 2.2 AA.
- [ ] Testes de navegação por teclado e leitor de tela.

## 6. LGPD, contratos e ASG

- [x] Minutas de Termos de Uso e Política de Privacidade elaboradas.
- [x] Região de armazenamento identificada: ca-central-1, Canadá.
- [x] Matriz preliminar ASG/ODS elaborada sem alegar certificação.
- [ ] Inserir razão social, CNPJ, endereço e representante do fornecedor.
- [ ] Definir controlador, operador, suboperadores e DPA.
- [ ] Formalizar mecanismo válido de transferência internacional conforme LGPD e Resolução CD/ANPD nº 19/2024.
- [ ] Definir bases legais, retenção, eliminação, backups e direitos dos titulares.
- [ ] Aprovação jurídica dos termos, política e contrato.
- [ ] Plano de incidentes e procedimento de comunicação.
- [ ] Indicadores ambientais, sociais e de governança com método e evidências.

## 7. Comercialização e operação

- [x] Avaliação preliminar de mercado e faixa indicativa do ativo de software.
- [x] Manuais de usuário, casos de uso e técnico publicados no repositório.
- [ ] Implementar planos, billing, renovação, cancelamento e bloqueio por inadimplência.
- [ ] Automatizar limites de usuários e armazenamento por plano.
- [ ] Definir preço final e custo por cliente/GB/egress.
- [ ] Definir suporte, horário, SLA, RPO e RTO.
- [ ] Obter 5–10 clientes-piloto e medir retenção, custo e satisfação.
- [ ] Pentest, análise de dependências e teste de carga.
- [ ] Backup/restauração ensaiados e monitoramento com alertas.
- [ ] Aceite formal de TI, Segurança, Jurídico/Privacidade e negócio.

## 8. Critério de liberação

A liberação comercial só deve ocorrer após concluir os itens críticos de autenticação, autorização, isolamento, upload/download, compartilhamento, backup/restauração, LGPD/transferência internacional, contratos, billing e suporte. Itens não aplicáveis devem ser justificados e aprovados formalmente.
