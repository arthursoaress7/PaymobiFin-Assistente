# PaymobiFin — Assistente

Userscript Tampermonkey que adiciona um painel flutuante ao sistema ER da Paymobi, automatizando tarefas operacionais da equipe de cobrança e crédito.

**Versão atual:** 13.59.0

---

## O que faz

- Coleta automática de dados de análise de crédito (score, restritivos, consultas, CPF, motivo de reprovação)
- Registro e compartilhamento de acordos entre a equipe
- Geração de textos formatados para WhatsApp e linhas para planilhas Excel
- Cálculo do débito atualizado das parcelas em atraso (encargos de mora e multa, mesma regra do ER)
- Gerenciamento de lembretes de pagamentos parciais
- Consulta CAC, download de CCBs, troca rápida de conta
- Lista de clientes para a negativação PEFIN (Serasa): cadastro da Mesa de Crédito e dívida do CAC, prontos para copiar (texto ou CSV, legível ou no formato do arquivo)
- Relatório das propostas com pendência em aberto (Fila de Pendências da conta master)
- Análise de atendimentos com IA (Gemini) no painel do RD Station
- Painel Parcela Já no RD: consulta do cliente e preparo do acordo sem sair da conversa, com preenchimento pela conversa (IA)

---

## Tecnologias

| Item | Detalhe |
|---|---|
| Tipo | Tampermonkey Userscript (JavaScript, sem build) |
| Sites alvo | `paymobi-app.ercard.com.br` (ER; o antigo `paymobi.ercard.com.br` também é aceito) · `enviamotor.mobfacil.com.br` (motor de crédito) · `app.tallos.com.br` (RD Conversas) · `paymobi.com.br` (Boleto+) |
| Arquivo principal | `paymobifin-assistente.user.js` (~14.800 linhas, monólito) |
| Dependências externas | Pusher Channels 8.4.0 (via `@require`) · API do Gemini (Google), com a chave de cada pessoa |
| APIs do browser | Web Crypto (AES-GCM 256), Web Workers, Web Locks |
| APIs Tampermonkey | `GM_setValue/getValue/deleteValue`, `GM_setClipboard`, `GM_xmlhttpRequest`, `unsafeWindow` |

---

## Instalação

1. Instale a extensão **Tampermonkey** no seu navegador (Chrome, Edge ou Firefox)
2. Nas configurações do Tampermonkey, habilite a execução de userscripts
3. Acesse a URL de instalação direta:
   ```
   https://github.com/arthursoaress7/PaymobiFin-Assistente/raw/refs/heads/main/paymobifin-assistente.user.js
   ```
4. O Tampermonkey detecta o arquivo `.user.js` e exibe a tela de instalação — confirme
5. O script estará ativo na próxima vez que abrir o ER ou o motor

**Atualização automática:** o Tampermonkey verifica atualizações periodicamente via `@updateURL`, que aponta para a branch `main`. Toda alteração integrada na `main` será distribuída automaticamente aos usuários.

**Versão de teste (`development`):** quem testa instala por esta URL. O número da versão só muda na release, então o Tampermonkey **não** baixa sozinho cada mudança da `development`: para pegar a mais nova, abra a URL de novo e confirme a reinstalação. Os dados salvos continuam:
```
https://github.com/arthursoaress7/PaymobiFin-Assistente/raw/refs/heads/development/paymobifin-assistente.user.js
```
Para voltar à produção, reinstale pela URL da `main`.

**Quem instalou pelo endereço antigo** (`.../automacaomobfacil.user.js`, até a v13.27.1): esse arquivo foi removido em 19/11/2026. Se o Tampermonkey mostrar versão abaixo da 13.27.2, reinstale pelo endereço acima (`paymobifin-assistente.user.js`); com o mesmo nome, contas e configurações continuam.

---

## Estrutura do projeto

