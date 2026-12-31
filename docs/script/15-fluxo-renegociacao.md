# 15 — Fluxo da renegociação

Documento de referência do **fluxo de trabalho da renegociação**, do pedido do cliente até a formalização com o financeiro. Ele descreve o que a equipe faz em cada etapa, onde isso fica no painel e no código, e o que ainda falta.

- Detalhes de campos, colunas da planilha e plano de parcelas: [`04-atendimento.md`](./04-atendimento.md).
- Registro, status e "Abrir no Atendimento": [`05-historico.md`](./05-historico.md).
- Tarefas pendentes do fluxo: `PRIORIDADES.md`, tarefa **P3.7**.
- Este documento descreve o painel atual, na tela do ER. O painel do RD tem algumas regras diferentes: ver [`16-painel-parcela-ja.md`](./16-painel-parcela-ja.md).

> **Mantenha este documento atualizado.** Todo PR que muda uma etapa, uma mensagem, um campo ou uma regra deste fluxo atualiza este arquivo no mesmo PR, junto com o `04-atendimento.md`.

---

## Princípios

1. **Sempre com revisão.** O painel gera e mostra o texto. A pessoa revisa, pode editar e só então copia. Nada é enviado sozinho.
2. **Mensagens por copiar e colar.** Grupo, cliente e financeiro recebem o texto colado à mão no WhatsApp. O painel não envia mensagens.
3. **Os dados passam de tela em tela sozinhos.** Negociação, Renegociação e Mensagens usam a mesma ficha em memória (`ngValores`). O que foi digitado numa tela aparece na outra, sem redigitar.
4. **A ficha não sobrevive a recarregar a página.** Para continuar outro dia, registre no histórico e use **"Abrir no Atendimento"** na aba Histórico.

---

## Visão geral

```mermaid
flowchart TD
    A[1. Cliente pede a renegociação] --> B[Negociação: Resultado 'Cliente solicitou'<br/>preenche 'O que o cliente solicitou'<br/>Mensagem p/ grupo]
    B --> C[2. Grupo revisa<br/>ajusta 'O que o sistema de renegociação liberou'<br/>nova Mensagem p/ grupo se mudou]
    C --> D[3. Retorno ao cliente<br/>Confirmação p/ cliente]
    D --> E{4. Cliente aceita?}
    E -- não --> F[Recusa<br/>PENDENTE: sem tratamento próprio]
    E -- sim --> G[5. Renegociação: Resultado 'Cliente fechou'<br/>bloco Renegociação + Montar parcelas]
    G --> H[Pagamento p/ cliente<br/>PIX/TED e validade]
    H --> I[Mensagem p/ grupo 'Acordo realizado'<br/>PENDENTE: texto padrão do financeiro]
    I --> J[Copiar linhas da planilha + Registrar no histórico]
    J --> K[Cliente paga tudo: Resultado 'Cliente concluiu'<br/>status 'finalizado']
```

---

## Resultado (card Acordo)

O **Resultado** decide o título da mensagem do grupo, as frases da planilha e o status no histórico. Desde 04/12/2026 são **3 opções**:

| Opção | Valor (`#mf-ng-frase-tipo`) | Título (`{{operacao}}`) | Mensagem do grupo da Renegociação | Status no histórico |
|---|---|---|---|---|
| Cliente solicitou (simulação) | `solicitou` | Acordo solicitado | Condições solicitadas **e** aceitas | `pendente` |
| Cliente fechou (acordo realizado), **padrão** | `fechou` | `*RENEGOCIAÇÃO — ACORDO REALIZADO*` | Modelo `acordo:entrada_realizado`: dados do contrato + o que foi renegociado + condições liberadas em uma linha | `realizado` |
| Cliente concluiu (pagou tudo: acordo finalizado) | `finalizou` | `*RENEGOCIAÇÃO — ACORDO FINALIZADO*` | Mesmo modelo de "fechou" | `finalizado` |

"Negociação não concluída" saiu do card. Registros antigos com status `nao_concluido` continuam no histórico e, reabertos, voltam como "Cliente solicitou".

## Modalidade

