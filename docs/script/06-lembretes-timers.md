# Módulo: Lembretes e Timers

**Lembretes — Linhas:** 5850 – 6280 (aprox.)  
**Timers — Linhas:** 8665 – 9030 (aprox.)  
**Chaves de armazenamento:** `mfLembretes` (v2), `mfLembretesBackup_v0/_v1`, `mfLembretesExcluidos`, `mfLembretesAviso`, `mfTimers` (v1), `mfTimersBackup_v0`, `tmExpediente`, `tmVolume`

---

## Lembretes de Pagamentos Parciais

### Responsabilidade

Gerencia lembretes de clientes com pagamentos parcelados pendentes. Cada lembrete acompanha pagamentos individuais, responsável, datas e observações.

### Versão 2 (atual)

A v2 acrescenta um campo **Telefone de contato** opcional:
- Validado: DDD + número, celular obrigatório com 9º dígito
- Salvo no formato da planilha: `(11) 912345678`
- Copiável com um clique
- Pesquisável na busca

### Migração automática v1 → v2

`lbCarregar()` converte a base antiga ao abrir, com `lbMigrar(x)` em cada registro:

1. Copia a base original em `mfLembretesBackup_v<versão>` antes de converter (a cópia sai depois de 30 dias, `CONFIG.GUARDA_DIAS`)
2. Busca telefone nas observações existentes:
   - **1 número encontrado** → copia para o campo telefone (marcado "copiado das observações")
   - **Vários números** → aparecem como sugestões ("Usar telefone …")
3. As observações **não são alteradas**
4. Registros não reconhecidos são preservados

Uma versão antiga do script (v11.x) que encontrar a base v2 abre em **somente leitura** e não altera nada.

### Compatibilidade retroativa

`lbV2(x)` — completa o registro com os campos da v2 (telefone, id de cada pagamento). Roda em toda leitura, então um lembrete recebido de um colega com versão antiga também fica completo.

### Operações

| Função | Descrição |
|---|---|
| `lbCarregar()` / `lbSalvar()` | Lê os lembretes do armazenamento (e converte a base antiga) / grava |
| `lbDesenhar()` | Renderiza a lista de lembretes na aba Agenda |
| `lbAbrirForm(it, modoForm)` | Abre o formulário de criação/edição |
| `lbAtualizar()` | Atualiza a tela: contadores, lista e pop-up. Não grava nada |
| `lbMudarStatus(id, st)` | Muda a situação de um lembrete (pendente, concluído, cancelado) |
| `lbExcluir(id)` | Exclui o lembrete (se compartilhado, exclui para todos com confirmação) |
| `lbUsarTelefone(id, t)` | Aplica um telefone sugerido ao lembrete |
| `lbCompartilhar(id)` | Compartilha um lembrete existente com a equipe |
| `lbAtualizarSaldoForm()` | Recalcula o saldo do formulário ao editar valores |
| `lbVerificarPopup()` | Verifica se há lembretes devidos hoje |
| `lbMostrarPopup(devidos)` | Exibe o pop-up de lembretes do dia |
| `lbFecharPopup()` | Fecha o pop-up |

### Regras ao salvar

- **Já existe lembrete pendente da mesma proposta:** o painel oferece registrar o pagamento nele. "OK" só **soma o pagamento**: cliente, telefone, observação e total do lembrete não mudam.
- **"Usar em: Lembretes" com outro lembrete aberto:** começa um lembrete novo, para não gravar um cliente dentro do lembrete de outro.
- **Formulário aberto há tempo:** ao salvar, vai só o que a pessoa mudou; o que um colega mudou nesse meio-tempo fica. Se os dois mudaram o mesmo campo, o painel pergunta. Registrar pagamento não reabre um lembrete concluído, e um lembrete excluído não volta sozinho.
- **Pergunta aberta na tela:** o que a equipe ou outra aba gravar nesse tempo é relido antes de salvar (`comPerguntas`).
- **Compartilhar:** nada vai para a equipe sem a opção "Compartilhar com a equipe" estar à vista no formulário.
- **Importar backup:** os pagamentos e o acompanhamento dos dois lados se somam. Se o arquivo tem um lembrete que foi excluído depois do backup, o painel pergunta se ele volta.
- **Filtros:** o dos Timers não muda o dos Lembretes.

