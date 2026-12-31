# Encerramento com 7 tabulações

Protótipo da melhoria 2 da [P4.20](../../docs/renegociacao-tabulacoes/especificacao.md): o encerramento de atendimento no RD passa de 18 categorias para 7, com o mesmo critério para toda a equipe.

**Situação:** aprovado em 30/12/2026. O script ainda usa as 18 categorias: a mudança espera o cadastro das 7 no RD.

![Mapa das 18 categorias de hoje reunidas nas 7 tabulações da proposta](./imagens/0-mapa.png)

> As imagens são do protótipo. Nomes, telefones, propostas e conversas são fictícios, e o RD e a IA são simulados.

## Como funciona

### 1. Revisar a tabulação sugerida

A IA lê a conversa e sugere uma das 7. A pessoa confere e troca se precisar: neste exemplo, o cliente quer o aparelho liberado, e a sugestão "Boleto e pagamento" está errada de propósito.

![Painel com as conversas analisadas ao lado da conversa do Contato 03](./imagens/1-revisar.png)

### 2. Conferir o resumo antes de encerrar

Nada é encerrado sem esta confirmação, que mostra quantos atendimentos vão em cada tabulação.

<p align="center"><img src="./imagens/2-resumo.png" width="536" alt="Confirmação para encerrar 15 atendimentos, com a quantidade em cada tabulação"></p>

### 3. Encerrar no RD

O painel abre a janela do RD e escolhe a opção com o **nome exatamente igual** ao da tabulação.

<p align="center"><img src="./imagens/3-encerrar.png" width="706" alt="Janela do RD simulada com a opção Dúvidas e reclamações escolhida"></p>

### 4. Levar para a planilha

A coluna L recebe o nome novo.

<p align="center"><img src="./imagens/4-planilha.png" width="680" alt="Planilha simulada com as tabulações novas na coluna L"></p>

### Quando o nome não existe no RD

O atendimento **não** é encerrado, e o cartão mostra o motivo. Por isso, as 7 precisam estar cadastradas no RD antes da mudança no script.

<p align="center"><img src="./imagens/5-erro.png" width="558" alt="Cartão do Contato 10 com o aviso de categoria não encontrada na lista do RD"></p>

## O painel

O quadro "O que entra em cada tabulação" é novo. O mesmo texto vai para a IA, para as pessoas e a IA seguirem um critério só.

| Critério de cada tabulação | Painel no modo escuro |
| :---: | :---: |
| <img src="./imagens/6-criterio.png" width="420" alt="Quadro com o que entra em cada uma das 7 tabulações"> | <img src="./imagens/7-escuro.png" width="420" alt="Painel de encerramento no modo escuro"> |

## Testar no seu computador

O GitHub mostra só o código do protótipo. Para usar:

1. Abra o [`index.html`](./index.html) e clique em **Download raw file**, o botão de baixar no alto do arquivo.
2. Abra o arquivo baixado no Chrome ou no Edge.
3. Siga o roteiro **O que testar**, que aparece na página.

Ele não acessa a internet, o RD nem o ER.

## Nomes para cadastrar no RD

```text
PaymobiFin - Boleto e pagamento
PaymobiFin - Desbloqueio do aparelho
PaymobiFin - Negociação e acordo
PaymobiFin - Sem interação
PaymobiFin - Dúvidas e reclamações
PaymobiFin - Antecipação e quitação
PaymobiFin - Cancelamento, devolução e loja
```

As 18 antigas continuam ativas no RD até toda a equipe atualizar o script.
