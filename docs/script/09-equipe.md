# Módulo: Equipe e Compartilhamento

**Linhas:** 8363 – 8829  
**Funções principais:** `eqCifrar()`, `eqDecifrar()`, `eqHmac()`, `eqChaveAes()`, `eqTodos()`, `eqAplicar()`, `eqUnir()`

---

## Responsabilidade

Sincroniza lembretes e histórico de acordos entre os computadores da equipe usando o serviço **Pusher Channels**.

---

## Como funciona

O Tampermonkey armazena dados **por navegador** — cada computador tem sua própria cópia. O Pusher atua como **mensageiro em tempo real**: ele não guarda histórico, apenas repassa as mensagens.

Cada computador mantém sua cópia local. Quando dois funcionários estão online ao mesmo tempo, trocam "resumos" (versão + impressão digital de cada registro). Quem estava offline recebe o que faltou quando outro colega se conectar.

---

## Canal e autenticação

- **Canal:** `presence-paymobifin-equipe` (canal de presença, privado)
- **Autenticação:** cada entrada no canal é assinada com HMAC-SHA256 usando a **secret** do Pusher
- A secret fica **apenas no navegador de cada funcionário** — nunca vai para o código (que é público). A outra metade do par, a **key** do Pusher, é fixa no código (`EQ`)
- **Só conecta com alguém logado no ER:** na tela de login, o navegador não entra no canal e não recebe nada

---

## Criptografia de ponta a ponta

Todas as mensagens são cifradas antes de sair do navegador:

| Algoritmo | Uso |
|---|---|
| AES-GCM 256 | Cifra cada mensagem |
| PBKDF2-SHA256 (150.000 iterações) | Deriva a chave AES a partir da **chave da equipe** |
| HMAC-SHA256 | Assina as requisições à API REST do Pusher |
| MD5 | `body_md5` exigido pela API do Pusher |

O Pusher (e o painel de debug dele) vê **apenas texto cifrado**. Mensagens adulteradas são rejeitadas.

### Funções de criptografia

| Função | Descrição |
|---|---|
| `eqHmac(segredo, texto)` | Calcula HMAC-SHA256 |
| `eqChaveAes()` | Deriva a chave AES via PBKDF2 a partir da chave da equipe |
| `eqVerificador()` | Derivação lenta separada que gera 6 caracteres para detectar chave diferente |
| `eqCifrar(obj)` | Cifra um objeto com AES-GCM 256 |
| `eqDecifrar(env)` | Decifra e valida uma mensagem recebida |
| `eqMd5(str)` | Calcula MD5 (usado na assinatura das requisições) |

**Sem criptografia:** o nome do funcionário e o verificador da chave, que são os dados de presença do canal. O Pusher vê os dois.

---

## Envio e recebimento

- **Envio:** API REST do Pusher (`/batch_events`), assinada com HMAC-SHA256, via `GM_xmlhttpRequest`
- **Recebimento:** conexão Pusher (`pusher.min.js 8.4.0`) em **uma aba por navegador**; as outras abas acompanham pelo armazenamento compartilhado do Tampermonkey e mostram "conectado, por outra aba"
- **Registro grande** (acordo com muitas parcelas): vai em partes (evento `mf-parte`), juntadas por quem recebe. Lote incompleto por 5 minutos é descartado. Computador com versão anterior do script ignora as partes: **todos precisam atualizar**
- **"Enviado para a equipe"** só aparece depois que o Pusher aceita. Se falhar, o painel diz que o registro está salvo aqui e vai na próxima sincronização

---

## Resolução de conflitos

- Vence a **versão maior**; em empate, a **alteração mais recente** (timestamp)
- **Lembretes:** pagamentos e acompanhamento **se somam**
- **Acordos:** as revisões **se somam**; dos campos do acordo vale a cópia que venceu, inteira. A situação é a da última mudança de situação, então "finalizado" não volta para "em aberto"
- **Os dois ficam iguais:** quem recebe um registro e, depois de juntar, tem algo a mais devolve o registro completo (`eqDevolver`), sem esperar a próxima sincronização. Cada conteúdo é devolvido uma vez só, então não vira vai e vem
- **Computador parado por mais de 30 dias:** não devolve lembrete que a equipe já concluiu ou excluiu. Cada navegador guarda em `equipeEncerrados` só o id, a versão e a data do que já saiu (400 dias, nenhum dado de cliente)

---

## Coleções compartilhadas

As funções `eqTodos()`, `eqAplicar()`, `eqUnir()` e `eqExpirado()` gerenciam as coleções:

| Coleção | Sigla | Conteúdo |
|---|---|---|
| Lembretes | `lb` | Lembretes de pagamentos parciais |
| Acordos | `ac` | Histórico de acordos |

---

## Quem está online

- Listado em Configurações → Equipe e na aba Histórico
- O campo "online" usa presença do Pusher: aparece quem está com uma página do ER aberta e logada, pelo nome escrito em Configurações

---

## Detecção de chave diferente

O painel compara sozinho o verificador (6 caracteres derivados da chave) de quem está online. O verificador **não aparece na tela**: o que aparece, em Configurações → Equipe e no Histórico, é "⚠ chave da equipe diferente de: NOME". Os dois não conseguem ler as mensagens um do outro até combinarem a mesma chave. A chave em si **nunca é revelada**.

---

## Avisos

Avisos em tempo real aparecem em todas as abas abertas (e como notificação do navegador, se autorizada):
- Novo lembrete criado
- Pagamento registrado
- Lembrete concluído ou cancelado
- Novo acordo registrado
- Correção de acordo

O contador de avisos não vistos aparece na aba Histórico.

---

## Configuração (por computador)

Acesse: Mais ▾ → Configurações → **Equipe (compartilhamento)**

Preencha:
1. **Seu nome** — como vai aparecer para os colegas
2. **Secret do Pusher** — painel do Pusher > App Keys
3. **Chave da equipe** — combinada entre todos, mínimo 8 caracteres

Marque "Compartilhar lembretes e histórico com a equipe" e clique **Salvar e conectar**.

---

## Segurança e limites

| Situação | Ação recomendada |
|---|---|
| **Alguém saiu da equipe** | Troquem a secret **e** a chave da equipe em todos os computadores. Enquanto o navegador da pessoa tiver as duas, ele continua podendo receber lembretes e os acordos do histórico |
| Secret vazou | No painel do Pusher (App Keys), crie outro par, atualize os computadores e apague o par antigo. No Pusher, key e secret vêm **juntas**: com um par novo, a key do código (`EQ.key`) também muda, em uma versão nova do script |
| Chave da equipe vazou | Combinem outra entre todos |
| Computador perdeu os dados | Conectar enquanto um colega estiver online — recebe tudo dentro do prazo (30 dias; Fôlego, 60) |

- A secret e a chave ficam no armazenamento do Tampermonkey, que **não é criptografado**
- Quem usa o mesmo perfil de navegador consegue lê-las
- **Limite do Pusher:** mensagens com até 10 KB; registros maiores têm o histórico antigo cortado somente no envio — a cópia local fica inteira

---

## Backup e importação

"Exportar backup" (Configurações → Equipe) gera um arquivo JSON com todos os registros da equipe.  
"Importar" soma os registros. O arquivo traz também as **exclusões** feitas pela equipe: se um lembrete que ainda está neste navegador foi excluído por ela, o painel mostra quais são e só exclui com o "OK". Registros com mais de 30 dias (Fôlego, 60) não entram.

> O arquivo contém dados de clientes: guarde em local restrito.
