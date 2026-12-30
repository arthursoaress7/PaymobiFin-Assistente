# PRD: painel de negociação no RD

26 de dez. de 2026 · @Roberto

O atendente consulta o cliente e registra o acordo sem sair da conversa no RD. A primeira entrega é só de consulta e não grava nada.

## Problema e objetivo

A equipe conversa com o cliente no RD, mas precisa trocar de tela para consultar o ER, anotar o acordo e colar as linhas no planilhão. Cada troca toma tempo e abre espaço para erro de digitação.

**Objetivo:** concentrar consulta, acordo e registro em um painel sobre a tela do RD.

| Medida | Hoje | Meta |
| --- | --- | --- |
| Trocas de tela por atendimento | A medir antes do piloto | Zero para consultar o cliente (entrega 1) |
| Dados do cliente digitados à mão | A medir antes do piloto | Só CPF, proposta ou nome, para buscar |
| Linhas da planilha corrigidas depois | A medir antes do piloto | Redução a definir após a medição |

## Escopo

| Entrega | O que inclui | Grava dados? |
| --- | --- | --- |
| 1. Consulta | Painel móvel, busca do cliente e ficha com parcelas e atraso | Não grava na planilha |
| 2. Acordo | Negociação, renegociação e Fôlego, com botão “Copiar linhas” | Só o Fôlego fechado, no histórico do script. As linhas, a pessoa cola |
| 3. Gravação | Botão “Gravar”, Lista do SharePoint e fluxo do Power Automate | Sim |

Cada entrega só começa depois que a anterior for aprovada em uso real. **Exceção (26/12/2026):** a entrega 2 foi adiantada a pedido do responsável. As duas estão em produção desde a v13.56.0, testadas só em página simulada. Falta o teste no RD e no ER reais.

**Fora do escopo por enquanto:**

- Consulta à régua, onde ficam os contratos renegociados. Será uma entrega futura.
- Envio automático de mensagens ao cliente.
- Busca do cliente pelo telefone. O telefone só preenche o “Número Contato”.
- Mudanças na análise e no encerramento com IA que já funcionam no RD, e a troca do nome PaymobiFin para Parcela Já no restante do script. O painel novo já nasce como Parcela Já.

## Termos

| Termo | Significado |
| --- | --- |
| ER | O sistema. Só fornece dados do contrato original |
| Painel atual | O do nosso script na tela do ER |
| Painel do RD | Este, o da Parcela Já sobre o RD |

Entrada, acordo e parcelas novas nunca vêm do ER nem vão para ele.

## Tela

O painel fica sobre o RD, pode ser arrastado e mostra a origem dos dados. O desenho define a posição das informações; cores e estilo seguem o design system da Parcela Já.

*Diagram: A ficha do cliente fica ao lado da conversa, em um painel móvel (rascunho da entrega 1 · dados fictícios)*

Conversa no RD · Quero negociar meu contrato. · Pode confirmar seu CPF? · É 000.000.000-00. · Digite uma mensagem\
Parcela Já · arraste aqui · minimizar\
CPF · 000.000.000-00 · Buscar · CPF sugerido pela conversa: confira\
Dados do contrato original (ER). Se o contrato já foi renegociado, estes valores não valem: consulte a régua.\
Cliente Exemplo · Proposta 00000 · Efetivada · Contato: (00) 00000-0000 · Filial: Loja Exemplo · Vendedor: Vendedor Exemplo\
Parcelas · Ver parcelas · Valor da parcela · R\$ 000,00 · Parcelas em atraso · 00 · Dias de atraso · 00 · Vencimento mais antigo · 00/00/0000\
Fonte: ER, contrato original · Consultado às 00:00

## Requisitos da entrega 1: consulta

### Busca

| Código | Requisito |
| --- | --- |
| B1 | Buscar por CPF, proposta ou nome. Nunca buscar pelo telefone |
| B2 | Sugerir CPF ou proposta encontrados na conversa, sem consultar sozinho |
| B3 | Consultar só depois do clique em “Buscar” |
| B4 | Na busca por nome, sempre mostrar a lista para escolha, mesmo com um resultado |
| B5 | Com mais de uma proposta, destacar a efetivada mais recente e deixar o atendente escolher |
| B6 | Preencher “Número Contato” com o telefone da conversa e permitir correção |

### Ficha do cliente

