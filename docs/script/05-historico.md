# Módulo: Histórico de Acordos

**Linhas:** 8830 – 9137  
**Chave de armazenamento:** `mfAcordos` (versão 1)  
**Retenção:** 30 dias após a última alteração; Campanha do Fôlego, 60

---

## Responsabilidade

Armazena e exibe os acordos registrados pela equipe. Funciona como um log local (por navegador) que pode ser sincronizado via Pusher quando o compartilhamento de equipe está ativo.

---

## Estrutura de um registro

| Campo | Armazenado | Notas |
|---|---|---|
| Proposta | ✓ | |
| Nome | ✓ | |
| Número de contato | ✓ | Formato `(11) 912345678` |
| Modalidade | ✓ | Chave da modalidade (ex.: `entrada`) |
| Situação | ✓ | `realizado`, `finalizado`, `pendente`, `nao_concluido`, `anulado`. `nao_concluido` só aparece em registros antigos: a opção "Não concluída" saiu do Resultado em 04/12/2026 (o filtro continua) |
| Textos | ✓ | Pedido do cliente, Acordo Realizado |
| Campos digitados | ✓ | Todos os campos preenchidos no Atendimento |
| Parcelas | ✓ | Plano de parcelas completo |
| CPF | ✗ | Nunca é guardado |
| Quem registrou | ✓ | Nome do funcionário |
| Quando | ✓ | Data/hora do registro |
| Versão (`rev`) | ✓ | Número de revisões |

---

## Operações

### Registrar

