# Módulo: Painel Parcela Já no RD

**Localização:** sobre a tela do RD Atendimento (`app.tallos.com.br`), em qualquer conversa  
**Arquivo:** `paymobifin-assistente.user.js`, seção `PAINEL DE NEGOCIAÇÃO NO RD (rn): PARCELA JÁ`, iniciada no fim de `iniciarRD()`  
**Situação:** em desenvolvimento (P4.19). O que fazer está na [especificação](../painel-rd/especificacao.md); as tarefas e decisões, no [plano](../painel-rd/plano.md); o visual, no [`DESIGN.md`](../../DESIGN.md)

---

## Responsabilidade

Consultar o cliente sem sair da conversa. O painel fica em Shadow DOM: o CSS do RD não o altera, e o dele não altera o RD. Se ele falhar ao abrir, a análise e o encerramento com IA continuam.

| Parte | Faz | Não faz |
|---|---|---|
| Conversa (`rnConversa*`) | Lê contato, telefone, CPF e proposta citados | Consultar o ER |
| Tela (`rnTela*`) | Desenha o painel e trata os cliques | Ler HTML do ER ou do RD |

---

## Moldura

Arrastar pelo topo ou com as setas, redimensionar pelas bordas, minimizar e reabrir. Guarda só `rnPos`, `rnTam` e `rnMin`. **Nenhum dado de cliente é gravado:** tudo fica em memória e some ao recarregar a página.

---

## Leitura da conversa

- `rnConversaVigiar` acompanha a conversa aberta. Usa as leituras que já existem em `iniciarRD()` (`nomeNoTopo`, `telefonesAbertos`, `lerMensagens`, `cpfDe`, `propostaDe`), sem alterá-las.
- **Identidade:** nome **e** telefone (8 últimos dígitos). Dois contatos com o mesmo nome são conversas diferentes.
- **O RD troca o nome antes do telefone e das mensagens.** Cada telefone e cada mensagem que já esteve na tela tem dono, a conversa em que apareceu. O que é de outra conversa nunca é usado nesta.
- **Trocou de conversa:** o painel volta à busca, vazio (P3), e só depois recebe o que for da conversa nova.
- **Na dúvida, fica em branco.** Sem confirmar o telefone, o painel pede para digitar.

| Situação | O que o painel faz |
|---|---|
| CPF citado, com ou sem pontuação | Sugere, se os dígitos verificadores baterem |
| Mais de um CPF | Sugere o primeiro e avisa quantos há |
| O telefone da própria conversa passa na conta do CPF | Não sugere |
| Só a proposta citada | Sugere a proposta |
| A pessoa já digitou | Não troca o que foi digitado |
| Telefone fora do padrão (DDD + número) | Mostra e pede para conferir |

O telefone só preenche o “Número Contato”. **Nunca é usado para buscar.**

---

## Testes

`node --test tests/*.test.mjs`, só com dados fictícios.

| Arquivo | O que testa |
|---|---|
| `tests/painel-rd-tela.test.mjs` | Contas de posição e tamanho |
| `tests/painel-rd-cpf.test.mjs` | Formatação e validação de CPF |
| `tests/painel-rd-conversa.test.mjs` | Sugestões e troca de conversa |
| `tests/painel-rd-pagina.test.mjs` | O script inteiro em página simulada, no Chrome ou Edge instalado. Sem navegador, é pulado |

A página simulada (`tests/pagina-simulada.mjs`) abre o navegador sem rede, com RD e ER falsos. As respostas do ER são montadas **a partir do que o código já lê**, não de uma captura: não provam como o ER real responde. Todo teste termina conferindo que não houve erro nem acesso à rede, que o ER só recebeu GET e que nada além da moldura foi gravado.
