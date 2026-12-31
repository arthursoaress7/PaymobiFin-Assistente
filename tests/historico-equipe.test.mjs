// Histórico de acordos e equipe (Pusher falso, sem rede). Só dados fictícios. Rodar com: node --test
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { abrirNavegador, navegador, CPF } from './pagina-simulada.mjs';

const DIA = 864e5, agora = Date.now(), iso = n => new Date(agora + n * DIA).toISOString().slice(0, 10);
const equipe = nome => ({ equipeAtiva: true, equipeNome: nome, equipeId: 'u-' + nome.replace(/\W/g, ''), equipeSecret: 'a'.repeat(20), equipeChave: 'chave-ficticia' });   // valores inventados
const linha = (i, n, valor = 10000) => ({ acao: 'Pagamento Parcela ' + i + '/' + n, valor, pago: 'N/A', venc: iso(30 * i), situacao: 'Em Aberto', baixa: '', quebra: '' });
const reg = (id, extra = {}) => ({ id, tipo: 'renegociacao', modalidade: 'folego', status: 'realizado', cliente: { nome: 'Cliente Exemplo A', proposta: '10101', contato: '' }, valores: { proposta: '10101', valor_total_juros: '300,00', valor_pago_parcial: '100,00', data_restante: iso(5) },
  textos: { pedido: 'Pedido', acordo: 'Acordo', parcela: '' }, plano: [], obs: '', criadoEm: agora - 5 * DIA, criadoPor: 'u1', criadoPorNome: 'Pessoa Um', atualizadoEm: agora - 5 * DIA, atualizadoPor: 'u1', atualizadoPorNome: 'Pessoa Um', rev: 1, revisoes: [], ...extra });
const rev = (id, em, de, para, campo = 'Situação') => ({ id, em, por: 'u1', porNome: 'Pessoa Um', motivo: 'teste', mudancas: [{ campo, de, para }] });
const acordos = (...itens) => ({ mfAcordos: { versao: 1, itens } });
const lemb = (id, extra = {}) => ({ id, cliente: 'Cliente Exemplo A', proposta: '10101', telefone: '', total: 30000, pagamentos: [], proxima: iso(-40), obs: '', status: 'pendente', historico: [], criadoEm: agora - 60 * DIA, atualizadoEm: agora - 50 * DIA, atualizadoPor: 'u-x', rev: 3, compartilhado: true, ...extra });
const lembretes = (...itens) => ({ mfLembretes: { versao: 2, itens, invalidos: [] } });

