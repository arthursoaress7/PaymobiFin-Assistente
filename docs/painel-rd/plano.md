# Plano — Painel de negociação no RD (Parcela Já)

**Status:** decisões da entrega 1 aprovadas em 26/12/2026 (D5 pendente). Cada tarefa ainda exige aprovação do plano dela
**Data:** 2026-12-26
**Base analisada:** `paymobifin-assistente.user.js` 13.55.0 (`development`). Análise por leitura do código, sem execução no RD ou no ER.
**Documentos:** `docs/painel-rd/especificacao.md` (PRD, com os códigos B, F, R e P) e `DESIGN.md`.

Este plano detalha a **entrega 1 (consulta)**. As entregas 2 e 3 estão resumidas no fim e serão planejadas depois do piloto.

---

## 1. Regras desta funcionalidade

Valem acima da autonomia de Categoria A do `instructions.md`, por decisão do responsável pela tarefa:

1. **Pedir aprovação antes de** cada commit, push e PR. Nada de merge automático.
2. **Uma tarefa por sessão.** Apresentar o plano da tarefa, esperar o ok, implementar, mostrar o resultado e parar.
3. **PR sempre como rascunho e com o rótulo `sem-auto-merge`.** O `validate-pr.yml` faz merge automático de PR de Categoria A que não esteja assim.
4. **Não mexer** na análise e no encerramento com IA do RD, no painel do ER nem nos dados salvos, fora do que a tarefa disser.
5. **Só consulta ao ER.** Nenhuma requisição que altere dados. Não encerrar protocolo.
6. **Dados reais nunca** em código, teste, log, commit, PR ou print. O repositório é público. Testes automáticos usam dados fictícios.
7. **Dados do cliente só em memória.** Nada em `GM_setValue`, Pusher ou Gemini.
8. Se algo do plano não bater com o código, **parar e perguntar**.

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
| D2 | Aceitar que cada "Ver parcelas" abra um protocolo no ER, como o painel do ER já faz | T7 | Aceitar, só por clique | Aprovado em 26/12/2026 |
| D3 | Mover as funções puras do CAC para um escopo comum, no mesmo arquivo | T7 | Autorizar, em PR separado e sem mudar comportamento | Aprovado em 26/12/2026 |
| D4 | Criar pasta `tests/` com testes em Node, sem dependências | T2 | Autorizar | Aprovado em 26/12/2026 |
| D5 | Guardar os números das propostas renegociadas, colados do planilhão | T9 | Decidir depois do T8 | Pendente |
| D6 | Usar a branch de integração `feature/painel-rd` | T0 | Autorizar | Aprovado em 26/12/2026 |

D1, D3 e D5 são Categoria B (armazenamento e estrutura). As aprovações acima são do responsável por esta tarefa. Antes do PR da T3 e da T7, confirmar também com o dono do repositório (`arthursoaress7`).

---

## 3. Branches

O PR de release leva para a produção **tudo** que está na `development`. Se as tarefas entrarem uma a uma lá, a equipe pode receber um painel incompleto.

```
development
  └── feature/painel-rd              (integração)
        ├── feature/painel-rd-t2-...  (uma por tarefa, PR → feature/painel-rd)
        ├── feature/painel-rd-t3-...
        └── ...
feature/painel-rd → development      (um PR, depois do T10)
```

- O `validate-pr.yml` já aceita `feature/**` como destino. O `instructions.md` descreve PR direto para `development`, por isso a D6.
- Usar hífen, não barra, depois de `painel-rd`: o Git não permite `feature/painel-rd` e `feature/painel-rd/t2` juntas.
- Não mudar `@version` nem as URLs nas branches de tarefa.

**Para testar no navegador:** a versão de teste tem o mesmo `@name` e `@namespace` da oficial, então **substitui** a instalada e usa os mesmos dados. Usar um perfil separado do navegador e desligar a atualização automática do script nele.

---

## 4. Desenho técnico