| Código | Requisito |
| --- | --- |
| F1 | Mostrar nome, CPF, proposta, situação, data, IMEI, filial e vendedor |
| F2 | Carregar as parcelas só com o clique em “Ver parcelas” |
| F3 | Mostrar valor da parcela, parcelas em atraso, dias de atraso e vencimento mais antigo |
| F4 | Mostrar a fonte e a hora da consulta: “ER, contrato original” |
| F5 | Deixar em branco o dado que não vier do ER, com aviso. Nunca estimar |
| F6 | Permitir copiar cada campo |
| F7 | Com mais de um contrato no CAC, mostrar qual está na tela e deixar escolher. Não trocar de contrato sem avisar |
| F8 | Descartar a resposta do ER que chegar depois da troca de conversa ou de uma nova busca |
| F9 | Abaixo do resumo, listar cada parcela com número, vencimento, valor original, data de pagamento e valor pago |

### Contratos renegociados

| Código | Requisito |
| --- | --- |
| R2 | Em toda ficha, mostrar um aviso único: “Dados do contrato original (ER). Se o contrato já foi renegociado, estes valores não valem: consulte a régua.” O painel não detecta renegociação e nunca indica que o contrato foi ou não foi renegociado |

R1 e R3 dependem de detecção e estão em “Futuro: contratos renegociados”.

### Painel

| Código | Requisito |
| --- | --- |
| P1 | Arrastar pela barra do título ou, minimizado, pelo próprio botão, sem sair da tela |
| P2 | Minimizar e reabrir na última posição |
| P3 | Limpar a ficha ao trocar de conversa |
| P4 | Não cobrir de forma fixa o campo de mensagem do RD |
| P5 | Usar o visual da Parcela Já (DESIGN.md), separado das regras e das consultas e sem afetar a página do RD |
| P6 | Redimensionar puxando as bordas esquerda, direita e inferior e os cantos de baixo, ou pelo teclado, sem sair da tela. Lembrar o último tamanho; duplo clique na alça volta ao padrão |

### Mensagens de erro

| Situação | O que o painel mostra |
| --- | --- |
| ER nunca aberto no navegador | “Abra o ER uma vez neste navegador” |
| Sessão vencida | “Sessão do ER expirada: entre no ER e busque de novo” |
| Conta sem acesso | “Esta conta não consulta a Mesa de Crédito” |
| Nenhum resultado | “Nenhuma proposta encontrada. Confira o dado com o cliente” |
| ER sem resposta | “O ER não respondeu”, com botão para tentar de novo |

## Requisitos das entregas 2 e 3

### Entrega 2: acordo no RD

- **Fluxo normal:** cliente sugere valor da parcela e dia → linha da `Negociação` → simulação → confirmação ao cliente → mensagem com o PIX, quando ele concorda e pede para pagar → pagamento → linhas da `Renegociação`.
- **Liberado:** é o que vale para mensagens, parcelas e planilha. O pedido do cliente é só referência.
- **Negociação:** registra o pedido do cliente e gera uma linha com as 30 colunas da aba `Negociação`.
- **Renegociação:** só depois do pagamento da entrada. Gera uma linha por parcela, com as 27 colunas da aba `Renegociação`.
- **Entrada:** é a primeira linha, com a situação `Efetivado (Entrada)`. As demais saem como `Em Aberto`.
- **Parcelas:** valores iguais na renegociação, menos a entrada, que por exceção pode ser diferente. Vencimentos conforme “Datas” (V1 a V7).
- **Campanha do Fôlego:** normalmente duas linhas, o pagamento parcial e o restante. A pessoa pode ajustar.
- **Modalidades:** só Renegociação e Campanha do Fôlego. A empresa não faz mais PIX semanal nem PIX Automático. A chave PIX e os dados de pagamento continuam nas mensagens.
- **Etapas:** Pedido, Simulador, Liberado, Mensagens, Parcelas e Planilha. No Fôlego, Simulador e Liberado não se aplicam. Voltar uma etapa não apaga nada. Na Renegociação, nenhuma etapa trava. O Pedido tem um atalho para a linha da Negociação.
- **Conferência:** mostrar todas as linhas antes de copiar.
- **Troca de conversa ou de cliente (29/12/2026):** o painel guarda um acordo por conversa, só em memória, copiado ou não. Voltou à conversa, retoma sozinho. Para começar outro na mesma conversa ou descartar um não copiado, perguntar antes. É uma exceção ao P3. Conta como copiado depois de copiar as linhas da planilha; qualquer alteração posterior volta a contar.
- **Histórico (29/12/2026):** copiar um Fôlego fechado (mensagem do grupo ou linhas da Renegociação) registra no histórico, como no painel atual. Nunca o CPF. Se a proposta já estiver lá, perguntar: atualizar, criar outro ou não registrar. A cópia não depende do registro.
- **Acordo alterado depois de montar as parcelas:** avisar que as linhas são as antigas, com “Copiar assim mesmo”.
- **Regras únicas (meta):** o painel do RD e o painel atual devem usar o mesmo cálculo, para não gerar valores diferentes. **Hoje as regras do acordo estão duplicadas, por enquanto:** o painel do RD usa `rnAcordo`, e o atual, as dele. Um teste compara as colunas e as linhas dos dois. Situação e diferenças decididas: seção 7 do plano.

