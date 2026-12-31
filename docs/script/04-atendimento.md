# Módulo: Atendimento (Negociação e Renegociação)

**Linhas:** 7945 – 8665 (aprox.)  
**Gerador de textos:** 5205 – 5850 (modelos, campos, `ngValor`, `ngMontar`); `ngFrases` logo antes do Atendimento  
**Funções principais:** `atDesenhar()`, `atLinhas()`, `atMontarPlano()`, `ngGerarTextos()`, `ngFrases()`

---

## Responsabilidade

O módulo de Atendimento centraliza o registro de negociações e renegociações. Ele mantém uma **ficha única em memória** que serve a Negociação, a Renegociação e a aba Mensagens — o que foi digitado em uma aparece nas outras. Nada é salvo até clicar em "Registrar no histórico".

O Atendimento tem 5 telas (`.mf-at-seg`): **Negociação**, **Renegociação**, **Desbloqueios** (`12-desbloqueios.md`), **Baixa manual** (ver "Aba Baixa manual") e **Mensagens** (retorno ao cliente — ver "Mensagens: grupo × cliente").

---

## Modelos

### Modelo 1 — Negociação

Campos organizados em blocos:

| Bloco | Campos |
|---|---|
| **Cliente** | Proposta\*, Nome\*, CPF, IMEI, Data da proposta, Filial, Atendente, Número de contato (RD Station)\*, Quem negociou, Data do contato (padrão: hoje) |
| **Cobrança** | Valor parcela, FPD, Parcelas em atraso, Parcelas em atraso (números), Dias atraso, Vencimento mais antigo, Vencimentos do contrato, Parcela atual |
| **Débito atualizado (calculadora)** | Valor da parcela, Parcelas em atraso, Vencimento mais antigo, Data do pagamento → tabela por parcela com encargos, multa e total (ver "Débito atualizado") |
| **Acordo** | Resultado\* (3 opções desde 04/12/2026: Cliente solicitou (simulação) / Cliente fechou (acordo realizado, padrão) / Cliente concluiu (pagou tudo: acordo finalizado)) + Modalidade\* + campos da modalidade |
| **Textos** | Pedido do cliente, Acordo Realizado, A partir de qual parcela |
| **Acompanhamento** | 12 colunas opcionais (botão "Trazer do acordo" preenche data e quantidade) |

### Modelo 2 — Renegociação

Aproveita o bloco Cliente do Modelo 1 e acrescenta:

| Bloco | Campos |
|---|---|
| **Acordo** | Resultado\* (as mesmas opções da Negociação) + Modalidade\* |
| **Textos** | Acordo Solicitado, Acordo Realizado |
| **Renegociação** | Responsável\*, Formalizou (SIM), Data renegociação, Contrato novo, Observação, Régua, Recebeu boletos, Concluída |
| **Plano de parcelas** | Periodicidade e 1º vencimento das parcelas; a tabela editável é gerada a partir do bloco Acordo (entrada, data da entrada, quantidade e valor das parcelas vêm só de lá desde 26/11/2026) |
| **Débito atualizado (calculadora)** | O mesmo grupo da Negociação (fica visível nas duas telas) |

> **Número de contato:** é o número usado pelo cliente no RD Station. O telefone do cadastro da proposta nunca preenche esse campo automaticamente.

---

## Modalidades de acordo

Definidas em `NG_MODALIDADES`. Cada modalidade tem campos próprios, obrigatórios, texto de acordo e frases.

| Chave | Modalidade |
|---|---|
| `entrada` | Renegociação (entrada + parcelas) — padrão |
| `folego` | Campanha do Fôlego |
| `pix` | PIX semanal / Automático |

**Removidas em 19/11/2026** (mensagens excessivas): `mensal` (Novo valor mensal), `parcelamento`, `vencimento` (Alteração da data de vencimento), `antecipacao` (Antecipação / quitação), `regularizacao`, `semacordo` (Sem acordo) e `parcial` (Pagamento parcial + restante: a Campanha do Fôlego faz o mesmo). Modalidade padrão: `entrada` (Renegociação). Registros antigos do histórico com essas modalidades continuam mostrando o nome (`NG_MOD_REMOVIDAS` / `ngModNome`); "Abrir no Atendimento" num deles abre em Renegociação, com os valores do registro. Textos personalizados delas salvos em `negModelos` ficam guardados, sem uso.

**Campanha do Fôlego — formato da mensagem (aprovado pela gestora, 17/11/2026):** título `*CAMPANHA DO FÔLEGO*` (negrito no WhatsApp); Cliente, CPF, Parcela(s) negociada(s), Valor Original da Parcela, Vencimento; "Cliente pagou parcialmente R$ X (data)."; "Valor total com juros"; dia e valor do restante. Campos da modalidade: `parcela_negociada` (digita-se o número: "3" sai "3° parcela", "8, 9 e 10" sai "8°, 9° e 10° parcelas"), `vencimento` ("Vencimento da parcela negociada"), valor/data do pagamento parcial e valor/dia do restante; Cliente, CPF e Valor original vêm dos blocos fixos (na Renegociação, que esconde o bloco Cobrança, o "Valor original da parcela" aparece na própria modalidade). Campo `valor_total_juros` ("Valor total com juros", obrigatório): o **valor do restante é calculado** = total com juros − valor pago parcialmente (`saldo: 'valor_total_juros'` em `ngSaldoHook`; fica só leitura enquanto os dois estão preenchidos; pagamento maior que o total dá erro). (Atualizado em 19/11/2026.)

**Ida automática para o histórico (26/11/2026):** na Renegociação, Campanha do Fôlego com Resultado "fechou" vai sozinha para o histórico ao copiar a mensagem do grupo ou a linha da planilha (acordo em aberto; concluído depois na aba Histórico com "Cliente cumpriu"). Ver `05-historico.md`.

