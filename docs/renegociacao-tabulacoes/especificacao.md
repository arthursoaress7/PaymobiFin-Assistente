# Feature: renegociação e tabulações de atendimento

> 29/12/2026 · Tarefa **P4.20** do [`PRIORIDADES.md`](../../PRIORIDADES.md). Situação: especificada. Só a melhoria 3 foi implementada (30/12/2026). A melhoria 2 tem [protótipo aprovado](../../prototipos/encerramento-tabulacoes/README.md) em 30/12/2026 e espera o cadastro das 7 tabulações no RD.

## Objetivo

A feature reduz retrabalho em três pontos do atendimento: a renegociação no painel Parcela Já, a tabulação no fechamento e a posição do painel na tela.

| Melhoria | Hoje | Resultado esperado |
| --- | --- | --- |
| Fluxo de renegociação | Para mudar a operação do acordo, é preciso voltar à primeira tela | A operação muda em qualquer etapa, e o acordo concluído gera a mensagem de **acordo realizado** |
| Tabulação do fechamento | 18 categorias, várias com o mesmo assunto | 7 categorias, com o mesmo critério para toda a equipe |
| Posição do Parcela Já | Para mover o painel minimizado, é preciso abrir a janela | O botão minimizado pode ser arrastado direto |

## Equipe

A feature é construída em conjunto, com cada pessoa à frente de uma área.

| Papel | À frente de |
| --- | --- |
| Responsável técnico | Decisões técnicas, testes, revisão do código e aprovação das entregas |
| Responsável pela ideia e inovação (desenvolvedor) | Novas ideias, propostas de melhoria e desenvolvimento do código |

As ideias são discutidas em conjunto, e a definição técnica final fica com o responsável técnico.

## Melhoria 1: fluxo de renegociação no Parcela Já

O campo “Operação” só existe na primeira etapa do acordo, e é ele que decide se a mensagem do grupo sai como acordo solicitado ou realizado.

### Como funciona hoje

1. O acordo passa por seis etapas: Pedido, Simulador, Liberado, Mensagens, Parcelas e Planilha.
2. A operação começa em “Cliente solicitou” e fica na etapa Pedido.
3. Quando o cliente fecha, a pessoa volta ao Pedido, troca para “Cliente fechou” e retorna a Mensagens.
4. Se ela esquece, a mensagem do grupo sai com o título “Acordo solicitado”.

Já existe um atalho, “Mudar para ‘Cliente fechou’”, em Parcelas e na mensagem do grupo. Ele só aparece depois que a data e o valor da entrada paga são preenchidos.

### O que muda

| Requisito | Comportamento esperado |
| --- | --- |
| R1. Operação sempre à mão | A operação aparece e pode ser alterada em qualquer etapa, sem voltar ao Pedido |
| R2. Nada se perde na troca | Mudar a operação mantém a etapa atual, os valores, as parcelas e os textos editados |
| R3. Mensagem de acordo realizado | Com a entrada paga, a mensagem para o grupo da equipe no WhatsApp sai como “RENEGOCIAÇÃO — ACORDO REALIZADO” |
| R4. Troca automática | Ao registrar a entrada paga (data e valor), a operação passa sozinha para “Cliente fechou”, com aviso e opção de desfazer |

**Proposta para R1:** levar o campo para o cabeçalho do acordo, que já fica preso no topo em todas as etapas. O campo sai do Pedido para não haver dois lugares com a mesma informação.

**A entrada paga marca o acordo como concluído.** É nesse momento que a equipe envia a mensagem no grupo interno do WhatsApp, para controle, e por isso a R4 troca a operação sozinha. O envio continua manual: o painel gera o texto, e a pessoa copia e cola. Hoje a especificação (regra E9) manda apenas avisar, então ela precisa ser alterada junto.

Na Campanha do Fôlego não há entrada, e a troca continua manual. Lá, copiar a mensagem do grupo com “Cliente fechou” também registra o acordo no histórico, e isso não muda.

## Melhoria 2: tabulações do fechamento de atendimento

As 18 categorias atuais passam a ser 7. Dezesseis são reunidas nas novas, e duas deixam de existir: Migração de Boleto Bradesco e Solicitação Indevida. O prefixo “PaymobiFin - ” é mantido, porque Parcela Já ainda não é o nome oficial.

| Nova tabulação | Categorias atuais que ela reúne |
| --- | --- |
| PaymobiFin - Boleto e pagamento | Informações de Pagamento; Segunda via de boleto; Pagamentos; Reversão de Parcela |
| PaymobiFin - Desbloqueio do aparelho | Desbloqueio do aparelho por pagamento |
| PaymobiFin - Negociação e acordo | Negociação de parcela/contrato; Alteração Data de Vencimento de Parcela |
| PaymobiFin - Sem interação | Encerrado por Inatividade |
| PaymobiFin - Dúvidas e reclamações | Dúvidas e esclarecimentos; Segunda via de contrato |
| PaymobiFin - Antecipação e quitação | Antecipação de parcela; Quitação de Contrato |
| PaymobiFin - Cancelamento, devolução e loja | Cancelamento; Encaminhado para Loja; Roubo; venda realizada com erro de loja |