#### Pedido

Regras da Renegociação consolidadas em 26/12/2026. **CPF obrigatório e FPD calculado valem também para o Fôlego.**

| Código | Regra |
| --- | --- |
| A1 | “Operação” começa em “Cliente solicitou”. O bloco do cliente chama “Dados do cliente”. Chaves internas e colunas da planilha não mudam |
| A2 | Obrigatórios: nome, proposta, CPF, data do acordo, data escolhida e valor das parcelas. Quantidade é opcional. Entrada diferente da parcela é exceção: campo opcional, recolhido e vazio, nunca preenchido com o valor oferecido. Fora as datas (A3), o que o cliente solicitou começa vazio. Quem preenche é a pessoa, à mão ou por “Preencher pela conversa” (I1) |
| A3 | Data do acordo, data escolhida e, no Fôlego, data do pagamento parcial abrem com hoje, com o texto “Vem com hoje: confira”. A pessoa mantém ou altera. A data do acordo não vai para a planilha |
| A4 | Data da proposta, Filial e Atendente (vendedor da proposta): só leitura quando vêm do ER. Se faltarem, editáveis, com aviso |
| A5 | FPD calculado e só leitura: SIM = 1ª parcela vencida e nenhum pagamento em nenhuma parcela, nem parcial. Sem a lista de parcelas ou, sem nenhum pagamento, sem a 1ª parcela ou o vencimento dela: em branco e editável. **Difere do painel atual**, que olha só o saldo da 1ª |
| A6 | “A partir da parcela” é só informação da planilha. Nunca muda o cálculo. Validar que a parcela existe no contrato |
| A7 | Sem quantidade, o texto do pedido sai assim: “Cliente solicitou parcelas de R$ 200,00, sendo a 1ª (entrada) de R$ 500,00 em 15/01/2027 e as demais a partir de 15/02/2027” |

#### Preencher pela conversa

A IA (Gemini) lê o atendimento e aponta onde está escrito o que foi negociado. O painel confere e preenche. Aprovado em 29/12/2026 (D10 do plano). Vale para a Renegociação e para o Fôlego.

| Código | Regra |
| --- | --- |
| I1 | Só no clique em “Preencher pela conversa”, no Pedido, e só com a conversa do acordo aberta. Nada é enviado sozinho |
| I2 | Usar a **mesma chave** do Gemini do painel “Encerrar com IA”, pela mesma função. Sem chave, dizer onde salvar, com o botão que abre “Configuração do Gemini” |
| I3 | Antes de enviar, esconder nome, CPF, telefone e e-mail do cliente, e também outros CPFs e telefones, CNPJ, RG, CEP, nascimento, boleto, link, IMEI e números de proposta e contrato. O nome do contato, do vendedor e de quem atende também sai. Nome, CPF e telefone do acordo continuam vindo do ER e da tela, sem passar pela IA |
| I4 | Ler do começo ao fim, inclusive as mensagens que o RD só carrega ao rolar, e devolver a rolagem ao lugar. Dizer quantas leu, de que dias, e quantas ficaram de fora por não terem texto |
| I5 | Um valor só entra se estiver escrito na mensagem e se quem falou podia dizer aquilo: o pedido é do cliente, e o liberado, da equipe. Na dúvida, o campo fica em branco. Vale a versão mais recente |
| I6 | O Liberado recebe só a resposta da equipe. Se o cliente pediu outra condição depois dela, fica em branco, com aviso. Valor diferente da conta do painel: avisar, com “Usar a conta” |
| I7 | Cada campo mostra a frase de onde saiu, quem disse e quando. O que o painel calculou (2ª parcela, restante do Fôlego) aparece como calculado |
| I8 | Nunca trocar o que a pessoa digitou: a sugestão aparece embaixo do campo. A modalidade só muda sozinha se a pessoa ainda não trabalhou no acordo |
| I9 | “Desfazer” volta o acordo ao que era, sem mexer no que a pessoa mudou depois. “Ler de novo” tira antes o que a leitura anterior pôs |
| I10 | Cliente que aceitou ou disse que pagou: só avisar, com o botão “Mudar para ‘Cliente fechou’”. Mais de um CPF na conversa ou negociação antiga: avisar |

