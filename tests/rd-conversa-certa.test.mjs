// Encerramento no RD: analisar e encerrar a conversa CERTA. Nome repetido, mensagem nova, mensagens atrasadas e cartões mexidos no meio.
// Rodar com: node --test. Só dados fictícios.
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { funcoesDoScript } from './apoio.mjs';
import { abrirNavegador, navegador, conversa, cliente, CPF, br } from './pagina-simulada.mjs';

describe('CPF e proposta citados na conversa', () => {
  const f = nome => { let r; try { r = funcoesDoScript(nome)[nome]; } catch (_) { assert.fail('o script não tem ' + nome); } return r; };
  const m = (quem, texto, meta) => ({ quem, texto, meta }), OUT = '9 outubro, 2026 16:41', DEZ = '7 dezembro, 2026 09:05', DESDE = new Date(2026, 11, 7, 9, 5);
  test('"proposta de 1500 de entrada" é a oferta do cliente, não o número da proposta', () => {
    const p = t => f('propostaDe')([{ texto: t }]);
    for (const t of ['Minha proposta de 1500 de entrada', 'minha proposta é R$ 1500', 'proposta: 1500 reais', 'proposta por 2000', 'faço uma proposta 1500,00', 'proposta 1500 de entrada e 10x']) assert.equal(p(t), '', t);
    for (const [t, n] of [['proposta 10101', '10101'], ['Proposta nº 10101', '10101'], ['proposta de número 10101', '10101'], ['minha proposta é a 10101, pode ver?', '10101'], ['proposta de 1500 de entrada na proposta 10101', '10101']]) assert.equal(p(t), n, t);
  });
  test('lojista: vale o cliente citado neste contato, não o de um contato antigo', () => {
    const msgs = [m('Cliente', 'CPF ' + CPF.b + ' proposta 20202', OUT), m('Cliente', 'Oi, agora é o ' + CPF.a, DEZ)], c = f('citadosEm')(msgs, DESDE, true);
    assert.deepEqual([c.cpf, c.cpfAntigo, c.cpfs], [CPF.a, false, [CPF.a]]);
  });
  test('lojista sem CPF neste contato: usa o antigo mais recente, marcado como antigo', () => {
    const msgs = [m('Cliente', CPF.b, OUT), m('Cliente', CPF.a, OUT), m('Cliente', 'Oi, tudo bem?', DEZ)], c = f('citadosEm')(msgs, DESDE, true);
    assert.deepEqual([c.cpf, c.cpfAntigo], [CPF.a, true]);
  });
  test('dois CPFs no mesmo contato: devolve os dois, para avisar', () =>
    assert.deepEqual(f('citadosEm')([m('Cliente', CPF.a + ' e ' + CPF.b, DEZ)], DESDE, true).cpfs, [CPF.a, CPF.b]));
  test('cliente: o CPF que ele mandou num contato antigo continua valendo', () => {
    const c = f('citadosEm')([m('Cliente', CPF.a, OUT), m('Cliente', 'Oi', DEZ)], DESDE, false);
    assert.deepEqual([c.cpf, c.cpfAntigo], [CPF.a, false]);
  });
});