describe('Histórico e equipe', { skip: !navegador && 'sem Chrome nem Edge neste computador', concurrency: 4 }, () => {
  let nav;
  before(async () => { nav = await abrirNavegador(); });
  after(() => nav && nav.fechar());

  async function pagina(dados) {
    const p = await nav.pagina({ er: true, dados });
    await p.na(() => {
      teste.perguntas = []; teste.aceita = true; window.confirm = m => { teste.perguntas.push(m); return teste.aceita; }; window.prompt = () => '';
      window.q = s => document.querySelector('#mf-p ' + s) || document.querySelector(s); window.aviso = () => q('#mf-msg').textContent;
      window.acordos = () => (teste.dados.mfAcordos || { itens: [] }).itens; window.lembs = () => (teste.dados.mfLembretes || { itens: [] }).itens;
      window.botao = (el, t) => [...el.querySelectorAll('button')].find(b => b.textContent === t);
      window.historico = () => document.querySelector('[data-aba="his"]').click();
      window.escreve = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); };
      window.colega = (id, m) => { const x = acordos().find(y => y.id === id); Object.assign(x, m, { atualizadoPorNome: 'Pessoa Dois', rev: x.rev + 1 }); teste.dados.equipeVersao = (teste.dados.equipeVersao || 0) + 1; };
      window.folego = (proposta, cpf) => {
        const campo = (k, v) => { const e = [...document.querySelectorAll('#mf-p [data-campo="' + k + '"]')].find(x => x.closest('#mf-at-form')); if (!e) return; e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
        const d = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10), opcao = (s, v) => { q(s).value = v; q(s).dispatchEvent(new Event('change')); };
        sessionStorage.setItem('mfBuscaCliente', JSON.stringify({ cliente: { campos: { nome: 'Cliente Exemplo A', proposta, cpf }, origem: {}, avisos: [] } }));
        q('.mf-at-seg button[data-at="renegociacao"]').click(); q('#mf-at-aplicar').click(); opcao('#mf-ng-modalidade', 'folego'); opcao('#mf-ng-frase-tipo', 'fechou');
        Object.entries({ parcela_negociada: '4', valor_total_juros: '300,00', valor_pago_parcial: '100,00', data_pagamento: d(0), data_restante: d(9), responsavel: 'Pessoa Um' }).forEach(([k, v]) => campo(k, v));
        q('#mf-at-plano-gerar').click();
      };
      window.envios = () => teste.pedidos.filter(x => x.rota === 'batch_events').flatMap(x => JSON.parse(x.corpo).batch);
    });
    return p;
  }
  const com = (dados, fazer) => async () => { const p = await pagina(dados); try { await fazer(p); assert.deepEqual(await p.na(() => teste.erros), []); } finally { await p.fechar(); } };

  /* ---- a equipe: páginas com um Pusher falso. O que uma manda, o teste entrega às outras ---- */
  const falso = () => {
    document.body.insertAdjacentHTML('beforeend', '<div id="divNomeCliente"><a><i class="fa fa-user"></i> 001</a><p>PESSOA EXEMPLO</p></div>');
    teste.canais = {}; class P { constructor() { this.connection = { bind: (e, f) => { if (e === 'connected') setTimeout(f, 5); }, socket_id: '1.1' }; } subscribe() { return { members: { each() {} }, bind: (e, f) => { teste.canais[e] = f; if (e === 'pusher:subscription_succeeded') setTimeout(f, 10); } }; } disconnect() {} }
    window.Pusher = P; const antes = teste.responder; teste.responder = (rota, p) => rota === 'batch_events' ? { status: teste.pusherStatus || 200, texto: '{}' } : antes(rota, p);
  };
  async function conectar(p) { await p.na(falso); await p.ate(() => !!teste.canais['mf-reg']); }
  // entrega às outras páginas o que cada uma ainda não entregou
  async function girar(ps, vezes, pronto, passa = () => true) {   // pronto: para antes, quando já deu certo. passa: quais mensagens chegam
    for (let v = 0; v < vezes && !(pronto && await pronto()); v++) {
      for (const de of ps) {
        const evs = await de.na(() => { const l = envios(), n = teste.lidos || 0; teste.lidos = l.length; return l.slice(n).map(e => [e.name, e.data]); });
        const vao = evs.filter(([e]) => passa(e, de));
        for (const para of ps) if (para !== de && vao.length) await para.na(l => l.forEach(([e, d]) => teste.canais[e] && teste.canais[e](d)), vao);
      }
      await ps[0].dormir(700);
    }
  }

  test('51: só as parcelas mudaram: não diz que já está no histórico, atualiza o registro', com({}, async p => {
    const r = await p.na(async c => {
      folego('10101', c); q('#mf-at-registrar').click(); await new Promise(ok => setTimeout(ok, 300)); const primeiro = [aviso(), acordos().length];
      q('.mf-at-seg button[data-at="renegociacao"]').click(); const v = q('#mf-at-plano input[type=date]'); v.value = new Date(Date.now() + 20 * 864e5).toISOString().slice(0, 10); v.dispatchEvent(new Event('input', { bubbles: true }));
      q('#mf-at-registrar').click(); await new Promise(ok => setTimeout(ok, 500)); return [primeiro, teste.perguntas.slice(-1)[0], aviso(), acordos().length, acordos()[0].revisoes.map(x => x.mudancas.map(m => m.campo))];
    }, CPF.a);
    assert.match(r[0][0], /^Registrado no histórico/); assert.equal(r[0][1], 1); assert.match(r[1], /Já existe registro da proposta 10101/); assert.match(r[2], /atualizado \(1 alteração/); assert.deepEqual(r.slice(3), [1, [['Parcelas da renegociação']]]);
  }));

  // a pergunta segura esta página; a outra aba do ER, não: ela recebe da equipe e grava nesse tempo
  test('102: registro que chega com a pergunta aberta não é apagado', com(acordos(reg('a')), async p => {
    await p.na(c => {
      folego('10101', c); teste.novo = { ...acordos()[0], id: 'colega', cliente: { nome: 'Cliente Exemplo B', proposta: '20202', contato: '' } };
      window.confirm = m => { teste.perguntas.push(m); if (/Já existe registro/.test(m)) { const g = JSON.parse(JSON.stringify(teste.dados.mfAcordos)); g.itens.push(teste.novo); g.itens.find(x => x.id === 'a').obs = 'nota do colega'; teste.dados.mfAcordos = g; } return true; };
      q('#mf-at-registrar').click();
    }, CPF.a);
    await p.ate(() => /atualizado \(/.test(aviso()));
    assert.deepEqual(await p.na(() => [acordos().map(x => x.id).sort(), acordos().find(x => x.id === 'a').obs, teste.perguntas.filter(x => /Já existe registro/.test(x)).length]), [['a', 'colega'], 'nota do colega', 1]);
  }));
  test('102: anular: o registro que chegou enquanto a pessoa escrevia o motivo continua', com(acordos(reg('a')), async p => {
    await p.na(() => { historico(); }); await p.ate(() => q('#mf-hs-lista').children.length === 1);
    await p.na(() => {
      window.prompt = () => { const g = JSON.parse(JSON.stringify(teste.dados.mfAcordos)); g.itens.push({ ...g.itens[0], id: 'colega' }); teste.dados.mfAcordos = g; return 'digitado errado'; };
      q('#mf-hs-lista').children[0].click(); botao(q('#mf-hs-lista'), 'Anular').click();
    });
    await p.ate(() => acordos().some(x => x.status === 'anulado')); assert.deepEqual(await p.na(() => acordos().map(x => [x.id, x.status])), [['a', 'anulado'], ['colega', 'realizado']]);
  }));

  test('52: "acordo realizado no dia" usa o dia em que fechou, não o do pedido', com(acordos(reg('a', { criadoEm: agora - 9 * DIA, atualizadoEm: agora - 2 * DIA, rev: 3, revisoes: [rev('r1', agora - 4 * DIA, 'Solicitação pendente', 'Acordo realizado'), rev('r2', agora - 2 * DIA, 'x', 'y', 'Observações')] })), async p => {
    const br = n => { const d = new Date(agora - n * DIA); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); };
    await p.na(() => { historico(); }); await p.ate(() => !!botao(q('#mf-hs-folego'), 'Cliente cumpriu')); assert.match(await p.na(() => q('#mf-hs-folego').textContent), new RegExp('Acordo de ' + br(4)));
    await p.na(() => botao(q('#mf-hs-folego'), 'Cliente cumpriu').click()); await p.ate(() => teste.copiados.length > 0);
    assert.match(await p.na(() => teste.copiados[0]), new RegExp('realizado no dia ' + br(4)));
  }));

  test('53: a correção sendo digitada continua quando chega mudança da equipe, e a do colega não se perde', com(acordos(reg('a'), reg('b', { cliente: { nome: 'Cliente Exemplo B', proposta: '20202', contato: '' } })), async p => {
    await p.na(() => { historico(); }); await p.ate(() => q('#mf-hs-lista').children.length === 2);
    const abrir = () => p.na(() => { const it = () => [...q('#mf-hs-lista').children].find(x => /10101/.test(x.textContent)); if (!it().querySelector('.mf-hs-det')) it().click(); botao(it(), 'Corrigir').click(); const [, , obs] = q('#mf-hs-lista').querySelectorAll('textarea'); obs.focus(); escreve(obs, 'cliente avisou'); obs.setSelectionRange(3, 3); });
    await abrir(); await p.na(() => colega('a', { textos: { pedido: 'Pedido', acordo: 'Acordo do colega', parcela: '' } })); await p.dormir(2600);
    assert.deepEqual(await p.na(() => { const o = q('#mf-hs-lista').querySelectorAll('textarea')[2]; return [o.value, document.activeElement === o, o.selectionStart]; }), ['cliente avisou', true, 3]);
    const r = await p.na(() => { escreve([...q('#mf-hs-lista').querySelectorAll('input')].pop(), 'motivo'); botao(q('#mf-hs-lista'), 'Salvar correção').click(); const x = acordos().find(y => y.id === 'a'); return [x.obs, x.textos.acordo, teste.perguntas.length]; });
    assert.deepEqual(r, ['cliente avisou', 'Acordo do colega', 0]);
  }));
  test('53: os dois mudaram o mesmo campo: pergunta, e o não volta à correção', com(acordos(reg('a')), async p => {
    await p.na(() => { historico(); }); await p.ate(() => q('#mf-hs-lista').children.length === 1);
    const r = await p.na(() => { teste.aceita = false; q('#mf-hs-lista').children[0].click(); botao(q('#mf-hs-lista'), 'Corrigir').click(); const s = q('#mf-hs-lista select'); s.value = 'pendente'; colega('a', { status: 'finalizado' }); escreve([...q('#mf-hs-lista').querySelectorAll('input')].pop(), 'motivo'); botao(q('#mf-hs-lista'), 'Salvar correção').click(); return [teste.perguntas[0], acordos()[0].status]; });
    assert.match(r[0], /Pessoa Dois também mudou este registro enquanto você corrigia: Situação\./); assert.equal(r[1], 'finalizado');
  }));

  test('56: Fôlego fica 60 dias: avisa antes de sair do histórico e diz qual saiu; os outros acordos ficam 30', com(acordos(reg('a', { atualizadoEm: agora - 57.5 * DIA }), reg('d', { atualizadoEm: agora - 31 * DIA, status: 'finalizado', cliente: { nome: 'Cliente Exemplo B', proposta: '40404', contato: '' } }), reg('e', { atualizadoEm: agora - 31 * DIA, modalidade: 'entrada', cliente: { nome: 'Cliente Exemplo B', proposta: '50505', contato: '' } }), reg('b', { atualizadoEm: agora - 61 * DIA, cliente: { nome: 'Cliente Exemplo B', proposta: '20202', contato: '' } }), reg('c', { atualizadoEm: agora - 61 * DIA, status: 'finalizado', cliente: { nome: 'Cliente Exemplo B', proposta: '30303', contato: '' } })), async p => {
    await p.na(() => { historico(); }); await p.ate(() => /10101/.test(q('#mf-hs-folego').textContent));
    assert.match(await p.na(() => q('#mf-hs-folego').textContent), /10101[\s\S]*sai do histórico em 3 dias, mesmo em aberto/);
    const t = await p.na(() => q('#mf-hs-equipe').textContent); assert.match(t, /3 registro\(s\)[\s\S]*ainda em aberto: proposta\(s\) 20202\./); assert.doesNotMatch(t, /30303|50505/);
    // o concluído há 31 dias continua: é ele que impede um computador que ficou desligado de trazer o acordo de volta como "em aberto"
    assert.deepEqual(await p.na(() => acordos().map(x => x.cliente.proposta).sort()), ['10101', '40404']);
    assert.deepEqual(await p.na(() => { const ver = d => { q('#mf-hs-periodo').value = d; q('#mf-hs-periodo').dispatchEvent(new Event('change')); return q('#mf-hs-lista').textContent; }; return ['30', '60'].map(d => /40404/.test(ver(d))); }), [false, true]);
  }));

  test('57: só diz que foi para a equipe depois que o Pusher aceitou; falhou, diz que não foi', com({ ...equipe('Pessoa Um'), ...acordos(reg('a')) }, async p => {
    await conectar(p); await p.na(() => { teste.pusherStatus = 500; }); await p.dormir(300);
    assert.match(await p.na(c => { folego('20202', c); q('#mf-at-registrar').click(); return aviso(); }, CPF.b), /^Registrado no histórico\. Enviando para a equipe…$/);
    await p.ate(() => /^Registrado no histórico, mas NÃO foi para a equipe agora: falha ao enviar para o Pusher \(HTTP 500\)/.test(aviso()));
    await p.na(c => { teste.pusherStatus = 200; folego('30303', c); q('#mf-at-registrar').click(); }, CPF.b); await p.ate(() => aviso() === 'Registrado no histórico e enviado para a equipe.');
  }));

  test('58: os dois mexeram sem conexão: quem juntou devolve o registro, os dois ficam iguais e o vai e vem para', async () => {
    const concluiu = reg('a', { status: 'finalizado', rev: 2, atualizadoEm: agora - 2 * DIA, revisoes: [rev('r1', agora - 2 * DIA, 'Acordo realizado', 'Acordo finalizado')] });
    const corrigiu = reg('a', { obs: 'nota', rev: 3, atualizadoEm: agora - DIA, atualizadoPor: 'u2', revisoes: [rev('r2', agora - 3 * DIA, '', 'n', 'Observações'), rev('r3', agora - DIA, 'n', 'nota', 'Observações')] });
    const a = await pagina({ ...equipe('Pessoa Um'), ...acordos(concluiu) }), b = await pagina({ ...equipe('Pessoa Dois'), ...acordos(corrigiu) });
    try {
      await conectar(a); await conectar(b);
      const ver = p => p.na(() => { const x = acordos()[0]; return [x.status, x.obs, x.revisoes.map(r => r.id)]; }), certo = ['finalizado', 'nota', ['r2', 'r1', 'r3']];
      // a ordem que dava errado: o resumo do primeiro chega, o outro manda o registro dele, e depois disso ninguém compara mais as listas
      let resumos = 0; const passa = (e, de) => e !== 'mf-resumo' || (de === a && ++resumos <= 2);
      await girar([a, b], 18, async () => JSON.stringify([await ver(a), await ver(b)]) === JSON.stringify([certo, certo]), passa);
      assert.deepEqual(await ver(a), certo); assert.deepEqual(await ver(b), certo);
      const mandados = async () => [await a.na(() => envios().length), await b.na(() => envios().length)];
      await girar([a, b], 5); const n = await mandados(); await girar([a, b], 5); assert.deepEqual(await mandados(), n);
    } finally { await a.fechar(); await b.fechar(); }
  });

  test('57 e 58: acordo com 200 parcelas chega ao colega; "finalizado" não volta para "em aberto"', async () => {
    const longo = reg('longo', { modalidade: 'entrada', plano: Array.from({ length: 200 }, (_, i) => linha(i + 1, 200)), cliente: { nome: 'Cliente Exemplo B', proposta: '20202', contato: '' } });
    // sem conexão, um concluiu (1 mudança) e o outro corrigiu duas vezes
    const concluiu = reg('a', { status: 'finalizado', rev: 2, atualizadoEm: agora - 2 * DIA, atualizadoPor: 'u1', revisoes: [rev('r1', agora - 2 * DIA, 'Acordo realizado', 'Acordo finalizado')] });
    const corrigiu = reg('a', { obs: 'nota', rev: 3, atualizadoEm: agora - DIA, atualizadoPor: 'u2', revisoes: [rev('r2', agora - 3 * DIA, '', 'n', 'Observações'), rev('r3', agora - DIA, 'n', 'nota', 'Observações')] });
    const a = await pagina({ ...equipe('Pessoa Um'), ...acordos(concluiu, longo) }), b = await pagina({ ...equipe('Pessoa Dois'), ...acordos(corrigiu) });
    try {
      await conectar(a); await conectar(b);
      const ver = p => p.na(() => { const x = acordos().find(y => y.id === 'a'), l = acordos().find(y => y.id === 'longo'); return [x.status, x.obs, x.revisoes.map(r => r.id), l && l.plano.length, l && l.plano[199].acao]; });
      const certo = ['finalizado', 'nota', ['r2', 'r1', 'r3'], 200, 'Pagamento Parcela 200/200'];
      await girar([a, b], 40, async () => JSON.stringify([await ver(a), await ver(b)]) === JSON.stringify([certo, certo]));
      assert.deepEqual(await ver(a), certo); assert.deepEqual(await ver(b), certo);
      assert.ok((await a.na(() => envios().map(e => e.data.length))).every(n => n <= 9500));
    } finally { await a.fechar(); await b.fechar(); }
  });

  test('55: computador parado há mais de 30 dias não devolve lembrete já concluído, e o dele também sai', async () => {
    // na equipe, o lembrete foi concluído há 40 dias e já saiu pela retenção. No computador parado, continua pendente
    const a = await pagina({ ...equipe('Pessoa Um'), ...lembretes(lemb('velho', { status: 'concluido', rev: 4, atualizadoEm: agora - 40 * DIA }), lemb('ativo', { proposta: '30303', rev: 1 })) }), b = await pagina({ ...equipe('Pessoa Dois'), ...lembretes(lemb('velho')) });
    try {
      assert.deepEqual(await a.na(() => [lembs().map(x => x.id), teste.dados.equipeEncerrados]), [['ativo'], { velho: [4, agora - 40 * DIA] }]);
      await conectar(a); await conectar(b); await girar([a, b], 14);
      assert.deepEqual(await a.na(() => lembs().map(x => x.id)), ['ativo']); assert.deepEqual(await b.na(() => lembs().map(x => x.id)), ['ativo']);
      // alterado depois do encerramento, volta a valer
      await b.na(l => { teste.dados.mfLembretes.itens.push(l); teste.dados.mfLembretesExcluidos = {}; }, lemb('velho', { rev: 6, atualizadoEm: agora - DIA }));
      await b.na(() => q('#mf-eq-sync').click()); await girar([a, b], 14); assert.deepEqual((await a.na(() => lembs().map(x => x.id))).sort(), ['ativo', 'velho']);
    } finally { await a.fechar(); await b.fechar(); }
  });

  test('96: importar o backup da equipe avisa quais lembretes sairiam e só exclui com o sim', async () => {
    const exc = { x: { id: 'x', excluido: true, rev: 9, atualizadoEm: agora - DIA, atualizadoPor: 'u2', atualizadoPorNome: 'Pessoa Dois', compartilhado: true } };
    for (const [aceita, sobra, texto] of [[false, ['x'], /Nada foi excluído\. Os 1 lembrete\(s\) excluídos pela equipe continuam aqui/], [true, [], /1 lembrete\(s\) excluído\(s\)/]]) {
      const p = await pagina(lembretes(lemb('x', { atualizadoEm: agora - 2 * DIA })));
      try {
        await p.na((ok, d) => { teste.aceita = ok; const i = q('#mf-eq-arquivo'), dt = new DataTransfer(); dt.items.add(new File([JSON.stringify(d)], 'b.json')); i.files = dt.files; i.dispatchEvent(new Event('change')); }, aceita, { tipo: 'PaymobiFin-Assistente-equipe', versao: 1, lembretes: [], exclusoes: exc, acordos: [] });
        await p.ate(() => /^Importação/.test(aviso())); const r = await p.na(() => [teste.perguntas[0], lembs().map(x => x.id), aviso()]);
        assert.match(r[0], /1 lembrete\(s\) que ainda estão neste navegador[\s\S]*Proposta 10101 · Cliente Exemplo A/); assert.deepEqual(r[1], sobra); assert.match(r[2], texto);
      } finally { await p.fechar(); }
    }
  });

  test('114: aba sem a conexão diz que a conexão está em outra aba', com({ ...equipe('Pessoa Um'), equipeLider: { aba: 'outra', em: agora + 60000, estado: 'conectado' }, equipeOnline: { em: agora - 10 * 60000, nomes: ['Pessoa Um', 'Pessoa Dois'], dif: [] } }, async p => {
    assert.equal(await p.na(() => q('#mf-eq-status').textContent), 'Equipe: conectado, por outra aba · online: Pessoa Um, Pessoa Dois');
  }));
});
