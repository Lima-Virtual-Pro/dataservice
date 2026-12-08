# Smart Clean — Enterprise 6.0

## Escopo entregue

O Smart Clean desta edição é **somente leitura**. Ele identifica: (1) arquivos ativos com conteúdo idêntico por SHA-256, mantendo como referência a cópia mais antiga; (2) nomes/extensões que sugerem arquivos temporários ou auxiliares; (3) itens já enviados à lixeira que ainda ocupam cota.

Não existe botão, RPC, SQL ou rotina de exclusão definitiva no módulo. Nenhum objeto Storage, registro `dc5_files`, pasta ou metadado é alterado. O relatório CSV é gerado localmente no navegador.

## Como a análise funciona

1. Exige perfil `owner` ou `admin` da organização selecionada.
2. Lê o inventário `dc5_files` com paginação, até 5.000 registros por execução.
3. Agrupa arquivos ativos por tamanho; apenas grupos com dois ou mais itens podem conter duplicados exatos.
4. Para os grupos que cabem nos limites, baixa os objetos autenticados um a um, calcula SHA-256 no navegador e descarta o buffer ao terminar cada item.
5. Marca duplicados, nomes auxiliares e itens na lixeira, sem remover nada.
6. Exclui da estimativa de espaço potencial os itens com compartilhamento ativo e, por segurança, todos os candidatos se a lista de compartilhamentos não puder ser consultada.

## Limites e custos

- Até 300 arquivos candidatos e 512 MB transferidos por análise para a comparação SHA-256.
- O limite de 5.000 registros pode deixar inventários maiores incompletos.
- A comparação de conteúdo exige HTTPS e suporte a Web Crypto.
- O download temporário de objetos pode consumir egress/transferência do Supabase e memória do navegador. Não executar em redes móveis ou conexões limitadas sem avaliar o custo.
- O hash é calculado localmente e não é persistido em banco nesta versão.
- Itens `uploading` ou `error` e objetos órfãos não são tratados pelo scanner.

## O que o módulo não sabe

A versão Enterprise 5.0 não mantém histórico de versões de documentos, data de último acesso, classificação documental, política de retenção nem marcador de legal hold. Portanto, o Smart Clean não identifica “arquivos sem uso”, não propõe expurgos por idade e não consegue afirmar que um documento é dispensável. O nome de um arquivo temporário é apenas um indício e exige conferência humana.

## Procedimento recomendado antes de qualquer limpeza futura

1. Exportar o relatório CSV e validar cada item com o responsável pela área.
2. Verificar contratos, documentos fiscais, registros trabalhistas, prontuários, obrigações regulatórias, litígios e prazos de retenção aplicáveis.
3. Confirmar que não há compartilhamentos, integrações ou processos que dependam do arquivo.
4. Executar e testar backup independente do banco e dos objetos Storage.
5. Planejar eventual quarentena com prazo de restauração, dupla aprovação e trilha de auditoria.
6. Só então projetar uma rotina separada de expurgo, implementada no servidor e protegida por RLS/Edge Function.

**Não usar o relatório como autorização automática de exclusão.** A estimativa de espaço potencial é uma lista de itens para revisão, não uma promessa de recuperação.