**Conferências do Fôlego:** pago maior que o total com juros apaga o restante da conta anterior e bloqueia as três mensagens (grupo, confirmação e pagamento), com o motivo. Em "Parcelas negociadas", "3 a 5" sai "3° a 5° parcelas".

**Quebra de acordo (opcional):** o checkbox **"Houve quebra de acordo"** (`quebra_acordo`, depois de "Dia do pagamento do restante", desmarcado por padrão) libera os campos do pagamento anterior (`valor_pago_anterior`, `data_pago_anterior`) e acrescenta à mensagem ", após quebra de acordo" e a linha "Anteriormente o cliente pagou R$ X (data) sobre o valor da parcela." Desmarcado, os campos ficam ocultos e não entram no texto mesmo que tenham sido preenchidos.

**Trecho opcional nos modelos:** `{{?variavel}}` some quando vazio sem tirar a linha (ex.: `{{?quebra_acordo_txt}}`). `{{variavel}}` sem `?` continua tirando a linha quando vazio.

---

## Geração de textos

`ngGerarTextos(silencioso)` — monta os textos "Pedido do cliente" e "Acordo Realizado" com base na modalidade e nos campos preenchidos.

`ngFrases(tipo)` — devolve `{ pedido, acordo }` da modalidade atual, ou `{ erro }` com o que falta preencher. O "Pedido" usa sempre "solicitou"; o "Acordo" muda com o Resultado (`ngFrasesDoResultado`):

| Resultado | Verbo do acordo |
|---|---|
| `fechou` | fechou |
| `finalizou` | o mesmo de `fechou` (o cliente pagou tudo) |
| `solicitou` | solicitou (simulação) |

"Negociação não concluída" saiu do card Acordo em 04/12/2026 e do código em 12/2026. Registros antigos com essa situação continuam aparecendo no Histórico (`nao_concluido`).

**Textos que faltam ao copiar ou registrar** (`atTextosCompletar`): os que estão vazios são gerados na hora; os escritos à mão ficam. Se algum continuar vazio, o painel diz qual coluna vai em branco e pergunta. "Pedido" e "A partir de qual parcela" gerados acompanham as mudanças do acordo; o texto escrito à mão, não.

A frase "Acordo Realizado" é idêntica à gerada na v11.38 (regressão validada com 14 casos).

**Operação na mensagem do grupo (19/11/2026, revisto em 04/12/2026):** o título da mensagem diz a operação escolhida em Resultado, nas duas telas (Negociação e Renegociação). Variáveis calculadas `{{operacao}}` ("Acordo solicitado" / "Acordo realizado" / "Acordo finalizado") e `{{operacao_maiusc}}` (o mesmo em maiúsculas). Títulos: **Renegociação** só `{{operacao}}` (sem negrito nem "RENEGOCIAÇÃO —", formato de 26/11/2026); Campanha do Fôlego `*CAMPANHA DO FÔLEGO — {{operacao_maiusc}}*`; PIX semanal usa `NG_CAB` = `{{operacao}} — <forma>`. Na Campanha do Fôlego, `{{acao_parcial}}` troca "Cliente pagou parcialmente" por "Cliente solicita pagar parcialmente" quando o Resultado é solicitou. Fora do Atendimento (aba Mensagens) as variáveis ficam vazias. Textos personalizados salvos em `negModelos` não recebem mudanças do padrão: restaurar o padrão em Configurações. Status no histórico: solicitou → `pendente`, fechou → `realizado`, concluiu (pagou tudo) → `finalizado`. **04/12/2026:** a opção "Negociação não concluída" saiu do card Acordo e o rótulo de solicitou não diz mais "pendente"; registros antigos `nao_concluido` reabertos pelo Histórico voltam como "Cliente solicitou". O fluxo completo da renegociação está em [`15-fluxo-renegociacao.md`](./15-fluxo-renegociacao.md).

---

## Plano de parcelas (Renegociação)

**Acordo mudou depois de montar as parcelas:** as linhas não mudam sozinhas, porque podem ter sido editadas. O painel avisa, oferece montar de novo e não deixa copiar nem registrar as antigas. Voltando o acordo ao que era, o aviso some.

**Fonte única (26/11/2026):** a entrada, a data da entrada, a quantidade e o valor das parcelas do plano vêm sempre do bloco **Acordo**. Na Renegociação (`entrada`) vêm do **liberado pelo sistema** (vazio = solicitado). **A entrada conta dentro da quantidade de parcelas (04/12/2026):** com Valor da entrada ou Data da entrada, N parcelas = entrada + N−1 (18 parcelas = 18 linhas, `01/18` a `18/18`). A entrada vale o Valor da entrada; sem ele, o valor das parcelas. As outras N−1 começam na **Data do vencimento**. A Data do vencimento liberada vira o 1º vencimento das parcelas. Sem valor ou quantidade, o aviso aponta "Valor das parcelas / Quantidade de parcelas (solicitado ou liberado pelo sistema)". `atPlanoCampos` copia esses valores para `plano_entrada_valor`, `plano_entrada_data`, `plano_qtd` e `plano_valor`, que não aparecem mais na tela (`AT_PLANO_TELA`). No bloco Renegociação ficam só a **Periodicidade** e o **1º vencimento das parcelas**, sugerido pela Data renegociação e pelo Dia de vencimento; o que for digitado à mão nesses dois fica. Para mudar uma parcela específica, edite a linha na tabela depois de "Montar parcelas". Sem quantidade ou valor, a mensagem aponta os campos do bloco Acordo.

