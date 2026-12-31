# Visão Geral do Script — paymobifin-assistente.user.js

**Arquivo:** `paymobifin-assistente.user.js` (até a v13.27.1 se chamava `automacaomobfacil.user.js`; esse nome ficou como ponte para migrar as instalações antigas e foi removido em 19/11/2026)  
**Versão atual:** 13.54.1  
**Tipo:** Tampermonkey Userscript  
**Sites alvo:**
- `https://paymobi-app.ercard.com.br/*` — painel principal (ER). O endereço antigo `https://paymobi.ercard.com.br/*` continua aceito (`@include` com `paymobi(-app)?`)
- `https://enviamotor.mobfacil.com.br/*` — motor de análise de crédito
- `https://app.tallos.com.br/*` — RD Atendimento (encerramento com IA)
- `https://paymobi.com.br/*` — site da Paymobi: só responde ao ER o Acesso ao APP (Boleto+) das Efetivadas; não mostra nada no site

---

## O que o script faz

O **PaymobiFin - Assistente** é um userscript que adiciona um painel flutuante ao sistema ER da Paymobi. Ele automatiza e centraliza tarefas do dia a dia da equipe de cobrança e crédito:

- Coleta dados de análise de crédito diretamente da árvore do MobFacil (score, restritivos, consultas, CPF, motivo de reprovação)
- Gera e copia linhas formatadas para as planilhas de Negociação e Renegociação
- Registra e compartilha o histórico de acordos entre os funcionários
- Acompanha os acordos da Campanha do Fôlego até o cliente cumprir (acordos em aberto no Histórico e mensagem "acordo cumprido" para o grupo)
- Gerencia lembretes de pagamentos parciais com sincronização em equipe
- Realiza consultas CAC (Central de Atendimento ao Cliente)
- Faz download de CCBs em lote
- Permite troca rápida entre contas do sistema
- Gera mensagens de acordos para grupos de WhatsApp (Negociação/Renegociação) e mensagens de retorno ao cliente (aba Mensagens)
- Fornece timers e agendamentos de expediente

---

## Estrutura de módulos

O script é dividido em dois pontos de entrada principais:

| Função | URL | Responsabilidade |
|---|---|---|
| `iniciarMotor()` | `enviamotor.mobfacil.com.br` | Coleta dados da árvore de análise de crédito dentro do iframe do motor |
| `iniciarPainel()` | `paymobi-app.ercard.com.br` (e o antigo `paymobi.ercard.com.br`) | Renderiza o painel completo com todas as abas e funcionalidades |

### Módulos internos ao painel (`iniciarPainel`)

| Seção no código | Módulo | Linha aprox. |
|---|---|---|
| Leitura da árvore | Motor de coleta React | 380 |
| Iframe do motor | Navegação da árvore MobFacil | 750 |
| Interface base | Painel, abas, arrastar, redimensionar | 1280 |
| CCBs | Download das CCBs assinadas | 4500 |
| Contas | Troca rápida de conta | 4875 |
| Gerador de Negociações | Modelos (grupo e cliente), campos e montagem dos textos | 5205 |
| Lembretes | Pagamentos parciais (v2) | 5850 |
| Consulta CAC | Central de Atendimento | 6280 |
| Negativação PEFIN (`pf`) | Lista de clientes para o arquivo Serasa (somente leitura) | 6590 |
| Relatório de Pendências | Pendências do ER (somente leitura) | 6925 |
| Impeditivos BMP (`ib`) | Fila de Propostas com o ícone 🚫 do KYC da BMP (somente leitura) | 7080 |
| Analisar proposta (`an`) | Conferência de uma proposta (somente leitura; ver `14-analisar-proposta.md`) | 7205 |
| Atendimento | Negociação, Renegociação, Desbloqueios, Baixa manual e Mensagens | 7945 |
| Timers | Agendamentos de expediente | 8665 |
| Prazo do que fica guardado (`limparGuardados`) | Apaga a coleta e os timers encerrados depois de 30 dias | 9030 |
| Navegação/Aparência | Nova UI / UI Antiga | 9060 |
| Equipe | Compartilhamento via Pusher | 9180 |
| Histórico | Acordos registrados pela equipe; acordos em aberto da Campanha do Fôlego | 9725 |
| Busca de cliente | Central de busca (só consulta; com o CAC, abre um protocolo) | 10070 |
| Navegação automática | Troca de tela automática no ER | 10390 |
| Mesa de crédito | Datas do dia | 10400 |
| RD Atendimento | Encerramento com IA (app.tallos.com.br) | 10500 |
| Painel Parcela Já (`rn`) | Negociação sobre o RD (ver `16-painel-parcela-ja.md`) | 12170 |
| Boleto+ (`iniciarBoletoPlus`) | Acesso ao APP das Efetivadas (paymobi.com.br, só responde ao ER) | fim do arquivo |

