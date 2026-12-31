# Memória do projeto

> Só o que não está no código, no Git nem nos documentos. Máximo de 60 linhas. Sem dados de clientes nem senhas: o repositório é público.

## Estado atual

- **Funciona:** script em produção, com o painel Parcela Já no RD desde a v13.56.0 (26/12/2026): consulta (entrega 1) e acordo (entrega 2). O painel só foi testado em página simulada: não há registro de teste no RD e no ER reais.
- **Melhorias de 29/12/2026:** oito correções, a interface nova e o “Preencher pela conversa” (T11), com IA. Lista na seção 7 do plano. Em produção desde a v13.57.0. A IA só foi testada com um Gemini falso.
- **Revisão geral (31/12/2026):** 114 pontos do script revistos, 111 corrigidos no código. O que mudou, por módulo, e a lista do que conferir nos sistemas reais: `docs/atualizacoes/2026-12-revisao-geral.md`. Testado só em página simulada. Todos os computadores precisam atualizar: acordo grande agora vai em partes para a equipe.
- **Próximo passo (T10):** conferir a consulta, o acordo e o preenchimento pela conversa no RD e no ER reais, com a versão da `development` e uma ou duas pessoas, antes de integrar o PR de release.
- **Especificada, sem código (P4.20):** renegociação sem voltar ao Pedido e 7 tabulações no fechamento. Começa pelo protótipo. O painel minimizado móvel, da mesma tarefa, foi feito em 30/12/2026, sem protótipo.

## Decisões

As decisões D1 a D10 (a D8 está pendente) ficam na seção 2 do plano; as de visual, no `DESIGN.md`.

- 26/12/2026: a ficha aberta pode cobrir o campo de mensagem. Motivo: usar a altura toda da janela; a pessoa arrasta ou minimiza.
- 26/12/2026: protótipos ficam em `prototipos/`, dentro do repositório. Motivo: um lugar só para este e os próximos.
- 26/12/2026: sem detecção de contrato renegociado por enquanto. Motivo: só a régua ou a aba `Renegociação` provam; histórico, Pusher, mensagens e aba `Negociação` nunca servem de prova.
- 26/12/2026: a empresa não faz mais PIX semanal/automático. Falta remover do script, em outro PR.
- 26/12/2026: conferir a simulação com o Excel é opcional enquanto a calculadora está em teste: só avisa, nada trava. Sem cálculo automático só para somente atraso; no pagamento parcial, a pessoa escolhe descartar o valor ou considerar a parcela paga. O Excel não entra no repositório: contém dados de cliente.
- 26/12/2026: uma parcela só não é renegociação, é Fôlego. A Renegociação começa em 2 parcelas.
- 26/12/2026: a `development` recebe o painel antes do teste real. Motivo: é o ambiente de teste.
- 29/12/2026: o painel do RD guarda um acordo por conversa, só em memória. Motivo: trocar de conversa fazia perder o acordo.
- 29/12/2026: a IA do painel do RD usa a mesma chave do “Encerrar com IA”, que é a do plano pago, e nunca uma própria. Motivo: privacidade e um lugar só para trocar.
- 29/12/2026: na confirmação do painel do RD, a pessoa escolhe “Senhor” ou “Senhora”. Motivo: o padrão “Senhor” saía errado para quem não conferia.

- 31/12/2026: a 1ª linha das parcelas é sempre a entrada paga, também na renegociação sem entrada e no Fôlego que o cliente só pediu. Vale nos dois painéis: não é erro.
- 31/12/2026: o Fôlego fica 60 dias no histórico; os outros acordos, 30.
- 31/12/2026: antecipação de uma parcela só não fala em quitar o contrato.
- P1 e P2 do MobFacil são os dois processos de análise da proposta: P1, crédito; P2, documentos e contato. A quantidade de consultas sai do P1.

## Problemas conhecidos


- Em janela de até 256px de largura (320px com zoom de 125% ou mais), o painel cobre o campo de mensagem já na busca.
- Painel do RD sem teste de: cópia real para a área de transferência, toque em tela, zoom real do navegador e leitor de tela.
- O acordo some ao recarregar a página: “Acordo vencido” depende de informar “PIX enviado em”. Guardar exige autorização (P3.7-E e P3.7-F).
- Os textos de confirmação e pagamento e a regra do FPD do painel do RD diferem dos do painel atual. Falta unificar.
- O registro do Fôlego feito no RD só chega aos colegas por uma aba do ER aberta no mesmo navegador.
- A confirmar no RD real: se a rolagem traz as mensagens antigas para a IA e como aparecem áudio e foto (T11).
- A confirmar no ER real: busca por nome na Mesa (T5) e se "Ver parcelas" abre só um protocolo (T7).
- O painel não detecta contrato renegociado: toda ficha só avisa que os dados são do contrato original.