A IA não lê áudio, foto nem arquivo. Outros dados pessoais escritos no meio do texto, como endereço ou nome de parente, seguem para o Gemini.

#### Tipos de acordo

| O que foi renegociado | Cálculo |
| --- | --- |
| Contrato inteiro | Automático. Substitui o contrato original |
| A partir de uma parcela | Automático, com a mesma conta do contrato inteiro |
| Somente parcelas em atraso | Manual. Avisar que o contrato original continua: o cliente pagará os dois |

**Parcela com pagamento parcial** (Contrato inteiro e A partir de uma parcela):

| Código | Regra |
| --- | --- |
| G1 | Perguntar no simulador: “A parcela 4 tem pagamento parcial: R$ 100,00 de R$ 281,05. Deseja descartar o valor pago ou considerar a parcela paga?” |
| G2 | “Descartar o valor pago”: conta como não paga, com valor cheio. “Considerar a parcela paga”: sai do saldo e conta como paga |
| G3 | Cada opção mostra o saldo e a prestação que resultam dela. Nenhuma vem marcada. Sem escolher, não calcular. A escolha pode ser trocada, com recálculo na hora |
| G4 | Mais de uma parcela parcial: uma escolha para cada. As ainda sem escolha entram nas prévias com o valor cheio |
| G5 | A frase da conta diz a escolha: “4ª parcela: R$ 100,00 descartados” ou “4ª parcela: considerada paga” |
| G6 | “Qtd Parc Pagas” do Excel acompanha a escolha. Trocar a escolha refaz a conferência |
| G7 | Só afeta o cálculo. Não muda os dados do ER, o FPD nem as parcelas em atraso da planilha |

| 281,05; contrato de 10; 3 pagas; R$ 100,00 na 4ª; 12x | Parcelas | Saldo | Prestação | Pagas no Excel |
| --- | --- | --- | --- | --- |
| Descartar | 7 | 1.967,35 | 200,01 | 3 |
| Considerar paga | 6 | 1.686,30 | 171,44 | 4 |
| 4ª e 5ª parciais, uma de cada | 6 | 1.686,30 | 171,44 | 4 |

No cálculo manual não há simulador nem conferência com o Excel: a pessoa preenche o Liberado.

**Uma parcela só não é renegociação: é Campanha do Fôlego.** A Renegociação aceita de 2 a 240 parcelas, em qualquer tipo. Com 1, avisar e oferecer “Mudar para o Fôlego”, que mantém os dados do cliente.

#### Datas

Só na Renegociação, inclusive nos casos manuais. Prazo em dias corridos, com o dia do acordo como dia 1.

| Código | Regra |
| --- | --- |
| V1 | Até o limite: a data escolhida é a da **entrada**, e a 2ª parcela vence um mês depois |
| V2 | Depois do limite: a **entrada** fica na data do acordo, e a data escolhida é a da **2ª parcela** |
| V3 | Uma parcela por mês, no dia da data escolhida. Mês sem esse dia usa o último e volta ao dia original no seguinte |
| V4 | Exceção: a entrada na data do acordo pode cair no mesmo mês da 2ª, para a próxima parcela não ficar distante |
| V5 | Mês repetido da 2ª em diante, mês vazio ou data anterior à do acordo: avisar, com “Copiar assim mesmo”. Data em falta bloqueia, por ser obrigatória |
| V6 | Limite de 1 a 60 dias, padrão 20, em Configurações, com “Voltar ao padrão”. Guardar o limite depende da D8 do plano |
| V7 | Mostrar o caso aplicado, só no painel: “A data escolhida está dentro do limite de 20 dias: ela é a da entrada.” ou “A data escolhida é o 21º dia do prazo e o limite é 20. Por isso, a entrada fica na data do acordo.” |
| V8 | O limite é interno: nunca aparece em mensagens |

