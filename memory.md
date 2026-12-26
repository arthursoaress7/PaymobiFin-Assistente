# Memória do projeto

> Só o que não está no código, no Git nem nos documentos. Máximo de 60 linhas. Sem dados de clientes nem senhas: o repositório é público.

## Estado atual

- **Funciona:** script em produção, sem o painel novo. O painel Parcela Já no RD tem a consulta (entrega 1, T3 a T8) e o acordo (entrega 2), integrados à `feature/painel-rd` pelos PRs #228, #229 e #230. Só foi testado em página simulada, nunca no RD ou no ER reais.
- **Aprovado em 26/12/2026:** T1, T3 e o protótipo do acordo. O uso real das entregas 1 e 2 ainda não foi avaliado.
- **Próximo passo (T10):** conferir a consulta e depois o acordo no RD e no ER reais, com a versão da `development`. Depois, o piloto com uma ou duas pessoas.
- **PR de release:** não integrar antes da T10 e do piloto. Ele leva para a produção tudo o que está na `development`, inclusive o painel.

## Decisões

As decisões D1 a D8 (a D8 está pendente) ficam na seção 2 do plano; as de visual, no `DESIGN.md`.

- 26/12/2026: a ficha aberta pode cobrir o campo de mensagem. Motivo: usar a altura toda da janela; a pessoa arrasta ou minimiza.
- 26/12/2026: protótipos ficam em `prototipos/`, dentro do repositório. Motivo: um lugar só para este e os próximos.
- 26/12/2026: sem detecção de contrato renegociado por enquanto. Motivo: só a régua ou a aba `Renegociação` provam; histórico, Pusher, mensagens e aba `Negociação` nunca servem de prova.
- 26/12/2026: a empresa não faz mais PIX semanal/automático. Falta remover do script, em outro PR.
- 26/12/2026: conferir a simulação com o Excel é opcional enquanto a calculadora está em teste: só avisa, nada trava. Sem cálculo automático só para somente atraso; no pagamento parcial, a pessoa escolhe descartar o valor ou considerar a parcela paga. O Excel não entra no repositório: contém dados de cliente.
- 26/12/2026: uma parcela só não é renegociação, é Fôlego. A Renegociação começa em 2 parcelas.
- 26/12/2026: a `development` recebe o painel antes do teste real. Motivo: é o ambiente de teste.

## Problemas conhecidos

- Em janela de até 256px de largura (320px com zoom de 125% ou mais), o painel cobre o campo de mensagem já na busca.
- Painel do RD sem teste de: cópia real para a área de transferência, toque em tela, zoom real do navegador e leitor de tela.
- O acordo some ao recarregar a página: “Acordo vencido” depende de informar “PIX enviado em”. Guardar exige autorização (P3.7-E e P3.7-F).
- Os textos de confirmação e pagamento do painel do RD já diferem dos do painel atual. Falta levar para o painel atual.
- A confirmar no ER real: busca por nome na Mesa (T5) e se "Ver parcelas" abre só um protocolo (T7).
- O painel não detecta contrato renegociado: toda ficha só avisa que os dados são do contrato original.
