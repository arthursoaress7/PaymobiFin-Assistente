# Módulo: CCBs e Contas

## CCBs (Cédulas de Crédito Bancário)

**Linhas:** 4279 – 4647  
**Origem dos dados:** Fila de Propostas (`MostraConsulta('FilaPropostas')`)

---

### Responsabilidade

Faz o download em lote das CCBs das propostas listadas na Fila de Propostas do ER.

### Fluxo

1. "Ler propostas elegíveis" — usa a lista que estiver na tela da Fila. Desde 12/2026 o ER abre a Fila **sem a lista**, e os filtros da tela podem não trazer nada (o ER responde "Não foi localizada nenhuma proposta nas condições apresentadas", visto em 09/12/2026). Sem lista na tela, o botão lê a Fila **direto no ER** (`erFilaLista`): todas as situações (`strSituacao: '00'`), os últimos `CCB_LER_DIAS` dias pela **data de inclusão** e o texto da pesquisa da Fila. Período de 14 dias decidido pelo responsável em 09/12/2026 (rotina semanal com folga); com 500 propostas (limite do ER por consulta) a mensagem avisa que a lista pode estar incompleta. As datas do filtro da tela não são usadas: o ER abre a Fila com só o dia de hoje e "Data situação", que não trouxe nenhuma proposta no teste de 09/12/2026. A mensagem mostra o período lido; sem propostas, mostra o aviso do ER
2. "Baixar CCBs" — para cada nome ou número: se não estiver na lista da tela, pesquisa **direto no ER** (`erFilaLista(item, CCB_BUSCA_DESDE, hoje, 'INCLUSAO')`, todas as situações), sem depender dos filtros da tela. Depois abre o cadastro e os documentos pelas funções do próprio sistema (`MostraDetalheProposta`, `DetalheProposta('D')`) e baixa o documento. Antes de 12/2026 a pesquisa usava o filtro da tela (`objFilaPropostas.FilaPropostas('X')`)
3. Os arquivos são salvos localmente via link de download gerado pelo script

### Visualização das CCBs (aba CCBs)

Na aba CCBs, o bloco "Buscar cliente" do topo (com a opção do CAC) fica escondido e no lugar dele aparece a **Visualização das CCBs** (`#mf-ccb-vis`; CSS pelo `data-aba-ativa` do painel). Nas outras abas, a busca volta normalmente.

Depois de "Ler propostas elegíveis", `ccbVisualizar` mostra:
- **Tabela:** Cliente, CPF (coluna CPF/CNPJ da Fila, oculta na tela do ER), Proposta e quantas `CCB ASSINADA_*.PDF` a proposta tem. A contagem lê a lista de documentos direto no ER (`ccbContarCcbs`: `/FilaPropostas/DetalhePropostaDocumentos?lngProposta=id`, sem abrir janela), uma proposta por vez, com `CCB_VIS_PAUSA_MS` entre elas; "erro" na célula quando não deu para ler.
- **Resumo:** propostas lidas (com o período), efetivadas e assinadas, clientes (por CPF; sem CPF, pelo nome) e quantos têm **mais de uma CCB assinada**.
- **Tratar:** os clientes com mais de uma CCB assinada (uma proposta com 2+ CCBs ou 2+ propostas efetivadas e assinadas do mesmo CPF), com as propostas e a contagem de cada uma; as linhas deles ficam destacadas. Regra do script: com 2+ CCBs na mesma proposta, o download baixa todas (`_CCB1`, `_CCB2`...); propostas diferentes do mesmo cliente saem com o mesmo nome de arquivo (`CPF_NOME.pdf`), por isso entram na lista para conferência.

Ao clicar em **Baixar CCBs**, a mesma área mostra o **download**: uma linha por item da lista (Item, Proposta, Cliente, CPF e o arquivo baixado ou o motivo de não baixar), destacando as propostas com mais de uma CCB e as propostas diferentes que geram o **mesmo nome de arquivo** (mesmo cliente: o navegador acrescenta "(1)" no segundo), listadas embaixo do resumo, e o resumo "N proposta(s) na lista (repetidas ignoradas) · X baixada(s) em Y arquivo(s) · Z com problema". Embaixo da caixa da lista, `#mf-ccb-qtd` mostra quantas propostas há nela (sem repetição) enquanto você digita ou cola, para conferir com a planilha antes de baixar: "Ler propostas elegíveis" **substitui** o conteúdo da caixa, e colar a lista do Excel depois dela junta as duas (no teste de 09/12/2026, 52 propostas da planilha viraram 87 downloads, nenhum repetido).