O fluxo segue a **Modalidade** escolhida no card Acordo (`NG_MODALIDADES`). Cada modalidade tem suas próprias mensagens em cada etapa:

| Etapa | Renegociação (`entrada`) | Campanha do Fôlego (`folego`) | PIX semanal / Automático (`pix`) |
|---|---|---|---|
| Mensagem p/ grupo | `acordo:entrada` | `acordo:folego` | `acordo:pix` |
| Confirmação p/ cliente | `confirma:entrada` (`NG_CONFIRMACOES`) | `confirma:folego` | **não tem** (o painel avisa) |
| Pagamento p/ cliente | `retornoPix` (`AT_RETORNO_MOD`) | `retornoFolego` | **não tem** (o painel avisa) |
| Registro no histórico | Botão "Registrar" | **Automático** ao copiar a mensagem da etapa do **grupo** ou a linha na Renegociação com "Cliente fechou" (`atFolegoAuto`; Confirmação e Pagamento p/ cliente não registram); no RD, o painel Parcela Já registra do mesmo jeito; concluído no Histórico com "Cliente cumpriu" (passo a passo em [`05-historico.md`](./05-historico.md)) | Botão "Registrar" |

Todos os textos são editáveis em **Configurações > Gerador de negociações**. Texto personalizado salvo em `negModelos` não recebe mudanças do modelo padrão: é preciso restaurar o padrão.

O restante deste documento descreve a **Renegociação** (`entrada`), que é a modalidade padrão.

---

## Etapas da Renegociação

### Etapa 1 — Pedido do cliente

**Onde:** Atendimento > **Negociação**. Resultado **"Cliente solicitou"**, Modalidade **Renegociação**.

