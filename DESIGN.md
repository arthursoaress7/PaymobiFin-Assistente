# DESIGN.md — Painel de negociação no RD (Parcela Já)

> Resumo do design system **Parcela Já** para o painel que roda sobre o RD.
> Fonte completa: `C:\dev\Parcela Já.zip` (`README.md`, `tokens.css`, `components/`). Em caso de dúvida, vale o design system.
> Este arquivo vale só para o painel novo. O painel atual, na tela do ER, continua com o visual dele.

## Atmosfera

Ferramenta de trabalho usada o dia todo, durante a conversa com o cliente. Quieta, legível e rápida de conferir. O número vem primeiro.

## Isolamento (obrigatório)

O painel roda dentro da página do RD, e o `tokens.css` original declara cores em `:root` e classes genéricas (`.corpo`, `.numero`, `.rotulo`, `.destaque`). Injetado direto, ele pode afetar o RD.

- Montar o painel em um **Shadow DOM** (`attachShadow`), com o CSS dentro dele.
- Trocar `:root` por `:host` ao levar os tokens. Não declarar nada em `:root`, `html` ou `body` do RD.
- Levar só os tokens e as classes `pj-*` usados. Não copiar as classes genéricas.
- Não usar `data-theme` no `<html>` do RD. A primeira versão tem só o tema claro.
- O CSS do RD não pode mudar o painel, e o do painel não pode mudar o RD.

## Cores

Usar sempre `var(--nome)`. Nunca escrever cor solta.

| Papel | Token | Valor |
|---|---|---|
| Topo do painel | `--verde-marca` | `#063628` |
| Texto sobre o topo | `--branco-marca` | `#ffffff` |
| Contorno do painel | `--dourado` | `#eaa41d` |
| Texto sobre dourado | `--verde-profundo` | `#042a1d` |
| Fundo do conteúdo | `--superficie` | `#ffffff` |
| Área agrupada, campo só leitura | `--superficie-alta` | `#e8efeb` |
| Texto | `--tinta` | `#0b241a` |
| Texto de apoio | `--tinta-suave` | `#4c6158` |
| Divisória | `--borda` | `#d3ddd7` |
| Contorno de campo | `--borda-controle` | `#6f857a` |
| Botão principal | `--acao` / `--acao-hover` / `--sobre-acao` | `#063628` / `#0f5540` / `#ffffff` |
| Link, botão de texto | `--link` | `#0b6b4a` |
| Foco | `--foco` | `#9a6200` |
| Sucesso | `--sucesso` / `--sucesso-fundo` | `#1f6b24` / `#e0f2e1` |
| Alerta | `--alerta` / `--alerta-fundo` | `#7a4d00` / `#fdf0d3` |
| Perigo | `--perigo` / `--perigo-fundo` | `#a8321a` / `#fde6df` |
| Informação | `--informacao` / `--informacao-fundo` | `#1b5a7d` / `#e0eff7` |

- `--dourado` nunca é texto em fundo claro.
- O verde da marca não significa "pago". Quem diz isso é `--sucesso`.
- Situação sempre tem ícone e palavra, nunca só cor.

## Tipografia

- Pilha: `"Fira Sans", "Segoe UI", system-ui, sans-serif`.
- Na primeira versão, **não embutir** os arquivos da Fira Sans: vale a fonte do sistema.
- Nada abaixo de 13px.
- Valores, datas, CPF e proposta com `pj-num` (`tabular-nums`).

| Uso | Estilo |
|---|---|
| Título do painel | 700 17px/24px |
| Texto, campo e botão | 400 15px/22px |
| Rótulo e selo | 600 13px/18px |
| Ajuda, fonte do dado | 400 13px/18px |

## Forma e espaço

- Espaços: 4, 8, 12, 16, 24, 32, 48px (`--espaco-1` a `--espaco-7`).
- Cantos: `--raio-m` (10px) em botões, campos e avisos; `--raio-g` (18px) no painel; `--raio-pilula` em selos.
- Painel: 2px de `--dourado`, topo `--verde-marca`, sombra `--sombra-2`. Sem degradês.
- Movimento: só troca de cor em 150ms. Respeitar `prefers-reduced-motion`.

## Componentes

