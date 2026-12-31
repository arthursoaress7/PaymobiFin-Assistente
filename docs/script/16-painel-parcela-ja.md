# Módulo: Painel Parcela Já no RD

**Localização:** sobre a tela do RD Atendimento (`app.tallos.com.br`), em qualquer conversa  
**Arquivo:** `paymobifin-assistente.user.js`, seção `PAINEL DE NEGOCIAÇÃO NO RD (rn): PARCELA JÁ`, iniciada no fim de `iniciarRD()`  
**Situação:** em produção desde a v13.56.0 (26/12/2026). Falta o teste no RD e no ER reais (T10, P4.19). O que fazer está na [especificação](../painel-rd/especificacao.md); as tarefas e decisões, no [plano](../painel-rd/plano.md); o visual, no [`DESIGN.md`](../../DESIGN.md)

---

## Responsabilidade

Consultar o cliente e preparar o acordo sem sair da conversa. O painel fica em Shadow DOM: o CSS do RD não o altera, e o dele não altera o RD. Se ele falhar ao abrir, a análise e o encerramento com IA continuam.

| Parte | Faz | Não faz |
|---|---|---|
| Conversa (`rnConversa*`) | Lê contato, telefone, CPF e proposta citados e, no clique, a conversa inteira | Consultar o ER |
| Dados (`rnDados*`) | Consulta o ER e devolve objetos simples | Tocar na tela |
| Acordo (`rnAcordo`) | Regras: datas, simulação, parcelas, textos e colunas | Tocar na tela, no ER ou no armazenamento |
| Histórico (`rnHistorico`) | Regras do registro do Fôlego: o que vai, o que mudou e quando perguntar | Gravar: quem grava é a Tela |
| IA (`rnIa`) | Esconde os dados do cliente, monta o pedido ao Gemini e confere a resposta | Enviar, guardar ou tocar na tela |
| Tela (`rnTela*`) | Desenha o painel e trata os cliques | Ler HTML do ER ou do RD |

---

## Moldura

