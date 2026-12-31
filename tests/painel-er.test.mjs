// Painel do ER: janela, contas, lista de CCBs e prazo do que fica guardado. Só dados fictícios. Rodar com: node --test
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { abrirNavegador, navegador } from './pagina-simulada.mjs';

const DIA = 864e5, agora = Date.now();
const TOPO = '<div id="divNomeCliente"><p>CONTA</p><a><i class="fa fa-user"></i> MESA1</a></div><a id="sair" onclick="void 0">Sair</a>';

describe('Painel do ER', { skip: !navegador && 'sem Chrome nem Edge neste computador', concurrency: 5 }, () => {
  let nav;
  before(async () => { nav = await abrirNavegador(); });
  after(() => nav && nav.fechar());
  const com = (opcoes, fazer) => async () => {
    const p = await nav.pagina({ er: true, ...opcoes });
    try {
      await p.na(t => { document.body.insertAdjacentHTML('beforeend', t); teste.perguntas = []; window.confirm = m => { teste.perguntas.push(m); return true; }; window.q = s => document.querySelector(s); window.aviso = () => q('#mf-msg').textContent; }, TOPO);
      await fazer(p); assert.deepEqual(await p.na(() => teste.erros), []);
    } finally { await p.fechar(); }
  };

  test('95: outra aba minimiza e troca de página: esta continua como estava', com({}, async p => {
    const r = await p.na(async () => {
      q('[data-aba="his"]').click(); teste.dados.min = true; teste.dados.abaPainel = 'rel'; window.dispatchEvent(new Event('resize')); await new Promise(ok => setTimeout(ok, 700));
      const botoes = () => [...document.querySelectorAll('#mf-p .mf-abas button.ativa')].map(b => b.dataset.aba).filter(Boolean), antes = [q('.mf-corpo').style.display, botoes(), q('[data-ui-aba="mais"]').classList.contains('ativa')];
      q('#mf-min').click(); const um = q('.mf-corpo').style.display; q('#mf-min').click(); return [antes, um, q('.mf-corpo').style.display];
    });
    assert.deepEqual(r, [['block', ['his'], false], 'none', 'block']);   // um clique minimiza, mesmo com a outra já minimizada
  }));

  const contas = (...us) => us.map(u => ({ usuario: u, apelido: '' }));
  test('109: a lista de contas mudou em outra aba: "Excluir" e "Trocar" valem para a conta escolhida', com({ dados: { contas: contas('MESA1', 'CONTA2', 'CONTA3') } }, async p => {
    const r = await p.na(() => {
      q('#mf-conta-sel').value = 'CONTA3'; teste.dados.contas = teste.dados.contas.filter(c => c.usuario !== 'MESA1');   // excluída na outra aba: as posições mudaram
      [...document.querySelectorAll('#mf-contas .mf-conta')].find(x => /CONTA2/.test(x.textContent)).querySelector('.vermelho').click(); const ficou = teste.dados.contas.map(c => c.usuario);
      q('#mf-conta-sel').value = 'CONTA3'; q('#mf-conta-trocar').click(); return [ficou, (teste.dados.trocaConta || {}).usuario];
    });
    assert.deepEqual(r, [['CONTA3'], 'CONTA3']);
  }));
  test('109: a conta escolhida já foi excluída em outra aba: avisa e não troca', com({ dados: { contas: contas('MESA1', 'CONTA2') } }, async p => {
    assert.deepEqual(await p.na(() => { q('#mf-conta-sel').value = 'CONTA2'; teste.dados.contas = teste.dados.contas.slice(0, 1); q('#mf-conta-trocar').click(); return [/não está mais na lista/.test(aviso()), 'trocaConta' in teste.dados]; }), [true, false]);
  }));

  test('110: lote de CCBs interrompido: a lista fica só com as que faltam', com({ dados: { contas: contas('MESA1') } }, async p => {
    await p.na(() => {
      document.body.insertAdjacentHTML('beforeend', '<input id="txtPropostasPesquisa">');   // a tela da Fila aberta
      const nada = () => {}, jq = () => ({ on: nada, off: nada }); window.jQuery = jq; window.objFilaPropostas = { FilaPropostas: nada, MostraDetalheProposta: nada, DetalheProposta: nada };
      let n = 0; teste.cenario.rotas = { FilaPropostasLista: () => (++n === 1 ? { texto: '<div>Nenhuma proposta não foi localizada</div>' } : { status: 500, texto: 'erro' }) };
      q('#mf-ccb-lista').value = 'CLIENTE EXEMPLO A\nCLIENTE EXEMPLO B\nCLIENTE EXEMPLO C'; q('#mf-ccb-baixar').click();
    });
    await p.ate(() => /interrompido no item 2/.test(aviso())); assert.deepEqual(await p.na(() => [q('#mf-ccb-lista').value, /Deixei na lista só o que falta \(2\)/.test(aviso())]), ['CLIENTE EXEMPLO B\nCLIENTE EXEMPLO C', true]);
  }));

  /* ---- prazo do que fica guardado ---- */
  const velho = agora - 31 * DIA, novo = agora - 5 * DIA, timer = (id, status, em) => ({ id, titulo: 'Timer ' + id, duracaoMs: 60000, tipo: 'agora', status, criadoEm: em, atualizadoEm: em, historico: [] });
  test('103: coleta e timers encerrados com mais de 30 dias saem; o resto fica', com({ dados: {
    fila: ['1', '2', '3'], feitas: ['1', '2'], dados: { 1: { qtd: '1', cpf: '00000000000', em: velho }, 2: { qtd: '2', em: velho } }, meta: { 1: { id: '1', cli: 'CLIENTE EXEMPLO A', em: velho }, 2: { id: '2', em: novo }, 9: { id: '9', cli: 'SEM DATA' } }, extra: { 1: { tel: 'x', em: velho } },
    mfTimers: { versao: 1, itens: [timer('a', 'concluido', velho), timer('b', 'cancelado', novo), timer('c', 'pausado', velho), timer('d', 'expirado', velho)], invalidos: [] }, filaReqModelo: { url: 'x' } } }, async p => {
    assert.deepEqual(await p.na(() => [Object.keys(teste.dados.dados), Object.keys(teste.dados.meta), Object.keys(teste.dados.extra), teste.dados.feitas, teste.dados.fila, teste.dados.mfTimers.itens.map(x => x.id), 'filaReqModelo' in teste.dados]),
      [['2'], ['2', '9'], [], ['2'], ['1', '2', '3'], ['b', 'c'], false]);
  }));
  test('103 e 93: sem data, conta de quando foi visto; a cópia da troca de formato também sai', async () => {
    const dados = { dados: { 1: { qtd: '1' } }, mfLembretesBackup_v1: { itens: [] }, mfTimersBackup_v0: [] }, tem = p => p.na(() => [Object.keys(teste.dados.dados || {}).length, 'mfLembretesBackup_v1' in teste.dados, 'mfTimersBackup_v0' in teste.dados]);
    await com({ dados }, async p => { assert.deepEqual(await tem(p), [1, true, true]); assert.ok(await p.na(() => Date.now() - teste.dados.guardaVisto.coleta < 60000)); })();
    await com({ dados: { ...dados, guardaVisto: { coleta: velho, mfLembretesBackup_v1: velho, mfTimersBackup_v0: velho } } }, async p => { assert.deepEqual(await tem(p), [0, false, false]); })();
  });
  test('103: com outra aba coletando, nada da coleta sai', com({ dados: { rodando: true, batida: agora + 36e5, dados: { 1: { qtd: '1', em: velho } } } }, async p => {
    assert.deepEqual(await p.na(() => Object.keys(teste.dados.dados)), ['1']);
  }));
});
