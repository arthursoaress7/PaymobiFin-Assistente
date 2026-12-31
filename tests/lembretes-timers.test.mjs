// Lembretes de pagamento e Timers do painel do ER. Só dados fictícios. Rodar com: node --test
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { abrirNavegador, navegador, CPF } from './pagina-simulada.mjs';

const dia = n => { const d = new Date(Date.now() + n * 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const lemb = (id, extra = {}) => ({ id, cliente: 'Cliente Exemplo A', proposta: '10101', telefone: '(11) 90000-0001', total: 30000, pagamentos: [], proxima: dia(5), obs: 'ligar à tarde', status: 'pendente', historico: [], criadoEm: 1e12, atualizadoEm: 1e12, rev: 3, compartilhado: false, ...extra });
const base = (...itens) => ({ mfLembretes: { versao: 2, itens, invalidos: [] } });
const equipe = { equipeAtiva: true, equipeNome: 'Pessoa Um', equipeSecret: 's'.repeat(20), equipeChave: 'c'.repeat(40) };   // valores inventados

describe('Lembretes e Timers', { skip: !navegador && 'sem Chrome nem Edge neste computador', concurrency: 4 }, () => {
  let nav;
  before(async () => { nav = await abrirNavegador(); });
  after(() => nav && nav.fechar());

  async function com(dados, fazer, { aceita = true, script } = {}) {
    const p = await nav.pagina({ er: true, dados, ...(script && { script }) });
    try {
      await p.na(ok => {
        teste.perguntas = []; teste.aceita = ok; window.confirm = m => { teste.perguntas.push(m); return teste.aceita; };
        window.q = s => document.querySelector(s); window.itens = () => teste.dados.mfLembretes.itens; window.lemb = id => itens().find(x => x.id === id);
        window.form = o => Object.entries(o).forEach(([k, v]) => { q('#mf-lb-' + k).value = v; }); window.salvar = () => q('#mf-lb-salvar').click();
        window.abre = (id, botao) => { q('.mf-lb-filtros button[data-filtro="todos"]').click(); const i = itens().filter(x => 1).sort((a, b) => (a.proxima || '9999').localeCompare(b.proxima || '9999')).findIndex(x => x.id === id); if (!q('#mf-lb-lista').children[i].querySelector('.mf-lb-acoes')) q('#mf-lb-lista').children[i].click(); [...q('#mf-lb-lista').children[i].querySelectorAll('button')].find(b => b.textContent === botao).click(); };
        window.cliente = c => sessionStorage.setItem('mfBuscaCliente', JSON.stringify({ cliente: { campos: c, origem: {}, avisos: [] } }));
        window.aviso = () => q('#mf-msg').textContent;
      }, aceita);
      await fazer(p);
      assert.deepEqual(await p.na(() => teste.erros), []);
    } finally { await p.fechar(); }
  }

  // ---- lembretes ----
  test('registrar pagamento no lembrete que já existe: soma o pagamento e não apaga nada', () => com(base(lemb('a')), async p => {
    const r = await p.na(async d => { form({ proposta: '10101', total: '500,00', pago: '50,00', 'data-pag': d[0], proxima: d[1] }); salvar(); await new Promise(ok => setTimeout(ok, 300)); return { p: teste.perguntas[0], n: itens().length, it: lemb('a') }; }, [dia(0), dia(9)]);
    assert.match(r.p, /10101 \(Cliente Exemplo A\), com saldo de R\$ 300,00[\s\S]*pagamento de R\$ 50,00/); assert.equal(r.n, 1);
    assert.deepEqual([r.it.cliente, r.it.telefone, r.it.obs, r.it.total, r.it.pagamentos.map(x => x.valor), r.it.proxima], ['Cliente Exemplo A', '(11) 90000-0001', 'ligar à tarde', 30000, [5000], dia(9)]);
  }));

  test('102: lembrete que chega com a pergunta aberta não é apagado', () => com(base(lemb('a')), async p => {
    await p.na(novo => {
      const conf = window.confirm; window.confirm = m => { const b = JSON.parse(JSON.stringify(teste.dados.mfLembretes)); b.itens.push(novo); teste.dados.mfLembretes = b; return conf(m); };   // a outra aba gravou
      form({ proposta: '10101', total: '500,00', pago: '50,00', 'data-pag': '2026-12-30', proxima: novo.proxima }); salvar();
    }, lemb('colega', { proposta: '20202', cliente: 'Cliente Exemplo B' }));
    await p.ate(() => /^Lembrete salvo/.test(aviso())); assert.deepEqual(await p.na(() => itens().map(x => x.id).sort()), ['a', 'colega']);
  }));

  test('"Usar em: Lembretes" com o lembrete de outro cliente aberto: começa um novo', () => com(base(lemb('a')), async p => {
    const r = await p.na((d, c) => { abre('a', 'Editar'); cliente({ nome: 'Cliente Exemplo B', proposta: '20202', cpf: c }); q('#mf-bs-usar-lem').click(); const tit = q('#mf-lb-form-tit').textContent, tel = q('#mf-lb-telefone').value; form({ total: '80,00', proxima: d }); salvar(); return [tit, tel, itens().map(x => [x.proposta, x.cliente, x.total])]; }, dia(3), CPF.b);
    assert.deepEqual(r, ['Novo lembrete', '', [['10101', 'Cliente Exemplo A', 30000], ['20202', 'Cliente Exemplo B', 8000]]]);
  }));

  // um colega muda o lembrete enquanto o formulário está aberto aqui
  const colega = (id, m) => { const b = teste.dados.mfLembretes; Object.assign(b.itens.find(x => x.id === id), m, { atualizadoPorNome: 'Pessoa Dois' }); };
  test('formulário aberto há tempo: salva só o que a pessoa mudou', () => com(base(lemb('a')), async p => {
    const r = await p.na((f, d) => { abre('a', 'Editar'); (0, eval)('(' + f + ')')('a', { telefone: '(11) 90000-0009', total: 40000 }); form({ proxima: d }); salvar(); return [teste.perguntas, lemb('a')]; }, String(colega), dia(8));
    assert.deepEqual(r[0], []); assert.deepEqual([r[1].telefone, r[1].total, r[1].proxima], ['(11) 90000-0009', 40000, dia(8)]);
  }));
  test('os dois mudaram o mesmo campo: pergunta, e o não não salva', () => com(base(lemb('a')), async p => {
    const r = await p.na((f, d) => { abre('a', 'Editar'); (0, eval)('(' + f + ')')('a', { proxima: d[0] }); form({ proxima: d[1] }); salvar(); return [teste.perguntas[0], lemb('a').proxima]; }, String(colega), [dia(7), dia(8)]);
    assert.match(r[0], /Pessoa Dois também mudou este lembrete[\s\S]*próximo acompanhamento/); assert.equal(r[1], dia(7));
  }, { aceita: false }));
  test('registrar pagamento não reabre o lembrete que um colega concluiu', () => com(base(lemb('a')), async p => {
    const r = await p.na((f, d) => { abre('a', 'Pagamento'); (0, eval)('(' + f + ')')('a', { status: 'concluido' }); form({ pago: '10,00', 'data-pag': d }); salvar(); return [lemb('a').status, lemb('a').pagamentos.length, aviso()]; }, String(colega), dia(0));
    assert.deepEqual(r.slice(0, 2), ['concluido', 1]); assert.match(r[2], /concluído por outra pessoa/);
  }));
  test('lembrete excluído com o formulário aberto: não volta sozinho', () => com(base(lemb('a')), async p => {
    assert.deepEqual(await p.na(d => { abre('a', 'Editar'); teste.dados.mfLembretes.itens = []; form({ proxima: d }); salvar(); return itens(); }, dia(8)), []);
  }, { aceita: false }));

  test('o primeiro "Novo lembrete" mostra a opção de compartilhar antes de ir para a equipe', () => com({ ...base(), ...equipe }, async p => {
    await p.na(() => { q('#mf-lb-form-grupo').open = false; }); await p.dormir(60); await p.na(() => { q('#mf-lb-form-grupo').open = true; });
    await p.ate(() => q('#mf-lb-compartilhar-rot').style.display === '');
    assert.equal(await p.na(d => { q('#mf-lb-compartilhar').checked = false; form({ proposta: '30303', total: '10,00', proxima: d }); salvar(); return itens()[0].compartilhado; }, dia(3)), false);
  }));

  const importar = (p, itens) => p.na(async l => { const dt = new DataTransfer(); dt.items.add(new File([JSON.stringify({ itens: l })], 'b.json')); q('#mf-lb-arquivo').files = dt.files; q('#mf-lb-arquivo').dispatchEvent(new Event('change')); await new Promise(ok => setTimeout(ok, 80)); for (let i = 0; i < 40 && !/^Importação/.test(aviso()); i++) await new Promise(ok => setTimeout(ok, 50)); }, itens);
  const pg = (id, valor) => ({ id, valor, data: '2026-12-01', registradoEm: 1e12 + valor });
  test('importar backup: os pagamentos dos dois lados ficam', () => com(base(lemb('a', { pagamentos: [pg('p1', 10000)] })), async p => {
    await importar(p, [lemb('a', { atualizadoEm: 2e12, pagamentos: [pg('p2', 2000)] })]);
    assert.deepEqual(await p.na(() => lemb('a').pagamentos.map(x => x.valor).sort((a, b) => a - b)), [2000, 10000]);
  }));
  for (const [aceita, n] of [[false, 0], [true, 1]]) test('importar backup com lembrete excluído depois: pergunta; ' + (aceita ? 'sim traz de volta' : 'não deixa excluído'), () =>
    com({ ...base(), mfLembretesExcluidos: { a: { id: 'a', excluido: true, rev: 5, atualizadoEm: Date.now() } } }, async p => {
      await importar(p, [lemb('a', { compartilhado: true })]);
      assert.deepEqual(await p.na(() => [itens().length, teste.perguntas.length, itens()[0] ? itens()[0].rev : 0]), [n, 1, aceita ? 6 : 0]);
    }, { aceita }));

  test('aviso de lembrete: a data do "Adiar" continua na tela quando a lista se atualiza', () => com(base(lemb('a', { proxima: dia(0) })), async p => {
    const r = await p.na(d => {
      const bt = t => [...document.querySelectorAll('#mf-lb-popup button')].find(b => b.textContent === t); bt('Adiar').click(); q('#mf-lb-popup input[type=date]').value = d;
      q('.mf-lb-filtros button[data-filtro="todos"]').click(); abre('a', 'Editar'); form({ obs: 'mudou' }); salvar();   // salvar redesenha tudo
      const tem = !!q('#mf-lb-popup input[type=date]'); if (tem) bt('OK').click(); return [tem, lemb('a').proxima, !!q('#mf-lb-popup')];
    }, dia(4)); assert.deepEqual(r, [true, dia(4), false]);
  }));

  test('o filtro dos Timers não mexe no dos Lembretes', () => com(base(lemb('a')), async p => {
    const r = await p.na(() => { q('.mf-lb-filtros button[data-filtro="pendentes"]').click(); const n = q('#mf-lb-lista').children.length; q('.mf-tm-filtros button[data-filtro="ativos"]').click(); q('#mf-lb-busca').dispatchEvent(new Event('input')); return [n, q('#mf-lb-lista').innerText.includes('Proposta 10101') || q('#mf-lb-lista').textContent.includes('Proposta 10101')]; });
    assert.deepEqual(r, [1, true]);
  }));

  // ---- timers ----
  const tm = (id, extra) => ({ id, titulo: 'Timer ' + id, descricao: '', duracaoMs: 60000, tipo: 'agora', status: 'rodando', criadoEm: 1e12, historico: [], ...extra });
  const timers = (...itens) => ({ mfTimers: { versao: 1, itens, invalidos: [] } });
  const entrar = () => { const d = document.createElement('div'); d.id = 'divNomeCliente'; d.innerHTML = '<a><i class="fa-user"></i>FUNCIONARIO</a>'; document.body.appendChild(d); };
  const audio = estado => { teste.bips = 0; window.AudioContext = class { constructor() { this.state = estado; this.currentTime = 0; } resume() {} createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; } createOscillator() { teste.bips++; return { frequency: {}, connect() {}, start() {}, stop() {} }; } }; };

  test('timer perdido: o aviso espera o login e só some quando alguém fecha', () => com(timers(tm('t', { ativadoEm: 1e12, fimEm: Date.now() - 36e5 })), async p => {
    await p.ate(() => teste.dados.mfTimers.itens[0].status === 'disparado'); await p.dormir(700);
    assert.deepEqual(await p.na(() => [q('#mf-tm-resumo').style.display, !!teste.dados.mfTimers.itens[0].resumoVisto]), ['none', false]);
    await p.na(entrar); await p.ate(() => /1 timer\(s\) terminaram/.test(q('#mf-tm-resumo').textContent)); await p.dormir(700);
    assert.deepEqual(await p.na(() => { const t = q('#mf-tm-resumo').textContent.split('terminaram enquanto').length - 1, v = !!teste.dados.mfTimers.itens[0].resumoVisto; q('#mf-tm-resumo').click(); return [t, v, teste.dados.mfTimers.itens[0].resumoVisto]; }), [1, false, true]);
  }));

  const fim = () => ({ status: 'disparado', ativadoEm: 1e12, fimEm: Date.now() - 1000, disparadoEm: Date.now(), silenciado: false, perdido: false });
  test('alarme sem dona: a aba que pode tocar assume e toca', () => com({}, async p => {
    await p.na(audio, 'running'); await p.na(() => { q('#mf-tm-testar').click(); teste.bips = 0; }); await p.na(t => { teste.dados.mfTimers = t; }, timers(tm('t', { ...fim(), alarmeAba: '' })).mfTimers);
    await p.ate(() => teste.bips > 0 && teste.dados.mfTimers.itens[0].alarmeAba);
  }));
  test('aba dona do alarme sem som liberado: passa adiante', () => com(timers(tm('t', { ativadoEm: 1e12, fimEm: Date.now() + 1500 })), async p => {
    await p.na(audio, 'suspended'); await p.ate(() => teste.dados.mfTimers.itens[0].alarmeAba); await p.ate(() => teste.dados.mfTimers.itens[0].alarmeAba === '');
  }));

  test('página aberta de um dia para o outro: o expediente só começa quando alguém usa a página', async () => {
    const rapido = fs.readFileSync(new URL('../paymobifin-assistente.user.js', import.meta.url), 'utf8').replace('++tmVoltas % 120 === 0', '++tmVoltas % 2 === 0');
    await com({}, async p => {
      await p.na(entrar); await p.ate(() => teste.dados.tmExpediente); const hoje = await p.na(() => teste.dados.tmExpediente.dia);
      await p.na(() => { const D = Date, um = 864e5; window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + um); } static now() { return D.now() + um; } }; });
      await p.dormir(2600); assert.equal(await p.na(() => teste.dados.tmExpediente.dia), hoje);
      await p.tecla('Shift'); await p.ate(h => teste.dados.tmExpediente.dia > h, hoje);
    }, { script: rapido });
  });
});