describe('conversa certa, em página simulada', { skip: !navegador && 'sem Chrome nem Edge neste computador', concurrency: 4 }, () => {
  let nav;
  before(async () => { nav = await abrirNavegador(); });
  after(() => nav && nav.fechar());
  const HOJE = br(new Date()), TAB = 'PaymobiFin - Dúvidas e esclarecimentos', OUTRA = 'PaymobiFin - Pagamentos', ANTES = '9 dezembro, 2026 10:00', CHAMOU = +new Date(2026, 11, 9, 10, 0);
  const ia = (pedido, responde) => responde({ tabulacao: 'PaymobiFin - Dúvidas e esclarecimentos', solicitacao: 'Dúvida', observacoes: 'N/A', tipo_atendimento: 'Cliente', nome_cliente: '' });
  // as esperas do script em segundos viram curtas, para o teste não demorar
  const rapido = fs.readFileSync(new URL('../paymobifin-assistente.user.js', import.meta.url), 'utf8').replace(/RD_ESPERA: 15,/, 'RD_ESPERA: 3,').replace(/RD_ESPERA_TELEFONE: 5,/, 'RD_ESPERA_TELEFONE: 1,').replace(/RD_PAUSA_IA: 4000,/, 'RD_PAUSA_IA: 50,').replace(/RD_ESPERA_FALHA: 5,/, 'RD_ESPERA_FALHA: 0.05,').replace(/RD_DESCANSO_MODELO: 3,/, 'RD_DESCANSO_MODELO: 0.03,');
  const oi = (texto, quando = ANTES) => ({ texto, quando }), A = '5511900000001', B = '5511900000002';
  const item = (nome, extra) => ({ chave: nome.toLowerCase(), nome, etiquetas: [], marcado: true, motivo: 'escolhida antes das 24 h', telefone: A, tabulacao: TAB, solicitacao: 'Dúvida', observacoes: 'N/A', tipo: 'Cliente', nomeCliente: nome, data: HOJE, horario: '10:00', dia: HOJE, ultimaCliente: CHAMOU, ultimaClienteQtd: 1, ...extra });
  const botao = (p, nome) => p.ate(x => { const b = [...document.querySelectorAll('button')].find(y => y.textContent.trim().startsWith(x) && !y.closest('[role=dialog]')); if (b) b.click(); return !!b; }, nome);
  const status = (p, t) => p.ate(x => document.querySelector('#mf-rd').textContent.includes(x), t);
  const itens = p => p.na(() => (teste.dados.rdAnalises || { itens: [] }).itens);
  const encerradas = p => p.na(() => teste.encerradas);
  // RD falso: a janela de encerrar tem duas categorias; confirmar tira da lista a conversa que está ABERTA
  async function com({ conversas, analises = [], vencidas = [], cenario = {}, clientes = [cliente('10101')] }, fazer) {
    const p = await nav.pagina({ conversas, clientes, script: rapido, cenario: { ia, ...cenario }, dados: { geminiChave: 'chave-ficticia-0001', rdAnalises: { dia: HOJE, itens: analises } } });
    try {
      await p.na((tabs, vencidas) => {
        window.confirm = () => true; teste.encerradas = [];
        const lista = [...document.querySelectorAll('[data-testid=calls-list] > div')];
        lista.forEach((el, i) => { el.addEventListener('click', () => { teste.aberta = [el, i]; }, true); if (vencidas.includes(i)) el.querySelector('span').textContent = '08/12/2026'; });
        document.addEventListener('click', ev => {
          if (!ev.target.closest('[data-front-hub] button[aria-label=Encerrar]')) return;
          const d = document.createElement('div'); d.setAttribute('role', 'dialog');
          d.innerHTML = '<h2>Encerrar atendimento</h2><div role="combobox" aria-expanded="true">Categoria</div>' + tabs.map(() => '<div role="option"></div>').join('') + '<button>Encerrar</button>';
          d.querySelectorAll('[role=option]').forEach((o, i) => { o.textContent = tabs[i]; o.onclick = () => { teste.categoria = tabs[i]; }; });
          d.querySelector('button').onclick = () => { teste.encerradas.push([teste.conversas[teste.aberta[1]].fone, teste.categoria]); d.remove(); teste.aberta[0].remove(); };
          document.body.append(d);
        });
      }, [TAB, OUTRA], vencidas);
      await botao(p, '🔒 Encerrar com IA'); await fazer(p);
      assert.deepEqual(await p.na(() => teste.erros), []); assert.deepEqual(p.rede, []);
    } finally { await p.fechar(); }
  }
  const DUAS = [conversa('Maria Exemplo', A, [oi('Sou a primeira')]), conversa('Maria Exemplo', B, [oi('Sou a segunda')])];

  test('o que vai para o Gemini não leva telefone, CPF, e-mail nem nascimento, em nenhum formato', () => {
    const segredos = ['00.90000.0001', '00-90000-0002', '(00) 9 0000-0003', '111,444,777,35', CPF.a, 'pessoa@exemplo.invalid', '05/03/88'];
    return com({ conversas: [conversa('Contato Um', A, segredos.map(s => oi('segue ' + s + ' ok')))], vencidas: [0] }, async p => {
      await botao(p, '1. Analisar'); await status(p, 'Análise concluída');
      const corpo = await p.na(() => teste.pedidos.filter(x => x.chave && x.corpo).map(x => x.corpo).join('\n'));
      assert.match(corpo, /segue \[TELEFONE\] ok/); for (const s of segredos) assert.equal(corpo.includes(s), false, s);
    });
  });

  test('dois contatos com o mesmo nome: analisa e encerra a vencida, não a ativa', () =>
    com({ conversas: DUAS, vencidas: [1] }, async p => {
      await botao(p, '1. Analisar'); await status(p, 'Análise concluída');
      assert.deepEqual((await itens(p)).map(x => [x.telefone, x.erro]), [[B, undefined]]);
      await botao(p, '2. Encerrar marcados'); await status(p, 'Encerrados: 1');
      assert.deepEqual(await encerradas(p), [[B, TAB]]);
    }));
  test('as duas de mesmo nome vencidas: duas análises, e cada uma encerra a sua', () =>
    com({ conversas: DUAS, vencidas: [0, 1] }, async p => {
      await botao(p, '1. Analisar'); await status(p, 'Análise concluída');
      assert.deepEqual((await itens(p)).map(x => x.telefone).sort(), [A, B]);
      await botao(p, '2. Encerrar marcados'); await status(p, 'Encerrados: 2');
      assert.deepEqual((await encerradas(p)).map(x => x[0]).sort(), [A, B]);
    }));
  test('nome repetido e telefone que não é o analisado: não encerra nenhuma', () =>
    com({ conversas: DUAS, analises: [item('Maria Exemplo', { telefone: '5511900000009' })] }, async p => {
      await botao(p, '2. Encerrar marcados'); await status(p, 'Encerrados: 0 · com erro: 1');
      assert.deepEqual(await encerradas(p), []); assert.match((await itens(p))[0].erroEncerrar, /2 contatos com este nome/);
    }));

  for (const [caso, msgs] of [['escreveu', [oi('Oi'), oi('Mudei de ideia', '9 dezembro, 2026 14:00')]], ['mandou uma foto', [oi('Oi'), oi('', '9 dezembro, 2026 14:00')]], ['escreveu no mesmo minuto', [oi('Oi'), oi('Mais uma coisa')]]])
    test('análise de hoje, e o cliente ' + caso + ' depois: não encerra e pede outra análise', () =>
      com({ conversas: [conversa('Contato A', A, msgs)], analises: [item('Contato A')] }, async p => {
        await botao(p, '2. Encerrar marcados'); await status(p, 'Encerrados: 0 · com erro: 1');
        assert.deepEqual(await encerradas(p), []); assert.match((await itens(p))[0].erro, /o cliente escreveu depois da análise/);
      }));
  test('análise de hoje sem nada novo, com resposta da equipe depois: encerra', () =>
    com({ conversas: [conversa('Contato A', A, [oi('Oi'), oi('>Resolvido', '9 dezembro, 2026 15:00')])], analises: [item('Contato A')] }, async p => {
      await botao(p, '2. Encerrar marcados'); await status(p, 'Encerrados: 1'); assert.deepEqual(await encerradas(p), [[A, TAB]]);
    }));

  test('o RD não trocou as mensagens: para com aviso, sem mandar as da conversa anterior para a IA', () =>
    com({ conversas: [conversa('Contato A', A, [oi('Mensagem do A')]), conversa('Contato B', B, [oi('Mensagem do B')], { tempos: [50, 200, 60000] })], vencidas: [1] }, async p => {
      await p.na(() => teste.abrir(0)); await p.ate(() => document.querySelector('#chat-show-messages').textContent.includes('Mensagem do A')); await p.dormir(900);
      await botao(p, '1. Analisar'); await status(p, 'Análise concluída');
      assert.match((await itens(p))[0].erro || '', /não trocou as mensagens/);
      assert.equal(await p.na(() => teste.pedidos.filter(x => /:generateContent$/.test(x.rota)).length), 0);
    }));
  test('conversa aberta por mim, com as mensagens ainda da anterior: espera as certas', () =>
    com({ conversas: [conversa('Contato A', A, [oi('Mensagem do A')]), conversa('Contato B', B, [oi('Mensagem do B')], { tempos: [50, 200, 1800] })] }, async p => {
      await p.na(() => teste.abrir(0)); await p.ate(() => document.querySelector('#chat-show-messages').textContent.includes('Mensagem do A')); await p.dormir(900);
      await p.na(() => teste.abrir(1)); await p.ate(() => document.querySelector('.nome').textContent === 'Contato B');
      await botao(p, '+ Analisar a conversa aberta'); await status(p, 'entrou na lista');
      const pedido = await p.na(() => teste.pedidos.find(x => /:generateContent$/.test(x.rota)).corpo);
      assert.ok(pedido.includes('Mensagem do B') && !pedido.includes('Mensagem do A'));
    }));

  test('trocar a categoria de um cartão durante a análise muda o cartão certo', () =>
    com({ conversas: [conversa('Contato B', B, [oi('Oi')]), conversa('Contato C', A, [oi('Oi')])], vencidas: [0], cenario: { atrasoIa: 1500 },
      analises: [item('Contato B', { telefone: B, erro: 'falhou', marcado: false }), item('Contato C'), item('Contato D', { telefone: '5511900000004' })] }, async p => {
      await botao(p, '1. Analisar'); await p.ate(() => teste.pedidos.some(x => /:generateContent$/.test(x.rota)));
      await p.na(tab => { const s = [...document.querySelectorAll('#mf-rd select')].filter(x => /^Tabulação/.test(x.title))[0]; s.value = tab; s.dispatchEvent(new Event('change')); }, OUTRA);
      await status(p, 'Análise concluída');
      assert.deepEqual(Object.fromEntries((await itens(p)).map(x => [x.nome, x.tabulacao])), { 'Contato B': TAB, 'Contato C': OUTRA, 'Contato D': TAB });
    }));

  const TRES = [conversa('Contato A', A, [oi('Oi A')], { tempos: [50, 700, 600] }), conversa('Contato B', B, [oi('Oi B')]), conversa('Contato C', '5511900000003', [oi('Oi C')])];
  test('desmarcar e trocar a categoria durante o encerramento valem para as que faltam', () =>
    com({ conversas: TRES, analises: [item('Contato A'), item('Contato B', { telefone: B }), item('Contato C', { telefone: '5511900000003' })] }, async p => {
      await botao(p, '2. Encerrar marcados'); await status(p, 'Encerrando 1 de 3');
      await p.na(tab => {
        document.querySelectorAll('#mf-rd input[type=checkbox][title^=Marcada]')[1].click();
        const s = [...document.querySelectorAll('#mf-rd select')].filter(x => /^Tabulação/.test(x.title))[2]; s.value = tab; s.dispatchEvent(new Event('change'));
      }, OUTRA);
      await status(p, 'Encerrados: 2 · desmarcados no meio: 1');
      assert.deepEqual(await encerradas(p), [[A, TAB], ['5511900000003', OUTRA]]);
      assert.deepEqual(await p.na(() => teste.dados.rdLinhas.linhas.map(x => x.cols[11])), [TAB, OUTRA]);
    }));

  test('trocar de conversa logo depois de clicar em Analisar: não analisa a errada', () =>
    com({ conversas: TRES, cenario: { atrasos: { MesaCreditoLista: 900 } } }, async p => {
      await p.na(() => teste.abrir(0)); await p.ate(() => document.querySelector('.nome') && document.querySelector('.nome').textContent === 'Contato A');
      await botao(p, '+ Analisar a conversa aberta'); await p.na(() => teste.abrir(1));
      await status(p, 'a conversa foi trocada logo depois do clique'); assert.deepEqual(await itens(p), []);
    }));

  for (const [caso, fone, certo] of [['outro telefone no cadastro: não confirma', B, false], ['o mesmo telefone: confirma', '5511900000000', true]])
    test('sem CPF na conversa, achado só pelo nome e com ' + caso, () =>
      com({ conversas: [conversa('Cliente Exemplo A', fone, [oi('Oi')])], vencidas: [0] }, async p => {
        await botao(p, '1. Analisar'); await status(p, 'Análise concluída');
        const [x] = await itens(p); assert.equal(x.proposta, '10101'); assert.equal(x.erConfirmado, certo); assert.equal(/só o nome bate/.test(x.aviso), !certo);
      }));

  for (const [caso, msgs, analisa] of [['e o cliente voltou a escrever', [oi('Oi'), oi('Preciso de mais uma coisa', '9 dezembro, 2026 16:00')], true], ['e nada novo', [oi('Oi')], false]])
    test('encerrada hoje ' + caso + ': ' + (analisa ? 'pode analisar de novo' : 'não analisa'), () =>
      com({ conversas: [conversa('Contato A', A, msgs)], analises: [item('Contato A', { encerrado: true, marcado: false })] }, async p => {
        await p.na(() => teste.abrir(0)); await p.ate(() => document.querySelector('#chat-show-messages .card') && document.querySelector('.fone').textContent); await p.dormir(900);
        await botao(p, '+ Analisar a conversa aberta'); await status(p, analisa ? 'entrou na lista' : 'já foi encerrada hoje');
        assert.deepEqual((await itens(p)).map(x => !!x.encerrado), [!analisa]);
      }));

  test('Gemini fora do ar em todos os modelos: volta a funcionar depois da espera, sem recarregar a página', () =>
    com({ conversas: [conversa('Contato A', A, [oi('Oi')])], cenario: { ia: () => ({ status: 503 }) } }, async p => {
      await p.na(() => teste.abrir(0)); await p.ate(() => document.querySelector('#chat-show-messages .card') && document.querySelector('.fone').textContent);
      await botao(p, '+ Analisar a conversa aberta'); await status(p, 'não deu para analisar');
      await p.mudarCenario({ ia }); await p.dormir(2500);
      await botao(p, '+ Analisar a conversa aberta'); await status(p, 'entrou na lista'); assert.equal((await itens(p))[0].erro, undefined);
    }));
});
