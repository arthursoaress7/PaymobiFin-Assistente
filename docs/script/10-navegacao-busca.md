# Módulo: Navegação Automática e Busca de Cliente

## Navegação Automática

**Linhas:** 9791 – 9879 (inclui Mesa de Crédito: datas do dia)  
**Chave de armazenamento:** `navAuto`

---

### Responsabilidade

Abre automaticamente a tela do sistema que uma função precisa, sem que o usuário precise navegar manualmente.

### Telas gerenciadas

| Tela | Comando do ER | Usado por |
|---|---|---|
| Mesa de Crédito | `MostraConsulta('MesaCredito')` | "Ler da tela", "Iniciar" (Relatórios). Busca de cliente: só se o servidor recusar a consulta |
| Fila de Propostas | `MostraConsulta('FilaPropostas')` | "Ler propostas elegíveis", "Baixar CCBs" |

### Comportamento

- Se a tela necessária já está aberta → não faz nada. A Mesa **sem nenhuma proposta no filtro** (comum com `mesaHoje`, em dia sem propostas) também conta como aberta: o ER mostra só o aviso "Não foi localizada nenhuma proposta", sem a tabela (`mesaVazia`)
- Se não está aberta → executa o mesmo item de menu do ER (troca de tela sem recarregar a página) → aguarda o carregamento → continua a função

### Quando **não** age

- O item **não existe no menu** da conta (usuário sem acesso a essa tela)
- Está na tela de login
- A opção `navAuto` está desligada em Configurações

Enquanto espera a tela abrir, o painel para na hora (sem esperar os 25 s) e diz o motivo quando (`telaRecusada`):
- a sessão do ER expirou (o aviso "Sua sessão de trabalho expirou" aparece na área principal; ver `erAvisoSessaoNaTela`);
- o ER abriu a tela com um aviso no lugar da lista. Na Mesa de Crédito: "Aprovador CONTA não cadastrado.", que é o que a conta master recebe (ela não é aprovadora da Mesa). A busca de cliente e os relatórios usam a Mesa, então precisam da conta da Mesa.

### Configuração

Em Configurações → Painel e diagnóstico: marque/desmarque "Navegação automática".

### Mesa de Crédito com as datas de hoje (`mesaHoje`, padrão ligado)

Ao abrir, a Mesa vem do sistema com as datas padrão dele (dois dias para trás). O painel faz o seguinte:
- **Aplica as datas do dia:** põe as datas nos campos do próprio filtro (`#txtDataInicial` e `#txtDataFinal`, dentro da janela `#dlgFiltrosMesaCredito`) e refiltra como o botão "Filtrar" (`waitingDialog.show()` + `objMesaCredito.MesaCredito()`). Antes, espera a lista padrão terminar de carregar (`jQuery.active`).
- **Quais datas:** hoje. Se o funcionário mudou as datas hoje, usa as que ele escolheu (GM `mesaDatas = { dia, ini, fim }`, gravado no `change` ou `input` dos dois campos). No dia seguinte, `dia` não bate e volta para hoje.
- **Quando aplica:** no máximo **uma vez por abertura da Mesa** (conferido a cada `MESA_HOJE_CONFERE_MS`). A próxima aplicação só acontece depois de sair da tela da Mesa (`#divMesaCredito` some) e de passar `MESA_HOJE_INTERVALO_MS` (30 s) desde a anterior. Campos recriados pelo próprio ER depois da filtragem não disparam nova filtragem.
- **Onde aplica:** só com a Mesa na tela (`#divMesaCredito` e `#tabMesaCreditoLista`) e com os campos de data dentro do filtro da Mesa (`#dlgFiltrosMesaCredito`) ou da tela dela. Campos com o mesmo id em outra tela (ex.: Fila de Propostas) são ignorados.
- **Quando não aplica:** enquanto outra função do painel usa o sistema (`mesaOcupado`: coleta de relatório, download de CCBs, consulta CAC, busca do topo, navegação automática). A refiltragem chama `objMesaCredito.MesaCredito()`, que troca a tela; no meio dessas funções ela as derrubava.
- **Formato da data:** campo de texto recebe `DD/MM/AAAA`; campo de data nativo (`type="date"`) recebe `AAAA-MM-DD` (`mesaValorCampo`/`mesaLerCampo`). Se o campo não aceitar a data, nada é refiltrado e aparece um aviso único.
- **Trava de segurança:** `mesaFiltrando` volta a `false` sozinho depois de `2 × MESA_HOJE_ESPERA_MS + 1 s`, para a Mesa nunca ficar presa como "não pronta".
- **Hotfix v13.54.1 (09/12/2026):** depois de uma atualização do ER, a refiltragem entrava em loop (cada filtragem recriava os campos e o painel aplicava de novo, repetindo "Mesa de Crédito filtrada no dia de hoje"). Isso tirava a Fila da tela no download de CCBs e deixava a Mesa sempre "não pronta" para a busca do topo/CAC. Reproduzido em simulação (40 refiltragens em 40 conferências na v13.54.0; 1 na v13.54.1). O que exatamente mudou no ER não foi confirmado na tela real.
- **"Ler da tela" com a Mesa fechada:** abre a Mesa, põe a data de hoje e só então lê. Se a Mesa não ficou só no dia de hoje, o aviso diz o período.
- **Leitura da tela:** enquanto refiltra (`mesaFiltrando`), a Mesa não conta como pronta para a navegação automática; as funções que leem a lista esperam a lista nova.
- **Teste no ER real (08/11/2026):** de 06–08/11, com 135 propostas, para 08–08/11, com 25 propostas, todas com a data de situação de hoje (o filtro do sistema está em "DATA SITUAÇÃO").

