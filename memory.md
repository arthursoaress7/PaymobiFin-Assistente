# Memória do projeto

> Só o que não está no código, no Git nem nos documentos. Máximo de 60 linhas. Sem dados de clientes nem senhas: o repositório é público.

## Estado atual

- **Funciona:** script em produção. O painel novo no RD está no script com a moldura (T3), a leitura da conversa (T4), a busca (T5), a ficha (T6), as parcelas (T7) e o acordo (entrega 2). Da T4 em diante, só testado em página simulada, nunca no RD ou no ER reais.
- **Concluído:** T1 e T3 do painel no RD (`docs/painel-rd/plano.md`) e protótipo do fluxo do acordo (entrega 2), aprovados em 26/12/2026.
- **Próximo passo:** conferir a consulta e depois o acordo no RD e no ER reais, na branch `feature/painel-rd-t4-consulta-e-acordo`, antes de integrar o PR dela à `feature/painel-rd`.
- **Push:** a T3 e a T2 já estão na `feature/painel-rd`; a branch da T4 a T8 com o acordo foi publicada em 26/12/2026. Tudo a pedido do responsável. As próximas seguem locais até a T10, salvo novo pedido.

## Decisões

As decisões D1 a D8 (a D8 está pendente) ficam na seção 2 do plano; as de visual, no `DESIGN.md`.

- 26/12/2026: a ficha aberta pode cobrir o campo de mensagem. Motivo: usar a altura toda da janela; a pessoa arrasta ou minimiza.
- 26/12/2026: protótipos ficam em `prototipos/`, dentro do repositório. Motivo: um lugar só para este e os próximos.
- 26/12/2026: sem detecção de contrato renegociado por enquanto. Motivo: só a régua ou a aba `Renegociação` provam; histórico, Pusher, mensagens e aba `Negociação` nunca servem de prova.
- 26/12/2026: a empresa não faz mais PIX semanal/automático. Falta remover do script, em outro PR.
- 26/12/2026: conferir a simulação com o Excel é opcional enquanto a calculadora está em teste: só avisa, nada trava. Sem cálculo automático só para somente atraso; no pagamento parcial, a pessoa escolhe descartar o valor ou considerar a parcela paga. O Excel não entra no repositório: contém dados de cliente.
- 26/12/2026: uma parcela só não é renegociação, é Fôlego. A Renegociação começa em 2 parcelas.

## Problemas conhecidos

- Em janela de até 256px de largura (320px com zoom de 125% ou mais), o painel cobre o campo de mensagem já na busca.
- Painel do RD sem teste de: cópia real para a área de transferência, toque em tela, zoom real do navegador e leitor de tela.
- O acordo some ao recarregar a página: “Acordo vencido” depende de informar “PIX enviado em”. Guardar exige autorização (P3.7-E e P3.7-F).
- Os textos de confirmação e pagamento do painel do RD já diferem dos do painel atual. Falta levar para o painel atual.
- A confirmar no ER real: busca por nome na Mesa (T5) e se "Ver parcelas" abre só um protocolo (T7).
- O painel não detecta contrato renegociado: toda ficha só avisa que os dados são do contrato original.