Nada é gravado: os dados ficam só na tela até a próxima leitura ou download (um novo começo cancela a contagem em andamento).

### Mais de uma CCB assinada

Quando os documentos da proposta têm mais de uma `CCB ASSINADA_*.PDF` **diferente** (ids de documento diferentes), todas são baixadas. O mesmo documento listado mais de uma vez na janela do ER (mesmo id) conta e baixa uma vez só (desde 09/12/2026: num lote de 52 propostas saíram 87 arquivos, a conferir se eram repetições). Todas as diferentes são baixadas (uma por vez), em ordem crescente do identificador do documento no sistema (`CCB1` = a mais antiga):

- uma CCB: `CPF_NOME.pdf` (sem mudança)
- várias: `CPF_NOME_CCB1.pdf`, `CPF_NOME_CCB2.pdf`...

O resumo final lista essas propostas para a conferência manual, em que a equipe escolhe uma. Antes da v13.36.6 a proposta era recusada com "mais de uma CCB assinada".

A regra de **uma** proposta efetivada e assinada por nome/número continua igual (com mais de uma, a proposta não é baixada). Canceladas e de teste não contam. **Pelo nome**, a pesquisa é feita sempre direto no ER: se houver duas pessoas com o nome igual (CPFs diferentes), nada é baixado e o painel pede o número da proposta.

### Lote interrompido

Se o lote parar no meio (sessão expirada, erro ou "Parar"), a caixa fica só com as propostas **que faltam**: basta entrar no ER de novo, em outra aba, e clicar em Baixar CCBs. Se a lista foi alterada durante o lote, ela não é mexida.

### Tabela da Fila (conferida no ER real em 09/12/2026)

`#tabPropostasLista` (dentro de `#divFilaPropostasLista`): Ações · Proposta · Sit · Cliente · Produto · Pto Atend · Limites · (sem título) · CPF/CNPJ (oculta) · Status Assinatura Digital (oculta). O painel lê Sit (3ª), Cliente (4ª) e assinatura (10ª) e o id do `onclick` `MostraDetalheProposta`; as colunas ocultas continuam com o texto. O ER também tem uma visão em cartões (`FilaPropostasCards`), que o painel não usa.

### Configuração de tempo

| Parâmetro | Valor padrão | Descrição |
|---|---|---|
| `TIMEOUT_CCB` | 20 s | Tempo máximo esperando cada resposta do sistema |
| `CCB_LER_DIAS` | 14 | Dias para trás (data de inclusão) lidos por "Ler propostas elegíveis" quando a tela não tem a lista |
| `CCB_VIS_PAUSA_MS` | 150 ms | Pausa entre uma proposta e outra ao contar as CCBs na visualização |
| `CCB_BUSCA_DESDE` | 01/01/2020 | Início do período na pesquisa de cada proposta (Baixar CCBs) |

### Navegação automática

Se a tela de Fila de Propostas não estiver aberta, o módulo usa a navegação automática para abrí-la antes de tentar ler as propostas. Ver [Módulo de Navegação](./10-navegacao-busca.md).

### Sessão expirada

Cada passo espera a resposta do sistema (`aguardarResposta`). Se a resposta for o aviso de sessão expirada do ER (`erSemSessao`, HTTP 200), o lote para com "A sessão do ER expirou. Entre no ER de novo e clique em Baixar CCBs para continuar." em vez de dizer que a proposta não está na fila.

---

## Contas (Troca rápida)

**Linhas:** 4875 – 5205 (aprox.)

---

### Responsabilidade

Permite trocar rapidamente entre as contas cadastradas no ER sem precisar fazer logout e login manual.

### Comportamento