| Limite | Acordo | Escolhida | Entrada | 2ª | 3ª |
| --- | --- | --- | --- | --- | --- |
| 20 | 01/01/2027 | 15/01/2027 | 15/01/2027 | 15/02/2027 | 15/03/2027 |
| 20 | 01/01/2027 | 20/01/2027 | 20/01/2027 | 20/02/2027 | 20/03/2027 |
| 20 | 01/01/2027 | 21/01/2027 | 01/01/2027 | 21/01/2027 | 21/02/2027 |
| 20 | 25/01/2027 | 14/02/2027 | 25/01/2027 | 14/02/2027 | 14/03/2027 |
| 20 | 20/01/2027 | 31/01/2027 | 31/01/2027 | 28/02/2027 | 31/03/2027 |
| 20 | 15/01/2027 | 03/02/2027 | 03/02/2027 | 03/03/2027 | 03/04/2027 |
| 25 | 01/01/2027 | 21/01/2027 | 21/01/2027 | 21/02/2027 | 21/03/2027 |
| 20 | 01/01/2027 | 15/03/2027 | Avisa: fevereiro vazio | – | – |

#### Simulador do novo contrato

Só na Renegociação, antes do Liberado.

```
saldo     = prestação atual × (total de parcelas − parcelas pagas)
prestação = saldo × i ÷ (1 − (1 + i)^−q)
total     = entrada + (q − 1) × prestação arredondada
```

Parcelas não pagas com valores diferentes: `saldo` = soma delas.

`q` é a quantidade de parcelas, com a entrada. Na tela, escrever sempre “parcelas”, nunca a letra.

| Código | Regra |
| --- | --- |
| S1 | A taxa `i` é fixa em 0,032 (3,2% ao mês) e não é editável |
| S2 | De 2 a 240 parcelas. Arredondar aos centavos só no fim |
| S3 | O saldo soma todas as parcelas não pagas, cada uma com o próprio valor, e não inclui juros de atraso. Se a quantidade não bater com a lista do ER e os valores forem diferentes, pedir a prestação: não estimar |
| S4 | A entrada é a 1ª parcela e não abate o saldo. Vazia, vale uma parcela. Menor que a prestação: aceitar, com aviso |
| S5 | Mostrar a menor quantidade cuja prestação caiba no valor pedido, uma a menos e uma a mais, para escolher com um clique. Continuam visíveis depois da escolha. Mudou a quantidade, recalcular na hora. Se o valor não cobrir os juros do mês ou passar de 240 parcelas: “Não há prazo possível” |
| S6 | Ordem da tela (29/12/2026): conta em uma frase, com “Corrigir”; quantidade e opções; resultado em destaque; datas; entrada diferente, recolhida; “Conferir no Excel (opcional)”, fechado até haver resultado |
| S7 | Taxa, vencimentos e o aviso “sem juros de atraso” ficam em “Ver detalhes” |
| S8 | Conferência: mostrar os dados na ordem do Excel, com botão de copiar. O “1º vencimento novo” é a data da entrada. “Qtd Parc Pagas” são as pagas por inteiro mais as parciais consideradas pagas (G6). Valor da compra é opcional. Parcelas com valores diferentes: a prestação é a média delas, com as casas que o Excel precisa para dar o mesmo saldo |
| S9 | **Conferir é opcional** (a calculadora ainda está em teste). Valor não conferido ou diferente: aviso “Valor não conferido no Excel”, em uma linha e uma vez por etapa, sem bloquear. Mudou qualquer dado, vale conferir de novo |
| S10 | A conferência é só da prestação, porque o Excel não tem campo de entrada. Avisar na tela |
| S11 | No rodapé, “Usar no Liberado” preenche e avança sempre que houver resultado. Só preenche a entrada se ela for diferente da parcela |

| Prestação atual | Total | Pagas | Parcelas novas | Entrada | Saldo | Nova prestação | Total do plano |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 281,05 | 10 | 3 | 12 | – | 1.967,35 | 200,01 | 2.400,12 |
| 281,05 | 10 | 5 | 12 | – | 1.405,25 | 142,87 | 1.714,44 |
| 281,05 | 12 | 0 | 24 | 500,00 | 3.372,60 | 203,46 | 5.179,58 |
| 200,00 | 12 | 3 | 12 | – | 1.800,00 | 183,00 | 2.196,00 |
| 250,00 | 18 | 5 | 18 | – | 3.250,00 | 240,32 | 4.325,76 |
| 199,90 | 24 | 7 | 36 | – | 3.398,30 | 160,33 | 5.771,88 |