Arrastar pelo topo ou com as setas, redimensionar pelas bordas, minimizar e reabrir. Minimizado, o painel vira o botão “Abrir Parcela Já”, que também é arrastado: o clique abre, arrastar só move. Os dois usam a mesma posição. Guarda só `rnPos`, `rnTam` e `rnMin`. **Nenhum dado de cliente é gravado:** tudo fica em memória e some ao recarregar a página. A única exceção é o [Fôlego fechado](#histórico-fôlego-fechado).

- **Sempre à vista:** no acordo, o cabeçalho (cliente, proposta, contrato e etapas) e o rodapé (ação principal) ficam presos, e só o meio rola. Com menos de 420px de altura (`ALT_PRESO`), os dois rolam junto.
- **Campo em foco:** nunca fica atrás do cabeçalho nem do rodapé (`folgas()`).
- **Aviso que aparece ao digitar:** encolhe a área do meio. O painel não muda de lugar nem sai da janela.
- **Botão bloqueado:** o clique leva até o motivo, que também é anunciado ao leitor de tela.
- **Duplo clique:** o 2º clique não vale. No mesmo lugar já pode estar outro botão.

---

## Leitura da conversa

- `rnConversaVigiar` acompanha a conversa aberta. Usa as leituras que já existem em `iniciarRD()` (`nomeNoTopo`, `telefonesAbertos`, `lerMensagens`, `cpfDe`, `propostaDe`), sem alterá-las.
- **Identidade:** nome **e** telefone (8 últimos dígitos). Dois contatos com o mesmo nome são conversas diferentes.
- **O RD troca o nome antes do telefone e das mensagens.** Cada telefone e cada mensagem que já esteve na tela tem dono, a conversa em que apareceu. O que é de outra conversa nunca é usado nesta.
- **Trocou de conversa:** o painel volta à busca, vazio (P3), e só depois recebe o que for da conversa nova. O acordo em andamento fica guardado (ver [Acordo](#acordo)).
- **Na dúvida, fica em branco.** Sem confirmar o telefone, o painel pede para digitar.

| Situação | O que o painel faz |
|---|---|
| CPF citado, com ou sem pontuação | Sugere, se os dígitos verificadores baterem |
| Mais de um CPF | Sugere o primeiro e avisa quantos há |
| O telefone da própria conversa passa na conta do CPF | Não sugere |
| Só a proposta citada | Sugere a proposta |
| A pessoa já digitou | Não troca o que foi digitado |
| Telefone fora do padrão (DDD + número) | Mostra e pede para conferir |
| Conversa aberta que não está na lista do RD (busca ou filtro) e sem nome no topo | Vale o telefone. Se ela voltar para a lista, o telefone e as mensagens dela continuam aceitos |
| Ficha aberta e a pessoa troca de conversa | O acordo iniciado por essa ficha é da conversa em que ela foi aberta, não da que está na tela |

O telefone só preenche o “Número Contato”. **Nunca é usado para buscar.**

---

## Busca

Só no clique em “Buscar” (ou Enter). Usa `erMesa`, a mesma consulta da análise com IA, sem alterá-la.

| Tipo | O que é aceito |
|---|---|
| CPF | 11 números com dígitos verificadores certos. Se for o telefone da conversa, é recusado |
| Proposta | Até 7 números. Só vale a proposta de número igual |
| Nome | Pelo menos 3 letras e nenhum número. **Sempre** mostra a lista, mesmo com um resultado |

- Mais de uma proposta: lista da mais recente para a mais antiga. Na busca por CPF, destaca a efetivada mais recente. **Quem escolhe é a pessoa.**
- A lista mostra até 50 propostas (`RN_LISTA_MAX`) e avisa quando há mais. A Mesa não devolve o CPF na lista.
- Resposta que chega depois de nova busca, de mudança no campo ou de troca de conversa é descartada.
- A resposta não tira o foco do campo de mensagem do RD.

| Situação | Aviso | Tentar de novo |
|---|---|---|
| ER nunca aberto | Abra o ER uma vez neste navegador | – |
| Sessão vencida | Sessão do ER expirada | – |
| Conta que não é aprovadora | Esta conta não consulta a Mesa de Crédito | – |
| Nenhum resultado | Nenhuma proposta encontrada | – |
| Erro, sem rede ou tempo esgotado | O ER não respondeu | Sim |
| Resposta sem a lista | O ER respondeu sem a lista de propostas | Sim |

**A confirmar no ER real:** como a Mesa responde à busca por nome (parte do nome, acentos, quantidade máxima).

---

## Ficha do cliente

Ao abrir a proposta, consulta o cadastro (`MesaAnaliseCliente`) e o detalhe (`DetalheProposta` e, se faltar algo, `MesaAnaliseProposta`). Tudo por GET. **Não abre protocolo.**

| Campo | Origem |
|---|---|
| Nome | Cadastro; sem ele, a Mesa |
| CPF | Cadastro |
| Proposta, situação, data e filial | Mesa |
| IMEI | Detalhe, só com 14 a 16 números |
| Vendedor | Detalhe, rótulo “Digitador” |

- **CPF do cadastro diferente do buscado:** a ficha não abre.
- **Cadastro sem CPF:** a ficha abre com o alerta “CPF não conferido”.
- **Nome da Mesa diferente do cadastro:** a ficha avisa.
- Campo que não veio fica em branco, com aviso. Nunca lê o campo vizinho nem estima.
- Toda ficha mostra o aviso do contrato original, a fonte e a hora. O painel **nunca** diz se o contrato foi renegociado.
- Cada campo tem um botão de copiar.
- No rodapé: “Ver parcelas” e, com elas na tela, “Iniciar acordo” ou “Continuar acordo”.

---

## Parcelas e atraso

Só no clique em “Ver parcelas”, sempre pelo CPF do cadastro. Quatro consultas, todas por GET:

```
CentralPesquisaCliente → BuscaCartao (abre o protocolo) → CentralCompras → DetalheCompra (até 5 contratos)
```

- **Um clique abre no máximo um protocolo**, que o painel não encerra. O clique repetido é ignorado e o resultado vale enquanto a ficha estiver aberta.
- Não usa a Posição Geral, que é POST.
- **Trocou de conversa no meio:** a sequência para. Se ainda não tinha chegado ao `BuscaCartao`, nenhum protocolo é aberto.
- **CPF com mais de uma conta:** a pessoa escolhe qual abrir, um protocolo por conta.
- **Mais de um contrato:** mostra o que corresponde à proposta aberta (pelo número ou pela data, `cacContratoDaProposta`) e um seletor com número, data e quantidade de parcelas. Nunca troca sozinho. Se nenhum bater com a data da proposta, avisa, mesmo com um contrato só.
- Contrato de outro CPF fica de fora, com aviso.
- O resumo usa `cacCalcular` e a lista usa `cacParcelas`, os mesmos do painel do ER.
- Sem a tabela de parcelas: aviso, sem estimar.
- Sem o CPF do cadastro: botão bloqueado.

| Situação | Aviso | Tentar de novo |
|---|---|---|
| Sessão vencida, em qualquer consulta | Sessão do ER expirada | – |
| Sem direito ao CAC | Esta conta não consulta o CAC | – |
| CPF não encontrado | O CAC não encontrou este CPF | – |
| CAC pede confirmação de identidade | O CAC pede para confirmar a identidade | – |
| CAC devolve um aviso próprio | O CAC não abriu este cliente, com o texto do ER | – |
| Cliente sem contrato | Nenhum contrato no CAC | – |
| Todos os contratos de outro CPF | Os contratos do CAC são de outro CPF | – |
| Erro, sem rede ou tempo esgotado | O ER não respondeu, avisando que tentar de novo pode abrir outro protocolo | Sim |
| Só parte dos contratos respondeu | Mostra os que vieram e avisa os outros | – |

Cada aviso é provocado em um teste de `tests/painel-rd-pagina.test.mjs`.

**A confirmar no ER real:** se cada clique abre só um protocolo e se `CentralCompras` traz todos os contratos sem a Posição Geral.

---

## Acordo

Começa em “Iniciar acordo”, depois de “Ver parcelas”. Seis etapas: Pedido, Simulador, Liberado, Mensagens, Parcelas e Planilha. No Fôlego, Simulador e Liberado não se aplicam. As regras estão na [especificação](../painel-rd/especificacao.md); o fluxo, em [15-fluxo-renegociacao](./15-fluxo-renegociacao.md).

- **Valores do ER são sugestão:** os valores e as datas do acordo são editáveis, e o Pedido mostra o aviso do contrato original. São só de leitura os dados que vieram do ER e identificam o cliente e o contrato, o FPD calculado pelas parcelas e o restante do Fôlego, que é uma conta. O telefone corrigido na ficha chega ao acordo já iniciado, e o corrigido no acordo volta para a ficha.
- **O que o cliente pediu começa em branco:** valor, quantidade e entrada. A pessoa digita ou clica em [“Preencher pela conversa”](#preencher-pela-conversa).
- **Liberado não herda** valor, quantidade nem entrada do pedido. Só as datas seguem a regra do limite, até serem alteradas. Pela conversa, só entra o que a equipe respondeu.
- **Limite de dias para a entrada:** 20, em Configurações. Só em memória (D8 pendente).
- **Pagamento parcial:** a pessoa escolhe descartar o valor ou considerar a parcela paga antes do cálculo.
- **Saldo do simulador:** soma o valor de cada parcela não paga, pela lista do ER. Com valores diferentes, o Excel recebe a média delas, que dá o mesmo saldo. Se a quantidade não bate com a lista e os valores são diferentes, o painel pede a prestação.
- **FPD:** em branco sem a lista de parcelas ou, sem nenhum pagamento, sem a 1ª parcela ou o vencimento dela.
- **Tratamento:** nenhuma opção vem marcada. A confirmação ao cliente espera “Senhor” ou “Senhora”.
- **Plano:** cada parcela é um resumo que abre os campos. Com valor inválido ou sem data, vem aberta.
- **Data renegociação:** vem da data da entrada paga, até a pessoa alterar.
- **Entrada paga com a operação em “Cliente solicitou”:** avisa em Parcelas e na mensagem do grupo, com o botão para mudar para “Cliente fechou”.
- **Textos da planilha:** texto apagado vai em branco, com aviso. “Gerar textos” traz de volta. Texto escrito à mão não é trocado sozinho: se os dados mudarem depois, o painel avisa e a troca é no clique.
- **Data mudada depois de “Usar no Liberado”:** as mensagens, as parcelas e a planilha avisam que o Liberado ficou com a conta antiga.
- **Fôlego:** “Valor total com juros” é digitado à mão. O vencimento e o valor original acompanham a parcela negociada, até serem alterados à mão. Pago maior que o total bloqueia as mensagens e as parcelas. A data do restante que já passou, ou que não vem depois do pagamento, aparece como aviso, sem bloquear (`avisosFolego`).
- **1ª linha das parcelas no Fôlego:** sai sempre como “Efetivado (Entrada)”, com o valor pago, tanto no fechado quanto no que o cliente só pediu. É a regra da equipe, igual ao painel do ER (confirmada em 31/12/2026).
- **Parcelas negociadas:** “3 a 5” vira “às 3ª a 5ª parcelas” no texto ao cliente e “3° a 5° parcelas” na planilha.
- **Excel:** conferência opcional. Só avisa.
- **Lido do armazenamento, sem gravar:** `negPagamento` (chave PIX e conta) e `equipeNome` (responsável). Sem a chave PIX, a mensagem de pagamento fica bloqueada e diz onde cadastrar.
- **Copiar só copia.** Não avisa a equipe nem envia nada. A exceção é o Fôlego fechado, que vai para o histórico.

| Planilha | Linhas | Colunas |
|---|---|---|
| Negociação | 1 | 30 |
| Renegociação | 1 por parcela | 27 |

**Falta algo para copiar:** o painel lista o que falta e não copia. A modalidade Renegociação exige também o Liberado completo e a entrada paga, com data e valor. No **Fôlego** essas duas exigências não existem: ele não tem Liberado, e o pagamento é o próprio valor parcial.

| Situação | O que o painel faz |
|---|---|
| Contrato sem a lista de parcelas | O acordo começa com FPD em branco; a pessoa preenche |
| Prazo do contrato diferente da quantidade de parcelas listadas | Avisa no Simulador |
| Trocou de conversa ou fez “Nova busca” | Guarda o acordo em memória, copiado ou não, um por conversa. Nada da conversa nova entra nele |
| Voltou à conversa do acordo (nome e telefone iguais) | Retoma sozinho. Se a pessoa já começou outra coisa, mostra “Esta conversa tem um acordo” |
| Acordos de outras conversas | Ficam em “Acordos em andamento”, na busca. A lista começa fechada, para não mostrar dado de outro cliente |
| Continuou o acordo em outra conversa | Aviso fixo com o contato de origem |
| “Iniciar acordo” com outro na mesma conversa | Pergunta: continuar o que existe ou descartar |
| “Novo atendimento” ou “Descartar” com acordo não copiado | Pergunta antes |
| Mudou o limite de dias em Configurações | Vale para o acordo na tela e os próximos. Os guardados não mudam |
| Recarregou a página | Os acordos se perdem: nada é gravado |

### Preencher pela conversa

No Pedido, a pessoa clica e a IA (Gemini) aponta onde está escrito o que foi negociado. O painel confere e preenche o Pedido e o Liberado, ou o Fôlego. As regras são I1 a I10 da [especificação](../painel-rd/especificacao.md).

**A chave é a mesma do painel “Encerrar com IA”.** O Parcela Já chama `perguntarIA`, a função da análise, que lê `geminiChave` a cada pedido. Modelos, tentativas e esperas também são os mesmos (ver [11-rd-encerramento](./11-rd-encerramento.md)). Trocou a chave em “Configuração do Gemini”, o próximo pedido já usa a nova. As Configurações do painel mostram os 4 últimos caracteres dela, para comparar entre computadores. O script não sabe se a chave é do plano pago.

| Passo | O que acontece | Função |
|---|---|---|
| 1. Ler | Rola a conversa até o começo enquanto o RD trouxer mensagens e devolve a rolagem ao lugar. Confere se ainda é a mesma conversa | `rnConversaInteira` |
| 2. Esconder | Troca os dados por marcas, como `[CLIENTE]` e `[TELEFONE]`. Valores, datas do acordo e números de parcela ficam | `rnIa.esconder` |
| 3. Pedir | Envia as mensagens do cliente e da equipe, com número e data. Os avisos do RD não vão | `rnIa.pedido` |
| 4. Conferir | O valor tem que estar escrito na frase, e a frase, na mensagem de quem podia dizer aquilo. Se não confere, o campo fica em branco | `rnIa.conferir` |
| 5. Preencher | Só o que a pessoa não digitou. Embaixo de cada campo ficam a frase, quem disse e quando | `encaixar` |

- **Não vai para o Gemini:** nome, CPF, telefone e e-mail do cliente; outros CPFs e telefones; CNPJ, RG, CEP, data de nascimento, boleto e link; IMEI e números da proposta e do contrato; nomes do contato, do vendedor e de quem atende.
- **Ainda pode ir:** outro dado escrito no meio do texto, como endereço ou nome de parente.
- **Não é lido:** áudio, foto e arquivo. O painel diz quantos ficaram de fora.
- **Nada é gravado nem escrito no console.** A leitura fica com o acordo, em memória.

| Situação | O que o painel faz |
|---|---|
| Sem chave, ou chave recusada | Diz onde salvar, com o botão que abre “Configuração do Gemini” |
| Gemini sem resposta, sem limite ou fora do formato | Não muda nada e oferece “Tentar de novo” |
| Trocou de conversa durante a leitura | Não envia nada |
| Trocou de conversa enquanto a IA respondia | Guarda a leitura e só preenche quando o acordo dela voltar à tela |
| O RD redesenhou as mensagens (conversa reaberta) | Espera reconhecer que são da mesma conversa e segue |
| A pessoa já digitou o campo | Mantém o digitado e mostra embaixo o que está na conversa |
| A conversa é sobre a outra modalidade | Troca sozinho, se a pessoa ainda não trabalhou no acordo. Se já, avisa, com o botão |
| A equipe respondeu um valor diferente da conta | “Diferente da simulação”, com “Usar a conta” |
| A equipe disse a quantidade, mas não o valor | Calcula pela simulação e diz isso no campo |
| O cliente pediu outra condição ou outra data depois da resposta da equipe | Liberado em branco, com aviso |
| “Entrada + 11x” | São 12 parcelas: a entrada conta |
| Outra pessoa com o mesmo sobrenome do cliente | Vira `[NOME]`, não `[CLIENTE]`: a negociação dela não é usada |
| O cliente aceitou ou disse que pagou | Só avisa. Quem muda a operação é a pessoa |
| Mais de um CPF na conversa | Pede para conferir se os valores são deste cliente |
| Negociação mais de 30 dias antes do fim da conversa (`RN_IA_DIAS`) | Avisa a data dela |
| Conversa maior que o limite (`RN_IA_MAX_CARACTERES`) | Envia as mensagens mais recentes e diz quantas ficaram de fora |
| “Desfazer” | Volta o acordo ao que era, menos o que a pessoa mudou depois |
| “Ler de novo” | Tira o que a leitura anterior pôs e preenche com a nova |

**A confirmar no RD real:** se a rolagem traz as mensagens antigas, como aparecem áudio e foto e se a IA acerta em conversas de verdade. Até aqui, só foi testado com um Gemini falso.

### Histórico: Fôlego fechado

É o único dado de cliente que o painel grava. Decisão do responsável em 29/12/2026 (D9 do [plano](../painel-rd/plano.md)).

- **Quando:** na Campanha do Fôlego com a operação “Cliente fechou”, ao copiar a mensagem do grupo ou as linhas da Renegociação.
- **O que vai:** o mesmo registro do painel do ER (`mfAcordos`), com a situação `realizado`: nome, proposta, contato, campos do acordo, textos e parcelas. Só entram os campos da lista `GRAVA`. **O CPF nunca vai.**
- **Onde aparece:** no [Histórico](./05-historico.md) do painel do ER, em “acordos em aberto”. A equipe recebe por uma aba do ER aberta: o painel do RD não envia nada.
- **A cópia não depende do registro.** Se não der para registrar, o painel diz o motivo.

| Situação | O que acontece |
|---|---|
| Copiou de novo sem mudar nada | Não duplica |
| Mudou depois do registro | Atualiza o próprio registro, com revisão |
| A proposta já estava no histórico, ou alguém mexeu no registro depois | Pergunta: atualizar, criar outro ou não registrar |
| Falta campo obrigatório | Copia e lista o que falta |
| Histórico salvo por uma versão mais nova do script | Copia e pede para recarregar a página |
| A operação deixou de ser “Cliente fechou” | Avisa que o acordo está no histórico. Para anular, usar o painel do ER |

**Duplicação temporária:** as regras do painel atual (`atLinhas()`, `atRegistrar()` e outras) não foram alteradas nem reaproveitadas. As diferenças decididas estão na seção 7 do [plano](../painel-rd/plano.md). Mudou uma regra ou coluna, mude nos dois painéis.

---

## Testes

`node --test tests/*.test.mjs`, só com dados fictícios.

| Arquivo | O que testa |
|---|---|
| `tests/painel-rd-tela.test.mjs` | Contas de posição e tamanho |
| `tests/painel-rd-cpf.test.mjs` | Formatação e validação de CPF |
| `tests/painel-rd-conversa.test.mjs` | Sugestões e troca de conversa |
| `tests/painel-rd-dados.test.mjs` | O que é enviado ao ER e como as respostas são organizadas |
| `tests/cac.test.mjs` | Leitura do CAC e contas de parcela, usadas também pelo painel do ER |
| `tests/painel-rd-simulador.test.mjs` | Regras do acordo: datas, simulação, parcelas, bloqueios e textos |
| `tests/painel-rd-historico.test.mjs` | Regras do registro no histórico, sem CPF |
| `tests/painel-rd-colunas.test.mjs` | Colunas e linhas copiadas iguais às do painel atual, com os mesmos dados nos dois |
| `tests/painel-rd-interface.test.mjs` | Arrastar o painel, aberto e minimizado, cabeçalho e rodapé presos, foco, etapas, plano, duplo clique e botão bloqueado |
| `tests/painel-rd-ia.test.mjs` | “Preencher pela conversa”: a mesma chave do “Encerrar com IA”, o que é escondido, o que vale da resposta e o preenchimento, com um Gemini falso |
| `tests/painel-rd-pagina.test.mjs` | O script inteiro em página simulada, da busca à cópia do acordo |
| `tests/parcela-ja.test.mjs` | Acordo e “Preencher pela conversa”: conversa certa, Fôlego, avisos de dado que mudou depois e frases |
| `tests/dados-pessoais.test.mjs` | A máscara única do que vai para o Gemini, formato por formato |

Os que abrem uma página usam o Chrome ou Edge instalado; sem navegador, a parte em página é pulada. A página simulada (`tests/pagina-simulada.mjs`) abre o navegador sem rede, com RD, ER e Gemini falsos. As respostas do ER são montadas **a partir do que o código já lê**, não de uma captura: não provam como o ER real responde. Todo teste de `painel-rd-pagina` termina conferindo que não houve erro nem acesso à rede, que o ER só recebeu GET e que nada foi gravado além da moldura e do registro do Fôlego, sem CPF. Os de `painel-rd-ia` conferem também que nem a conversa nem a chave aparecem no console.