### Rastreamento de alterações

Cada mudança registra: autor, versão do script, data. Cada pagamento tem ID único e autor. O acompanhamento mostra quem fez o quê.

### Conclusão pelo Histórico (Campanha do Fôlego)

No fluxo do Fôlego (`05-historico.md`), o lembrete do restante continua sendo criado à mão na Agenda, com a proposta do acordo: é pela proposta que o "Cliente cumpriu" acha o lembrete.

"Cliente cumpriu" na aba Histórico (`hsFolegoCumprir`, ver `05-historico.md`) também conclui os lembretes **pendentes da mesma proposta** (status `concluido`, com "concluído: cliente cumpriu o acordo (Campanha do Fôlego)" no acompanhamento), sem pergunta extra: a confirmação do Histórico já avisa.

### Compartilhamento com a equipe

- Novos lembretes criados quando a equipe está configurada já saem marcados para compartilhar
- Lembretes antigos ficam só no navegador local até alguém clicar "Compartilhar com a equipe"
- Excluir um lembrete compartilhado exclui para todos (com confirmação)

---

## Timers

### Responsabilidade

Gerencia contagens regressivas e agendamentos de expediente. **Timers não são compartilhados com a equipe.**

### Operações

| Função | Descrição |
|---|---|
| `tmCarregar()` | Carrega os timers do armazenamento |
| `tmCriar()` | Cria um novo timer |
| `tmEditar(id)` | Edita um timer existente |
| `tmIniciarExpediente(manual)` | Inicia os agendamentos do próximo expediente |
| `tmTick(forcar)` | Tick do relógio: atualiza contagens e dispara alarmes |
| `tmAlarme()` | Mostra o aviso e toca o som dos timers que terminaram, até alguém silenciar ou tratar |
| `tmMostrarResumo(texto)` | Mostra um aviso só com os timers iniciados pelo expediente ou perdidos com o navegador fechado |
| `tmDesenhar()` | Renderiza a lista de timers na aba Agenda |
| `tmAtualizarVisual()` | Atualiza os valores visuais sem redesenhar tudo |

### Expediente automático

Quando `tmExpedienteAuto` está ativo (padrão: `true`), os agendamentos do próximo expediente começam uma vez por dia, com alguém logado no ER e **quando a pessoa usa a página** (abrir ou clicar). Página deixada aberta de um dia para o outro não conta: antes, o expediente começava à meia-noite. Dá para iniciar à mão pela aba Agenda. Agendamento sem expediente há mais de 7 dias (`TM_EXPIRA_DIAS`) expira.

### Regras dos timers

- **Alarme sem duplicar:** só uma aba do ER toca. Se ela não puder tocar (o navegador só libera o som na aba que recebeu um clique), passa para uma que possa.
- **Terminou com o navegador fechado:** não toca. Aparece um resumo **depois do login**, que fica até alguém fechar.
- **Prazo:** timer concluído, cancelado ou expirado sai da lista 30 dias depois da última mudança (`CONFIG.GUARDA_DIAS`).

### Pop-up de lembretes do dia

Ao detectar lembretes com pagamentos devidos hoje, `lbVerificarPopup()` aciona `lbMostrarPopup()` que exibe um pop-up não intrusivo sobre o painel. O estado do pop-up ("Lembrar mais tarde") é salvo em `mfLembretesAviso` e vale para todas as abas. Enquanto alguém escolhe a data do "Adiar", o pop-up não é redesenhado.

Vale para os lembretes compartilhados de **qualquer** membro: eles ficam em `mfLembretes` de todos os navegadores da equipe (`eqAplicar`, e a troca de resumos ao reconectar), então no dia do acompanhamento cada membro com o ER aberto vê o pop-up, sem precisar de nenhuma alteração no lembrete (P1.1 do `PRIORIDADES.md`).