Opções com saldo de 3.372,60: valor pedido de 200,00 dá 25x de 198,02 (vizinhas: 24x de 203,46 e 26x de 193,03); 250,00 dá 18x de 249,38 (17x de 260,30 e 19x de 239,64); 107,92 não tem prazo possível.

#### Liberado

| Código | Regra |
| --- | --- |
| L1 | Quantidade e valor começam vazios. Entram por “Usar no Liberado”, à mão ou pela resposta da equipe na conversa (I6), nunca pelo pedido. As datas seguem V1 e V2, até a equipe ou a pessoa dizer outras |
| L2 | Todos os valores são editáveis. Mostrar “Solicitado: R$ 200,00” como referência, sem destaque de alerta |
| L3 | Mudou a quantidade: recalcular a parcela. Se o valor foi digitado à mão, não recalcular: avisar “Valor digitado à mão: não foi recalculado”, com o botão “Recalcular” |
| L4 | “Acordo Realizado” e “Condições aceitas” só aparecem com o Liberado completo |

#### Pagamento e validade (Renegociação)

| Código | Regra |
| --- | --- |
| E1 | “Valor Pago” da 1ª linha é o valor realmente pago. Diferente do liberado: só avisar, sem recalcular |
| E2 | “PIX enviado em”: preenchido com hoje ao copiar a mensagem de pagamento, editável. Copiar de novo não muda a data |
| E3 | “Válido até”: 5 dias úteis (campo editável), com o dia do envio como 1º. Contar de segunda a sexta e avisar que feriados não são considerados. Envio no fim de semana conta a partir de segunda |
| E4 | A validade e o limite de dias da entrada são regras separadas. Entrada depois da validade: só avisar “Envie o PIX mais perto dessa data” |
| E5 | Passou da validade sem pagamento, ou pago depois dela: aviso “Acordo vencido”, com “Simular novamente”. Não bloquear |
| E6 | “Simular novamente”: mantém cliente, contrato, pedido e entrada paga. A data do acordo passa a ser hoje. Limpa Liberado, conferência, parcelas, textos editados e “PIX enviado em” |
| E7 | Se já havia entrada paga: “Entrada de R$ X paga em DD/MM: confira se vale para a nova simulação” |
| E8 | “Data renegociação”, na planilha: a data da entrada paga, até a pessoa alterar |
| E9 | Entrada paga com a operação em “Cliente solicitou”: avisar em Parcelas e na mensagem do grupo, com “Mudar para ‘Cliente fechou’”. Não bloquear |

| PIX enviado em | Válido até |
| --- | --- |
| 04/01/2027 (segunda) | 08/01/2027 |
| 08/01/2027 (sexta) | 14/01/2027 |
| 09/01/2027 (sábado) | 15/01/2027 |

#### Mensagens ao cliente (Renegociação)

Só estas linhas mudam em relação ao painel atual. O Fôlego e as mensagens do grupo não mudam. Em toda confirmação, a pessoa escolhe “Senhor” ou “Senhora”: nenhum vem marcado.

Confirmação:

```
* 1ª parcela (entrada): R$ 203,46, em 01/01/2027.
* Demais parcelas: 23 de R$ 203,46.
* Próximo vencimento: 21/01/2027.
```

Pagamento, antes de “Data do primeiro vencimento após a entrada”:

```
Quantidade de parcelas: 24, incluindo a entrada
Valor da entrada: R$ 203,46
Valor das demais parcelas: R$ 203,46
```

#### O que bloqueia a cópia (Renegociação)

| O que copiar | O que é preciso |
| --- | --- |
| Mensagem do pedido e linha da Negociação | Campos obrigatórios do pedido |
| Confirmação e pagamento | Também o Liberado completo. Na confirmação, o tratamento |
| Mensagem de acordo realizado | Também a entrada paga, com data e valor |
| Linhas da Renegociação | Também a entrada paga, o responsável e as parcelas montadas |

- Todo o resto só avisa. Mês repetido, mês vazio, data anterior ao acordo e acordo alterado mostram “Copiar assim mesmo”.
- Linha da Negociação com “fechou” ou “concluiu” e Liberado incompleto: avisar que “Acordo Realizado” vai em branco.
- Campo obrigatório vazio **bloqueia** a cópia da planilha. No painel atual, só pede confirmação.
- Texto da planilha apagado pela pessoa vai em branco, com aviso. Se os dois principais estiverem em branco, pedir “Copiar assim mesmo”.