---

## Dependências e permissões

```
@grant  GM_setValue / GM_getValue / GM_deleteValue  — armazenamento persistente
@grant  GM_setClipboard                             — copiar para área de transferência
@grant  unsafeWindow                                — acesso aos objetos do site (React)
@grant  GM_xmlhttpRequest                           — requisições HTTP externas
@connect api-sa1.pusher.com                         — envio via Pusher
@connect generativelanguage.googleapis.com          — IA (Gemini): encerramento no RD e "Preencher pela conversa"
@connect paymobi.ercard.com.br, paymobi-app.ercard.com.br — consultas ao ER feitas a partir do RD
@require https://js.pusher.com/8.4.0/pusher.min.js  — biblioteca do Pusher
@run-at  document-idle                              — executa após o carregamento da página
```

---

## Armazenamento

Os dados ficam no armazenamento do Tampermonkey (por navegador), que não é criptografado. O que sai do navegador:

| Para onde | O que vai | Quando |
|---|---|---|
| Pusher (equipe) | Lembretes compartilhados e histórico de acordos, **criptografados** com a chave da equipe. Vão **sem criptografia** o nome do funcionário e o verificador de 6 caracteres da chave (dados de presença do canal) | Com o compartilhamento ligado e alguém logado no ER |
| Gemini (Google) | O texto da conversa do RD, depois de esconder CPF, telefone, e-mail, nascimento e nomes (ver `11-rd-encerramento.md` e `16-painel-parcela-ja.md`) | Ao clicar em "Analisar" ou em "Preencher pela conversa" |

**Prazo (`CONFIG.GUARDA_DIAS`, 30 dias):** os dados da coleta (`dados`, `meta`, `extra`), os timers encerrados e as cópias feitas na troca de formato (`mfLembretesBackup_v*`, `mfTimersBackup_v*`) são apagados sozinhos. A conferência é ao abrir o painel e de hora em hora; durante uma coleta, nada dela sai. O que não tem data conta de quando foi visto pela primeira vez (`guardaVisto`). Lembretes e histórico têm regra própria (ver `06` e `05`).

Chaves principais:

| Chave | Conteúdo |
|---|---|
| `dados` | Resultados da coleta de crédito por proposta |
| `fila` / `feitas` / `ignoradas` | Controle da fila de auditoria |
| `mfLembretes` | Lembretes de pagamentos (v2) |
| `mfAcordos` | Histórico de acordos (30 dias; Fôlego, 60) |
| `equipeNome/Secret/Chave/Ativa` | Configuração do compartilhamento |
| `negModelos` / `negModalidade` | Modelos e preferências de negociação |
| `navAuto` | Estado da navegação automática |

Documentação completa das chaves: ver "Chaves de armazenamento" no [`instructions.md`](../../instructions.md#chaves-de-armazenamento).

---

## Documentação por módulo

- [02 - Motor de Coleta (MobFacil)](./02-motor-coleta.md)
- [03 - Painel Principal e Interface](./03-painel-interface.md)
- [04 - Atendimento (Negociação e Renegociação)](./04-atendimento.md)
- [05 - Histórico de Acordos](./05-historico.md)
- [06 - Lembretes e Timers](./06-lembretes-timers.md)
- [07 - Consulta CAC](./07-cac.md)
- [08 - CCBs e Contas](./08-ccbs-contas.md)
- [09 - Equipe e Compartilhamento](./09-equipe.md)
- [10 - Navegação Automática e Busca](./10-navegacao-busca.md)
- [11 - RD Atendimento: Encerramento com IA](./11-rd-encerramento.md)
- [12 - Desbloqueios](./12-desbloqueios.md)
- [14 - Analisar proposta](./14-analisar-proposta.md)
- [15 - Fluxo da renegociação](./15-fluxo-renegociacao.md)
- [16 - Painel Parcela Já no RD](./16-painel-parcela-ja.md)
