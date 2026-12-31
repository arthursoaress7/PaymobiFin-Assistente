# Protótipos

Telas para ver, testar e aprovar antes de escrever o código no script. Testes automáticos não ficam aqui: o lugar deles é `tests/`.

## Regras

- **Uma pasta por protótipo:** `prototipos/<nome>/`.
- **Só dados fictícios.** O repositório é público: nada de nome, CPF, telefone, proposta ou valor de cliente real.
- **Sem prints reais** do RD ou do ER, nem com os dados cobertos. Imagens do próprio protótipo podem, em `prototipos/<nome>/imagens/`.
- **Sem acesso a sistemas reais:** nenhuma chamada ao RD, ao ER ou a outro serviço.
- **O script nunca depende de nada daqui.** `paymobifin-assistente.user.js` não carrega nem referencia arquivos desta pasta.

## Lista

Cada protótipo entra na tabela quando é criado. Situações: **em teste**, **aprovado** ou **descartado**.

| Nome | Objetivo | Data | Situação |
|---|---|---|---|
| [`painel-rd`](./painel-rd/index.html) | Aprovar o visual do painel de negociação no RD: consulta (entrega 1) e fluxo do acordo (entrega 2) | 26/12/2026 | Aprovado em 26/12/2026. A interface do script mudou depois (29/12/2026): ver o [`DESIGN.md`](../DESIGN.md) |
| [`encerramento-tabulacoes`](./encerramento-tabulacoes/README.md) (com imagens) | Aprovar as 7 tabulações do encerramento de atendimento no RD: critério de cada uma, revisão, encerramento e coluna L da planilha (P4.20, melhoria 2) | 30/12/2026 | Aprovado em 30/12/2026 |