As duas que deixam de existir entram pelo assunto da conversa. Aprovado com o protótipo: Migração de Boleto Bradesco em **Boleto e pagamento** e Solicitação Indevida em **Dúvidas e reclamações**.

### Requisitos

| Requisito | Comportamento esperado |
| --- | --- |
| R5. Lista única | A análise com IA e a revisão antes de encerrar oferecem só as 7 tabulações |
| R6. Critério para a IA | A instrução enviada ao Gemini explica o que entra em cada tabulação, com base na tabela acima |
| R7. Revisão da pessoa | A tabulação sugerida continua editável antes de encerrar |
| R8. Planilha | A coluna L (Tabulação) da planilha de encerramento recebe o novo nome |

### Dependência: cadastro no RD

O script encerra o atendimento escolhendo, na janela do RD, a opção com o **mesmo nome** da categoria. Se as 7 tabulações não estiverem cadastradas lá, o encerramento falha com “categoria não encontrada na lista do RD”.

**Em 30/12/2026, as 7 ainda não estavam cadastradas.** Por isso, a ordem é: cadastrar no RD, copiar os nomes exatos, publicar o script e só então desativar as categorias antigas.

## Melhoria 3: mover o Parcela Já minimizado

O botão “Abrir Parcela Já” passa a ser arrastável, sem precisar abrir a janela. Hoje só o topo do painel aberto pode ser arrastado: para tirar o botão da frente da conversa, é preciso abrir, mover e minimizar de novo.