| Parâmetro (`CONFIG`) | Valor padrão | Descrição |
|---|---|---|
| `MESA_HOJE_CONFERE_MS` | 700 ms | Intervalo entre conferências da tela da Mesa |
| `MESA_HOJE_ESPERA_MS` | 15 000 ms | Espera máxima pela lista da Mesa antes/depois de aplicar as datas |
| `MESA_HOJE_INTERVALO_MS` | 30 000 ms | Intervalo mínimo entre duas aplicações automáticas (evita loop) |

---

## Busca de Cliente

**Linhas:** 10070 – 10390 (aprox.)  
**Armazenamento:** `sessionStorage` da aba (some ao fechar a aba)

---

### Responsabilidade

Central de busca para consultar dados de um cliente pelo CPF, IMEI, nome ou número de proposta. O resultado alimenta o Atendimento, a CAC e os Lembretes.

### Como funciona

1. Campo de busca no topo do painel (sempre visível)
2. O usuário digita e pressiona Enter ou clica no botão de busca
3. O script consulta o ER (Mesa de Crédito) direto no servidor, desde 01/01/2020, e exibe os resultados. **Não depende da tela aberta nem de haver propostas no dia**, e não troca de tela. Só se o servidor recusar a consulta (`res.erro`) com a Mesa fechada é que o painel a abre pelo menu e consulta de novo. Até a v13.58.0, a busca exigia a tabela da Mesa na tela: em dia sem propostas, reabria a Mesa, esperava 25 s e desistia sem consultar
4. O usuário pode clicar em um resultado para:
   - **"Aplicar cliente atual" / "Usar em: Atendimento"** → preenche os campos de cliente no Atendimento (o botão "Aplicar cliente atual" existe em Negociação, Renegociação, Desbloqueios e Mensagens; preenche a tela em que está)
   - **"Usar em: CAC"** → abre a Consulta CAC com o CPF
   - **"Usar em: Lembretes"** → preenche o campo de proposta nos Lembretes

### Dados exibidos na busca

- Nome do cliente
- Número da proposta
- CPF
- IMEI
- Filial
- Atendente
- **Telefone do cadastro (proposta)** — exibido apenas aqui, para referência; nunca preenche o campo "Número de contato" do Atendimento automaticamente

### Somente leitura

A busca não altera nenhum dado do cliente. Com a opção **"Incluir cobrança do CAC"** marcada (`buscaComCac`, padrão ligado), cada busca também consulta o CAC, e isso **abre um protocolo de atendimento** no ER (ver `07-cac.md`). Desmarcada, só lê a Mesa e a Fila.

### Uma busca por vez e o que cada aviso quer dizer

- **Outro cliente com uma busca em andamento:** a anterior para e vale a nova.
- **Todas as situações:** a consulta não usa os filtros que estão na tela da Mesa.
- **O CAC falhou:** o painel diz que falhou e por quê. "Não encontrado" e "não trouxe dados" só aparecem quando o ER respondeu isso.
- **Mais de um cadastro no CAC:** espera a escolha, na aba CAC.
- **Proposta sem digitador:** o vendedor sai N/A, nunca o texto do campo seguinte.

### Sessão

O cliente atual fica no `sessionStorage` da aba: continua ao recarregar a página e some ao **fechar a aba** ou no botão de limpar a busca. Nada vai para o armazenamento do Tampermonkey.


### Fila de Propostas na busca (desde a v13.54.1)

Sem resultado na Mesa, a busca procura na Fila **direto** (`bsFila` → `erFilaReq`): `/FilaPropostas/FilaPropostasLista` com todas as situações (`'00'`), desde `CCB_BUSCA_DESDE` (01/01/2020) até hoje, pela data de inclusão. Até a v13.54.0 usava o modelo aprendido da última pesquisa feita na tela (GM `filaReqModelo`, chave que não existe mais: o painel a apaga ao abrir), que guardava as datas e os filtros daquele dia; com o ER abrindo a Fila só com o dia de hoje (12/2026), propostas antigas não apareciam. O modelo continua sendo gravado quando alguém pesquisa na Fila, mas não é mais usado. "Não foi localizada nenhuma proposta" do ER vale como nenhum resultado.
---

## Relação entre os módulos

```
Busca de cliente
    ├─→ Atendimento (preenche campos do cliente)
    ├─→ CAC (preenche CPF e inicia consulta)
    └─→ Lembretes (preenche proposta)

Navegação automática
    ├─→ Busca de cliente (abre a Mesa de Crédito só se o servidor recusar a consulta)
    ├─→ Relatórios / Iniciar (garante Mesa de Crédito aberta)
    └─→ CCBs / Ler propostas (garante Fila de Propostas aberta)
```
