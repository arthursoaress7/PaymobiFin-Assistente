# Plano — Painel de negociação no RD (Parcela Já)

**Status:** entregas 1 (consulta) e 2 (acordo) em produção desde a v13.56.0 (26/12/2026), testadas só em página simulada. Melhorias de 29/12/2026 e T11 (“Preencher pela conversa”) na seção 7. Falta a T10: teste no RD e no ER reais, aprovação e piloto. D5 adiada e D8 pendente
**Data:** 2026-12-26
**Base analisada:** `paymobifin-assistente.user.js` da release 13.55.0. O código é o mesmo da `development`, onde o `@version` continua 13.54.1: o número de cada release fica só na `main`. Análise por leitura do código, sem execução no RD ou no ER.
**Documentos:** `docs/painel-rd/especificacao.md` (PRD, com os códigos B, F, R e P) e `DESIGN.md`.

Este plano detalha a **entrega 1 (consulta)**. A **entrega 2 (acordo)** foi adiantada a pedido do responsável, já está no script e tem a situação na seção 7. A **entrega 3 (gravação)** está resumida lá e será planejada depois do piloto.

---

## 1. Regras desta funcionalidade

Valem acima da autonomia de Categoria A do `instructions.md`, por decisão do responsável pela tarefa:

1. **Pedir aprovação antes de** cada commit, push e PR. Nada de merge automático.
2. **Uma tarefa por sessão.** Apresentar o plano da tarefa, esperar o ok, implementar, mostrar o resultado e parar.
3. **PR sempre como rascunho e com o rótulo `sem-auto-merge`.** O `validate-pr.yml` faz merge automático de PR de Categoria A que não esteja assim.
4. **Não mexer** na análise e no encerramento com IA do RD, no painel atual do script na tela do ER nem nos dados salvos, fora do que a tarefa disser.
5. **Só consulta ao ER.** Nenhuma requisição que altere dados. Não encerrar protocolo.
6. **Dados reais nunca** em código, teste, log, commit, PR ou print. O repositório é público. Testes automáticos usam dados fictícios.
7. **Dados do cliente só em memória.** Nada em `GM_setValue`, Pusher ou Gemini. **Duas exceções:** o Fôlego fechado no histórico, sem CPF (D9), e o texto da conversa enviado ao Gemini, só no clique em “Preencher pela conversa” e sem nome, CPF, telefone e e-mail do cliente (D10).
8. Se algo do plano não bater com o código, **parar e perguntar**.
9. **Até a T10, os testes são locais:** sem push, PR nem merge. Os commits ficam só no computador, na `feature/painel-rd`, cada um com aprovação. As regras de PR acima valem a partir da T10. **Exceções:** a T3 e a T2 foram publicadas em 26/12/2026, a pedido do responsável, em PRs para a `feature/painel-rd`. No mesmo dia, ele autorizou executar de uma vez a T4 a T8 e o acordo, na `feature/painel-rd-t4-consulta-e-acordo`, e depois pediu o PR único dessa branch para a `feature/painel-rd` (#230). Também a pedido dele, a documentação da T10 e o PR para a `development` foram feitos antes do teste real.

### Nome Parcela Já

O painel novo já nasce como **Parcela Já**. O nome antigo permanece no resto até existir uma tarefa própria. **Não alterar agora:**

| Item | Motivo |
|---|---|
| `@name` e `@namespace` | O Tampermonkey identifica o script por eles. Mudar cria outro script, sem os dados salvos |
| Nome do arquivo, do repositório, `@updateURL`, `@downloadURL` | Quebra a atualização da equipe |
| `RD_CATEGORIAS` | São textos exatos das opções do RD |
| Chaves de armazenamento | Perda de dados |
| Textos de versão conferidos pelo `validate-pr.yml` | Reprova o PR |

---

## 2. Decisões que liberam tarefas

| # | Decisão | Libera | Recomendação | Resposta |
|---|---|---|---|---|
| D1 | Criar as chaves `rnPos` e `rnMin` (posição e minimizado) | T3 | Autorizar | Aprovado em 26/12/2026 |
| D2 | Aceitar que cada "Ver parcelas" abra um protocolo no ER, como o painel atual já faz | T7 | Aceitar, só por clique | Aprovado em 26/12/2026 |
| D3 | Mover as funções puras do CAC para um escopo comum, no mesmo arquivo | T7 | Autorizar, em PR separado e sem mudar comportamento | Aprovado em 26/12/2026 |
| D4 | Criar pasta `tests/` com testes em Node, sem dependências | T2 | Autorizar | Aprovado em 26/12/2026 |
| D5 | Guardar os números das propostas renegociadas, colados do planilhão | Funcionalidade futura | Retomar com a detecção de renegociados | Adiada em 26/12/2026 |
| D6 | Usar a branch de integração `feature/painel-rd` | T0 | Autorizar | Aprovado em 26/12/2026 |
| D7 | Criar a chave `rnTam` (tamanho do painel) | T3 | Autorizar | Aprovado em 26/12/2026 |
| D8 | Criar uma chave nova para o limite de dias da entrada (1 a 60, padrão 20) | Entrega 2 | Autorizar, por navegador, como as demais do painel | **Pendente** |
| D9 | Registrar no histórico (`mfAcordos`) o Fôlego fechado no RD, sem CPF, como o painel do ER já faz | Entrega 2 | Autorizar: sem isso, a equipe não vê o acordo em aberto | Aprovado em 29/12/2026 |
| D10 | Enviar a conversa ao Gemini para preencher o acordo, sem nome, CPF, telefone e e-mail do cliente, com a mesma chave do “Encerrar com IA” | T11 | Autorizar, só no clique. A chave é a do plano pago | Aprovado em 29/12/2026 |

D1, D3, D5, D7, D8, D9 e D10 são Categoria B (armazenamento, estrutura e segurança). As aprovações acima são do responsável por esta tarefa. O responsável informou em 26/12/2026 que o dono do repositório (`arthursoaress7`) lhe deu permissão total: não é preciso confirmar de novo antes dos PRs da T3 e da T7.

---

## 3. Branches

> **Situação em 29/12/2026:** a `feature/painel-rd` foi integrada à `development` (#232), chegou à produção na v13.56.0 e não existe mais. O PR das próximas tarefas vai para a `development`, com as mesmas regras da seção 1. O texto abaixo registra a decisão de 26/12/2026.

O PR de release leva para a produção **tudo** que está na `development`. Por isso as tarefas foram reunidas na `feature/painel-rd`, e não uma a uma na `development`.

**Decisão do responsável (26/12/2026):** a `development` recebe o painel completo **como ambiente de teste**, antes do teste no RD e no ER reais. **O PR de release só pode ser integrado depois da T10 e do piloto.** Até lá, ele também segura as outras mudanças da `development`; correção urgente vai por `hotfix/*`.

```
development
  └── feature/painel-rd              (integração)
        ├── feature/painel-rd-t2-...  (uma por tarefa, PR → feature/painel-rd)
        ├── feature/painel-rd-t3-...
        └── ...
feature/painel-rd → development      (um PR, para o teste real da T10)
development → main                   (PR de release, só depois da T10 e do piloto)
```

- O `validate-pr.yml` já aceita `feature/**` como destino. O `instructions.md` descreve PR direto para `development`, por isso a D6.
- Usar hífen, não barra, depois de `painel-rd`: o Git não permite `feature/painel-rd` e `feature/painel-rd/t2` juntas.
- Não mudar `@version` nem as URLs nas branches de tarefa.

**Para testar no navegador:** a versão de teste tem o mesmo `@name` e `@namespace` da oficial, então **substitui** a instalada e usa os mesmos dados. Usar um perfil separado do navegador e desligar a atualização automática do script nele. Quem já testa pela `development` não recebe o painel sozinho, porque o `@version` de lá não muda: reinstalar pela URL da `development`.

---

## 4. Desenho técnico

Novo módulo com prefixo **`rn`** (registrar no `instructions.md`), iniciado a partir de `iniciarRD()`.

| Parte | Responsabilidade | Não pode |
|---|---|---|
| **Conversa** (`rnConversa*`) | Ler contato, telefone, CPF e proposta citados e, no clique, a conversa inteira | Consultar o ER |
| **Dados** (`rnDados*`) | Buscar no ER e devolver um objeto simples | Tocar na tela |
| **IA** (`rnIa`) | Esconder os dados do cliente, montar o pedido e conferir cada trecho da resposta | Enviar, guardar ou tocar na tela |
| **Tela** (`rnTela*`) | Desenhar o painel e tratar cliques | Ler HTML do ER ou do RD |

Na troca para a VSOmnia, muda **Conversa**. Quando a régua entrar, muda **Dados**.

### Objeto do cliente

```js
{
  fonte: 'ER',
  contrato: 'original',
  consultadoEm: 0,
  proposta: '', situacao: '', data: '', nome: '', cpf: '', imei: '', filial: '', vendedor: '',
  parcelas: null,      // null = ainda não consultadas
  avisos: []
}
```

O objeto não diz se o contrato foi renegociado: a entrega 1 não detecta isso (ver seção 7).

### O que reaproveitar

Linhas da 13.55.0, antes do painel, só como referência: localizar sempre pelo nome.

| Necessidade | Já existe | Linha |
|---|---|---|
| Topo da conversa e telefone | `cabecalho`, `vigiarTopo`, `telefoneDaConversa` | 10461 a 10510 |
| Mensagens, CPF e proposta | `lerMensagens`, `cpfDe`, `propostaDe` | 10536 a 10600 |
| Requisição ao ER pelo RD | `erReq` | 10733 |
| Busca na Mesa | `erMesa` | 10784 |
| Cadastro e vendedor | `erCadastro`, `erVendedor` | 10838, 10828 |
| Leitura do IMEI | trecho do detalhe da proposta | 3449 |
| Parcelas e cálculo do atraso | `cacParcelas`, `cacCalcular` | 6036, 6051 |
| Arrastar o painel | `aplicarPosicao` | 2571 |

As funções da faixa 10461 a 11000 estão dentro de `iniciarRD()`. As do CAC estavam dentro de `iniciarPainel()` e **não eram visíveis no RD**: foi o motivo da D3. Desde a T7, ficam no escopo comum do script.

### Pontos de atenção encontrados no código

- **`escolherProposta` decide sozinha.** No painel, quem escolhe é a pessoa (B4 e B5). Usar só para destacar.
- **`cacAbrir` escolhe o contrato mais atrasado** quando há vários. No painel, mostrar qual contrato está na tela e deixar escolher (F7).
- **`cacPosicaoGeral` usa POST.** O painel não precisa dela: usar o caminho `CentralCompras`, por GET.
- **CAC só pelo CPF.** A conta da Mesa não pesquisa o CAC pelo nome. Usar o CPF que veio do cadastro.
- **O ER aceita uma conta por vez no navegador.** Se a sessão for da conta master, a Mesa responde "Aprovador não cadastrado": mostrar o aviso, sem trocar de conta.
- **O CAC pode exigir confirmação de identidade** (`strValidarDadosCliente === 'S'`). Mostrar o aviso e não insistir.
- **O telefone do topo demora a trocar** quando a conversa muda. `telefoneDaConversa` já trata isso.
- **Resposta atrasada.** Se a conversa mudar durante a consulta, a resposta antiga deve ser descartada (F8). Usar um número de sequência por busca.

---

## 5. Tarefas da entrega 1

| Tarefa | Entrega | Depende de |
|---|---|---|
| T0 | Documentos e demanda registrados | D6 |
| T1 | Protótipo isolado | T0 |
| T2 | Base de testes | T0, D4 |
| T3 | Painel vazio no RD | T1 aprovado, D1, D7 |
| T4 | Leitura da conversa | T3 |
| T5 | Busca e escolha do cliente | T4 |
| T6 | Ficha do cliente | T5 |
| T7 | Parcelas e atraso | T6, D2, D3 |
| T8 | Avisos e erros | T7 |
| T10 | Homologação e documentação | T8 |

### T0 — Preparar o repositório

- Atualizar a `development` local e criar `feature/painel-rd`.
- Incluir `docs/painel-rd/especificacao.md`, `docs/painel-rd/plano.md` e `DESIGN.md`.
- Registrar a demanda no `PRIORIDADES.md` e apontar os documentos no `CLAUDE.md` do projeto, com as regras da seção 1.
- Sugerir a inclusão do `PaymobiFin-Assistente` na tabela de projetos de `C:\dev\CLAUDE.md` (arquivo fora do repositório: só com ok).

**Pronto quando:** o diff tem só documentação e nenhum dado de cliente.

### T1 — Protótipo isolado

- Um único arquivo, `prototipos/painel-rd/index.html`, na branch `feature/painel-rd`. Seguir as regras de `prototipos/README.md` e incluir o protótipo na tabela de lá, como "em teste".
- Levar para dentro do arquivo só os tokens e classes usados. Não copiar o zip do design system para o repositório.
- A página imita uma conversa genérica, sem copiar a tela do RD, com o painel por cima.
- Dados fictícios e nenhum acesso a ER, RD ou internet.
- Estados: vazio, CPF sugerido, buscando, lista de escolha, ficha, parcelas, sessão expirada, nenhum resultado e minimizado.
- Um seletor fora do painel para trocar de estado.
- Responsividade, conforme o `DESIGN.md`:
  - layout interno pela largura do painel (`@container`); viewport só para limitar o painel à janela;
  - 360px de largura, máximos de `calc(100vw - 16px)` e `calc(100vh - 16px)`, rolagem interna e topo sempre visível;
  - busca em uma linha; abaixo de 340px, campos e botões empilhados;
  - nome e filial quebram linha; CPF, valores e datas não;
  - o painel volta para dentro da tela ao reduzir a janela; texto de no mínimo 13px e sem rolagem horizontal.
- Redimensionar pelas bordas (P6), conforme o `DESIGN.md`, com o tamanho guardado só em memória. Testar cada alça no mínimo, no máximo e perto das quatro bordas da tela, com a lista de parcelas aberta.
- Testar em 1920x1080, 1366x768, 1024x768, 683x768 e 320x568, com zoom de 100%, 125% e 150%, usando nome longo, 48 parcelas e avisos abertos.

**Pronto quando:** todos os estados foram vistos nos tamanhos e zooms acima, o teclado funciona, o painel segue o `DESIGN.md` e **você aprovou o visual**.

**Situação:** concluída. Visual aprovado em 26/12/2026.

### T2 — Base de testes

- `tests/` com o executor nativo do Node (`node --test`), sem instalar pacotes.
- Forma de testar funções puras sem dividir o script: blocos entre marcadores `/* rn:puro:inicio */` e `/* rn:puro:fim */`, lidos pelo teste.
- Primeiro teste: formatação e validação de CPF.
- Não alterar `.github/workflows/`. Incluir os testes no CI é outra autorização.

**Pronto quando:** o teste passa, falha ao quebrar a função de propósito e `node --check` passa.

**Situação:** implementada em 26/12/2026. Testa `fmtCpf` e `cpfValido`, as mesmas funções da análise com IA. Integrada à `feature/painel-rd` pelo PR #229.

### T3 — Painel vazio no RD

- Criar o painel em Shadow DOM, só na janela principal de `app.tallos.com.br`.
- Arrastar, mover com as setas, minimizar, reabrir e lembrar a posição (P1, P2, P4, P5).
- Reposicionar se a janela diminuir.
- Redimensionar pelas bordas (P6), como no protótipo:
  - salvar em `rnTam` só ao soltar a alça ou a tecla, nunca durante o arraste; formato `{ w, h }`, com `null` na medida que estiver no padrão;
  - duplo clique na alça apaga a chave; Esc não salva nada;
  - puxar pela esquerda muda também a posição: salvar `rnPos` no mesmo momento;
  - janela menor ajusta só a exibição, sem alterar a chave.
- Usar o redimensionamento do painel atual (`tamPainel`) só como referência, sem alterá-lo.
- Não criar o painel duas vezes.

**Pronto quando:** funciona no RD, a página não muda de aparência com ou sem o painel e o `#mf-rd` continua igual.

**Situação:** concluída. Testada em página simulada e aprovada pelo responsável em 26/12/2026. Integrada pelo PR #228. O botão "Buscar" funciona desde a T5. O de configurações entrou com o acordo, com o limite de dias só em memória até a D8. Falta conferir no RD real.

### T4 — Leitura da conversa

- Sugerir CPF e proposta citados e preencher o Número Contato (B2, B6).
- Identificar a conversa por nome **e** telefone: dois contatos podem ter o mesmo nome.
- Limpar o painel ao trocar de conversa (P3).
- Nenhuma consulta ao ER nesta tarefa.

**Testes:** CPF com e sem pontuação, CPF inválido, telefone que parece CPF, mais de um CPF e conversa sem dados.

**Pronto quando:** cinco trocas rápidas de conversa não deixam dado da anterior.

**Situação:** implementada em 26/12/2026. Testada em página simulada, inclusive com cinco trocas rápidas. Falta conferir no RD real.

### T5 — Busca e escolha

- CPF, proposta ou nome, com consulta só no clique (B1, B3). **Nunca pelo telefone.**
- Nome sempre mostra lista. CPF com várias propostas destaca a efetivada mais recente (B4, B5).
- Descartar resposta atrasada (F8).
- Confirmar no ER real como `erMesa` responde à busca por nome. O código indica que aceita, mas isso não foi testado.

**Testes:** nenhum resultado, uma proposta, várias propostas, homônimos, resposta fora de ordem e sessão expirada, com HTML fictício.

**Pronto quando:** cada caso mostra a tela certa e nenhuma busca por telefone é possível.

**Situação:** implementada em 26/12/2026. Todos os casos passaram em página simulada. A busca por nome no ER real continua a confirmar.

### T6 — Ficha do cliente

- Montar o objeto do cliente e mostrar os campos de F1, com fonte e hora (F4).
- Campo ausente fica em branco, com aviso (F5). Copiar por campo (F6).
- Conferir se o CPF do cadastro é o mesmo do CPF buscado. Se não for, não mostrar a ficha.

**Pronto quando:** os campos batem com o ER em três clientes conferidos por você na tela, sem registrar os dados.

**Situação:** implementada em 26/12/2026 e testada em página simulada. Falta conferir os três clientes no ER real.

### T7 — Parcelas e atraso

Dois PRs:

1. **Mover, sem mudar.** Levar `cacParcelas`, `cacCalcular` e as funções puras de que dependem para um escopo comum do mesmo arquivo. Escrever os testes antes e provar que o resultado é igual. O CAC do painel atual tem que continuar idêntico.
2. **Usar no RD.** Botão "Ver parcelas" com o caminho somente GET: `CentralPesquisaCliente`, `BuscaCartao`, `CentralCompras` e `DetalheCompra` (F2, F3, F7, F9). A lista de parcelas (F9) usa o que `cacParcelas` já devolve, sem outra consulta.

- Avisar no botão que a consulta abre um protocolo no ER.
- Bloquear clique repetido e reaproveitar o resultado enquanto a ficha estiver aberta.

**Testes:** sem atraso, com atraso, parcela paga no meio, saldo parcial, dois contratos e tabela ausente.

**Pronto quando:** valor, atraso e vencimento batem com o CAC em três clientes, e um clique abre no máximo um protocolo.

**Situação:** passo 1 (mover) feito em 26/12/2026: 13 funções, texto igual, com a versão antiga e a nova comparadas em 20.000 casos gerados e em 4 consultas do painel do ER em página simulada. Passo 2 (usar no RD) feito no mesmo dia, testado em página simulada. Os dois passos foram commits separados e entraram juntos no PR #230. Falta conferir os três clientes e o número de protocolos no ER real.

### T8 — Avisos e erros

- Mensagens de erro da especificação.
- Aviso único em toda ficha (R2): "Dados do contrato original (ER). Se o contrato já foi renegociado, estes valores não valem: consulte a régua."
- Não detectar renegociação nem deduzi-la do histórico de negociações, do Pusher, das mensagens ou da aba `Negociação`.

**Pronto quando:** cada mensagem foi provocada e vista, toda ficha tem o aviso e nenhuma diz se o contrato foi renegociado.

**Situação:** implementada em 26/12/2026. Um teste em página simulada provoca cada mensagem. Falta ver as mensagens no ER real.

### T9 — Retirada da entrega 1

A verificação de renegociados virou funcionalidade futura (seção 7). O número não será reutilizado.

### T10 — Homologação

- Passar todos os critérios de aceite da entrega 1 da especificação.
- Conferir se a análise e o encerramento com IA e o painel atual continuam funcionando.
- Atualizar `docs/script/` (novo documento do módulo `rn`), a tabela de prefixos e chaves do `instructions.md`, o `README.md` e o `PRIORIDADES.md`.
- Atualizar a situação do protótipo em `prototipos/README.md` (aprovado ou descartado).
- PR de `feature/painel-rd` para `development`, em rascunho.
- Piloto com uma ou duas pessoas antes do PR de release.

**Pronto quando:** você testou, aprovou e os testes e a validação passaram, com o resultado mostrado.

**Situação:** em andamento. Documentação atualizada em 29/12/2026. O painel chegou à produção na v13.56.0, antes do teste real. Faltam o teste no RD e no ER reais, a sua aprovação e o piloto, já com as melhorias de 29/12/2026.

---

## 6. Como pedir ao Claude Code

Abrir em `C:\dev\PaymobiFin-Assistente`, **uma sessão por tarefa**, em modo plano.

**Primeira sessão (T0):**

```
Leia CLAUDE.md, instructions.md, docs/painel-rd/especificacao.md,
docs/painel-rd/plano.md e DESIGN.md.
Execute só a tarefa T0. Antes de alterar qualquer arquivo, mostre o plano
da tarefa e espere meu ok. As regras da seção 1 do plano prevalecem sobre a
autonomia da Categoria A: não faça commit, push nem PR sem eu aprovar.
```

**Demais tarefas:**

```
Leia docs/painel-rd/plano.md e execute só a tarefa T<n>.
Confira se as dependências e decisões dela estão liberadas; se não, pare.
Leia o código envolvido, mostre o plano da tarefa e espere meu ok.
Ao terminar, mostre o diff, o resultado real dos testes, o que não foi
possível testar e como eu confiro no navegador. Não faça commit sem
eu aprovar.
```

**Revisão, em sessão nova:**

```
Revise o diff da branch atual contra docs/painel-rd/especificacao.md, a
tarefa T<n> do plano e DESIGN.md. Procure dado de cliente exposto, mistura
de dados entre conversas, requisição que altere o ER e mudança fora do
escopo. Só aponte os problemas; não corrija.
```

---

## 7. Entregas seguintes

**Entrega 2, acordo no RD.** `atLinhas()` depende de campos e variáveis do painel atual e não pôde ser reaproveitada. As regras do protótipo foram levadas ao script, com testes que comparam as linhas dos dois painéis.

**Situação:** acordo levado do protótipo ao script em 26/12/2026, a pedido do responsável, e integrado pelo PR #230. Testado em página simulada; falta conferir no RD e no ER reais. O uso real da entrega 1 ainda não foi avaliado.

- **Melhorias de 29/12/2026**, aprovadas pelo responsável e feitas de uma vez, com PR para a `development`:
  - um acordo por conversa, guardado só em memória: trocar de conversa não descarta mais;
  - saldo do simulador pela soma das parcelas em aberto, quando os valores são diferentes;
  - Fôlego fechado no histórico (D9);
  - data da renegociação, aviso de operação, tratamento sem padrão, texto apagado em branco e FPD em branco na dúvida;
  - interface nova: cabeçalho e rodapé presos, etapa atual com nome, plano em linhas que abrem e resultado do simulador antes das datas.
- **T11, “Preencher pela conversa” (29/12/2026)**, aprovada pelo responsável (D10), com PR para a `development`:
  - a pessoa clica, a IA lê o atendimento e o painel preenche o Pedido, o Liberado (pela resposta da equipe) ou o Fôlego. Requisitos: I1 a I10 da especificação;
  - usa a **mesma chave** do Gemini do “Encerrar com IA”, pela mesma função (`perguntarIA`). Não há outra chave nem outro campo;
  - muda duas regras: a conversa pode ir ao Gemini sem os dados do cliente, e o Liberado aceita a resposta da equipe na conversa (L1);
  - **testada só em página simulada, com um Gemini falso.** A confirmar no RD real: se o painel alcança as mensagens antigas, como aparecem áudio e foto, e se a IA acerta em conversas de verdade.
- **Duplicação temporária das regras.** As do acordo ficam em `rnAcordo`. Vieram do protótipo em 26/12/2026 e, desde então, só mudam no script. As do painel atual (`atLinhas()`, `atMontarPlano()`, `atRegistrar()`, `NG_MODALIDADES`) não foram alteradas. Enquanto as duas existirem, mudança de regra ou de coluna vale nos dois lugares. `tests/painel-rd-colunas.test.mjs` compara as colunas e as linhas copiadas pelos dois painéis e falha se elas se separarem.
- **Unificar depois:** separar as regras do painel atual da tela é outra tarefa, com autorização própria.
- **Protótipo do fluxo** em `prototipos/painel-rd/index.html`, com as regras da Renegociação consolidadas em 26/12/2026 (A1 a A7, V1 a V8, S1 a S11, G1 a G7, L1 a L4 e E1 a E7 da especificação). Aprovado em 26/12/2026. Sem PIX semanal/automático.
- **Testes das regras** em `tests/painel-rd-simulador.test.mjs`, só com o Node. Leem as funções do script, não mais as do protótipo.
- **D8 pendente:** a chave nova para o limite de dias. Até a resposta, o limite de 20 dias só muda em memória, no protótipo e no script: volta ao padrão ao recarregar.
- **Diferenças decididas em relação ao painel atual.** A comparação das linhas geradas precisa considerá-las:

| Ponto | Painel atual | Painel do RD |
|---|---|---|
| CPF | Opcional | Obrigatório, também no Fôlego |
| FPD | Olha só o saldo da 1ª parcela | 1ª vencida e nenhum pagamento em nenhuma parcela |
| Quantidade solicitada | Obrigatória | Opcional; a frase muda sem ela |
| Uma parcela só | Aceita na Renegociação | Só no Fôlego |
| Datas | Digitadas | Calculadas pela data escolhida e pelo limite, e editáveis |
| Liberado vazio | Vale o solicitado | Nunca herda valor, quantidade nem entrada do pedido |
| Dia 31 depois de mês curto | Fica no dia menor (28/02, 28/03) | Volta ao dia original (28/02, 31/03) |
| “Parcelas específicas” | Nome atual | “Somente parcelas em atraso”; mesma chave e mesmo texto na planilha |
| Excel | Sem conferência | Conferência opcional, com aviso |
| Valor Pago da entrada | O valor previsto | O realmente pago |
| Validade do PIX | Só o texto | “Válido até” e “Acordo vencido” |
| Confirmação e pagamento ao cliente | Texto atual | Linhas novas, só na Renegociação |
| Linhas da Renegociação | Sem exigir a entrada paga | Exigem data e valor da entrada paga |
| Campo obrigatório vazio | Pede confirmação ao copiar | Bloqueia a cópia (Renegociação) |
| Textos personalizados em Configurações | Usa | Ainda não usa: vale o texto padrão |
| Tratamento na confirmação | Vem com “Senhor” | A pessoa escolhe: nenhum vem marcado |

- **A conferência com o Excel é opcional enquanto a calculadora está em teste.** Nada trava por causa dela.
- **O Fôlego depende da calculadora de débito**, que fica para a etapa seguinte. Até lá, o “Valor total com juros” é digitado à mão.
- **Contrato já renegociado (R4):** as sugestões do acordo vêm do contrato original. O script só avisa e deixa os campos editáveis: a detecção continua adiada (D5).
- **Pendências P3.7-A a P3.7-F** continuam como no painel atual e não foram corrigidas no protótipo.

**Entrega 3, gravação.** Lista do SharePoint e fluxo padrão do Power Automate, primeiro em uma cópia do planilhão. Depende da escolha do arquivo oficial e do aval sobre os dados.

**Detecção de contratos renegociados (futura, sem data).** Depende da D5 ou da integração com a régua.

- **Só a régua ou a aba `Renegociação` do planilhão provam** que um contrato foi renegociado. Histórico de negociações, Pusher, mensagens e aba `Negociação` não provam: nunca usar para isso.
- **Acordo pedido sobre contrato renegociado se refere ao contrato renegociado**, nunca ao original do ER (R4 da especificação).
- Se for pela aba `Renegociação` colada: guardar só os números das propostas e a data da colagem. Proposta fora da lista não prova que não houve renegociação, porque a colagem pode estar desatualizada.

**Tarefas à parte:**

- Remover a modalidade PIX semanal/automático do script, em outro PR, seguindo o padrão de `NG_MOD_REMOVIDAS` para os registros antigos continuarem legíveis. Manter a chave PIX e os dados de pagamento das mensagens.
- **Guardar o acordo ao recarregar a página e lembrar o vencimento dos 5 dias úteis**, ligado aos Lembretes (P3.7-E e P3.7-F). **Exige autorização:** muda o armazenamento e envolve dados do cliente. Até lá, o acordo some ao recarregar, e “Acordo vencido” só aparece se a pessoa informar “PIX enviado em”.
- **Levar os textos novos de confirmação e pagamento da Renegociação para o painel atual.** Até lá, os dois painéis mandam textos diferentes.
- Troca do nome PaymobiFin para Parcela Já no restante do script.
- Repositório privado: só depois de testar um novo endereço de atualização. A equipe e o `validate-pr.yml` dependem do endereço atual.
- Integração com a régua.