`atSugestao()` — sugere as linhas do plano com base na modalidade. Todas são editáveis antes de copiar.

`atMontarPlano()` — monta a lista de parcelas com campos: Ação, Valor, Vencimento, Situação, Valor Pago.

`atPlanoDesenhar()` — renderiza a tabela editável do plano.

### Regras das situações

- 1ª linha sempre = Entrada: situação `Efetivado (Entrada)`
- Na quitação: `Efetivado (Quitação)`
- Demais linhas: `Em Aberto`, Valor Pago = `N/A`

### Sugestão por modalidade

| Modalidade | Linhas sugeridas |
|---|---|
| Renegociação (`entrada`) | **Etapa 1 do fluxo de renegociação (solicitação + revisão do grupo).** O bloco Acordo tem dois grupos com **os mesmos 5 campos** (ajuste de 26/11/2026, vale para qualquer abrangência): **"O que o cliente solicitou"** (`valor_entrada`, `data_entrada`, `quantidade_parcelas`, `valor_parcela_acordo`, `proximo_vencimento`) e **"O que o sistema de renegociação liberou"** (`aceita_valor_entrada`, `aceita_data_entrada`, `aceita_quantidade_parcelas`, `aceita_valor_parcela`, `aceita_proximo_vencimento`; `NG_ACEITAS`). Rótulos: Valor da entrada (se houver; vazio = 1ª parcela), Data da entrada (se houver), Quantidade de parcelas sugerida / liberada, Valor das parcelas, Data do vencimento. Cada campo liberado **copia o solicitado enquanto não for alterado à mão** (`ngAceitasHook`); alterado, fica com fundo amarelo (`.mf-ng-dif`). Vazio vale o solicitado (`ngValor`). **Entrada:** sem valor específico, a entrada é a 1ª parcela (valor = valor das parcelas); as variáveis calculadas `entrada_solicitada` e `entrada_liberada` fazem isso na mensagem. Mensagem do grupo: título `{{operacao}}` (ex.: "Acordo solicitado"); Cliente, CPF, Proposta; "Condições solicitadas pelo cliente:" e "Condições aceitas:", cada uma com Valor da entrada, Data da entrada, Parcelas, Valor de cada parcela e Próximo vencimento. **04/12/2026:** o bloco das solicitadas só entra com Resultado "Cliente solicitou" (variáveis calculadas `pedido_*`, vazias nos outros resultados, e o bloco some com o título); com "fechou" ou "concluiu" a mensagem leva só o título ("Acordo realizado" / "Acordo finalizado"), os dados do cliente e as condições aceitas. Frases da planilha: "Acordo Solicitado" = solicitado, "Acordo Realizado" = liberado (com entrada específica: "18 parcelas, sendo a 1ª (entrada) de R$ 500,00 em 26/11/2026 e as demais de R$ 185,00 a partir de 15/12/2026"; sem ela: "18 parcelas de R$ 170,00, sendo a 1ª (entrada) em 26/11/2026 e as demais a partir de 15/12/2026"). Obrigatórios: nome, Quantidade de parcelas sugerida e Valor das parcelas. Textos personalizados em `negModelos` (`acordo:entrada`) continuam com o formato antigo: restaurar o padrão em Configurações **Mensagem do grupo com "Cliente fechou" ou "Cliente concluiu" (05/12/2026):** modelo próprio `acordo:entrada_realizado` (escolhido por `ngChaveTexto`; o formulário continua o da modalidade): `*RENEGOCIAÇÃO — ACORDO REALIZADO*` (ou FINALIZADO), Nome, CPF, Valor Parcela, Vencimento (`{{vencimento_contrato_ate}}`, "10/08/2026 até 10/06/2027"), Parcelas em Atraso (`{{parcelas_atraso_lista}}`); "Cliente renegociou `{{renegociado_txt}}`:" (todo o contrato / a partir da 3° parcela / as 8°, 9° e 10° parcelas); "Entrada: `{{reneg_condicoes}}`" ("R$ 210,00 + 23x R$ 199,42": a entrada liberada + N−1 parcelas liberadas) e "Vencimento: Todo dia `{{reneg_dia}}`" (dia da Data do vencimento liberada). Com "Cliente solicitou" continua o modelo acima (solicitadas + aceitas). **Planilha (05/12/2026):** "Pedido do cliente" sempre "Cliente solicitou …" (antes repetia o verbo do Resultado); "Acordo Realizado" = "Prosseguimos com o acordo solicitado" quando o liberado é igual ao solicitado. **Nomes dos campos (05/12/2026):** "Abrangência" virou **"O que foi renegociado"** e "A partir da parcela" virou **"A partir de qual parcela o cliente pediu acordo?"** (coluna P de Negociações). Na tela Renegociação o card Acordo mostra também Valor da parcela, Vencimentos do contrato e Parcelas em atraso (números), usados na mensagem. |
| PIX semanal / Automático | N pagamentos semanais (+ entrada se informada) |
| Campanha do Fôlego | 2 linhas: valor agora + saldo restante |

> **Dia 31 em mês curto:** cai no último dia do mês (ex.: 28/02).

### Datas automáticas do plano

A **Data renegociação** (data do contrato novo, a mesma do comprovante da entrada) é a base das datas quando o acordo não traz outra:

- **Data da entrada:** a do acordo; sem ela, a Data renegociação (quando há entrada).
- **1º vencimento das parcelas:** na **Renegociação** (`entrada`), a **Data do vencimento** liberada pelo sistema (vazia = a solicitada). Nas outras modalidades, com "Dia de vencimento" (ou "Novo dia de vencimento") no acordo, o próximo dia D depois da entrada (ou da renegociação); sem dia D, **1 mês depois** (Mensal) ou **7 dias depois** (Semanal).
- A periodicidade escolhida à mão vale para o cálculo; senão, a da modalidade.
- Como as outras sugestões (`atPlanoAuto`), só preenchem campo vazio ou que ainda tem a sugestão anterior: data digitada à mão não é trocada. Mudar a Data renegociação ou a Periodicidade atualiza as sugestões na hora.