O arquivo do Excel não entra no repositório: contém dados de cliente.

### Entrega 3: gravação automática

1. A pessoa confere e clica em “Gravar”.
2. O script grava na Lista do SharePoint, com o login da própria pessoa.
3. Um fluxo padrão do Power Automate leva o registro para o planilhão.
4. O painel confirma a gravação na Lista. Se falhar, mantém os dados e permite tentar de novo.

Haverá duas Listas: **Negociações** (um item por caso) e **Parcelas** (um item por parcela). Cada registro leva um código único, em uma coluna nova no fim das duas abas, para evitar duplicidade. Baixa, situação e quebra de acordo continuam manuais.

Sem conectores premium, o fluxo usa apenas o gatilho da Lista e a ação padrão do Excel. O piloto usa uma cópia da planilha.

## Dados e regras técnicas

Fontes usadas pelo painel do RD, conferidas no código em 26/12/2026. Testadas só em página simulada, sem o RD nem o ER reais.

| Dado | Fonte | Situação no RD |
| --- | --- | --- |
| Telefone e texto da conversa | Tela do RD | Implementado |
| Proposta, situação, data e filial | Lista da Mesa de Crédito (ER) | Implementado |
| Nome e CPF | Cadastro da proposta (ER). Sem o nome no cadastro, vale o da Mesa | Implementado |
| Vendedor e IMEI | Detalhe da proposta (ER) | Implementado |
| Parcelas, valor e atraso | CAC (ER), pelo CPF do cadastro | Implementado |
| Chave PIX, conta e responsável pela negociação | Configurações do script neste navegador, só leitura | Implementado |
| Entrada, acordo e parcelas novas | A pessoa, no painel, à mão ou pela conversa (I1) | Implementado |
| Contrato renegociado | Régua ou aba `Renegociação` do planilhão | Sem detecção |

> ⚠️ **Ver parcelas deixa um registro no ER.** Pela documentação do script, cada consulta ao CAC abre um protocolo de atendimento, que o painel não encerra. Por isso ela depende de um clique próprio (F2).

**Regras de construção:**

- Manter as partes separadas: leitura da tela (RD), consulta de dados (ER), IA e visual. Na troca para a VSOmnia, muda a leitura da tela. Na chegada da régua, muda a consulta.
- Manter os dados do cliente só em memória. CPF, telefone e valores não vão para logs nem para o armazenamento. **Exceções (29/12/2026):** o Fôlego fechado vai para o histórico (`mfAcordos`), sem CPF, e o texto da conversa vai para o Gemini no clique em “Preencher pela conversa”, sem os dados da I3.
- Fora isso, guardar apenas a posição e o tamanho do painel e se ele está minimizado.
- Fazer somente consultas ao ER. Encerrar protocolo ou alterar dados fica fora.
- Não mudar o `@connect` na entrega 1: o ER já está autorizado.

## Riscos

| Risco | Impacto | Como reduzir |
| --- | --- | --- |
| Negociar com valores do contrato original | Acordo errado com o cliente | Aviso em toda ficha (R2); detecção futura (R1 e R3) |
| Registrar no cliente errado | Dados trocados na planilha | Limpar a ficha ao trocar de conversa e exigir conferência |
| A IA entender errado a conversa | Condição errada no acordo | Só entra o que está escrito, com a frase ao lado de cada campo; a pessoa confere antes de copiar |
| Chave do Gemini do plano grátis em algum computador | O Google pode usar o texto das conversas | Conferir se o final da chave, em Configurações, é o da chave paga |
| Protocolos abertos no ER | Acúmulo de registros | Consultar parcelas só por clique e reaproveitar o resultado enquanto a ficha estiver aberta |
| RD mudar a tela ou ser trocado pela VSOmnia | Painel não abre ou não lê a conversa | Leitura isolada e campos digitáveis |
| Repositório privado interromper atualizações | Equipe parada em versão antiga | Testar novo endereço de atualização antes de fechar |
| Dados pessoais na Lista do SharePoint | Exposição de CPF e telefone | Acesso restrito à equipe |

## Critérios de aceite

### Entrega 1