```
PaymobiFin-Assistente/
├── paymobifin-assistente.user.js   ← código-fonte (monólito)
├── README.md                       ← este arquivo
├── instructions.md                 ← manual operacional para IAs e desenvolvedores
├── CLAUDE.md                       ← entrada rápida para o Claude Code
├── DESIGN.md                       ← visual do painel Parcela Já no RD
├── memory.md                       ← estado atual, decisões e problemas conhecidos
├── .github/
│   ├── SETUP.md                    ← configurações necessárias pelo proprietário
│   └── workflows/
│       ├── validate-pr.yml         ← valida todo PR antes do merge
│       ├── release-pr.yml          ← abre/atualiza o PR de release (development → main)
│       └── release.yml             ← cria tag e release; sincroniza main na development só após hotfix
├── tests/                          ← testes automáticos (`node --test tests/*.test.mjs`), só com dados fictícios
├── prototipos/                     ← telas para aprovar antes do código, só com dados fictícios
└── docs/
    ├── painel-rd/                  ← painel Parcela Já no RD: especificação e plano
    ├── renegociacao-tabulacoes/    ← renegociação e tabulações do fechamento: especificação (P4.20)
    └── script/
        ├── 01-visao-geral.md
        ├── 02-motor-coleta.md
        ├── 03-painel-interface.md
        ├── 04-atendimento.md
        ├── 05-historico.md
        ├── 06-lembretes-timers.md
        ├── 07-cac.md
        ├── 08-ccbs-contas.md
        ├── 09-equipe.md
        ├── 10-navegacao-busca.md
        ├── 11-rd-encerramento.md
        ├── 12-desbloqueios.md
        ├── 13-rotas-er.md
        ├── 14-analisar-proposta.md
        ├── 15-fluxo-renegociacao.md
        └── 16-painel-parcela-ja.md
```

Documentação técnica de cada módulo em [`docs/script/`](./docs/script/). O que mudou nas atualizações grandes está em [`docs/atualizacoes/`](./docs/atualizacoes/).

---

## Desenvolvimento

### Fluxo de trabalho

O projeto usa duas branches permanentes:

```
main         ←  produção — distribuída aos usuários via @updateURL
  ↑ PR após testes aprovados
development  ←  integração — todo trabalho é testado aqui primeiro
  ↑ PR de branch temporária
  └── tipo/descricao-curta  (temporária, uma por tarefa)
```

**Todo desenvolvimento começa em `development`.** Só vai para `main` depois de testado.

### Iniciando o trabalho

```bash
# 1. Atualizar development
git checkout development
git pull

# 2. Criar branch para a tarefa
git checkout -b tipo/descricao-curta

# 3. Desenvolver e commitar
git add arquivo
git commit -m "tipo: descrição objetiva"

# 4. Enviar a branch
git push -u origin tipo/descricao-curta

# 5. Abrir PR → development (não main)
```

### Subindo para produção

A cada merge na `development`, o GitHub prepara sozinho o PR de release (`release/proxima` → `main`), com a versão, as URLs, a documentação e o `CHANGELOG.md` atualizados. Quando o trabalho estiver testado, o responsável junta esse PR com **merge commit** (nunca squash). Não abra PR direto de `development` para `main`.

---

## Padrão de branches

| Branch/Prefixo | Tipo | Base | Destino |
|---|---|---|---|
| `main` | Permanente | — | Produção |
| `development` | Permanente | — | Integração/testes |
| `feature/` | Temporária | `development` | `development` |
| `fix/` | Temporária | `development` | `development` |
| `docs/` | Temporária | `development` | `development` |
| `refactor/` | Temporária | `development` | `development` |
| `chore/` | Temporária | `development` | `development` |
| `hotfix/` | Temporária | `main` | `main` + `development` |

Regras:
- Nunca commitar diretamente em `main` ou `development`
- Uma branch por tarefa
- Branches temporárias são removidas após o merge

---

## Conventional Commits

Todo commit deve seguir o formato:

```
tipo: descrição objetiva em minúsculas
```

| Tipo | Impacto SemVer | Quando usar |
|---|---|---|
| `feat` | MINOR | Nova funcionalidade |
| `fix` | PATCH | Correção de bug |
| `docs` | — | Apenas documentação |
| `refactor` | — | Refatoração |
| `chore` | — | Versão, configs, manutenção |
| `perf` | PATCH | Melhoria de desempenho |
| `test` | — | Testes |
| `ci` | — | GitHub Actions |

Mudança incompatível: `feat!:` ou `BREAKING CHANGE:` no rodapé.

**O título do PR deve seguir o mesmo formato.**

---

## Pull Requests

- PR de branch temporária → `development` (rotina: merge automático depois da validação)
- PR de release `release/proxima` → `main` (produção; criado sozinho, juntado pelo responsável depois do teste, com **merge commit**)
- **Squash Merge** só nos PRs de tarefa, para manter o histórico limpo

---

## Versionamento (SemVer)

O campo `@version` no cabeçalho do script é a única fonte da versão.

O PR de release (workflow "Preparar release") calcula a próxima versão a cada merge na `development` e já atualiza o `@version`, a documentação e o `CHANGELOG.md`:
- `feat` → MINOR · `fix`/`perf` → PATCH · `BREAKING CHANGE` → MAJOR

Ao integrar o PR de release na `main`, o `release.yml` cria a tag e a GitHub Release. Não há mais commit manual de versão.

---

## GitHub Actions

| Workflow | Quando executa | O que faz |
|---|---|---|
| `validate-pr.yml` | PR para `main`, `development` ou `feature/**` | Valida título, origem, script e versão; merge automático da Categoria A (fora da `main`) |
| `release-pr.yml` | Push na `development` | Abre/atualiza o PR de release com versão, documentação e CHANGELOG |
| `release.yml` | Push na `main` | Cria tag e GitHub Release; depois de hotfix, abre o PR de sincronização `main` → `development` |

> **Configuração necessária:** ver [`.github/SETUP.md`](./.github/SETUP.md) para as configurações que o proprietário do repositório precisa aplicar.

---

## Referência ao manual operacional

Para desenvolver ou manter o projeto — especialmente com o apoio de uma IA — leia o [`instructions.md`](./instructions.md).

Ele contém a arquitetura interna, padrões de código, política de autonomia para IAs, fluxo Git completo e checklists obrigatórios.