---

## Cópia para planilha

`atLinhas()` — monta as linhas prontas para colar na planilha.

### Negociação: 1 linha, 30 colunas

```
Proposta · Nome · CPF · IMEI · Data da Proposta · Filial · Atendente ·
Número Contato · Quem negociou · Data do Contato · Valor parcela · FPD ·
Parcelas Em Atraso · Dias Atraso · Vencimento Mais Antigo · A partir de qual
parcela pediu acordo · Pedido do cliente · Acordo Realizado · Data do envio da
proposta · Data 1° Pagamento · Vencimento(s) · Parcela(s) negociadas ·
Quantidade de parcelas · Pagamento da entrada · Disponibilizado boleto para o
cliente · Número Contrato Novo · Data Renegociação · Procedimento feito na
régua · Recebeu Boletos? · Negociação Concluída?
```

### Renegociação: 1 linha por parcela, 27 colunas

```
Proposta · Nome · Responsável pela Negociação · Formalizou o acordo? · CPF ·
IMEI · Data da Proposta (Contrato Original) · Número da Parcela Renegociada ·
Data Renegociação · Filial ·
Atendente · Acordo Solicitado · Acordo Realizado · Valor parcela · Valor Pago ·
Número Contato · Data do Contato · Ação · Situação · Baixa Parcela ER ·
Quebra de Acordo · Vencimento · Observação · Número Contrato Novo ·
Procedimento feito na régua · Recebeu Boletos? · Negociação Concluída?
```

"Número da Parcela Renegociada" (coluna H) vai igual em todas as linhas do acordo. **Renegociação (05/12/2026):** vem de **"O que foi renegociado"** (`abrangencia_tipo`): Contrato inteiro → `Todo Contrato`; A partir de uma parcela → `A partir da 3°`; Parcelas específicas → `8°, 9° e 10° parcelas`. **Campanha do Fôlego:** vem da "Parcelas negociadas" do bloco Acordo (`parcela_negociada`). O campo próprio do bloco Renegociação (`parcela_renegociada`) saiu da tela em 26/11/2026 por repetir o do Acordo; a montagem ainda aceita o valor, se existir. Digita-se só o número (`3`, `3 4 5`, `8, 9 e 10`) e sai no mesmo formato do texto do acordo (`3° parcela`, `3°, 4° e 5° parcelas`); texto livre fica como digitado.

Formatos: valores `R$ 0,00`, datas `dd/mm/aaaa`, telefone `(11) 912345678`.

---

## Débito atualizado (calculadora de encargos)

Grupo **"Débito atualizado (calculadora)"** (`#mf-at-g-debito`, `data-grupo="at-debito"`), logo abaixo de Cobrança, nas telas Negociação e Renegociação. Calcula quanto o cliente deve hoje (ou numa data escolhida) pelas parcelas em atraso, com a **mesma regra do "Registro de Pagamento de Fatura" do ER**. Só em memória: nada é salvo, nenhuma chave nova de armazenamento, nenhuma requisição ao ER.

**Entradas:** Valor da parcela, Parcelas em atraso, Vencimento mais antigo e Data do pagamento (padrão: hoje). "Trazer da Cobrança" copia os três primeiros da ficha (`valor_parcela`, `parcelas_atraso`, `vencimento_antigo`); ao abrir o grupo e ao calcular, os campos vazios também são preenchidos pela ficha. "Aplicar cliente atual" e "Novo atendimento" limpam o cálculo anterior.

**Regra (por parcela, valores em centavos, `AT_ENCARGOS`):**

| Parte | Fórmula |
|---|---|
| Dias | data do pagamento − vencimento (dias corridos) |
| Encargos de mora | parcela × [(1 + 13,842539%)^(dias/30) − 1] (juros do contrato, compostos pro rata dia) + parcela × 0,99984% ÷ 30 × dias (mora, simples); arredondado ao centavo |
| Multa | parcela × 2% (fixa, fora da base dos juros) |
| Total | parcela + encargos + multa |

- As parcelas são **mensais no mesmo dia** do vencimento mais antigo (dia 31 em mês curto: último dia do mês, `atSomarMeses`). Parcela que vence depois da data do pagamento fica de fora (aviso na mensagem).
- **Taxas calibradas em 23/11/2026** com 3 telas do ER (contrato de R$ 274,92, pagamento em 23/11/2026): 263 dias → encargos R$ 605,84; 141 dias → R$ 243,63; 18 dias → R$ 23,89. As três batem ao centavo. Com a mora em 1% redondo, a de 141 dias sai R$ 0,01 acima.
- **Base padrão aprovada em 25/11/2026:** essas taxas valem para todos os contratos. Se o ER mostrar outro valor em algum contrato, ajustar `AT_ENCARGOS` e registrar aqui.
- **Limites conhecidos:** parcela com pagamento parcial (saldo menor que a parcela) não é tratada; vencimentos fora do padrão mensal precisam ser calculados à parte. Por isso o aviso "Valor estimado: confira no ER antes de fechar".

**Saída:** tabela (Vencimento, Dias, Parcela, Encargos, Multa, Total) com a linha de total e o débito em destaque. Botões:

- **Copiar resumo** — texto com uma linha por parcela e os totais (`GM_setClipboard`).
- **Usar como "Valor total com juros"** — grava o total em `valor_total_juros` (ficha em memória). Se o campo está na tela (modalidade Campanha do Fôlego ou mensagem Retorno ao cliente — Campanha do Fôlego), atualiza a caixa e o saldo restante (`ngSaldoHook`).