Novo módulo com prefixo **`rn`** (registrar no `instructions.md`), iniciado a partir de `iniciarRD()`.

| Parte | Responsabilidade | Não pode |
|---|---|---|
| **Conversa** (`rnConversa*`) | Ler contato, telefone, CPF e proposta citados | Consultar o ER |
| **Dados** (`rnDados*`) | Buscar no ER e devolver um objeto simples | Tocar na tela |
| **Tela** (`rnTela*`) | Desenhar o painel e tratar cliques | Ler HTML do ER ou do RD |

Na troca para a VSOmnia, muda **Conversa**. Quando a régua entrar, muda **Dados**.

### Objeto do cliente

```js
{
  fonte: 'ER',
  contrato: 'original',
  consultadoEm: 0,
  proposta: '', situacao: '', data: '', nome: '', cpf: '', imei: '', filial: '', vendedor: '',
  renegociado: null,   // true, false ou null (não verificado)
  parcelas: null,      // null = ainda não consultadas
  avisos: []
}
```

`renegociado` só vale `false` se houver uma verificação de verdade. Sem ela, fica `null`.

### O que reaproveitar

Linhas da 13.55.0, só como referência: localizar sempre pelo nome.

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

As funções da faixa 10461 a 11000 estão dentro de `iniciarRD()`. As do CAC estão dentro de `iniciarPainel()` e **não são visíveis no RD**: é o motivo da D3.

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
| T3 | Painel vazio no RD | T1 aprovado, D1 |
| T4 | Leitura da conversa | T3 |
| T5 | Busca e escolha do cliente | T4 |
| T6 | Ficha do cliente | T5 |
| T7 | Parcelas e atraso | T6, D2, D3 |
| T8 | Avisos e erros | T7 |
| T9 | Verificação de renegociados (opcional) | T8, D5 |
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
- Estados: vazio, CPF sugerido, buscando, lista de escolha, ficha, parcelas, renegociado, não verificado, sessão expirada, nenhum resultado e minimizado.
- Um seletor fora do painel para trocar de estado.

**Pronto quando:** todos os estados foram vistos em tela cheia e em janela de 1024px, o teclado funciona, o painel segue o `DESIGN.md` e **você aprovou o visual**.

### T2 — Base de testes

- `tests/` com o executor nativo do Node (`node --test`), sem instalar pacotes.
- Forma de testar funções puras sem dividir o script: blocos entre marcadores `/* rn:puro:inicio */` e `/* rn:puro:fim */`, lidos pelo teste.
- Primeiro teste: formatação e validação de CPF.
- Não alterar `.github/workflows/`. Incluir os testes no CI é outra autorização.

**Pronto quando:** o teste passa, falha ao quebrar a função de propósito e `node --check` passa.

### T3 — Painel vazio no RD

- Criar o painel em Shadow DOM, só na janela principal de `app.tallos.com.br`.
- Arrastar, mover com as setas, minimizar, reabrir e lembrar a posição (P1, P2, P4, P5).
- Reposicionar se a janela diminuir.
- Não criar o painel duas vezes.

**Pronto quando:** funciona no RD, a página não muda de aparência com ou sem o painel e o `#mf-rd` continua igual.

### T4 — Leitura da conversa

- Sugerir CPF e proposta citados e preencher o Número Contato (B2, B6).
- Identificar a conversa por nome **e** telefone: dois contatos podem ter o mesmo nome.
- Limpar o painel ao trocar de conversa (P3).
- Nenhuma consulta ao ER nesta tarefa.

**Testes:** CPF com e sem pontuação, CPF inválido, telefone que parece CPF, mais de um CPF e conversa sem dados.

**Pronto quando:** cinco trocas rápidas de conversa não deixam dado da anterior.

### T5 — Busca e escolha

- CPF, proposta ou nome, com consulta só no clique (B1, B3). **Nunca pelo telefone.**
- Nome sempre mostra lista. CPF com várias propostas destaca a efetivada mais recente (B4, B5).
- Descartar resposta atrasada (F8).
- Confirmar no ER real como `erMesa` responde à busca por nome. O código indica que aceita, mas isso não foi testado.

