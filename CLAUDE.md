# CLAUDE.md — Entrada para o Claude Code

> Direciona o Claude Code ao contexto correto. Diretrizes completas em `instructions.md`.

---

## Antes de qualquer trabalho, leia:

1. **`instructions.md`** — regras de desenvolvimento, autonomia, Git e arquitetura
2. **`docs/script/<módulo>.md`** — documentação do módulo que será alterado
3. **Bloco correspondente em `paymobifin-assistente.user.js`** — o código é a fonte de verdade
4. **`memory.md`** — Ler o memory.md ao iniciar. Ao concluir uma tarefa, atualizar o Estado atual em vez de acumular histórico.

---

## Contexto rápido

| Item | Valor |
|---|---|
| Arquivo principal | `paymobifin-assistente.user.js` (~14.800 linhas) |
| Tipo | Tampermonkey userscript (monólito, sem build) |
| Versão atual | 13.54.1 |
| Sites alvo | `paymobi-app.ercard.com.br` (ER; o antigo `paymobi.ercard.com.br` também é aceito), `enviamotor.mobfacil.com.br`, `app.tallos.com.br` (RD) e `paymobi.com.br` (só o Acesso ao APP do Boleto+) |
| Arquitetura | **Monolítica** — não dividir em arquivos |
| Fluxo Git | branch temporária → `development` (ambiente de teste) → `main` (produção, só pelo PR de release) |

---

## Regras inegociáveis

- **Não divida o arquivo** — refatoração não está no escopo atual
- **Não altere `@downloadURL`/`@updateURL` à mão** — na `development` apontam para a `development` (teste); o PR de release troca para a `main` e a sincronização pós-hotfix devolve (item 7 do `instructions.md`)
- **Nunca commitar em `main` ou `development` diretamente** — sempre via branch + PR
- **Branch temporária parte de `development`**, não de `main`
- **PR de trabalho vai para `development`** — a `main` recebe **só** o PR de release (`release/proxima`, merge commit) ou, em emergência, `hotfix/*` (com `@version` aumentado); os dois integrados pelo responsável
- **A `main` só volta para a `development` depois de hotfix** — não abrir sincronização `main` → `development` depois de release
- **Não sobrescreva dados de armazenamento existentes** — siga o padrão de `salvar()`
- **Dentro do painel, use `$()`, não `document.querySelector()`**
- **Timeouts apenas em `CONFIG`** — nunca valores hard-coded fora dele
- **Use o prefixo correto** para novas funções (`ng`, `at`, `lb`, `tm`, `cac`, `eq`, `hs`, `bs`, `pd`, `ib`, `bp`, `an`, `pf`, `rd`, `er`, `rn`)
- **Alterações críticas (arquitetura, armazenamento, segurança, workflows) exigem autorização explícita**
- **Foco atual (P0, 04/12/2026):** melhorar as ferramentas existentes e manter a documentação sempre igual ao estado do projeto (incluindo os documentos de fluxo, como `docs/script/15-fluxo-renegociacao.md`). Logs temporários em espera. Ver `PRIORIDADES.md`
- **Fora do escopo:** API/camada de acesso ao ER, API oficial do fornecedor e site próprio. Não propor nem retomar sem nova decisão do responsável
- **Documentação acompanha o código:** todo PR que muda comportamento atualiza no mesmo PR o `docs/script/<módulo>.md` (e `instructions.md`/`PRIORIDADES.md` quando aplicável)

---

## Painel de negociação no RD (Parcela Já)

Consulta e acordo (entregas 1 e 2) estão em produção desde a v13.56.0 (26/12/2026), com o prefixo `rn`, testados **só em página simulada**. Falta o teste no RD e no ER reais e o piloto (T10): testar **antes de integrar um PR de release** com mudança no painel. A `feature/painel-rd` já foi integrada e não existe mais: o PR das próximas tarefas vai para a `development`, com as regras abaixo (P4.19 do `PRIORIDADES.md`). Antes de qualquer tarefa dele, leia `docs/painel-rd/plano.md`, `docs/painel-rd/especificacao.md`, `docs/script/16-painel-parcela-ja.md` e `DESIGN.md`.

A seção 1 do plano **prevalece sobre a autonomia da Categoria A** e sobre o ciclo de trabalho abaixo:

- **Pedir aprovação antes de** cada commit, push e PR. Nada de merge automático
- **Uma tarefa por sessão:** apresentar o plano, esperar o ok, implementar, mostrar o resultado e parar
- **PR em rascunho, com o rótulo `sem-auto-merge`**, da branch `feature/painel-rd-t<n>-...` para a `development`
- **Não mexer** na análise e no encerramento com IA do RD, no painel do ER nem nos dados salvos, fora do que a tarefa disser
- **Só consulta ao ER:** nada que altere dados nem encerre protocolo
- **Dados reais nunca** em código, teste, log, commit, PR ou print. Dados do cliente só em memória (exceções: o Fôlego fechado no histórico, sem CPF, e a conversa enviada ao Gemini no clique em “Preencher pela conversa”, sem nome, CPF, telefone e e-mail)
- Se o plano não bater com o código, **parar e perguntar**

---

## Ciclo de trabalho (Categoria A — rotineiro)

```bash
# Sempre partir de development atualizada
git checkout development && git pull
git checkout -b tipo/descricao-curta

# implementar
git add <arquivos>
git commit -m "tipo: descrição"
git push -u origin tipo/descricao-curta

# abrir PR → development (não main): a validação faz o merge automático (Categoria A)
# a main recebe pelo PR de release (release/proxima), integrado pelo responsável
# não mudar @version nas branches de tarefa: o PR de release calcula a versão
```

---

## Como usar via chat (sem Claude Code)

Cole no início da conversa:
1. `instructions.md` completo
2. `docs/script/<módulo>.md` do módulo envolvido
3. O trecho relevante de `paymobifin-assistente.user.js`
4. Descrição do que precisa

---

## Documentação disponível

```
instructions.md                     ← LEIA PRIMEIRO
docs/script/01-visao-geral.md
docs/script/02-motor-coleta.md
docs/script/03-painel-interface.md
docs/script/04-atendimento.md
docs/script/05-historico.md
docs/script/06-lembretes-timers.md
docs/script/07-cac.md
docs/script/08-ccbs-contas.md
docs/script/09-equipe.md
docs/script/10-navegacao-busca.md
docs/script/11-rd-encerramento.md
docs/script/12-desbloqueios.md
docs/script/13-rotas-er.md         ← rotas do ER e do motor usadas pelo script
docs/script/14-analisar-proposta.md
docs/script/15-fluxo-renegociacao.md ← fluxo da renegociação (etapas, regras, pendências)
docs/script/16-painel-parcela-ja.md ← painel Parcela Já no RD: como funciona
docs/painel-rd/especificacao.md     ← painel no RD: o que fazer
docs/painel-rd/plano.md             ← painel no RD: tarefas, regras e decisões
docs/renegociacao-tabulacoes/especificacao.md ← renegociação, tabulações e painel minimizado (P4.20)
docs/atualizacoes/2026-12-revisao-geral.md ← revisão geral de 31/12/2026: o que mudou e o que conferir
DESIGN.md                           ← visual do painel no RD (Parcela Já)
memory.md                           ← estado atual, decisões e problemas conhecidos
PRIORIDADES.md                      ← prioridades funcionais
README.md
.github/SETUP.md                    ← configurações para o proprietário
```
