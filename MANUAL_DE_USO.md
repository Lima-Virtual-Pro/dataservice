# Dataservice Condutor Enterprise 6.0.4 — Manual do Usuário

**Versão documental:** 6.0.4 · **Atualização:** 08/12/2026  
**Aplicação:** https://lima-virtual-pro.github.io/dataservice/  
**Suporte:** onsite.limavirtual@gmail.com

## 1. O que é o Dataservice

O Dataservice Condutor Enterprise é um repositório empresarial de arquivos organizado por organizações, pastas e membros. Oferece controle de acesso por perfil, cotas, links temporários de compartilhamento, registros operacionais e o módulo Smart Clean para análise de armazenamento.

A versão 6.0 não é um GED/ECM completo. Não possui OCR, workflow de aprovação, assinatura digital, antivírus incorporado, histórico de versões documentais ou criptografia ponta a ponta.

## 2. Primeiro acesso

1. Abra a aplicação pelo endereço HTTPS acima.
2. Selecione **Continuar com Google** e escolha a conta autorizada, ou use e-mail e senha se a conta tiver sido cadastrada por um administrador.
3. O login Google utiliza Authorization Code com PKCE. O navegador não recebe o segredo do cliente Google.
4. Não há cadastro público aberto nesta edição. A conta precisa existir no Supabase Auth.
5. Em dispositivos compartilhados, use **Sair** ao terminar.

### Recuperar senha
1. Na tela de login, informe seu e-mail no campo **E-mail corporativo**.
2. Clique em **Esqueci minha senha**.
3. Se a conta estiver cadastrada e puder usar senha, o Supabase enviará um link de recuperação. Verifique a caixa de entrada e o spam.
4. Abra o link no mesmo navegador e dispositivo em que solicitou a recuperação. O fluxo utiliza PKCE e o código de recuperação é de uso único.
5. Defina uma nova senha com pelo menos 8 caracteres, confirme-a e clique em **Salvar nova senha**.
6. Após a confirmação, volte ao login e entre com a nova senha.

Por segurança, a mensagem de solicitação não informa se o e-mail existe. Se o link expirar, já tiver sido usado ou for aberto em outro navegador/dispositivo, solicite outro link. A entrega depende do serviço de e-mail/SMTP configurado no Supabase.

**Primeiro proprietário:** o e-mail administrativo autorizado para iniciar o ambiente é onsite.limavirtual@gmail.com. O login, por si só, não concede acesso a organizações ou arquivos.

## 3. Criar a primeira organização

1. Entre com a conta Google autorizada.
2. Abra o menu lateral e selecione **+ Nova organização**.
3. Informe um nome entre 3 e 100 caracteres.
4. Confirme em **Criar organização**.
5. O servidor verifica a autorização e cria a organização. O gatilho do banco associa automaticamente o criador com o papel **owner (proprietário)**.
6. A organização criada passa a aparecer no seletor **Organização ativa**.

A criação é permitida para o e-mail incluído na allowlist privada de bootstrap ou para usuários que já sejam proprietários/administradores ativos. Usuários comuns não podem criar organizações.

## 4. Papéis e permissões

| Papel | Ações principais |
|---|---|
| **Owner / Proprietário** | Administrar a organização, membros e papéis; criar pastas; enviar, editar, mover, baixar e colocar arquivos na lixeira; compartilhar; consultar auditoria e Smart Clean |
| **Admin / Administrador** | Administrar membros não proprietários; operar arquivos; compartilhar; consultar auditoria e Smart Clean |
| **Editor** | Criar/renomear/mover pastas e arquivos; enviar e baixar; usar a lixeira; criar e revogar seus próprios links de compartilhamento |
| **Viewer / Leitor** | Consultar arquivos autorizados e baixar documentos ativos; não altera conteúdo ou permissões |

As permissões são verificadas no servidor e pelas políticas RLS do banco, não apenas pela visibilidade dos botões.

## 5. Associar membros à organização

1. A pessoa deve possuir uma conta ativa no Supabase Auth e ter confirmado o e-mail, usando Google ou e-mail/senha.
2. Entre no Dataservice com uma conta que tenha papel **owner** ou **admin** na organização.
3. Abra **Equipe e permissões** e selecione **Adicionar pelo e-mail**.
4. Informe o e-mail exato utilizado na conta do Dataservice.
5. Escolha o papel permitido e confirme a associação.

A tela apresenta os e-mails da equipe apenas para owner/admin. Administradores podem atribuir **editor** ou **viewer**; somente o proprietário pode atribuir **admin**. O proprietário não pode ser removido ou rebaixado por este fluxo. Também é possível editar o papel, bloquear o acesso ou remover um membro. Remover o membro não exclui sua conta Auth nem documentos da organização.

Esta edição não envia convite automático nem cria contas Auth. Se a conta ainda não existir ou não tiver e-mail confirmado, peça à pessoa que conclua o primeiro acesso e repita a associação.

## 6. Organizar e armazenar arquivos

1. Abra **Arquivos e pastas**.
2. Selecione **Nova pasta**, informe o nome e confirme.
3. Clique na pasta para abri-la. Use **Raiz** para retornar ao nível superior.
4. Selecione **Enviar arquivos** e escolha os documentos.
5. O limite técnico atual é **50 MiB por arquivo**. A cota padrão inicial é **1 GiB por organização**, podendo ser ajustada administrativamente.
6. O sistema reserva a cota no banco antes do upload e finaliza a operação após confirmar o objeto no Storage.
7. Na linha do arquivo, use as ações disponíveis: editar informações, mover, baixar, compartilhar ou enviar para a lixeira.
8. A busca considera nome e descrição na pasta atual.

