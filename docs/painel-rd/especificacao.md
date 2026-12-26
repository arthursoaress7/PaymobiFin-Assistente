# PRD: painel de negociação no RD

26 de dez. de 2026 · @Roberto

O atendente consulta o cliente e registra o acordo sem sair da conversa no RD. A primeira entrega é só de consulta e não grava nada.

## Problema e objetivo

A equipe conversa com o cliente no RD, mas precisa trocar de tela para consultar o ER, anotar o acordo e colar as linhas no planilhão. Cada troca toma tempo e abre espaço para erro de digitação.

**Objetivo:** concentrar consulta, acordo e registro em um painel sobre a tela do RD.

| Medida | Hoje | Meta |
| --- | --- | --- |
| Trocas de tela por atendimento | A medir antes do piloto | Zero para consultar o cliente (entrega 1) |
| Dados do cliente digitados à mão | A medir antes do piloto | Só CPF, proposta ou nome, para buscar |
| Linhas da planilha corrigidas depois | A medir antes do piloto | Redução a definir após a medição |

## Escopo

| Entrega | O que inclui | Grava dados? |
| --- | --- | --- |
| 1. Consulta | Painel móvel, busca do cliente e ficha com parcelas e atraso | Não grava na planilha |
| 2. Acordo | Negociação, renegociação e Fôlego, com botão “Copiar linhas” | Não, a pessoa cola |
| 3. Gravação | Botão “Gravar”, Lista do SharePoint e fluxo do Power Automate | Sim |

Cada entrega só começa depois que a anterior for aprovada em uso real.

**Fora do escopo por enquanto:**

- Consulta à régua, onde ficam os contratos renegociados. Será uma entrega futura.
- Envio automático de mensagens ao cliente.
- Busca do cliente pelo telefone. O telefone só preenche o “Número Contato”.
- Mudanças na análise e no encerramento com IA que já funcionam no RD, e a troca do nome PaymobiFin para Parcela Já no restante do script. O painel novo já nasce como Parcela Já.

## Tela

O painel fica sobre o RD, pode ser arrastado e mostra a origem dos dados. O desenho define a posição das informações; cores e estilo seguem o design system da Parcela Já.

*Diagram: A ficha do cliente fica ao lado da conversa, em um painel móvel (rascunho da entrega 1 · dados fictícios)*

Conversa no RD · Quero negociar meu contrato. · Pode confirmar seu CPF? · É 000.000.000-00. · Digite uma mensagem\
Parcela Já · arraste aqui · minimizar\
CPF · 000.000.000-00 · Buscar · CPF sugerido pela conversa: confira\
Contrato renegociado: consulte a régua · Os dados abaixo são do contrato original\
Cliente Exemplo · Proposta 00000 · Efetivada · Contato: (00) 00000-0000 · Filial: Loja Exemplo · Vendedor: Vendedor Exemplo\
Parcelas · Ver parcelas · Valor da parcela · R\$ 000,00 · Parcelas em atraso · 00 · Dias de atraso · 00 · Vencimento mais antigo · 00/00/0000\
Fonte: ER, contrato original · Consultado às 00:00

## Requisitos da entrega 1: consulta

### Busca

| Código | Requisito |
| --- | --- |
| B1 | Buscar por CPF, proposta ou nome. Nunca buscar pelo telefone |
| B2 | Sugerir CPF ou proposta encontrados na conversa, sem consultar sozinho |
| B3 | Consultar só depois do clique em “Buscar” |
| B4 | Na busca por nome, sempre mostrar a lista para escolha, mesmo com um resultado |
| B5 | Com mais de uma proposta, destacar a efetivada mais recente e deixar o atendente escolher |
| B6 | Preencher “Número Contato” com o telefone da conversa e permitir correção |

### Ficha do cliente

