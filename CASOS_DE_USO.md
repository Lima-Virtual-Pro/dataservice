# Casos de Uso — Dataservice Condutor Enterprise 6.0

**Versão:** 6.0 · **Data:** 08/12/2026  
**Contato operacional:** onsite.limavirtual@gmail.com

## Atores

- **Visitante:** não autenticado; não acessa áreas privadas.
- **Usuário autenticado:** conta existente no Supabase Auth.
- **Proprietário (owner):** primeiro responsável pela organização.
- **Administrador (admin):** administra equipe e operação, sem poder substituir o owner.
- **Editor:** trabalha com arquivos e pastas e gerencia os próprios links.
- **Leitor (viewer):** consulta e baixa documentos ativos.
- **Administrador de infraestrutura:** configura Supabase, autenticação, allowlist, Storage e implantação.

## UC-01 — Entrar com Google

**Ator:** usuário autenticado.  
**Pré-condições:** provedor Google habilitado no Supabase; conta Google vinculada; URL de retorno autorizada.  
**Fluxo principal:** abrir a aplicação → selecionar “Continuar com Google” → autenticar no Google → retornar ao site → trocar código PKCE por sessão → carregar organizações autorizadas.  
**Exceções:** provedor desabilitado, URL de retorno não autorizada, verificador PKCE ausente, sessão expirada ou conta sem vínculo com organização.  
**Critério de aceite:** a aplicação identifica a conta e não concede acesso a dados sem associação ativa.

## UC-02 — Criar a primeira organização

**Ator:** e-mail autorizado na allowlist privada.  
**Pré-condições:** usuário autenticado; e-mail confirmado; função public.dc5_create_workspace disponível.  
**Fluxo principal:** selecionar “Nova organização” → informar nome válido → servidor verifica identidade e allowlist → helper privado cria a linha → gatilho cria associação owner → aplicação atualiza o seletor.  
**Exceções:** usuário sem autorização, sessão inválida, nome fora dos limites ou falha de banco.  
**Critério de aceite:** a organização aparece para o criador e há exatamente uma associação ativa owner para a conta que a criou. Usuários não autorizados recebem recusa.

## UC-03 — Criar organização adicional

**Ator:** owner/admin ativo.  
**Pré-condições:** vínculo ativo em pelo menos uma organização.  
**Fluxo:** executar “Nova organização” → servidor verifica papel owner/admin → cria nova organização → gatilho atribui owner ao criador.  
**Critério de aceite:** a criação é permitida apenas a owner/admin; editor e viewer não podem criar.

## UC-04 — Associar membro existente

**Ator:** owner ou admin.  
**Pré-condições:** conta do membro já existe no Supabase Auth.  
**Fluxo:** abrir Equipe e permissões → informar UUID → escolher papel permitido → salvar → validar associação ativa.  
**Exceções:** UUID inexistente, papel incompatível com o ator ou membro já cadastrado.  
**Critério de aceite:** owner pode atribuir admin/editor/viewer; admin pode atribuir editor/viewer; nenhum admin pode elevar-se a owner.

## UC-05 — Enviar e organizar arquivo

**Ator:** owner/admin/editor.  
**Pré-condições:** organização selecionada, papel ativo, cota disponível e arquivo dentro do limite.  
**Fluxo:** selecionar pasta → escolher arquivo → banco reserva cota → Storage recebe objeto → RPC finaliza registro → arquivo aparece na listagem.  
**Exceções:** sem cota, arquivo maior que 50 MiB, falha de rede, falha no Storage ou reserva não finalizada.  
**Critério de aceite:** somente arquivos finalizados ficam disponíveis; falhas não devem deixar o arquivo como ativo.

## UC-06 — Compartilhar arquivo temporariamente

**Ator:** owner/admin/editor.  
**Pré-condições:** arquivo ativo e usuário autorizado na organização.  
**Fluxo:** selecionar Compartilhar → definir validade de 1–168 horas e limite de 1–25 tentativas → Edge Function cria token aleatório → banco armazena hash → interface exibe o link uma única vez.  
**Critério de aceite:** token não é persistido em claro; link expira e respeita limite atômico de tentativas; a função transmite o objeto sem fornecer URL assinada reutilizável.

## UC-07 — Revogar compartilhamento

**Ator:** owner/admin ou editor que criou o link.  
**Fluxo:** abrir Compartilhamentos → selecionar Revogar → servidor valida associação e autoria/papel → define revoked_at.  
**Critério de aceite:** novas tentativas são recusadas. Cópias baixadas anteriormente não são removidas.

## UC-08 — Restaurar arquivo da lixeira

**Ator:** owner/admin/editor.  
**Pré-condições:** arquivo em status de lixeira e usuário com papel editável.  
**Fluxo:** abrir Lixeira → selecionar Restaurar → RPC valida papel e organização → status retorna a ativo.  
**Critério de aceite:** arquivo volta à listagem ativa e permanece na mesma organização/pasta permitida.

## UC-09 — Consultar auditoria

**Ator:** owner/admin.  
**Fluxo:** abrir Trilha de auditoria → consultar eventos disponíveis → exportar CSV, se necessário.  
**Limite:** a trilha é operacional e parcial; não registra necessariamente todas as leituras e não é imutável.

## UC-10 — Analisar armazenamento com Smart Clean

**Ator:** owner/admin.  
**Pré-condições:** navegador HTTPS com Web Crypto, acesso aos arquivos e rede adequada.  
**Fluxo:** abrir Smart Clean → inventariar até 5.000 registros → agrupar arquivos ativos de mesmo tamanho → baixar candidatos dentro dos limites → calcular SHA-256 no navegador → classificar achados → exportar CSV.  
**Limites:** 300 candidatos, 512 MB por análise. Grupos não verificados não são tratados como duplicados.  
**Critério de aceite:** operação somente leitura; nenhuma exclusão, movimentação ou alteração de metadados.

## UC-11 — Encerrar sessão

**Ator:** usuário autenticado.  
**Fluxo:** selecionar Sair → revogar sessão no Supabase quando possível → limpar sessão local → retornar à tela de login.  
**Critério de aceite:** a aba não mantém sessão utilizável após logout.

## UC-12 — Tratar falha ou suspeita de acesso indevido

**Ator:** owner/admin e administrador de infraestrutura.  
**Fluxo recomendado:** registrar horário e organização → suspender conta ou revogar sessões no Supabase Auth → revisar membros e links → revogar links expostos → preservar registros disponíveis → avaliar impacto e obrigações de comunicação → documentar ação corretiva.  
**Limite:** a aplicação não possui central de incidentes nem resposta automática.

## Matriz resumida de autorização

| Ação | Owner | Admin | Editor | Viewer |
|---|:---:|:---:|:---:|:---:|
| Criar organização | Sim | Sim | Não | Não |
| Gerenciar administradores | Sim | Não | Não | Não |
| Gerenciar editores/leitores | Sim | Sim | Não | Não |
| Enviar/editar/mover arquivos | Sim | Sim | Sim | Não |
| Baixar arquivos ativos | Sim | Sim | Sim | Sim |
| Criar links de compartilhamento | Sim | Sim | Sim | Não |
| Revogar qualquer link da organização | Sim | Sim | Não | Não |
| Revogar link próprio | Sim | Sim | Sim | Não |
| Consultar auditoria | Sim | Sim | Não | Não |
| Executar Smart Clean | Sim | Sim | Não | Não |

---
**Uso do documento:** apoiar treinamento, homologação e elaboração de roteiro de teste. Não substitui o teste de ponta a ponta em navegador real.