Acionado pelo botão "Registrar no histórico" no Atendimento. O painel Parcela Já, no RD, registra só o Fôlego fechado, ao copiar: ver [`16-painel-parcela-ja.md`](./16-painel-parcela-ja.md#histórico-fôlego-fechado).

- Se o registro é idêntico ao existente → não cria duplicata. As **parcelas** também contam: se só elas mudaram, o registro é atualizado
- O registro que chegar da equipe enquanto uma pergunta está na tela não se perde: depois da resposta, o painel relê o guardado antes de gravar (`comPerguntas`)
- Se já existe registro da mesma proposta → pergunta: atualizar (vira revisão) ou criar novo

### Campanha do Fôlego: fluxo completo até o "Cliente cumpriu" (26/11/2026, revisado em 04/12/2026)

Passo a passo do acordo do Fôlego, com o que é manual e o que o script faz sozinho:

| # | Etapa | Onde | O que acontece | Histórico |
|---|---|---|---|---|
| 1 | Cliente solicita | Atendimento > **Negociação**, modalidade Campanha do Fôlego, Resultado **"Cliente solicitou (simulação)"** | **Mensagem p/ grupo** (título `*CAMPANHA DO FÔLEGO — ACORDO SOLICITADO*`, "Cliente solicita pagar parcialmente"). Depois da validação do grupo, **Confirmação p/ cliente** (texto de `NG_CONFIRMACOES.folego`) | Opcional e manual: "Registrar no histórico" grava como `pendente` (Solicitação pendente) |
| 2 | Cliente fecha | Atendimento > **Renegociação**, mesma modalidade, Resultado **"Cliente fechou (acordo realizado)"** | Mensagem do grupo com "Cliente pagou parcialmente"; **Pagamento p/ cliente** (`retornoFolego`, dados de PIX/TED); linha da planilha | **Automático:** copiar a mensagem da etapa **grupo** ou a linha da planilha registra como `realizado` (`atFolegoAuto` → `atRegistrar(true)`). Se a etapa 1 foi registrada, pergunta se atualiza aquele registro (vira revisão `pendente → realizado`). No RD, o painel Parcela Já faz o mesmo |
| 3 | Lembrete do restante | Aba **Agenda** (Lembretes) | Criado **à mão**, com a proposta, como qualquer lembrete de pagamento parcial (não é criado pelo Atendimento) | — |
| 4 | Acordo em aberto | Aba **Histórico**, bloco "Campanha do Fôlego — acordos em aberto" | Lista os acordos `realizado` do Fôlego, com o restante e o dia | — |
| 5 | Cliente cumpriu | Aba **Histórico**, botão **"Cliente cumpriu"** | Confirma; conclui o lembrete pendente da mesma proposta; gera e copia a mensagem "acordo cumprido" para o grupo | Revisão `realizado → finalizado` (motivo "Cliente cumpriu o acordo (Campanha do Fôlego)"), enviada para a equipe |

Detalhes:

- **Entrada automática:** na tela **Renegociação**, com modalidade **Campanha do Fôlego** e Resultado **"fechou"**, copiar a mensagem da etapa do grupo ("Copiar mensagem" com "1. Mensagem para o grupo" na caixa) ou a linha da planilha registra o acordo no histórico sozinho. Copiar a Confirmação ou o Pagamento p/ cliente **não** registra. Na Negociação, com "Cliente concluiu" ou em outra modalidade, nada é automático (`atFolegoAuto` → `atRegistrar(true)`): não pede as parcelas e não troca de aba. Mesmo acordo já registrado: não duplica. Mesma proposta com dados diferentes: pergunta, como no botão "Registrar no histórico". Faltando campo obrigatório: copia, mas avisa que não registrou.
- **Acordos em aberto** (`#mf-hs-folego`, acima da lista, `hsFolegoDesenhar`): registros da modalidade `folego` com situação `realizado` (dentro dos 60 dias), do mais antigo ao mais novo, com data do acordo, quem registrou e o restante (total com juros − pago parcialmente) e o dia. Some quando não há nenhum.
- **"Cliente cumpriu"** (`hsFolegoCumprir`; também no detalhe do registro): pede confirmação, muda a situação para `finalizado` com revisão (motivo "Cliente cumpriu o acordo (Campanha do Fôlego)", vai para a equipe), conclui o **lembrete pendente da mesma proposta**, se houver (com registro no acompanhamento do lembrete), e gera a mensagem.
- **Mensagem para o grupo** (`hsFolegoTexto`), copiada na hora e editável numa caixa (só em memória):

```
*CAMPANHA DO FÔLEGO — ACORDO CUMPRIDO*

Cliente cumpriu o acordo realizado no dia 21/11
Nome: CLIENTE EXEMPLO
CPF: 000.000.000-00
```

  A data é a do dia em que o acordo foi **fechado** (a última mudança para "Acordo realizado"; se já nasceu realizado, a do registro), não a do dia em que o cliente pediu. O **CPF continua fora do histórico**: é buscado no ER pela proposta (`dadosCliente`, aba Cliente da Mesa) só para a mensagem; sem resposta (outro site, sessão expirada), é pedido na hora e pode ficar em branco. Registros do Fôlego já finalizados têm o botão "Mensagem: acordo cumprido" para gerar de novo.
- Nenhuma chave de armazenamento nova: usa a situação `finalizado` que já existia.

### Buscar

Pesquisa por texto livre em: nome, proposta, telefone ou responsável.

### Filtros

- Situação
- Modalidade
- Funcionário
- Período (intervalo de datas)

### Detalhe de um registro

Ao clicar num item do histórico, expande e permite:
- Copiar pedido do cliente
- Copiar acordo realizado
- Copiar telefone
- Copiar resumo
- Abrir no Atendimento (preenche o formulário com os dados do registro)
- Campanha do Fôlego: **Cliente cumpriu** (registro em `realizado`) ou **Mensagem: acordo cumprido** (registro em `finalizado`); ver a seção da Campanha do Fôlego acima

### Corrigir

Permite editar: situação, número de contato, textos e observações.

- **Motivo obrigatório** para qualquer correção
- A revisão guarda: valor anterior → novo valor, autor, data
- **Mudança da equipe durante a digitação:** a correção aberta continua na tela. Ao salvar, vai só o que a pessoa mudou; se um colega mudou o mesmo campo, o painel mostra os dois valores e pergunta

### Anular

Muda a situação para `Anulado`, com motivo obrigatório. O registro **nunca é apagado**.

---

## Funções

| Função | Descrição |
|---|---|
| `atRegistrar(auto)` | Registra a ficha do Atendimento (botão "Registrar no histórico"; `auto = true` quando chamado ao copiar um Fôlego fechado) |
| `hsDesenhar()` / `hsItem(r)` | Lista com filtros / item e detalhe de um registro |
| `hsEditor(r)` / `hsAnular(id)` / `hsRevisar(rec, novo, motivo)` | Corrigir / anular / montar a revisão (de → para) |
| `hsAbrirNoAtendimento(r)` | Preenche o Atendimento com o registro |
| `hsFolegoAbertos()` / `hsFolegoDesenhar()` | Acordos em aberto da Campanha do Fôlego / bloco `#mf-hs-folego` |
| `hsFolegoCumprir(id)` | Confirma, finaliza o registro, conclui o lembrete pendente da proposta e gera a mensagem |
| `hsFolegoGerar(r)` / `hsFolegoCpf(proposta)` / `hsFolegoTexto(r, cpf)` | Gera e copia a mensagem / busca o CPF no ER (ou pede) / monta o texto (`HS_FOLEGO_TITULO`) |
| `hsBadge()` | Contador de novos registros na aba |

---

## Retenção

Registros ficam por **30 dias** após a última alteração; os da **Campanha do Fôlego, 60** (decisão de 31/12/2026). Depois disso são removidos da cópia local do navegador. A regra é uma só para o painel do ER e o Parcela Já (`hsPrazo`).

**Fôlego ainda em aberto:** o bloco "acordos em aberto" avisa nos últimos 7 dias, e o painel diz qual saiu. O concluído também fica 60 dias: se saísse antes, um computador que ficou desligado traria o mesmo acordo de volta como "em aberto". Para ver os de 31 a 60 dias na lista, use o período "Últimos 60 dias (Fôlego)".

---

## Integração com o módulo de Equipe

Quando o compartilhamento está ativo:
- Novos registros e correções são enviados aos colegas em tempo real
- Conflitos de versão: vence a versão maior; em empate, a alteração mais recente
- As revisões se **somam**. Dos campos do acordo (texto, valores, parcelas) vale a cópia mais nova, inteira: se dois colegas mudarem o mesmo acordo sem conexão, a de quem perdeu fica só na lista de revisões
- A situação é a da **última mudança de situação**: um acordo "finalizado" não volta para "em aberto" porque o colega mexeu mais vezes no registro
- Quem recebe e fica com algo que o outro não tinha **devolve** o registro completo (`eqDevolver`), para os dois ficarem iguais na hora. Cada conteúdo é devolvido uma vez só
- O painel só diz "enviado para a equipe" depois que o Pusher aceita. Acordo com muitas parcelas vai em partes (`mf-parte`, ver `09-equipe.md`)
- O contador de novos acordos aparece como badge na aba Histórico
- Registro feito no RD: aumenta `equipeVersao`, e a aba do ER aberta neste navegador o carrega. Os colegas recebem na próxima sincronização dessa aba: o RD não se conecta ao Pusher

---

## Exibição na interface

Cada item usa classes CSS para indicar a situação visualmente:

| Situação | Cor da borda lateral |
|---|---|
| `realizado` | Verde |
| `finalizado` | Azul (cliente pagou tudo) |
| `pendente` | Laranja |
| `nao_concluido` | Cinza (só registros antigos: a opção saiu do card Acordo em 04/12/2026) |
| `anulado` | Vermelho (com opacidade reduzida) |