---

## Aplicar cliente atual

**Trocar de cliente não mistura dados.** Se a ficha é de outro cliente, ou de outra proposta dele (compara proposta, senão CPF, senão nome), o painel pergunta e apaga **tudo** do anterior antes de preencher: acordo, valores, parcelas, telefone, textos e calculadora. Vale para "Aplicar cliente atual" e "Usar em: Atendimento" em qualquer tela. "Não" deixa a ficha como estava. Aplicar o mesmo cliente de novo mantém o que foi digitado à mão.

**Contrato do CAC diferente da proposta:** quando a data do contrato lido no CAC não bate com a da proposta, a cobrança não entra sozinha na ficha: o painel mostra os dois e pergunta (ver `07-cac.md`).

`atAplicarCliente()` — preenche a ficha com os dados da Busca de cliente ativa: Proposta, Nome, CPF, IMEI, Data da proposta, Filial, Atendente, Valor da parcela, FPD, Parcelas em atraso, Dias de atraso, Vencimento mais antigo e Parcela atual (e "A partir da parcela", se vazio). **05/12/2026:** também Vencimentos do contrato (`vencimento_contrato`, 1ª a última) e **Parcelas em atraso (números)** (`parcelas_atraso_lista`): só as vencidas e não pagas da tabela de parcelas da CAC (dias de atraso > 0 e saldo em aberto), em faixas (`atFaixasParcelas`): `2 a 5, 7 e 9 a 12` — parcela pulada (paga ou em dia) fica de fora da faixa. **Condições sugeridas da Renegociação (05/12/2026):** com a modalidade Renegociação (fora da aba Mensagens), preenche **só os campos vazios** de "O que o cliente solicitou": Valor das parcelas e Valor da entrada = valor atual da parcela; Data da entrada = hoje; Quantidade de parcelas sugerida = parcelas que faltam pagar no contrato (saldo em aberto na tabela da CAC); Data do vencimento = próximo mês, no dia de vencimento do contrato (da 1ª data de "Vencimentos do contrato"). O que foi digitado nunca é sobrescrito, tudo continua editável, e as condições liberadas copiam as solicitadas até serem alteradas. A mensagem do "Aplicar" avisa para revisar. Outras modalidades não recebem sugestão. **"A partir da parcela" (`parcela_inicial`) = última parcela vencida do contrato** (`ultimaVencida`: a de maior número com dias de atraso > 0 e saldo em aberto, calculada em `cacCalcular`); sem parcela vencida, a 1ª em aberto (`parcelaAtual`). Corrigido em 20/11/2026 (antes era sempre a 1ª em aberto). **Regra confirmada pelo responsável em 05/12/2026:** o campo, agora chamado "A partir de qual parcela o cliente pediu acordo?", continua vindo como a **última** parcela vencida (ex.: atraso 2 a 12 → 12; coluna P "A partir da 12°"); pode ser alterado à mão. Esse valor alimenta a Abrangência da **Mensagem p/ grupo** ("a partir da parcela N") e o campo "A partir de qual parcela" dos Textos da planilha. Pergunta antes de substituir o que já foi digitado. O campo Número de contato **nunca** é preenchido automaticamente.

O botão existe em Negociação, Renegociação e Mensagens (`#mf-at-aplicar` / `#mf-ng-aplicar`) e **fica na tela em que foi clicado**. Em Mensagens, campo com rótulo próprio no modelo (`rotulos`) não é preenchido pela proposta. Desbloqueios tem botão próprio (`#mf-at-desb-aplicar`).

---

## Interface (Nova UI)

Só aparência e retorno visual: os campos, ids, botões, textos gerados e linhas copiadas são os mesmos da UI Antiga.

- **Aviso sempre à vista:** o aviso dos botões fica preso no rodapé da aba (ver `03-painel-interface.md`), com × para esconder até o próximo.
- **Resultado e Modalidade:** um embaixo do outro no painel estreito, para o texto das opções não ser cortado. Lado a lado a partir de 560 px.
- **Textos da planilha:** os botões "Copiar" do Pedido e do Acordo são compactos, à direita, logo abaixo de cada texto.
- **Plano de parcelas:** cada parcela num cartão; a 1ª (entrada) com borda verde.
- **Botões que apagam o que foi digitado** ("Novo atendimento", "Limpar campos", "Novo texto"): texto vermelho. A confirmação continua a mesma.
- **Validação (`atValidar`):** ao copiar ou registrar com campo faltando, o grupo recolhido que tem o campo em vermelho é aberto. O Número de contato inválido também fica em vermelho. A lista de pendências e a regra não mudaram.
- **Grupos:** cada grupo da aba (`at-cliente`, `at-cobranca`, `at-debito`, `at-acordo`, `at-reneg`, `at-textos`, `at-acomp`, `ng-dados`, `ng-saida`) guarda o próprio aberto/fechado.
- **Grades:** `repeat(auto-fit, minmax(130px, 1fr))`. São 2 colunas no painel padrão e até 5 no ampliado, e um grupo com poucos campos ocupa a largura toda. Campo comum até 420 px. Os botões de ação ficam sempre 2 por linha.
- **Rótulo em cima, caixa embaixo** (`justify-content: space-between`): as caixas de uma linha ficam alinhadas mesmo quando um rótulo quebra.
- **Obrigatório:** o ` *` fica num `<span class="mf-obrig">`, com espaço que não quebra, em azul na Nova UI. O texto do rótulo é o mesmo.
- **Campo automático** (`input[readonly]`, ex.: Saldo restante calculado): fundo neutro e borda tracejada. Números e datas usam algarismos de largura fixa.
- **Seções de "Dados" (Mensagens, `.mf-ng-bloco`):** título pequeno em maiúsculas com divisória fina e a mesma seta dos grupos (fechado ▸, aberto ▾). Não viram cartões.
- **Negociação | Renegociação | Mensagens (`.mf-at-seg`):** opção ativa em azul (claro: fundo branco e texto azul; escuro: fundo azul suave), inativas mais apagadas e foco visível.