| Código | Requisito |
| --- | --- |
| F1 | Mostrar nome, CPF, proposta, situação, data, IMEI, filial e vendedor |
| F2 | Carregar as parcelas só com o clique em “Ver parcelas” |
| F3 | Mostrar valor da parcela, parcelas em atraso, dias de atraso e vencimento mais antigo |
| F4 | Mostrar a fonte e a hora da consulta: “ER, contrato original” |
| F5 | Deixar em branco o dado que não vier do ER, com aviso. Nunca estimar |
| F6 | Permitir copiar cada campo |
| F7 | Com mais de um contrato no CAC, mostrar qual está na tela e deixar escolher. Não trocar de contrato sem avisar |
| F8 | Descartar a resposta do ER que chegar depois da troca de conversa ou de uma nova busca |

### Contratos renegociados

| Código | Requisito |
| --- | --- |
| R1 | Cliente identificado como renegociado: mostrar “Contrato renegociado: consulte a régua” |
| R2 | Sem como verificar: mostrar “Renegociação não verificada”. Nunca indicar que está tudo certo |
| R3 | Não usar valores do contrato original em um novo acordo de cliente renegociado |

### Painel

| Código | Requisito |
| --- | --- |
| P1 | Arrastar pela barra do título, sem sair da tela |
| P2 | Minimizar e reabrir na última posição |
| P3 | Limpar a ficha ao trocar de conversa |
| P4 | Não cobrir de forma fixa o campo de mensagem do RD |
| P5 | Usar o visual da Parcela Já (DESIGN.md), separado das regras e das consultas e sem afetar a página do RD |

### Mensagens de erro

| Situação | O que o painel mostra |
| --- | --- |
| ER nunca aberto no navegador | “Abra o ER uma vez neste navegador” |
| Sessão vencida | “Sessão do ER expirada: entre no ER e busque de novo” |
| Conta sem acesso | “Esta conta não consulta a Mesa de Crédito” |
| Nenhum resultado | “Nenhuma proposta encontrada. Confira o dado com o cliente” |
| ER sem resposta | “O ER não respondeu”, com botão para tentar de novo |

## Requisitos das entregas 2 e 3

### Entrega 2: acordo no RD

- **Negociação:** registra o pedido do cliente e gera uma linha com as 30 colunas da aba `Negociação`.
- **Renegociação:** só depois do pagamento da entrada. Gera uma linha por parcela, com as 27 colunas da aba `Renegociação`.
- **Entrada:** é a primeira linha, com a situação `Efetivado (Entrada)`. As demais saem como `Em Aberto`.
- **Parcelas:** valores iguais na renegociação, com vencimento mensal no mesmo dia. Em mês sem esse dia, vale o último dia do mês (regra atual do script, em validação).
- **Campanha do Fôlego:** normalmente duas linhas, o pagamento parcial e o restante. A pessoa pode ajustar.
- **Conferência:** mostrar todas as linhas antes de copiar.
- **Troca de conversa:** avisar se houver acordo não copiado.
- **Regras únicas:** o RD e o painel do ER usam o mesmo cálculo, para não gerar valores diferentes.

### Entrega 3: gravação automática

1. A pessoa confere e clica em “Gravar”.
2. O script grava na Lista do SharePoint, com o login da própria pessoa.
3. Um fluxo padrão do Power Automate leva o registro para o planilhão.
4. O painel confirma a gravação na Lista. Se falhar, mantém os dados e permite tentar de novo.

Haverá duas Listas: **Negociações** (um item por caso) e **Parcelas** (um item por parcela). Cada registro leva um código único, em uma coluna nova no fim das duas abas, para evitar duplicidade. Baixa, situação e quebra de acordo continuam manuais.

Sem conectores premium, o fluxo usa apenas o gatilho da Lista e a ação padrão do Excel. O piloto usa uma cópia da planilha.

## Dados e regras técnicas

As fontes abaixo já são usadas pelo script 13.55.0. Esta análise foi feita pela leitura do código, sem testes no ER.

| Dado | Fonte | Situação no RD |
| --- | --- | --- |
| Telefone e texto da conversa | Tela do RD | Já é lido |
| Proposta, nome, situação, filial | Mesa de Crédito (ER) | Já é consultado |
| CPF e vendedor | Detalhe da proposta (ER) | Já é consultado |
| IMEI e data da proposta | ER | Lidos no painel do ER; levar para o RD |
| Parcelas, valor e atraso | CAC (ER) | Lidos no painel do ER; levar para o RD |
| Contrato renegociado | Régua | Sem integração |

