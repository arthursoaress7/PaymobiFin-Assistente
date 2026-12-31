# Revisão geral do PaymobiFin Assistente

**Data:** 31/12/2026  
**Base:** versão 13.58.2  
**Alcance:** o script inteiro (`paymobifin-assistente.user.js`), os testes e a documentação

O script foi revisto de ponta a ponta, módulo por módulo. A revisão levantou 114 pontos: 11 graves, 79 importantes e 24 menores. Esta atualização corrige 111 deles no código. Dos três restantes, dois são regra da equipe e ficam como estão, e um é um procedimento, agora documentado (ver [O que não mudou](#o-que-não-mudou)).

O número entre parênteses é o do ponto na lista da revisão.

---

## Resumo

| Tema | O que muda para quem usa |
|---|---|
| **Cliente certo** | Trocar de cliente, de conversa ou de contrato não mistura mais os dados de um com os do outro |
| **Encerramento no RD** | Só encerra a conversa que foi analisada, e nunca se o cliente escreveu depois |
| **Mensagens e planilhas** | Conta que não fecha, parcela desatualizada ou campo vazio é avisado antes de copiar |
| **Falha não vira dado** | O que não foi lido sai N/A ou com aviso, nunca como "0", "não encontrado" ou ✅ |
| **Trabalho em equipe** | Salvar um formulário antigo não desfaz a mudança do colega, e "enviado" só aparece quando foi mesmo |
| **Várias abas** | Uma aba não derruba a coleta, a análise ou a ficha aberta em outra |
| **Dados de clientes** | Diagnóstico sem dado pessoal, máscara única antes do Gemini e prazo de 30 dias para a coleta |

**O que a equipe precisa fazer:** atualizar o script em todos os computadores. Acordo com muitas parcelas agora vai em partes para a equipe, e quem estiver na versão antiga não recebe esses registros.

---

## O que mudou, por módulo

### 1. Encerramento de atendimentos no RD

O encerramento não tem volta, então este foi o módulo com as conferências mais rígidas.

- **Conversa certa com nomes repetidos (3, 40).** Antes, o script procurava a conversa só pelo nome e podia encerrar a ativa no lugar da vencida. Agora a análise fica presa ao nome **e** ao telefone. Com nome repetido, ele abre uma por uma até achar o telefone analisado. Se não achar, não encerra nenhuma.
- **Cliente escreveu depois da análise (4, 41).** A conferência só existia para análises de outro dia. Agora é feita sempre, inclusive no mesmo dia, e conta foto, áudio e arquivo. Se houver mensagem nova, a conversa não é encerrada e o painel pede outra análise.
- **Mensagens da conversa anterior (5).** O RD troca o nome no topo antes das mensagens. A análise agora espera as mensagens trocarem. Se não trocarem, para com aviso.
- **Mudar o cartão durante a análise (6).** A mudança de categoria, tipo ou marcação podia cair em outra conversa. Os cartões passaram a ser achados pela conversa, não pela posição na lista.
- **Desmarcar durante o encerramento (36).** Vale o que está no cartão na hora de cada encerramento, não a lista do começo.
- **Trocar de conversa logo após clicar em "Analisar a conversa aberta" (37).** O painel percebe a troca e não analisa a errada.
- **Lojista com mais de um cliente (2).** Vale o cliente citado no contato atual, não o de um contato antigo. Com mais de um CPF no mesmo contato, o painel avisa.
- **Cliente achado só pelo nome (38).** O nome não serve mais para confirmar a si mesmo: sem o telefone do cadastro, não sai como "Confirmado no ER".
- **"Proposta de 1500 de entrada" (39).** É entendido como oferta, não como número de proposta.
- **Quem volta a chamar no mesmo dia (40).** Pode ser analisado de novo.
- **Gemini fora do ar (42).** O modelo que falhou descansa 3 minutos (60, se o limite diário acabou) e volta sozinho. Antes, só recarregando a página.

### 2. Atendimento, textos ao cliente e planilha

- **Aplicar outro cliente (1, 12, 19).** Nome e CPF mudavam, mas acordo, valores, parcelas e telefone continuavam os do anterior. Agora o painel mostra quem está na ficha e quem vai entrar, pergunta e apaga tudo do anterior. Aplicar o mesmo cliente de novo preserva o que foi digitado.
- **"Trazer do acordo" (13).** Leva o liberado, não o que o cliente pediu.
- **Acordo mudou depois de montar as parcelas (14).** O painel avisa, oferece montar de novo e não copia nem registra as antigas. Se o acordo voltar ao que era, o aviso some.
- **"Pedido" e "Parcela" vazios (15).** São gerados na hora de copiar. Se algum continuar vazio, o painel diz qual coluna vai em branco e pergunta. Texto escrito à mão não é trocado.
- **Pago maior que o total (16).** Bloqueia as três mensagens (grupo, confirmação e pagamento), e o restante antigo sai da tela.
- **Entrada com valor e sem data (17).** A linha sumia da mensagem. Agora o painel diz o que falta preencher.
- **Texto de antecipação (23).** Com uma parcela só, diz "antecipação de apenas uma parcela", e não mais quitação do contrato. "Sr." ou "Sra." segue o Tratamento escolhido.
- **Modalidade por aba (20).** Trocar a modalidade em outra aba do navegador não muda o acordo aberto nesta.
- **Reabrir pelo Histórico (21, 54).** Volta com o valor liberado, sem a mensagem nem a calculadora do cliente anterior.
- **Preenchimento automático com os dados do CAC (22).** Nunca acontecia, porque a data de hoje contava como "ficha preenchida". Voltou a funcionar.
- **"Novo desbloqueio" e "Nova baixa".** Limpam a própria tela e preservam o cliente quando há acordo dele em andamento.
- **"Novo atendimento" (111).** Volta também o "Resultado" ao padrão.
- **Frase das parcelas (105).** "3 a 5" vira "3° a 5° parcelas" na planilha e "às 3ª a 5ª parcelas" no texto ao cliente.

### 3. Painel Parcela Já

- **Acordo na conversa certa (24).** Se a pessoa troca de conversa com a ficha aberta, o acordo continua sendo da conversa em que a ficha foi aberta.
- **Campanha do Fôlego (25, 26, 104).** O vencimento e o valor original acompanham a parcela escolhida. Pago maior que o total bloqueia a mensagem e as parcelas. Data do restante no passado gera aviso.
- **Dado que mudou depois (28, 29).** Texto da planilha escrito à mão e datas mudadas depois de "Usar no Liberado" geram aviso nas etapas seguintes. A troca é no clique, nunca sozinha.
- **Telefone corrigido (30).** Vai da ficha para o acordo já iniciado e do acordo para a ficha.
- **Conversa que some da lista e volta (32).** O telefone e as mensagens dela continuam aceitos, sem recarregar.
- **"Preencher pela conversa" (33, 34, 35).** Pedido feito depois da resposta da equipe derruba o Liberado, com aviso. "Entrada + 11x" são 12 parcelas. "Pago 100 dia 5" é entendido. Outra pessoa com o mesmo sobrenome não é tratada como o cliente.
- **Outros.** O botão da configuração do Gemini funciona (31). "Qtd Parc Pagas" sai 0, não vazia (106). O total corrigido no Simulador vale para copiar (107).

### 4. Lembretes e timers

- **"Registrar este pagamento nele?" (7).** Apagava cliente, telefone e observação do lembrete. Agora só soma o pagamento. "Usar em: Lembretes" com outro lembrete aberto começa um novo.
- **Dois colegas no mesmo lembrete (45).** Ao salvar, vai só o que a pessoa mudou. Se os dois mudaram o mesmo campo, o painel mostra os valores e pergunta. Registrar pagamento não reabre lembrete concluído.
- **Importar backup (43).** Os pagamentos dos dois lados se somam.
- **Compartilhar com a equipe (46).** Nada é enviado sem a opção estar à vista no formulário.
- **Filtros e "Adiar" (44, 47).** O filtro dos Timers não mexe no dos Lembretes. A data de "Adiar" não some enquanto é escolhida.
- **Expediente (48).** Só começa quando alguém usa a página no dia. Antes, uma página deixada aberta começava a contar à meia-noite.
- **Alarme e avisos (49, 50).** Com várias abas, toca na que pode emitir som. O aviso de timer perdido espera o login e só some quando alguém fecha.

### 5. Histórico e equipe

- **Só as parcelas mudaram (51).** O registro é atualizado, em vez de o painel dizer "já está no histórico".
- **Data do acordo (52).** "Acordo realizado no dia" usa o dia em que foi fechado, não o do pedido.
- **Correção em andamento (53).** O que está sendo digitado continua na tela quando chega mudança da equipe.
- **Computador parado por mais de 30 dias (55).** Não devolve à equipe lembretes já concluídos ou excluídos.
- **Prazo do Fôlego (56).** Passa de 30 para 60 dias no histórico. O painel avisa nos últimos 7 dias e diz qual saiu ainda em aberto.
- **"Enviado para a equipe" (57).** Só aparece depois que o servidor aceita. Acordo com muitas parcelas, que nunca chegava, agora vai em partes.
- **Situação do acordo (58).** Vale a última mudança de situação: "finalizado" não volta para "em aberto". Se dois colegas mexeram sem conexão, quem recebe junta as duas partes e devolve o registro completo, para todos ficarem iguais.
- **Importar o backup da equipe (96).** Mostra quais lembretes seriam excluídos e só exclui com o "OK".
- **Aba sem a conexão (114).** Diz que a conexão está em outra aba, não que está desligada.

### 6. Consulta CAC, PEFIN, contas e busca

- **Contrato da proposta (8).** Com mais de um contrato no CPF, o painel usa o da proposta aberta, pelo número ou pela data (até 10 dias de diferença). Se nenhum bater, avisa e pergunta antes de usar valores, atraso e parcelas.
- **Atraso (64).** Só conta parcela em aberto. A regra é uma só na consulta CAC, na PEFIN e no Parcela Já.
- **PEFIN pelo nome (9).** Duas pessoas com o mesmo nome não viram mais uma. O painel confere o CPF de cada proposta e pede a escolha. O lote aceita só CPF ou CNPJ.
- **Contrato sem resposta (63).** Aparece no aviso, em vez de sumir da conta.
- **Troca de conta (59, 60).** Não acontece se outra aba estiver coletando, baixando CCBs ou analisando. Com a lista PEFIN ou uma ficha aberta, pergunta antes. Se terminar em outra conta, nada fica preso em "Aguarde".
- **Busca (61, 62, 101).** A busca nova cancela a anterior. "Não encontrado" só aparece quando o ER respondeu isso: falha, filtro e escolha pendente têm mensagem própria.
- **Queda de internet (65).** Não é mais tratada como falta de acesso, e o painel não sai da conta.
- **Mesa de Crédito (66).** Aberta pelo painel, recebe a data do dia. Se não estiver só no dia de hoje, o aviso diz o período.
- **CCBs (67, 110).** Pelo nome, proposta cancelada não atrapalha e nomes iguais de pessoas diferentes são recusados. Lote interrompido deixa na caixa só as que faltam.
- **Lista de contas (109).** "Excluir" e "Trocar" valem pelo usuário escolhido, mesmo que a lista tenha mudado em outra aba.

### 7. Relatórios e coleta

- **Falha não vira zero (76).** "0 restrições" e "0 consultas" só saem quando a memória da árvore do MobFacil confirma. Sem confirmação, o dado sai como não lido.
- **Listas alinhadas (70, 71).** Proposta repetida é coletada uma vez e copiada nas duas linhas. Cancelada mantém a linha. Nada sobe na planilha.
- **Relatório e aba (69, 72, 94).** O relatório não troca no meio da fila, outra aba não mexe na coleta e "Iniciar" pergunta antes de apagar uma fila pausada.
- **Copiar c/ proposta (68).** Avisa que as colunas Nome, CPF e IMEI vão vazias e apagam o que estiver na planilha.
- **Reprovadas (74, 75, 98, 99).** Espera a mensagem e os dados de crédito. A reprovação por faixa não some quando vem junto com outra. Proposta não coletada fica em branco, sem parecer N/A.
- **Situação antiga (73).** Numa lista colada, vale a situação da página da proposta, com aviso.
- **MobFacil lento (77).** É esperado por até 60 segundos e, se não abrir, a fila segue com aviso.
- **"Continuar" (78).** Lê de novo a página que falhou, sem repetir a consulta de crédito.
- **Vendedor (79, 112).** Sem digitador, sai N/A, nunca o texto do campo seguinte, e a proposta não fica como pendente para sempre.
- **Acesso ao APP (80).** Continua sendo lido com a aba da Paymobi escondida.
- **Valor sem ponto (100).** "R$ 1864,00" é lido inteiro.
- **"Mais cópias" (97).** Só aparece quando há o que mostrar.
- **Aviso da cópia completa (113).** Explica que o que o ER não informou sai N/A, e que só telefone e e-mail podem ficar em branco.

### 8. Analisar proposta

- **Reprovação confere (81, 82).** Aparelho fora da base, impeditivo da BMP e CPF trocado não justificam mais uma reprovação de crédito. "Dentro da política" só é dito quando está dentro.
- **O que não foi lido (83, 84, 85, 86).** Sem a aba Cliente, o CPF aparece como não confirmado. O KYC só fica ✅ se a proposta estava na Fila lida. Histórico não lido mantém a proposta na lista e avisa no Excel. MobFacil não lido sai N/A.
- **Duas abas e "Parar" (87, 88).** Uma aba analisa por vez, "Parar" solta na hora e cada consulta tem tempo máximo de 30 segundos.
- **Realme C67 (108).** Na tabela de aparelhos, o valor médio passou de R$ 1.799,00 para R$ 1.649,00, e o limite, de R$ 1.439,20 para R$ 1.319,20, seguindo a fórmula das demais linhas.

### 9. Dados de clientes e segurança

- **Diagnóstico (10).** O botão e o console dizem só "tem" ou "não tem" e levam apenas as propostas da fila atual.
- **Texto enviado ao Gemini (11).** A mesma máscara vale para a análise do RD e para o "Preencher pela conversa". Ela cobre os formatos de CPF, telefone, nascimento e nome que ainda passavam, com um teste para cada um.
- **Senha salva (91).** Só é digitada na tela de login do ER e em página segura (https).
- **Planilha (92).** Nome que começa com `=`, `+`, `-` ou `@` não vira fórmula.
- **Resetar (93).** Apaga também os CPFs da última consulta de Acesso ao APP.
- **Prazo (93, 103).** Dados da coleta, timers encerrados e cópias de troca de formato saem do navegador depois de 30 dias.
- **Equipe (89).** O navegador só entra no canal da equipe com alguém logado no ER.

### 10. Painel

- **Minimizar e trocar de página (95).** Cada aba do navegador tem o seu painel.
- **Pergunta aberta na tela (102).** O que a equipe grava enquanto uma pergunta espera resposta não é mais apagado.
- **Código sem uso.** Saíram os trechos que nada mais usava: `uiAtual`, `umDe`, `CORTE_SCORE`, `saldoPago`, o ramo "não concluída" e a chave `filaReqModelo`.

---

## Como foi construído

Seis ideias aparecem em quase todas as correções:

1. **Identidade em vez de posição.** Conversas, contas e cartões são achados por uma chave própria (nome e telefone, usuário), porque a posição na lista muda enquanto a pessoa trabalha.
2. **Esperar pela condição, não pelo relógio.** O script espera o dado certo aparecer (mensagens trocadas, árvore aberta, telefone no topo), com tempo máximo. Uma pausa fixa falha quando o site está lento.
3. **Três respostas possíveis.** Toda leitura diferencia "tem", "não tem" e "não consegui ler". A terceira nunca é apresentada como a segunda.
4. **Reler depois de perguntar.** Uma pergunta na tela segura a página. A função recomeça com os dados atuais depois da resposta (`comPerguntas`).
5. **Gravar só o que mudou.** Formulário e registro comparam com o que havia na abertura, e o conflito só existe quando duas pessoas mudam o mesmo campo.
6. **Uma regra, um lugar.** A máscara de dados, a escolha do contrato e a conta do atraso estavam escritas duas vezes, com diferenças. Cada uma virou uma função só.

### Ajustes em `CONFIG`

| Nome | Antes | Agora | Para quê |
|---|---|---|---|
| `ESPERA_ARVORE` | 25 s | 60 s | Espera máxima pela árvore do MobFacil |
| `BP_VIVO` | 35 s | 75 s | Tempo sem sinal até considerar fechado o site da Paymobi |
| `ESPERA_REPROV` | novo | 4 s | Espera pela mensagem de reprovação e pelos dados de crédito |
| `GUARDA_DIAS` | novo | 30 dias | Prazo da coleta, dos timers encerrados e das cópias de formato |
| `PF_NOME_MAX` | novo | 15 | Propostas conferidas uma a uma na PEFIN pelo nome |
| `CAC_DIAS_CONTRATO` | novo | 10 dias | Diferença aceita entre a data do contrato e a da proposta |
| `ABA_OCUPADA_CONFERE_MS`, `ABA_OCUPADA_RENOVA_S`, `ABA_OCUPADA_S` | novos | 2 s, 30 s, 90 s | Aviso de trabalho em andamento entre abas |
| `RD_DESCANSO_MODELO`, `RD_DESCANSO_DIARIO` | novos | 3 min, 60 min | Descanso do modelo do Gemini que falhou |

O prazo do histórico fica em `hsPrazo`, usado pelos dois painéis: 30 dias, e 60 para a Campanha do Fôlego.

### Dados guardados

Nenhuma chave foi renomeada e nenhum dado salvo precisa ser refeito. Chaves novas: `modoFila`, `abasOcupadas`, `guardaVisto` e `equipeEncerrados`. Nenhuma delas guarda nome, CPF ou telefone. A lista completa está no [`instructions.md`](../../instructions.md#chaves-de-armazenamento).

---

## Testes

São 394 testes automáticos, 154 deles em dez arquivos novos, e todos passam.

| Arquivo novo | Testes | Cobre |
|---|---|---|
| `tests/rd-conversa-certa.test.mjs` | 23 | Análise e encerramento na conversa e no cliente certos |
| `tests/atendimento.test.mjs` | 22 | Troca de cliente, textos, parcelas e mensagens |
| `tests/busca-cac-pefin.test.mjs` | 20 | Contrato da proposta, PEFIN, troca de conta, busca e CCBs |
| `tests/lembretes-timers.test.mjs` | 17 | Pagamentos, conflitos, backup, alarme e expediente |
| `tests/parcela-ja.test.mjs` | 17 | Fôlego, avisos do acordo e "Preencher pela conversa" |
| `tests/relatorios.test.mjs` | 17 | Coleta, cópias para a planilha e leitura do MobFacil |
| `tests/historico-equipe.test.mjs` | 13 | Registro de acordos e envio para a equipe |
| `tests/analisar-proposta.test.mjs` | 11 | Veredito, KYC, histórico e tabela de aparelhos |
| `tests/dados-pessoais.test.mjs` | 7 | Máscara, diagnóstico, senha e planilha |
| `tests/painel-er.test.mjs` | 7 | Abas, contas, lote de CCBs e prazo dos dados |

Os testes novos também foram executados contra a versão anterior do script. A maior parte falha nela, o que confirma que acusam o problema corrigido. Os demais garantem que o que já funcionava continua igual.

**Limite:** os testes usam páginas simuladas e dados fictícios. O comportamento no ER, no RD, no MobFacil, no Gemini, no Pusher e na planilha reais precisa ser conferido com a lista abaixo.

### Conferência nos sistemas reais

Antes de levar para a produção:

- [ ] **RD:** analisar e encerrar uma conversa vencida; mandar uma mensagem depois da análise e conferir que ela não encerra
- [ ] **RD:** dois contatos com o mesmo nome na lista
- [ ] **Atendimento:** aplicar um cliente, montar o acordo e aplicar outro
- [ ] **CAC:** cliente com dois contratos (a consulta abre protocolo)
- [ ] **Coleta:** uma lista colada com proposta repetida e uma cancelada, até colar na planilha
- [ ] **Reprovadas:** score, valor e quantidade de restrições de uma proposta reprovada
- [ ] **Equipe:** registrar um acordo com muitas parcelas e conferir no computador de um colega
- [ ] **Contas:** tentar trocar de conta com uma coleta em outra aba
- [ ] **Parcela Já:** um Fôlego pedido e um fechado, da conversa à planilha

---

## Documentação

Os 16 documentos de [`docs/script/`](../script/), o `instructions.md` e o `README.md` foram conferidos com o código e corrigidos. As mudanças principais:

- o que sai do navegador, para onde e em que condição;
- quais dados de clientes ficam guardados e por quanto tempo;
- colunas reais da Auditoria, do Diário e de Rendas;
- três rotas do ER que faltavam na lista;
- quando uma consulta abre protocolo no CAC;
- o que fazer quando alguém sai da equipe;
- o caminho certo para a produção: PR de release, com merge commit.

---

## O que não mudou

**Regra da equipe (18, 27):** a primeira linha das parcelas sai sempre na planilha como entrada paga, também na renegociação sem entrada e no Fôlego que o cliente só pediu. Vale nos dois painéis.

**Consultas do MobFacil:** a quantidade continua saindo do P1, a análise de crédito, a mesma do score e dos restritivos. O P2 confere documentos e contato.

**Limite conhecido:** se dois colegas mudarem o mesmo acordo do Histórico ao mesmo tempo e sem conexão, vale a cópia mais nova. A outra fica na lista de revisões do registro.

**Procedimento, não código (89, 90):** quando alguém sai da equipe, é preciso trocar a secret do Pusher e a chave da equipe em todos os computadores. O passo a passo está em [`09-equipe.md`](../script/09-equipe.md).