1. "Aplicar cliente atual" (ou o preenchimento automático pelo CAC) traz os dados do cliente: valor da parcela, vencimentos do contrato, parcelas em atraso em faixas e "A partir de qual parcela o cliente pediu acordo?" (a **última** parcela vencida, regra do #102 confirmada em 05/12/2026).
2. Conferir e ajustar o grupo **"O que o cliente solicitou"**. Desde 05/12/2026, o "Aplicar cliente" **sugere** os 5 campos com os dados do contrato, só onde estiverem vazios, e tudo continua editável: valor das parcelas e da entrada = valor atual da parcela; data da entrada = hoje; quantidade = parcelas que faltam pagar; data do vencimento = próximo mês, no dia de vencimento do contrato. Altere o que o cliente pediu de diferente:

| Campo | Chave | Observação |
|---|---|---|
| Valor da entrada (se houver) | `valor_entrada` | Vazio = a entrada vale uma parcela |
| Data da entrada (se houver) | `data_entrada` | |
| Quantidade de parcelas sugerida | `quantidade_parcelas` | **Obrigatório.** A entrada conta dentro dessa quantidade |
| Valor das parcelas | `valor_parcela_acordo` | **Obrigatório** |
| Data do vencimento | `proximo_vencimento` | 1º vencimento depois da entrada |

3. **Mensagem p/ grupo** gera o pedido, que é revisado, copiado e colado no grupo:

```
Acordo solicitado

Cliente: NOME
CPF: 00000000000
Proposta: 0000

Condições solicitadas pelo cliente:
Valor da entrada: R$ 300,00
Data da entrada: 26/11/2026
Parcelas: 18
Valor de cada parcela: R$ 170,00
Próximo vencimento: 15/12/2026

Condições aceitas:
Valor da entrada: R$ 500,00
Data da entrada: 26/11/2026
Parcelas: 18
Valor de cada parcela: R$ 185,00
Próximo vencimento: 15/12/2026
```

Linha com campo vazio sai do texto (`ngMontar`). O bloco "Condições solicitadas" usa as variáveis calculadas `pedido_*`, que só têm valor com "Cliente solicitou".

### Etapa 2 — Revisão do grupo

**Onde:** a mesma tela, grupo **"O que o sistema de renegociação liberou"** (`aceita_valor_entrada`, `aceita_data_entrada`, `aceita_quantidade_parcelas`, `aceita_valor_parcela`, `aceita_proximo_vencimento`; mapa `NG_ACEITAS`).

- Cada campo liberado **copia o solicitado** enquanto não for alterado (`ngAceitasHook`). Alterado à mão, fica **amarelo** (`.mf-ng-dif`) e deixa de acompanhar o solicitado.
- Campo liberado vazio vale o solicitado (`ngValor`).
- Ajustar aqui o que o sistema ou o grupo aprovou e gerar a Mensagem p/ grupo de novo, se mudou.
- O texto "Acordo Realizado" da planilha é refeito sozinho com as condições liberadas (`ngAcordoAuto`). O "Pedido do cliente" sai das solicitadas (botão "Gerar textos").

### Etapa 3 — Retorno ao cliente

**Onde:** Negociação, botão **"Confirmação p/ cliente"** (`atMsgGerar('confirmacao')`, modelo `confirma:entrada`).

- Texto com as condições **liberadas**, tratamento (Senhor/Senhora) e pedido de confirmação ao cliente. O modelo ainda está marcado como "texto a validar com a equipe".
- ⚠️ **Pendente (P3.7-A):** com entrada específica, o texto diz "Entrada: R$ 500,00" e "18 parcelas de R$ 185,00", o que dá a entender 19 pagamentos. Sem valor de entrada, a linha da entrada some. O texto precisa seguir a regra de que **a entrada conta dentro das parcelas**.

### Etapa 4 — Cliente aceita ou recusa

**Hoje é manual.** Não existe botão nem status próprio.

- **Aceitou:** trocar o Resultado para **"Cliente fechou"** e ir para a tela **Renegociação**. Os dados vão junto.
- **Recusou:** ⚠️ **pendente (P3.7-C).** Desde que "Negociação não concluída" saiu do card, não há opção para registrar a recusa. Falta decidir se a recusa encerra o atendimento ou volta à etapa 2 com nova proposta.

### Etapa 5 — Formalização

**Onde:** Atendimento > **Renegociação**, Resultado **"Cliente fechou"**.

1. **Bloco Renegociação:** Responsável\*, Formalizou (SIM), Data renegociação, Contrato novo, Observação, Régua, Recebeu boletos, Concluída.
2. **Montar parcelas** (`atSugestao` / `atMontarPlano`): o plano sai das condições **liberadas**. Com valor ou data de entrada, **N parcelas = entrada + N−1**. Exemplo: entrada de R$ 500 e 18 parcelas dão 18 linhas, com a 01/18 de R$ 500 em 26/11/2026 e da 02/18 à 18/18 de R$ 185 a partir de 15/12/2026. Sem valor de entrada, a entrada vale uma parcela.
3. **Pagamento p/ cliente** (`atMsgGerar('pagamento')`, modelo `retornoPix`): quantidade, valor, 1º vencimento depois da entrada, PIX/TED (Configurações > Gerador de negociações), comprovante e validade em dias úteis (padrão 5).
   - ⚠️ **Pendente (P3.7-B):** pede o "pagamento da primeira parcela" mostrando só o valor das parcelas. Com entrada específica, o cliente não vê o valor da entrada.
4. **Mensagem p/ grupo** com "Cliente fechou" (ou "Cliente concluiu"): modelo próprio `acordo:entrada_realizado` (formato de 05/12/2026):

```
*RENEGOCIAÇÃO — ACORDO REALIZADO*

Nome: CLIENTE EXEMPLO
CPF: 00000000000
Valor Parcela: R$ 210,00
Vencimento: 10/08/2026 até 10/06/2027
Parcelas em Atraso: 2 a 12

Cliente renegociou todo o contrato:
Entrada: R$ 210,00 + 23x R$ 199,42
Vencimento: Todo dia 27
```

   | Linha | De onde vem |
   |---|---|
   | Valor Parcela | Valor atual da parcela (CAC, bloco Cobrança) |
   | Vencimento | Vencimentos do contrato, 1ª a última (CAC), com "até" (`vencimento_contrato_ate`) |
   | Parcelas em Atraso | Só as vencidas e não pagas, em faixas (`parcelas_atraso_lista`, CAC). Parcela pulada aparece fora da faixa: `2 a 5, 7 e 9 a 12` |
   | Cliente renegociou … | **O que foi renegociado** (`renegociado_txt`): todo o contrato / a partir da 3° parcela / as 8°, 9° e 10° parcelas |
   | Entrada | Entrada liberada + (N−1) × valor das parcelas liberado (`reneg_condicoes`). Valores com centavos |
   | Vencimento: Todo dia | Dia da Data do vencimento liberada (`reneg_dia`) |

   - ⚠️ **Pendente (P3.7-D):** o **texto padrão enviado ao financeiro** ainda não existe no painel. A equipe precisa fornecer o modelo (dados obrigatórios: contrato novo, plano de parcelas, comprovante da entrada, responsável?).
5. **Copiar linhas da planilha:** 1 linha por parcela, 27 colunas (ver `04-atendimento.md`). A coluna H (Número da Parcela Renegociada) vem de "O que foi renegociado": `Todo Contrato`, `A partir da 3°` ou `8°, 9° e 10° parcelas`.
6. **Registrar no histórico** (`atRegistrar`): status `realizado`.

### Depois: cliente pagou tudo

Resultado **"Cliente concluiu"** dá o título "Acordo finalizado" e o status `finalizado`. Para o Fôlego, a conclusão é feita na aba Histórico com "Cliente cumpriu".

---

## Regras de negócio

| Regra | Onde no código |
|---|---|
| A entrada **conta dentro** da quantidade de parcelas (18 = entrada + 17) | `atSugestao` (ramo `entrada`), `frases` da modalidade `entrada` |
| Sem valor de entrada específico, a entrada vale uma parcela | `entrada_solicitada` / `entrada_liberada` em `ngValor`; `atSugestao` |
| As condições liberadas copiam as solicitadas até serem alteradas | `ngAceitasHook`, `ngAceitaAuto` |
| Campo liberado vazio = solicitado | `ngValor` (`NG_ACEITAS`) |
| O plano, o "Acordo Realizado" e as mensagens ao cliente usam as **liberadas** | `atSugestao`, `frases().acordo`, `confirma:entrada`, `retornoPix` |
| O "Pedido do cliente" usa as **solicitadas** e começa sempre com "Cliente solicitou"; o "Acordo Realizado" diz "Prosseguimos com o acordo solicitado" quando o liberado é igual ao solicitado | `frases()` da modalidade `entrada` |
| "Cliente fechou" e "Cliente concluiu" usam o modelo `acordo:entrada_realizado`; "Cliente solicitou" usa `acordo:entrada` | `ngChaveTexto` |
| "A partir de qual parcela o cliente pediu acordo?" vem da CAC como a **última parcela vencida** (#102, confirmada em 05/12/2026: atraso 2 a 12 → 12; editável) e vai para a coluna P de Negociações; "O que foi renegociado" vai para a frase da mensagem, a coluna V de Negociações e a coluna H de Renegociações | `parcela_inicial`, `abrangencia_tipo` |
| O bloco "Condições solicitadas" só entra na mensagem com "Cliente solicitou" | variáveis `pedido_*` em `ngValor` |
| Título da mensagem = Resultado | `operacao` em `ngValor` |
| Obrigatórios da Renegociação: nome, quantidade e valor das parcelas | `NG_MODALIDADES.entrada.obrig` |

## Mapa do código

| Parte | Símbolo |
|---|---|
| Campos e rótulos | `NG_CAMPOS`, `NG_ACEITAS`, `NG_MODALIDADES.entrada` (`campos`, `rotulos`, `obrig`, `texto`, `frases`) |
| Mensagem do grupo fechada/concluída | `NG_ALL['acordo:entrada_realizado']`, `ngChaveTexto`; variáveis `vencimento_contrato_ate`, `renegociado_txt`, `reneg_condicoes`, `reneg_dia` em `ngValor` |
| Parcelas em atraso em faixas | `atFaixasParcelas` (chamada em `atAplicarCliente`) |
| Confirmação ao cliente | `NG_CONFIRMACOES.entrada` |
| Pagamento ao cliente | `NG_MODELOS.retornoPix`, `AT_RETORNO_MOD` |
| Geração das mensagens do Atendimento | `atMsgGerar(etapa)`; botões `#mf-at-mensagem`, `#mf-at-confirmacao` (só Negociação), `#mf-at-pagamento` (só Renegociação) |
| Montagem do texto | `ngMontar`, `ngTextoModelo` |
| Textos da planilha | `ngFrases`, `ngGerarTextos`, `ngAcordoAuto` |
| Plano de parcelas | `atSugestao`, `atPlanoCampos`, `atMontarPlano` |
| Planilha | `atLinhas` |
| Histórico | `atRegistrar`, `hsAbrirNoAtendimento` |

---

## Pendências do fluxo (P3.7 em `PRIORIDADES.md`)

| Id | Etapa | O que falta | Tipo |
|---|---|---|---|
| P3.7-A | 3 | Confirmação ao cliente seguindo "a entrada conta dentro das parcelas" | Rotineira (texto ao cliente: aprovar antes) |
| P3.7-B | 5 | Pagamento ao cliente informando o valor da entrada | Rotineira (texto ao cliente: aprovar antes) |
| P3.7-C | 4 | Registrar aceite ou recusa do cliente | Decisão da equipe |
| P3.7-D | 5 | Texto padrão para o financeiro | Depende do modelo da equipe |
| P3.7-E | todas | Continuar a renegociação depois de recarregar a página (etapa guardada no registro) | **Crítica**: muda o armazenamento (`mfAcordos`), precisa de autorização |
| P3.7-F | 5 | Lembrete automático do prazo de validade do acordo | Rotineira, ligada aos Lembretes |

## Como alterar este fluxo

1. **Ler** este documento, o `04-atendimento.md` e o `instructions.md`.
2. **Mudar um texto:** o texto padrão fica na constante indicada no mapa acima. Avisar a equipe para restaurar o padrão se tiver texto personalizado.
3. **Mudar um campo:** ajustar `NG_CAMPOS`/`NG_ACEITAS` e os `campos`/`rotulos` da modalidade. Conferir se a chave é usada em outro modelo, porque `ngValores` é compartilhado (ex.: `valor_pago_parcial` e `data_restante` são da Campanha do Fôlego e também do Retorno ao cliente — Campanha do Fôlego, aba Mensagens).
4. **Testar no mínimo:**
   - `node --check paymobifin-assistente.user.js`;
   - mensagem do grupo com os 3 Resultados;
   - com e sem entrada específica: plano com 18 linhas para 18 parcelas, e Confirmação e Pagamento coerentes;
   - mensagens do Fôlego e do PIX sem mudança;
   - teste no ER antes da release.
5. **Atualizar** este documento, o `04-atendimento.md` e o status da P3.7 no mesmo PR.

## Histórico das decisões

| Data | Decisão |
|---|---|
| 26/11/2026 | Fluxo definido: pedido → grupo revisa → retorno ao cliente → aceite/recusa → formalização com texto ao financeiro. Mensagens continuam por copiar e colar; os dados passam de tela em tela; sempre com revisão |
| 26/11/2026 | Mensagem do grupo com condições solicitadas e aceitas (#185) |
| 26/11/2026 | Solicitado e liberado com os mesmos 5 campos; sem entrada específica, a entrada vale uma parcela (#190) |
| 04/12/2026 | Fluxo de mensagens grupo → confirmação → pagamento publicado na v13.52.0 (#208) |
| 04/12/2026 | Resultado com 3 opções; mensagem fechada/concluída só com as aceitas; a entrada conta dentro das parcelas (#211) |
| 05/12/2026 | Condições solicitadas sugeridas com os dados do contrato no "Aplicar cliente" (preenchimento de confiança média, sempre revisável) |
| 05/12/2026 | Confirmada a regra do #102: "A partir de qual parcela o cliente pediu acordo?" = última parcela vencida |
| 05/12/2026 | Mensagem do grupo de renegociação fechada/concluída no formato da equipe (dados do contrato + o que foi renegociado + condições em uma linha), títulos dos campos mais claros, coluna H de Renegociações pelo que foi renegociado, "Pedido do cliente" sempre "solicitou" |