> ⚠️ **Ver parcelas deixa um registro no ER.** Pela documentação do script, cada consulta ao CAC abre um protocolo de atendimento, que o painel não encerra. Por isso ela depende de um clique próprio (F2).

**Regras de construção:**

- Manter três partes separadas: leitura da tela (RD), consulta de dados (ER) e visual. Na troca para a VSOmnia, muda a leitura da tela. Na chegada da régua, muda a consulta.
- Manter os dados do cliente só em memória. CPF, telefone e valores não vão para logs nem para o armazenamento.
- Guardar apenas a posição do painel e se ele está minimizado.
- Fazer somente consultas ao ER. Encerrar protocolo ou alterar dados fica fora.
- Não mudar o `@connect` na entrega 1: o ER já está autorizado.

## Riscos

| Risco | Impacto | Como reduzir |
| --- | --- | --- |
| Negociar com valores do contrato original | Acordo errado com o cliente | R1 a R3; integração futura com a régua |
| Registrar no cliente errado | Dados trocados na planilha | Limpar a ficha ao trocar de conversa e exigir conferência |
| Protocolos abertos no ER | Acúmulo de registros | Consultar parcelas só por clique e reaproveitar o resultado enquanto a ficha estiver aberta |
| RD mudar a tela ou ser trocado pela VSOmnia | Painel não abre ou não lê a conversa | Leitura isolada e campos digitáveis |
| Repositório privado interromper atualizações | Equipe parada em versão antiga | Testar novo endereço de atualização antes de fechar |
| Dados pessoais na Lista do SharePoint | Exposição de CPF e telefone | Acesso restrito à equipe |

## Critérios de aceite

### Entrega 1

- [ ] A busca por CPF, proposta e nome encontra o cliente certo em 10 casos reais.
- [ ] Os campos da ficha são iguais aos do ER nesses 10 casos.
- [ ] Um cliente com duas propostas exige escolha.
- [ ] Uma busca por nome comum mostra a lista.
- [ ] Trocar de conversa limpa a ficha.
- [ ] Um cliente renegociado nunca aparece sem aviso.
- [ ] Buscar não abre protocolo; “Ver parcelas” abre no máximo um por clique.
- [ ] Cada mensagem de erro aparece na situação prevista.
- [ ] O painel não sai da tela ao ser arrastado ou ao reduzir a janela.
- [ ] A análise e o encerramento com IA do RD continuam funcionando.

### Entregas 2 e 3

- [ ] As linhas geradas no RD são idênticas às do painel do ER para os mesmos dados.
- [ ] Cada gravação aparece uma única vez no planilhão, mesmo ao tentar de novo.
- [ ] Duas pessoas gravando ao mesmo tempo não perdem registros.

## Aprovações e pontos em aberto

### Exigem autorização antes do código

- [ ] Guardar a posição do painel em chaves novas (entrega 1).
- [ ] Reorganizar o código para o RD e o ER usarem as mesmas regras (entregas 1 e 2).
- [ ] Autorizar o domínio do SharePoint no script e criar as Listas (entrega 3).
- [ ] Acrescentar a coluna de código nas abas oficiais (entrega 3).
- [ ] Mudar o endereço de atualização e fechar o repositório.

### A decidir

1. **Como saber se o cliente é renegociado na entrega 1?** Recomendação: colar a aba `Renegociação` no painel, como já é feito com a `Negociação`, guardando só os números das propostas. Também exige autorização, por criar uma chave nova. Sem isso, todos aparecem como “não verificada”.
2. **É aceitável cada “Ver parcelas” abrir um protocolo no ER?**
3. **A regra de vencimento no último dia do mês está correta?** Em validação.
4. **Qual arquivo recebe a gravação?** Recomendação: o do site Arquivos, depois de igualado ao `db/`.
5. **Quem aprova o PRD e participa do piloto?**

### Futuro: régua

Para planejar a integração, faltam o endereço do sistema, a forma de login, o dado usado na busca e um exemplo de contrato renegociado sem dados reais.