---

## Mensagens: grupo × cliente

O fluxo tem duas etapas e cada uma fica num lugar só:

1. **Grupo + planilha — Negociação / Renegociação.** O botão **"Mensagem p/ grupo"** gera a mensagem da modalidade atual (`NG_MODALIDADES`, chave `acordo:<modalidade>`). A modalidade "Condições gerais" e o modelo genérico "Acordo realizado" (`NG_ACORDO_GERAL`, chave `acordo`) foram removidos em 28/11/2026; registros antigos do histórico com `geral` mostram o nome (`NG_MOD_REMOVIDAS`). Os mesmos dados geram a linha da planilha e os textos "Pedido do cliente" / "Acordo Realizado".
   - **Fluxo de mensagens no Atendimento (mesma camada, sem aba nova)** — publicado na v13.52.0 (#208, 04/12/2026); passo a passo da Renegociação em [`15-fluxo-renegociacao.md`](./15-fluxo-renegociacao.md): Negociação > **Mensagem p/ grupo** (simulação) > **Confirmação p/ cliente** (condições aceitas pelo grupo, antes do pagamento) > Renegociação > **Pagamento p/ cliente** (retorno com PIX/TED e validade) > cliente paga > Registrar no histórico. Os três botões escrevem na mesma caixa (`#mf-at-msg-texto`), com a etapa indicada em cima (`atMsgGerar(etapa)`). Negociação mostra Grupo + Confirmação; Renegociação mostra Grupo + Pagamento.
   - Confirmação: `NG_CONFIRMACOES` (chave editável `confirma:<modalidade>`): **Fôlego** = texto aprovado em 20/11/2026 ("Senhor [primeiro nome], conforme sua solicitação…", parcela, total com juros, primeiro pagamento e restante); **Renegociação** = mesmo padrão com as condições aceitas (vazias = solicitadas): entrada, N parcelas de R$ X, primeiro vencimento após a entrada (texto a validar com a equipe; com entrada específica ainda não segue a regra "a entrada conta dentro das parcelas": pendência P3.7-A). PIX Automático ainda sem confirmação.
   - Pagamento: os modelos da aba Mensagens por modalidade (`AT_RETORNO_MOD`: Fôlego → `retornoFolego`, Renegociação → `retornoPix`), sem mudança de texto.
   - Extras na caixa, só nas etapas do cliente: Tratamento (Senhor/Senhora), Validade (dias úteis, padrão 5) e Incluir conta TED (padrão: marcado se há banco/conta em Configurações). Ficam em `ngValores`.
   - Copiar a mensagem só registra o Fôlego automaticamente (`atFolegoAuto`) na etapa do grupo, como antes. A aba Mensagens continua igual.
   - **"Acordo Realizado" automático** (Textos da planilha, mesma branch, 04/12/2026): refeito a cada digitação no Atendimento, ao trocar o Resultado e ao aplicar o cliente (`ngAcordoAuto`), com as condições **liberadas pelo sistema** (aceitas; vazias = solicitadas — `frases().acordo` da modalidade). Faltando dado obrigatório = em branco. Editado à mão, deixa de ser sobrescrito até "Gerar textos", "Novo atendimento", "Novo texto" ou "Limpar campos". O "Pedido do cliente" continua pelo botão.
   - **Antecipação de parcela (aba Mensagens)** (v13.52.0, 03/12/2026): em Condições, chave **"Várias parcelas"** (`antecipa_varias`, estilo switch: `switch: true` em `NG_CAMPOS` → classe `mf-switch`). Parcela(s) digitada(s) à mão (`3` ou `3 a 12`) → "3°" / "3° a 12°" (`parcela_antecipada_txt`; outro texto fica como digitado). Vencimento original = seletor de data; com várias parcelas aparece também a última (`vencimento_final`) e o texto sai "08/01/2027 a 08/10/2027" (`vencimento_original_txt`). **Texto pela quantidade (31/12/2026):** com uma parcela, a linha é "Parcela antecipada" e o texto diz "para a antecipação de apenas uma parcela". Com a chave ligada, ou mais de uma parcela digitada (`3 a 12`, `3 e 4`), a linha é "Parcelas antecipadas" e o texto continua "para a quitação antecipada do contrato" (`antecipa_rotulo` e `antecipa_motivo`, calculados). "Sr." ou "Sra." segue o campo Tratamento (`tratamento_abrev`). Quem personalizou este modelo em Configurações continua com o próprio texto.
   - **Preenchimento automático pelo CAC** (v13.52.0): quando a busca do topo termina de juntar o CAC (`bsJuntarCac`) e o Atendimento está vazio (o responsável e a data de hoje no contato, que o painel preenche sozinho, não contam), `atAplicarCliente(true)` preenche sozinho, sem trocar de aba. Com dados digitados, nada muda (usar "Aplicar cliente atual"). O card **Acordo** passa a receber do CAC, só se vazios: **Parcela(s) negociada(s)** = parcela atual (1ª em aberto) e **Vencimento da parcela negociada** = vencimento dela (`vencParcelaAtual`, novo em `cacCalcular`, também exibido na Busca). Valor original da parcela, parcelas em atraso, vencimentos do contrato e "A partir da parcela" já vinham. Valores do acordo (pago agora, total com juros, restante) continuam digitados.
2. **Cliente — aba Mensagens** ("Mensagens para o cliente"). Só os retornos ao cliente, enviados **depois** de validar no grupo (`NG_MODELOS`), **um por modalidade** + Antecipação: Retorno ao cliente — Renegociação, Retorno ao cliente — Campanha do Fôlego, Antecipação de parcela. (28/11/2026: saiu o "Retorno do setor" genérico; o seletor escondido `#mf-ng-modalidade`, que só guarda as opções da Modalidade do Atendimento, foi posto dentro de um `div` com `display:none !important`, porque a página do ER podia mostrá-lo como um segundo seletor.)
- **A aba Mensagens segue a modalidade feita na Negociação** (`atTrocar`): ao abrir a aba, se a Campanha do Fôlego tem o valor pago preenchido, abre em Retorno do Fôlego; se a Renegociação tem a quantidade de parcelas (aceita ou solicitada), abre em Retorno da Renegociação. Os valores já aparecem porque os modelos usam as mesmas chaves da modalidade e `ngValores` é compartilhado entre as abas (só em memória). PIX Automático ainda não tem retorno ao cliente.
- **Retorno ao cliente — Renegociação** (chave `retornoPix`, mantida; antes "Retorno do setor — Instruções de pagamento"; texto de 20/11/2026): "Quantidade de parcelas", "Valor" e "Data do primeiro vencimento após a entrada", PIX/TED (Configurações > Gerador de negociações), comprovante, validade em dias úteis e próximo vencimento (= a mesma data). Desde 28/11/2026 usa as **condições aceitas** da Renegociação (`aceita_quantidade_parcelas`, `aceita_valor_parcela`, `aceita_proximo_vencimento`); vazias = as solicitadas (regra geral de `NG_ACEITAS` em `ngValor`). Ainda não mostra o valor da entrada específica (pendência P3.7-B).
- Cada modelo tem os próprios campos (`campos`, `obrig`); trocar o modelo redesenha o formulário. **Retorno ao cliente — Campanha do Fôlego** (`retornoFolego`, formato de 27/11/2026): retorno do setor do acordo aprovado — "Valor que deve ser pago hoje" (`valor_pago_parcial`), "Data do primeiro vencimento após a entrada" (`data_restante`), "Valor que deve ser pago no dia" (`valor_restante`), PIX/TED (Configurações > Gerador de negociações), comprovante e validade em dias úteis (o próximo vencimento repete `data_restante`). **Reflete o acordo da aba Negociação:** usa as mesmas chaves da modalidade Campanha do Fôlego, e `ngValores` é compartilhado entre as abas (só em memória), então o que foi enviado ao grupo já aparece preenchido; ao abrir a aba Mensagens com o Fôlego preenchido, o modelo já vem selecionado (`atTrocar`). "Valor total com juros" é opcional e, preenchido, calcula o restante (`saldo`). Obrigatórios: valor de hoje, data e valor do restante, validade e chave PIX. Só a Campanha do Fôlego tem esse reflexo; os outros modelos não mudam.

- Os modelos Pedido de negociação, Acordo realizado, Campanha do Fôlego e Solicitação de negociação saíram da aba Mensagens (eram cópias do que o Atendimento já gera para o grupo). Textos personalizados deles que existam em `negModelos` ficam guardados, sem uso; nada é apagado.
- Se o modelo salvo em `negModeloAtual` não existe mais, a aba abre em "Retorno ao cliente — Renegociação".
- **"Aplicar cliente atual"** também existe na aba Mensagens (`#mf-ng-aplicar`, mesma função `atAplicarCliente` do Atendimento): preenche com o cliente da busca do topo (CAC/proposta) e **continua em Mensagens**. Campo que o modelo usa com outro sentido (rótulo próprio em `rotulos`, ex.: "Valor da parcela" do retorno PIX = parcela do acordo) não é preenchido pela proposta.
- Modelos personalizados salvos em `negModelos` (Configurações > Gerador de negociações).

---

## Aba Baixa manual

Tela própria (`ngCtx === 'baixa'`, container `#mf-at-baixa`), no mesmo padrão de Desbloqueios: ficha em memória (`ngValores`), nada salvo, nenhuma chave nova (`atModelo` passa a aceitar `'baixa'`). Criada em 04/12/2026 no lugar da aba BMP do mesmo dia (a equipe já tem a aba Baixa manual na planilha); quem tinha `atModelo = 'bmp'` abre na Baixa manual.

**Preenchimento automático:** com a aba aberta e a ficha vazia, a busca do topo preenche sozinha quando o CAC termina (mesma regra da Negociação, `bsJuntarCac`). Com dados digitados, nada muda: usar "Aplicar cliente atual" (pergunta antes de substituir).

**Campos (ordem da tela e da planilha, `AT_BAIXA`):**

| Coluna | Chave | Preenchimento |
|---|---|---|
| Proposta | `proposta` | Automático |
| Nome | `nome` | Automático |
| CPF | `cpf` | Automático |
| IMEI | `imei` | Automático |
| Data da Proposta | `data_proposta` | Automático |
| Loja | `filial` | Automático |
| Vendedor | `atendente` | Automático |
| Data do Vencimento | `baixa_vencimento` | Automático: **vencimento da parcela escolhida** em Parcela (tabela de parcelas do CAC). Sem a tabela: vencimento da parcela atual (`vencParcelaAtual`) ou o mais antigo em atraso. Editável |
| Data do Pagamento | `baixa_data_pagamento` | **Manual** (seletor de data) |
| Observação | `baixa_obs` | **Manual** (texto livre) |
| Valor Pago | `baixa_valor_pago` | **Manual** |
| Validação | `baixa_validacao` | **Manual** (texto livre) |
| Parcela | `baixa_parcela` | Automático: **lista das parcelas do contrato** (CAC), aberta na parcela atual (1ª em aberto). Cada opção mostra número, vencimento, situação, saldo e dias de atraso; escolher uma preenche a Data do Vencimento dela. Sem a consulta do CAC, campo de texto |

**Parcela acompanha o CAC (04/12/2026):** a consulta do CAC passa a levar a tabela de parcelas do contrato escolhido no resultado (`resultado.parcelas`: número, vencimento, saldo, dias de atraso e situação; só na sessão, `sessionStorage`, como o resto do resultado), e a busca guarda essa tabela no cliente (`cliente.parcelas`). Ao aplicar o cliente, a Baixa manual copia a tabela (`atBaixaParcelas`, em memória) e a Parcela vira uma lista. Na tela a Parcela fica antes da Data do Vencimento (`AT_BAIXA_TELA`); a planilha continua na ordem dela (`AT_BAIXA`, Parcela na última coluna).

Obrigatórios para copiar e para a mensagem (`AT_BAIXA_OBRIG`): Proposta, Nome, Data do Pagamento e Valor Pago.

**Copiar linha da planilha** (`#mf-at-baixa-copiar`): 1 linha, 13 colunas, na ordem acima, formatos do projeto (`R$ 0,00`, `dd/mm/aaaa`). Cole na coluna Proposta da aba Baixa manual. Campo vazio vai em branco.

**Mensagem p/ grupo** (grupo `at-baixa-msg`, sempre à vista): "Gerar texto" monta o modelo `NG_ALL.baixa` na caixa de texto, que pode ser editada antes de "Copiar texto" (como a aba Mensagens). Modelo editável em Configurações > Gerador de negociações ("Baixa manual — mensagem para o grupo"). Padrão: `*BAIXA MANUAL*`, depois Proposta, Nome, CPF, Parcela, Data do vencimento, Data do pagamento e Valor pago (uma linha cada) e a Observação. Linha com campo vazio sai do texto (`ngMontar`). **Nova baixa** limpa só os campos da aba e o texto.

| Função | Descrição |
|---|---|
| `atBaixaBloco()` | Desenha os campos em `#mf-at-baixa-campos` (ordem `AT_BAIXA_TELA`, rótulos `AT_BAIXA_ROT`); com a tabela do CAC, a Parcela é uma lista e escolher uma preenche o vencimento |
| `atBaixaParcelaTxt(p)` | Texto de cada parcela na lista (número, vencimento, situação, saldo, dias de atraso) |
| `atBaixaAplicarCliente(auto)` | Preenche os dados do cliente, Parcela e Data do vencimento com a busca do topo; `auto` = chamado pela busca com a ficha vazia (não troca de aba) |
| `atDesenhar()` / `atValidar()` / `atLinhas()` (modificadas) | Ramo `baixa`: mostra a tela, valida `AT_BAIXA_OBRIG`, monta a linha de 13 colunas |

## Funções auxiliares

| Função | Descrição |
|---|---|
| `atBloco(sel, campos)` | Renderiza um bloco de campos na interface |
| `atDesenhar()` | Monta toda a interface do Atendimento |
| `atTrocar(ctx)` | Troca entre as cinco telas do Atendimento |
| `atLimparTela(campos)` | "Novo desbloqueio" e "Nova baixa": limpa os campos da tela; os dados do cliente só saem se não houver acordo dele em andamento |
| `atTextosCompletar()` | Gera os textos vazios antes de copiar ou registrar e diz quais continuam em branco |
| `atSomarMeses(iso, n)` | Soma N meses a uma data ISO (respeitando últimos dias do mês) |
| `atPlanoCampos()` | Retorna os campos do plano de parcelas |
| `atValidar()` | Valida campos obrigatórios antes de registrar |
| `atRegistrar(auto)` | Registra no histórico (ver `05-historico.md`); `auto` = chamado ao copiar um Fôlego fechado |
| `atFolegoAuto()` | Verdadeiro na Renegociação com modalidade Fôlego e Resultado "fechou" (registro automático ao copiar) |
| `atDebParcela(valor, venc, pgto)` | Encargos, multa e total de uma parcela em atraso (centavos), regra do ER (`AT_ENCARGOS`) |
| `atDebCalcular(valor, qtd, vencIni, pgto)` | Parcelas mensais em atraso a partir do vencimento mais antigo + totais |
| `atDebTrazer(tudo)` / `atDebLimpar()` | Preenche a calculadora com a ficha (Cobrança) / limpa o cálculo |
| `atDebDesenhar(r)` / `atDebResumo(r)` | Tabela do débito / texto do "Copiar resumo" |
| `ngValor(k)` | Lê o valor atual de um campo do formulário |
| `ngMontar(modelo)` | Monta o texto da mensagem: troca as variáveis do modelo pelos valores e tira as linhas vazias |
| `ngDesenharCampos()` | Renderiza os campos da modalidade ativa |
| `ngCampoEl(c, rot, obrig)` | Cria o elemento HTML de um campo |
| `ngBlocosNova(grade, m)` | Organiza campos em blocos na Nova UI |
| `ngMostrarDependentes()` | Mostra/oculta campos dependentes da modalidade |
| `ngSaldoHook()` | Atualiza o saldo (total − pago) na Campanha do Fôlego (`valor_total_juros`) e no retorno do Fôlego, com o mesmo `valor_pago_parcial`. Pago maior que o total: apaga o restante e marca o erro |
| `ngFaltando()` | Lista campos obrigatórios não preenchidos |