**Testes:** nenhum resultado, uma proposta, várias propostas, homônimos, resposta fora de ordem e sessão expirada, com HTML fictício.

**Pronto quando:** cada caso mostra a tela certa e nenhuma busca por telefone é possível.

### T6 — Ficha do cliente

- Montar o objeto do cliente e mostrar os campos de F1, com fonte e hora (F4).
- Campo ausente fica em branco, com aviso (F5). Copiar por campo (F6).
- Conferir se o CPF do cadastro é o mesmo do CPF buscado. Se não for, não mostrar a ficha.

**Pronto quando:** os campos batem com o ER em três clientes conferidos por você na tela, sem registrar os dados.

### T7 — Parcelas e atraso

Dois PRs:

1. **Mover, sem mudar.** Levar `cacParcelas`, `cacCalcular` e as funções puras de que dependem para um escopo comum do mesmo arquivo. Escrever os testes antes e provar que o resultado é igual. O CAC do painel do ER tem que continuar idêntico.
2. **Usar no RD.** Botão "Ver parcelas" com o caminho somente GET: `CentralPesquisaCliente`, `BuscaCartao`, `CentralCompras` e `DetalheCompra` (F2, F3, F7).

- Avisar no botão que a consulta abre um protocolo no ER.
- Bloquear clique repetido e reaproveitar o resultado enquanto a ficha estiver aberta.

**Testes:** sem atraso, com atraso, parcela paga no meio, saldo parcial, dois contratos e tabela ausente.

**Pronto quando:** valor, atraso e vencimento batem com o CAC em três clientes, e um clique abre no máximo um protocolo.

### T8 — Avisos e erros

- Mensagens de erro da especificação.
- "Renegociação não verificada" em toda ficha, enquanto não houver verificação (R2).
- Com `renegociado: true`, não oferecer os valores para um novo acordo (R1, R3). Testar com dado fictício.

**Pronto quando:** cada mensagem foi provocada e vista, e nenhum cliente aparece como "não renegociado" sem verificação.

### T9 — Renegociados pelo planilhão (opcional)

- Colar a aba `Renegociação` e guardar **só os números das propostas** e a data da colagem.
- Proposta na lista: `renegociado: true`. Fora da lista: continua `null`, porque a colagem pode estar desatualizada.

**Pronto quando:** CPF, nome e telefone colados não ficam em nenhum armazenamento.

### T10 — Homologação

- Passar todos os critérios de aceite da entrega 1 da especificação.
- Conferir se a análise e o encerramento com IA e o painel do ER continuam funcionando.
- Atualizar `docs/script/` (novo documento do módulo `rn`), a tabela de prefixos e chaves do `instructions.md`, o `README.md` e o `PRIORIDADES.md`.
- Atualizar a situação do protótipo em `prototipos/README.md` (aprovado ou descartado).
- PR de `feature/painel-rd` para `development`, em rascunho.
- Piloto com uma ou duas pessoas antes do PR de release.

**Pronto quando:** você testou, aprovou e os testes e a validação passaram, com o resultado mostrado.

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

**Entrega 2, acordo no RD.** O ponto difícil é que `atLinhas()` (linha 8004) depende de campos e variáveis do painel do ER. O planejamento começa por separar as regras (parcelas, textos e colunas) da tela, com testes que comparem as linhas geradas antes e depois. Depende da validação da regra de vencimento.

**Entrega 3, gravação.** Lista do SharePoint e fluxo padrão do Power Automate, primeiro em uma cópia do planilhão. Depende da escolha do arquivo oficial e do aval sobre os dados.

**Tarefas à parte:**

- Troca do nome PaymobiFin para Parcela Já no restante do script.
- Repositório privado: só depois de testar um novo endereço de atualização. A equipe e o `validate-pr.yml` dependem do endereço atual.
- Integração com a régua.