| Parte do painel | Componente |
|---|---|
| Moldura, topo e alça | `PainelFlutuante`: `pj-painel pj-painel--solto`, `pj-painel__topo` |
| Tipo de busca, valor, Número Contato | `Campo`: `pj-campo`, `pj-entrada`, `pj-ajuda` |
| Buscar e a ação principal do rodapé | `Botao`: `pj-botao` |
| Voltar, avançar, escolher e links de ação | `pj-botao--secundario`, `pj-botao--texto` |
| Situação da proposta, atraso | `Selo`: `pj-selo` com variação |
| Contrato original, erro do ER | `Aviso`: `pj-aviso` com variação |

Comportamento do painel:

- Arrastar pela alça e mover com as setas do teclado (16px por toque). Minimizado, arrastar pelo próprio botão: soltar não abre.
- Nunca sair da tela, inclusive ao reduzir a janela.
- Ter rolagem interna quando o conteúdo não couber, e uma só: mensagens e textos longos aparecem inteiros.
- No acordo, o cabeçalho (cliente e etapas) e o rodapé (ação principal) ficam presos, com uma divisória. Painel com menos de 420px de altura: rolam junto.
- O campo em foco nunca fica atrás do que está preso.
- O que cresce ao digitar encolhe a área do meio. O painel não se move sozinho.
- Minimizar esconde, não apaga. Sempre há um botão para reabrir.
- Não abrir em cima do campo de mensagem do RD nem do painel atual (`#mf-rd`, canto inferior esquerdo), sempre que a janela permitir. Com a ficha aberta, o painel pode crescer sobre o campo; a pessoa arrasta ou minimiza.
- Largura de 360px. O padrão do design system é 320px; aqui há mais campos.

Responsividade:

- O layout interno se adapta à **largura do painel** (`container-type: inline-size` e `@container`), não à da página. Media queries e unidades de viewport só para limitar o painel à janela.
- Painel a partir de 560px: ficha em duas colunas e resumo das parcelas em quatro.
- Largura padrão de 360px, máximo de `calc(100vw - 16px)` e altura máxima de `calc(100vh - 16px)`.
- Conteúdo maior que a altura: rolagem interna, com o topo sempre visível.
- Painel normal: tipo de busca, valor e "Buscar" na mesma linha. Painel com menos de 340px: campos e botões empilhados, e cada parcela da lista vira um bloco com rótulos.
- Nome e filial longos quebram linha. CPF, proposta, IMEI, valores e datas não quebram.
- Ao reduzir a janela, o painel volta para dentro da tela.
- Texto nunca abaixo de 13px e nenhuma rolagem horizontal.

Redimensionar:

- Alças nas bordas esquerda, direita e inferior e nos dois cantos de baixo. O topo só move.
- Largura de 300 a 720px e altura mínima de 240px, sempre dentro da tela. Se a janela for menor que o mínimo, a tela vence, só na exibição. A borda oposta à puxada fica parada.
- Faixa de 8px por fora do contorno, com cursor de redimensionar. Não cobre botões nem a barra de rolagem.
- Durante o arraste, não seleciona texto nem clica no RD. Esc cancela e volta ao tamanho anterior.
- Duplo clique na alça volta a 360px e altura automática.
- Com a alça em foco, a seta move a borda 16px.
- Minimizado não redimensiona. Ao reabrir, volta ao último tamanho.
- Se a janela diminuir, o ajuste é só na exibição: o tamanho escolhido não se perde.

Avisos:

| Situação | Variação | `role` |
|---|---|---|
| Dados do contrato original (ER), em toda ficha. Versão menor (`pj-aviso--p`), de 13px | `--informacao` | `status` |
| Sessão expirada, ER sem resposta | `--perigo` | `alert` |
| Nenhuma proposta encontrada | `--informacao` | `status` |
| Falta preencher, acordo mudou, acordo não copiado | `--alerta` | `status` |
| Cálculo manual, datas a conferir, entrada paga diferente do liberado, acordo vencido | `--alerta` | `status` |
| Prestação diferente do Excel | `--alerta` | `status` |
| Entrada paga com a operação em “Cliente solicitou”, textos em branco, proposta que já está no histórico | `--alerta` | `status` |
| Falta a chave do Gemini; cliente que aceitou ou pagou; conversa sobre a outra modalidade; valor da equipe diferente da simulação | `--alerta` | `status` |
| A IA não leu a conversa | `--perigo` | `alert` |
| Nenhuma negociação clara na conversa | `--informacao` | `status` |

Acordo:

- Etapas em uma linha de botões. Abaixo de 560px, a atual mostra número e nome, e as outras, só o número. A partir de 560px, todas mostram o nome. Etapa que não se aplica fica tracejada e sem ação, com o motivo no nome acessível.
- Campos em duas colunas; três a partir de 560px; uma abaixo de 340px. Rótulos e campos alinhados por linha (`subgrid`).
- Lista com opções longas ocupa a largura toda.
- Parcelas: cada linha é um resumo (número, vencimento, valor e situação) que abre os campos. Com problema, vem aberta.
- Rodapé: um só botão principal, com voltar e avançar ao lado. Abaixo de 560px, os dois são só ícone. Acima dos botões, o que aconteceu ao copiar.
- Seção que abre: seta à direita, e “(opcional)” em peso normal.
- Liberado: o valor solicitado aparece como texto de ajuda, sem alerta.
- “Preencher pela conversa” (`rn-ia`): aviso menor sobre `--superficie-alta`, com o ícone de brilho em `--link`. Não usa cor de situação: não é alerta nem sucesso. Um botão secundário antes de ler; depois, “Ler de novo” e “Desfazer” como botões de texto.
- Campo preenchido pela conversa: embaixo, a frase entre aspas em `--tinta` e, na linha seguinte, quem disse e quando, em `--tinta-suave`. Fica no lugar do “Vem com hoje: confira”. Sem frase, dizer de onde veio (“Calculado pela simulação”).
- Aviso discreto (`rn-discreto`): uma linha de 13px em `--alerta`, com ícone e sem caixa. Usar no “Valor não conferido no Excel”, uma vez por etapa.
- Campo de exceção fica recolhido; com valor, o título mostra qual é.
- Escolha sem opção padrão (`rn-escolha`): botões com contorno, e a escolhida em `--acao`. Empilham quando não cabem lado a lado.
- “Copiar assim mesmo” substitui o texto do botão quando há aviso que não bloqueia.
- Botão bloqueado usa `aria-disabled`. O clique leva até o motivo.
- Simulador: a conta em uma frase, com “Corrigir”; a quantidade e as opções; o resultado em destaque sobre `--superficie-alta`; as datas; entrada diferente, detalhes e conferência em seções que abrem.
- Configurações: botão só com ícone no topo, antes do minimizar. Abre no lugar do conteúdo e “Fechar” volta para onde a pessoa estava.

Ícones: Lucide em SVG embutido, traço de 2px, 18px ao lado de texto e 14px em selo. Ícone sem texto precisa de nome acessível. Setas: para baixo no que abre, para os lados em voltar e avançar.

## Textos

- Português do Brasil, frases curtas, "você".
- Só a primeira letra maiúscula.
- Botão começa com verbo: "Buscar", "Ver parcelas", "Copiar CPF".
- Erro diz o que houve e o que fazer.
- Formatos: `R$ 1.284,50`, `26/12/2026`, `000.000.000-00`.
- Escrever **Parcela Já**, separado e com acento.

## O que NÃO fazer

- Não usar o Parcelito nesta versão. Atraso, bloqueio e erro do sistema não têm mascote, e cada imagem pesa de 200 a 900 KB.
- Não usar emoji na interface.
- Não usar mais de um elemento dourado de destaque além do contorno.
- Não criar cor, fonte ou espaço fora deste arquivo sem perguntar.
- Não carregar fonte, imagem ou CSS de endereço externo.
- Não esconder a fonte do dado ("ER, contrato original").

## Decisões

| Data | Decisão | Motivo |
|---|---|---|
| 2026-12-26 | Visual da Parcela Já no painel novo | A PaymobiFin passou a se chamar Parcela Já |
| 2026-12-26 | Shadow DOM | Evitar conflito com o CSS do RD |
| 2026-12-26 | Responsivo pela largura do painel | O painel flutua: a largura da página não diz quanto espaço ele tem |
| 2026-12-26 | Redimensionar pelas bordas | Quem consulta a lista de parcelas precisa de mais espaço; quem conversa, de menos |
| 2026-12-26 | Sem mascote e sem fonte embutida na primeira versão | Peso do script e regra de uso do Parcelito |
| 2026-12-29 | Cabeçalho e rodapé presos no acordo | Ver sempre de quem é o acordo e não rolar até o fim para copiar ou avançar |
| 2026-12-29 | Plano em linhas que abrem | Com 12 parcelas abertas, a tela passava de 2.500px de altura |
| 2026-12-29 | Resultado do simulador antes das datas | É o que se olha ao trocar a quantidade |
| 2026-12-29 | Frase da conversa embaixo de cada campo que a IA preencheu | Conferir sem procurar na conversa |