Não feche a aba durante o envio. Em caso de falha repetida, não tente reenviar indefinidamente: contate o suporte para verificar reserva pendente ou objeto órfão.

## 7. Lixeira e restauração

Arquivos enviados à lixeira deixam de aparecer na listagem ativa e podem ser restaurados pelo menu **Lixeira**. Itens na lixeira continuam ocupando cota. A interface não oferece exclusão definitiva de arquivos nem esvaziamento da lixeira.

### Proteção contra exclusão acidental — três etapas
Toda ação de exclusão exige três confirmações independentes:
1. Clique inicial no botão **Enviar à lixeira (1/3)** para arquivos ou **Excluir pasta (1/3)** para pastas.
2. Revise a confirmação que identifica o nome e a localização do item. Para pastas, a tela informa quantos arquivos e subpastas seriam afetados.
3. Digite exatamente **EXCLUIR** na confirmação final.

Arquivos são enviados à Lixeira e podem ser restaurados. Pastas só podem ser removidas permanentemente quando estiverem vazias. Se houver arquivos (inclusive arquivos já na Lixeira) ou subpastas, a operação é bloqueada; esvazie a pasta e remova as subpastas primeiro. Se o inventário atingir o limite de consulta, a exclusão também será bloqueada até que seja possível confirmar a contagem completa.

O sistema bloqueia tentativas simultâneas de exclusão na mesma sessão e registra a remoção de pastas na trilha de auditoria.

## 8. Compartilhamento externo

1. No arquivo ativo, selecione **Compartilhar**.
2. Informe o **e-mail autorizado** do destinatário. Esse endereço fica associado ao compartilhamento.
3. Defina validade de **1 a 168 horas** e limite de **1 a 25 downloads**.
4. Gere o link e copie-o imediatamente: o token completo só é exibido na criação.
5. Encaminhe o link ao destinatário por um canal seguro.
6. Ao abrir o link, o destinatário deve digitar o mesmo e-mail informado na criação. O servidor compara o endereço normalizado com o que está associado ao token antes de autorizar o download.
7. Em **Compartilhamentos**, owner/admin/editor autorizado pode consultar o e-mail vinculado e revogar o link.

**Importante:** este controle não envia e-mail, código ou OTP e não exige conta no Dataservice. A comparação do texto do endereço não comprova que a pessoa controla a caixa postal. Quem tiver o link e souber o e-mail autorizado poderá tentar acessar o arquivo. Para documentos que exijam prova de identidade, será necessário adicionar verificação por código enviado ao endereço ou autenticação forte.

A validade, o limite de downloads e a revogação continuam ativos. A validação do e-mail ocorre no servidor, antes do incremento do contador. A função transmite o arquivo por streaming e não entrega URL reutilizável do Storage. Uma cópia já baixada não pode ser revogada remotamente.

Os links antigos, gerados antes do vínculo por e-mail, foram invalidados durante a atualização. Gere novos links informando o destinatário.

## 9. Trilha de auditoria

Proprietários e administradores podem consultar eventos de alteração de arquivos, pastas, membros e operações de compartilhamento, conforme os registros disponíveis. A auditoria atual é básica: não é um SIEM, não representa todas as leituras autenticadas e não deve ser tratada como registro imutável ou prova legal isolada.

## 10. Smart Clean — análise inteligente do armazenamento

1. Entre como **owner** ou **admin**.
2. Abra **Smart Clean**.
3. Leia os avisos de tráfego e limites.
4. Inicie a análise.
5. Revise os possíveis duplicados, arquivos temporários/auxiliares e itens na lixeira.
6. Exporte o relatório CSV, se necessário.

A comparação de duplicados usa SHA-256 no navegador para arquivos ativos de mesmo tamanho. Limites atuais: até 5.000 registros de inventário, 300 arquivos candidatos e 512 MB transferidos por análise. A análise pode consumir egress do Supabase e dados móveis.

**O Smart Clean é somente leitura.** Não exclui, move, restaura, coloca em quarentena nem altera metadados. “Espaço potencial” é uma estimativa para revisão humana, não uma ordem de descarte.

## 11. Android, PWA e navegação

A aplicação é responsiva e pode ser adicionada à tela inicial quando o navegador oferecer **Instalar app** ou **Adicionar à tela inicial**. O service worker armazena recursos estáticos do aplicativo; não fornece acesso offline aos documentos privados. As operações em nuvem exigem conexão.

No celular, o menu lateral abre como painel sobreposto. A área de navegação possui rolagem independente; o conteúdo principal permanece separado.

## 12. Segurança, cópias e privacidade

- Não compartilhe senha, token ou link temporário.
- Revise membros e papéis periodicamente.
- Mantenha cópias independentes dos documentos e teste restauração de banco **e** objetos.
- Não armazene documentos reais ou sensíveis no ambiente atual de homologação antes de concluir a avaliação LGPD e de transferência internacional.
- A região do projeto Supabase conectado é ca-central-1 (Canadá).
- A versão atual não oferece criptografia ponta a ponta, antivírus ou histórico de versões.

## 13. Suporte

**E-mail:** onsite.limavirtual@gmail.com  
Ao solicitar suporte, informe organização, e-mail da conta, horário aproximado e mensagem de erro. Nunca envie senha, token de sessão ou conteúdo confidencial do documento.

---
**Nota de liberação:** este manual descreve as funções implementadas. A liberação comercial plena depende da conclusão do checklist de produção, testes ponta a ponta, revisão jurídica e formalização de suporte/SLA.