**Feita em 30/12/2026**, antes do protótipo, a pedido da equipe. Atende de R9 a R12 em página simulada; falta conferir no RD real. Como funciona: [Moldura do painel](../script/16-painel-parcela-ja.md#moldura).

| Requisito | Comportamento esperado |
| --- | --- |
| R9. Arrastar o botão | O botão minimizado pode ser arrastado para qualquer ponto da tela, sem sair dela |
| R10. Arrastar não abre | Um clique simples abre o painel; soltar depois de arrastar só muda a posição |
| R11. Posição guardada | O botão continua no lugar escolhido depois de recarregar a página, e o painel abre a partir dali |
| R12. Teclado | Com o botão em foco, as setas movem e Enter abre, como já acontece no topo do painel |

## Protótipo para teste

O fechamento tem protótipo próprio desde 30/12/2026, [`encerramento-tabulacoes`](../../prototipos/encerramento-tabulacoes/index.html), e cobre as quatro primeiras partes da tabela abaixo. A renegociação ainda não tem: o [protótipo do painel](../../prototipos/painel-rd/index.html) está atrás do script, porque a interface mudou em 29/12/2026, depois da aprovação dele. O painel minimizado foi feito sem protótipo.

| Parte | O que o protótipo precisa permitir testar |
| --- | --- |
| Fechamento: análise | Conversas fictícias já analisadas, com a tabulação sugerida entre as 7 novas |
| Fechamento: revisão | Trocar a tabulação, desmarcar uma conversa e ver o resumo por tabulação antes de encerrar |
| Fechamento: encerramento | Janela do RD simulada, com um caso de sucesso e um de tabulação não encontrada |
| Fechamento: planilha | Linha copiada com o novo nome na coluna L |
| Renegociação | Operação no cabeçalho em todas as etapas e mensagem de acordo realizado |
| Painel minimizado | Arrastar o botão, abrir com um clique e reabrir na mesma posição |

O protótipo usa só dados fictícios e não acessa RD, ER nem Gemini. A resposta da IA é simulada, então ele valida as telas e o fluxo, mas não o acerto da classificação.

## Testes do projeto

**À frente: o responsável técnico.** Os testes transformam os requisitos deste documento em uma verificação automática, para o código seguir o que foi combinado.

O projeto já tem 208 testes, todos passando em 29/12/2026. Eles cobrem o painel Parcela Já e a leitura do CAC. O fechamento de atendimento quase não tem cobertura, e nenhum teste roda sozinho nos PRs: hoje a validação confere só a sintaxe do script.

### O que criar

| Frente | O que os testes verificam | Requisitos |
| --- | --- | --- |
| Renegociação | A operação muda em qualquer etapa sem perder dados; a entrada paga troca para “Cliente fechou”; desfazer volta ao que era; a mensagem sai como acordo realizado | R1 a R4 |
| Fechamento | A lista tem só as 7 tabulações; resposta da IA fora da lista é recusada; a pessoa pode trocar a sugestão; a coluna L recebe o novo nome; tabulação ausente no RD mostra o erro e não conta como encerrada | R5 a R8 |
| Painel minimizado | Arrastar não abre; clicar abre; o botão não sai da tela; a posição é mantida ao recarregar | R9 a R12 |
| O que já funciona | Os 208 testes atuais continuam passando. Os que usam o botão “Mudar para ‘Cliente fechou’” serão ajustados à R4 | Todos |

### Como os testes entram no trabalho

1. O responsável técnico escreve os testes de cada melhoria a partir dos requisitos, depois da aprovação do protótipo.
2. O desenvolvedor trabalha até os testes novos e os antigos passarem.
3. O desenvolvedor roda `node --test tests/*.test.mjs` antes de abrir o PR e registra o resultado nele.
4. O responsável técnico revisa o código e só aprova com todos os testes passando.

Os testes usam só dados fictícios, com RD, ER e Gemini simulados. Por isso, não substituem o teste no RD e no ER reais antes da publicação.

## Impacto no código e riscos

Primeiro vem o protótipo; depois da aprovação, cada melhoria vai em um PR próprio, com código do desenvolvedor e revisão e aprovação do responsável técnico.

| Melhoria | Onde mexe em `paymobifin-assistente.user.js` | Documentos a atualizar no mesmo PR |
| --- | --- | --- |
| Renegociação | Painel Parcela Já (prefixo `rn`): cabeçalho do acordo, etapa Pedido, aviso de operação e registro da entrada paga | [Especificação](../painel-rd/especificacao.md) (A1 e E9), [plano](../painel-rd/plano.md) e [painel Parcela Já](../script/16-painel-parcela-ja.md) |
| Tabulações | `RD_CATEGORIAS` e `INSTRUCOES`, em `iniciarRD()` | [Encerramento no RD](../script/11-rd-encerramento.md) |
| Mover minimizado | Painel Parcela Já: botão “Abrir Parcela Já”, com a mesma posição já salva do painel. Não cria dado novo | [Especificação](../painel-rd/especificacao.md) (P1 e P2), [`DESIGN.md`](../../DESIGN.md) e [painel Parcela Já](../script/16-painel-parcela-ja.md) |

No painel Parcela Já, cada commit, push e PR depende de aprovação, e o PR sai em rascunho para a `development`.

| Risco | Efeito | Como evitar |
| --- | --- | --- |
| Nome no RD diferente do nome no script | O encerramento falha | Copiar o texto exato do RD e testar as 7 antes de publicar |
| Categorias antigas desativadas antes da atualização | Quem está na versão anterior não consegue encerrar | Manter as antigas ativas até toda a equipe atualizar |
| Análises do dia salvas com a categoria antiga | O item não encontra a tabulação na lista nova | Converter pela tabela de correspondência ou analisar de novo |
| Operação trocada por engano | Mensagem ou histórico com a situação errada | Aviso visível na troca e opção de desfazer |
| Relatórios que usam as categorias antigas | A comparação com meses anteriores se perde | Usar a tabela de correspondência para somar o histórico |
| Arraste confundido com clique | O painel abre quando a pessoa só queria mover o botão | Só contar como arraste depois de alguns pixels de movimento e testar no protótipo |

## Critérios de aceite

**Renegociação**

- [ ] A operação é alterada nas seis etapas sem sair da etapa atual
- [ ] Valores, parcelas e textos editados continuam iguais depois da troca
- [ ] Com a entrada paga, a mensagem do grupo sai com o título “RENEGOCIAÇÃO — ACORDO REALIZADO”
- [ ] Registrar a entrada paga troca a operação, avisa e permite desfazer
- [ ] A Campanha do Fôlego continua registrando no histórico como hoje

**Tabulações**

- [ ] A lista mostra só as 7 tabulações, na análise e na revisão
- [ ] Um atendimento de cada tabulação é encerrado no RD real
- [ ] A coluna L da planilha sai com o novo nome
- [ ] Nenhuma das 18 categorias antigas aparece na lista

**Painel minimizado**

- [ ] O botão é arrastado sem abrir o painel e não sai da tela
- [ ] Um clique simples continua abrindo o painel
- [ ] A posição é mantida depois de recarregar a página

**Protótipo**

- [ ] O fechamento é testado do começo ao fim, da análise à linha da planilha
- [ ] As 7 tabulações aparecem na revisão e podem ser trocadas
- [ ] Os dois testam, e o responsável técnico aprova antes do início do código

**Entrega**

- [ ] Os testes atuais e os novos das três melhorias passam
- [ ] Teste no RD e no ER reais feito antes do PR de release
- [ ] Documentos do módulo atualizados no mesmo PR

## Pontos a confirmar

1. **Quem cadastra as 7 tabulações no RD?** O script só pode ser publicado depois desse cadastro (ainda não feito em 30/12/2026).
2. **Qual é o prazo da entrega, incluindo protótipo e testes?**
3. **Os testes devem rodar sozinhos em cada PR e bloquear a integração quando falharem?** A recomendação é sim. Isso muda a validação do GitHub, que é uma alteração crítica e precisa de autorização.
