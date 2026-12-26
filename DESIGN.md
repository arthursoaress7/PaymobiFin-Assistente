# DESIGN.md — Painel de negociação no RD (Parcela Já)

> Resumo do design system **Parcela Já** para o painel que roda sobre o RD.
> Fonte completa: `C:\dev\Parcela Já.zip` (`README.md`, `tokens.css`, `components/`). Em caso de dúvida, vale o design system.
> Este arquivo vale só para o painel novo. O painel atual do ER continua com o visual dele.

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
| Buscar | `Botao`: `pj-botao` |
| Ver parcelas, copiar | `pj-botao--secundario`, `pj-botao--texto` |
| Situação da proposta, atraso | `Selo`: `pj-selo` com variação |
| Renegociado, não verificado, erro do ER | `Aviso`: `pj-aviso` com variação |

Comportamento do painel:

- Arrastar pela alça e mover com as setas do teclado (16px por toque).
- Nunca sair da tela, inclusive ao reduzir a janela.
- Ter rolagem interna quando o conteúdo não couber.
- Minimizar esconde, não apaga. Sempre há um botão para reabrir.
- Não abrir em cima do campo de mensagem do RD nem do painel atual (`#mf-rd`, canto inferior esquerdo).
- Largura de 360px, com máximo de `calc(100vw - 16px)`. O padrão do design system é 320px; aqui há mais campos. Conferir no protótipo.

Avisos:

| Situação | Variação | `role` |
|---|---|---|
| Contrato renegociado: consulte a régua | `--alerta` | `status` |
| Renegociação não verificada | `--informacao` | `status` |
| Sessão expirada, ER sem resposta | `--perigo` | `alert` |
| Nenhuma proposta encontrada | `--informacao` | `status` |

Ícones: Lucide em SVG embutido, traço de 2px, 18px ao lado de texto e 14px em selo. Ícone sem texto precisa de `aria-label`.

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
| 2026-12-26 | Sem mascote e sem fonte embutida na primeira versão | Peso do script e regra de uso do Parcelito |