- Lista as contas **cadastradas no painel** (GM `contas`: usuário e apelido; as senhas em `senhasContas`, só neste navegador, sem criptografia)
- Ao trocar, o painel clica no "Sair" do ER e, na tela de login, preenche o usuário e a senha salva e entra. O "Sair" encerra a sessão em **todas as abas** do ER deste navegador
- **Só digita a senha** na tela de login do ER e com conexão segura (https)
- Se `trocaSemConfirmacao = true` (padrão), a troca é feita sem janela de confirmação do script, menos quando há algo a perder (abaixo)
- **Outra aba ocupada:** cada aba publica em `abasOcupadas` só o nome do que tem aberto, nunca dado de cliente. Com coleta, download de CCBs, análise de proposta, Pendências, impeditivos ou consulta da PEFIN em andamento, a troca **não acontece** e o painel diz o motivo. Com a lista PEFIN ou a ficha do Atendimento preenchida, **pergunta** antes, mesmo com a confirmação desligada
- **Entrou em outra conta:** a troca é dada como encerrada, e a busca, o CAC e as Pendências não ficam esperando
- **Lista alterada em outra aba:** "Excluir" e "Trocar para esta conta" valem pelo usuário escolhido, não pela posição. Se a conta já foi excluída, o painel avisa
- A conta anterior é memorizada para que módulos como a CAC possam retornar a ela
- **Volta rápida:** ao trocar, `trocarPara()` grava em `contaAnterior` o usuário da conta de onde se saiu. Na página seguinte, `contaPadrao()` já deixa essa conta escolhida em "Trocar de conta" (ex.: entrou na master → o menu mostra a conta da mesa, basta clicar em "Trocar para esta conta"). Sem conta anterior, escolhe a primeira conta que não é a ativa

### Integração com a CAC

O módulo de CAC usa este módulo para:
1. Trocar para a conta master quando a conta atual não tem acesso
2. Retornar para a conta original após a consulta

### Conta ativa

`contaAtiva()` — retorna os dados da conta em uso no momento (apelido, ID). Usado por outros módulos para identificar o funcionário logado.

### Login automático (sessão expirada)

Opção `loginAuto` (padrão ligado; Configurações > Contas, "Entrar sozinho quando a sessão expirar").

- **Última conta:** cada página do ER com usuário logado grava a conta em `ultimaContaER` (`lembrarConta`).
- **Tela de login:** sem troca de conta em andamento, `loginAutomatico()` cria um `trocaConta` com `auto: true` para essa conta. Quem preenche e envia é `processarTroca()`, o mesmo caminho da troca de conta. Ele só envia com a senha salva na lista de contas, sem captcha visível (o `#txtCaptcha` do ER é oculto) e numa única tentativa.
- **Senha recusada:** grava `loginAutoBloqueado = conta` e o login automático para, mesmo depois dos 15 min da troca. Volta a funcionar quando o funcionário entra à mão (`lembrarConta` limpa) ou salva outra senha para a conta (`guardarSenha` limpa).
- **Várias abas:** o id da aba fica em `sessionStorage` (`mfAbaId`, igual depois de recarregar a própria aba). Só a aba que começou o login entra; as outras avisam e recarregam a cada `LOGIN_AUTO_OUTRA_ABA_MS`. Se a aba que começou sumir, outra assume depois de `LOGIN_AUTO_OUTRA_ABA_LIMITE_S`.
- **Sessão expirada na tela** (`erAvisoSessaoNaTela`), conferida a cada `LOGIN_AUTO_CONFERE_MS`: a janela `#dlgRelogin` por cima da página, a página `/AvisoSessao/AvisoSessao` ("Sua sessão de trabalho expirou. Por favor, refaça seu login no sistema.", que o ER abre ao recarregar com a sessão vencida) ou esse mesmo aviso dentro de `#divPrincipal` (ao abrir um menu). Quando dá para entrar sozinho, vai para a tela de login (`cacBase() + '/'`) depois de `LOGIN_AUTO_ESPERA_MS`. Na versão atual do ER (conferido em 11/11/2026) a janela `#dlgRelogin` continua na página, escondida, mas nada a abre: a sessão vencida aparece como a página de aviso. Antes da v13.29.0 o painel só olhava a janela, e o login automático não disparava.
- **"Sair" clicado pelo funcionário:** grava `erSaiuManual`, e o login automático não entra de novo (em nenhuma aba) até um novo login. A troca de conta do painel não conta, porque ela já tem um `trocaConta` antes de clicar em Sair.
- **Depois de entrar:** aviso "Sessão do ER tinha expirado: entrei de novo com …". O `trocaConta` automático nunca vira o aviso de conta diferente da troca normal.