- [ ] A busca por CPF, proposta e nome encontra o cliente certo em 10 casos reais.
- [ ] Os campos da ficha são iguais aos do ER nesses 10 casos.
- [ ] Um cliente com duas propostas exige escolha.
- [ ] Uma busca por nome comum mostra a lista.
- [ ] Trocar de conversa limpa a ficha.
- [ ] Toda ficha mostra o aviso do contrato original (R2), e nenhuma diz se o contrato foi renegociado.
- [ ] Buscar não abre protocolo; “Ver parcelas” abre no máximo um por clique.
- [ ] Cada mensagem de erro aparece na situação prevista.
- [ ] O painel não sai da tela ao ser arrastado ou ao reduzir a janela.
- [ ] A análise e o encerramento com IA do RD continuam funcionando.

### Entregas 2 e 3

- [ ] As linhas geradas no painel do RD são idênticas às do painel atual para os mesmos dados, exceto nas diferenças decididas (seção 7 do plano).
- [ ] O simulador e as datas dão os resultados das tabelas desta especificação.
- [ ] A nova prestação é igual à do Excel em 10 casos reais, conferidos na tela, sem registrar os dados.
- [ ] Cada bloqueio e cada aviso da Renegociação foi provocado e visto.
- [ ] Nenhuma mensagem ao cliente cita o limite interno de dias.
- [ ] Um Fôlego fechado no RD aparece uma vez no Histórico do painel do ER, sem CPF.
- [ ] Em 10 conversas reais, “Preencher pela conversa” acerta cada campo ou o deixa em branco, e lê as mensagens antigas.
- [ ] O final da chave mostrado em Configurações é o mesmo de “Configuração do Gemini”.
- [ ] Cada gravação aparece uma única vez no planilhão, mesmo ao tentar de novo.
- [ ] Duas pessoas gravando ao mesmo tempo não perdem registros.

## Aprovações e pontos em aberto

### Exigem autorização antes do código

- [x] Guardar a posição, o tamanho e se o painel está minimizado em chaves novas (entrega 1, D1 e D7 do plano). Aprovado em 26/12/2026.
- [ ] Guardar o limite de dias para a entrada em chave nova (entrega 2, D8 do plano). **Pendente:** até lá, o limite só muda em memória.
- [x] Mover as funções puras do CAC para o escopo comum, para os dois painéis usarem a mesma leitura das parcelas (entrega 1, D3 do plano). Aprovado em 26/12/2026.
- [x] Registrar no histórico o Fôlego fechado no RD (entrega 2, D9 do plano). Aprovado em 29/12/2026.
- [x] Enviar a conversa ao Gemini para preencher o acordo, sem os dados da I3 (entrega 2, D10 do plano). Aprovado em 29/12/2026.
- [ ] Reorganizar o código para os dois painéis usarem as mesmas regras do acordo (entrega 2).
- [ ] Autorizar o domínio do SharePoint no script e criar as Listas (entrega 3).
- [ ] Acrescentar a coluna de código nas abas oficiais (entrega 3).
- [ ] Mudar o endereço de atualização e fechar o repositório.

### A decidir

1. ~~Como saber se o cliente é renegociado na entrega 1?~~ **Decidido (26/12/2026):** sem detecção por enquanto. Fica para uma funcionalidade futura.
2. ~~É aceitável cada “Ver parcelas” abrir um protocolo no ER?~~ **Decidido (26/12/2026):** sim, só por clique (D2 do plano).
3. ~~A regra de vencimento no último dia do mês está correta?~~ **Decidido (26/12/2026):** sim, voltando ao dia original no mês seguinte (V3).
4. **Qual arquivo recebe a gravação?** Recomendação: o do site Arquivos, depois de igualado ao `db/`.
5. **Quem aprova o PRD e participa do piloto?**
6. ~~Entrada paga com valor diferente: o que vai em “Valor Pago”?~~ **Decidido (26/12/2026):** o valor realmente pago (E1).

### Futuro: contratos renegociados

**O que prova a renegociação:** só a régua ou a aba `Renegociação` do planilhão. Histórico de negociações, Pusher, mensagens e aba `Negociação` **não provam** e nunca podem ser usados para isso.

| Código | Requisito futuro |
| --- | --- |
| R1 | Contrato com renegociação provada: mostrar “Contrato renegociado: consulte a régua” |
| R3 | Não usar valores do contrato original em um novo acordo de contrato renegociado |
| R4 | Acordo pedido sobre contrato renegociado se refere ao contrato **renegociado**, nunca ao original do ER |

Para planejar a integração com a régua, faltam o endereço do sistema, a forma de login, o dado usado na busca e um exemplo de contrato renegociado sem dados reais.
