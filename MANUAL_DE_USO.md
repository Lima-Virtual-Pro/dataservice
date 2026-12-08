# Dataservice Condutor Enterprise 5.0 — Manual do usuário

## Primeiro acesso

Acesse a URL HTTPS definida pelo administrador. Digite e-mail e senha previamente cadastrados no Supabase Auth. Não há cadastro público no painel desta edição. O navegador mantém a sessão **na aba** durante a utilização; use **Sair** em dispositivos compartilhados.

## Organização e usuários

Clique em **Nova organização** e digite o nome da sua empresa/equipe. O criador recebe papel de **proprietário**. No menu lateral, selecione a organização para trocar de ambiente. Cada organização possui arquivos, membros e cota separados.

| Papel | Permissões de uso |
|---|---|
| Proprietário | Criar organização, gerenciar administradores/editores/leitores, operar arquivos, compartilhar, consultar auditoria |
| Administrador | Gerenciar editores/leitores, operar arquivos, compartilhar, consultar auditoria |
| Editor | Criar/renomear/mover arquivos e pastas, enviar/baixar, lixeira/restaurar, compartilhar e revogar os próprios links |
| Leitor | Consultar pastas e baixar arquivos ativos da organização |

Para vincular membros: o administrador de infraestrutura primeiro cria a conta em **Supabase → Authentication → Users**. Depois, no painel, abra **Equipe e permissões → Associar usuário existente por ID**, cole o UUID da conta e defina o papel. Essa edição **não envia convite automático por e-mail**.

## Armazenar documentos

1. Clique em **Arquivos e pastas → Nova pasta**, informe nome e confirme.
2. Clique na pasta para abri-la; use **Raiz** para voltar.
3. Selecione **Enviar arquivos** e escolha arquivos de até **50 MB** cada.
4. Durante o envio, o banco reserva espaço dentro da cota. A operação só conclui depois que o servidor confirma a existência e o tamanho do arquivo enviado.
5. No item, use **Editar**, **Mover**, **Baixar** ou **Lixeira**. A busca pesquisa **nome e descrição na pasta atual**.
6. Em **Lixeira**, escolha **Restaurar**. Itens na lixeira continuam usando a cota. Exclusão definitiva não está disponível pelo painel desta edição.

Não feche a aba durante o upload. Se falhar, examine a mensagem e contate o administrador para limpeza de reservas/objetos órfãos antes de repetidas tentativas.

## Compartilhamento externo

No arquivo ativo, clique em **Compartilhar**, informe validade em horas (1–168) e limite de tentativas (1–25), e gere o link. Copie imediatamente. O endereço contém um token no fragmento da URL (`#share=...`), não na solicitação ao servidor de hospedagem; quem possuir esse link poderá pedir o download até acabar a validade/cota. Para encerrar: **Compartilhamentos → Revogar**.

O limite registra **tentativas autorizadas** por contador atômico; não garante que uma transferência iniciada foi completada. Um arquivo já baixado não pode ser apagado do dispositivo de quem o recebeu. Não envie links sensíveis por canais inseguros.

## Auditoria e indicadores

Em **Trilha de auditoria**, proprietários/administradores consultam até 100 registros mais recentes no painel e podem exportá-los em CSV. A trilha inclui alterações em arquivos, pastas e membros, além de downloads por links externos; ela **não é imutável, completa para leituras autenticadas nem substitui um SIEM**. O indicador de uso inclui documentos ativos e na lixeira.

## Android e instalação como app

Publique o front-end em HTTPS e abra em navegador Android atualizado. No menu do navegador selecione **Instalar app** ou **Adicionar à tela inicial**, quando disponível. O ícone será o do Dataservice Condutor. É necessário acesso à internet para operações em nuvem; o cache PWA não fornece acesso offline aos documentos privados.

## Recuperação, segurança e privacidade

Seu administrador deve manter backups independentes **do banco e dos objetos Storage**, com teste de restauração. Restaurar o banco sem os objetos não restaura documentos. Contas comprometidas devem ter sessões revogadas no provedor. A aplicação não fornece recuperação local dos arquivos nem criptografia ponta a ponta. O texto de Termos e Política no painel é um modelo que deve ser adaptado pelo responsável por tratamento de dados.

## Smart Clean — Limpeza Inteligente (novo na 6.0)

1. Entre como proprietário ou administrador.
2. Abra **Smart Clean** no menu lateral.
3. Leia o aviso de transferência: a comparação SHA-256 baixa temporariamente grupos de arquivos com mesmo tamanho para o navegador, limitada a 300 itens candidatos e 512 MB por análise. Isso pode gerar consumo de tráfego no Supabase.
4. Clique em **Iniciar análise do armazenamento** e confirme.
5. Revise duplicados, temporários prováveis e itens na lixeira. Exporte o relatório CSV, se necessário.
6. Não interprete “espaço potencial” como autorização de descarte. Verifique compartilhamentos, backup, necessidade operacional e prazos legais com o responsável pelos documentos.

**Importante:** a versão 6.0 não exclui arquivos nem esvazia a lixeira. Nenhuma limpeza permanente ocorre pelo Smart Clean. O relatório é somente uma lista de revisão.

Consulte `SMART_CLEAN_SEGURANCA.md` para detalhes técnicos, limites e recomendações.
