// Leitura do CAC e contas de parcela, usadas pelo painel do ER e pelo painel no RD. Só dados fictícios. Rodar com: node --test
import test, { before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import { codigoPuro, funcoesDoScript } from './apoio.mjs';
import { abrirNavegador, navegador, cliente, contrato, CPF } from './pagina-simulada.mjs';

const F = funcoesDoScript('ngCentavos', 'ngReais', 'ngData', 'lbHoje', 'limpoTxt', 'cacNum', 'cacIsoDe', 'cacCpfFmt', 'cacCalcular');

test('dinheiro, datas, texto e CPF', () => {
  for (const [t, c] of [['1.284,50', 128450], ['R$ 100,00', 10000], ['100', 10000], ['1.000', 100000], ['99.9', 9990], ['0,00', 0], ['', null], [null, null], ['abc', null], ['-5', null]]) assert.equal(F.ngCentavos(t), c, String(t));
  assert.equal(F.cacNum('\u00a0 1.284,50 '), 128450);
  assert.equal(F.ngReais(123456789), 'R$ 1.234.567,89');
  assert.equal(F.ngData('2026-12-05'), '05/12/2026'); assert.equal(F.ngData('05/12/2026'), '');
  assert.equal(F.cacIsoDe('venc. 05/12/2026 10:00'), '2026-12-05'); assert.equal(F.cacIsoDe(''), '');
  assert.equal(F.limpoTxt(' a \u00a0\n b '), 'a b');
  assert.equal(F.cacCpfFmt('12345678909'), '123.456.789-09'); assert.equal(F.cacCpfFmt('123'), '');
  assert.match(F.lbHoje(), /^\d{4}-\d{2}-\d{2}$/);
});

const p = (num, venc, saldo, dias, extra = {}) => ({ num, venc, valor: 10000, saldo, dias, dataPg: '', valorPg: null, situacao: saldo ? 'Aberta' : 'Liquidada', ...extra });
const campos = (parcelas, det = {}, row = {}) => F.cacCalcular({ nome: 'Cliente Exemplo', cpf: '12345678909', ...row }, null, det, parcelas).campos;
test('resumo: sem atraso, com atraso, paga no meio e saldo parcial', () => {
  const emDia = campos([p(1, '2020-01-10', 0, 0), p(2, '2999-02-10', 10000, 0)]);
  assert.deepEqual([emDia.valorParcela, emDia.parcelasAtraso, emDia.diasAtraso, emDia.vencMaisAntigo, emDia.parcelaAtual, emDia.fpd, emDia.ultimaVencida], ['R$ 100,00', '0', '0', undefined, '2', 'NÃO', undefined]);
  const meio = campos([p(1, '2020-01-10', 10000, 60), p(2, '2020-02-10', 0, 0), p(3, '2020-03-10', 4000, 1), p(4, '2999-04-10', 10000, 0)]);
  assert.deepEqual(meio, { nome: 'Cliente Exemplo', cpf: '123.456.789-09', totalParcelas: '4', valorParcela: 'R$ 100,00', parcelasAtraso: '2', diasAtraso: '60', vencMaisAntigo: '10/01/2020',
    parcelaAtual: '1', vencParcelaAtual: '10/01/2020', periodoVenc: '10/01/2020 a 10/04/2999', ultimaVencida: '3', fpd: 'SIM' });
  // paga com atraso: tem dias, mas não tem saldo
  assert.equal(campos([p(1, '2020-01-10', 0, 45)]).parcelasAtraso, '0');
});
test('resumo: detalhe do contrato e tabela ausente', () => {
  const c = campos(null, { 'nome do cliente': 'Nome do Contrato', cpf: '123.456.789-09', 'data contrato': '10/08/2026 12:00', prazo: '12 meses' });
  assert.deepEqual(c, { nome: 'Nome do Contrato', cpf: '123.456.789-09', dataProposta: '10/08/2026', totalParcelas: '12' });
});

describe('na página', { skip: !navegador && 'sem Chrome nem Edge neste computador' }, () => {
  let nav;
  before(async () => { nav = await abrirNavegador(); });
  after(() => nav && nav.fechar());
  const naPagina = (pg, corpo) => pg.rodar(`(() => { ${codigoPuro}\n ${corpo} })()`);

  test('tabela de parcelas, rótulos e contratos do HTML', async () => {
    const pg = await nav.pagina();
    const tab = (cab, linha) => `<table><thead><tr>${cab.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody><tr>${linha.map(x => `<td>${x}</td>`).join('')}</tr><tr><td>Total</td></tr></tbody></table>`;
    const cab = ['Parcela', 'Vencimento', 'Valor', 'Saldo', 'Dias Atraso', 'Data Pagto', 'Vlr Pg', 'Situação'];
    const html = tab(['Outra'], ['x']) + tab(cab, ['03 / 12', '10/08/2026', '1.284,50', '244,25', '12', '15/08/2026', '1.040,25', ' Aberta&nbsp; ']);
    assert.deepEqual(await naPagina(pg, `return cacParcelas(cacDoc(${JSON.stringify(html)}))`), [{ num: 3, venc: '2026-08-10', valor: 128450, saldo: 24425, dias: 12, dataPg: '2026-08-15', valorPg: 104025, situacao: 'Aberta' }]);
    const trocada = tab([...cab].reverse(), ['Aberta', '', '', '0', '100,00', '100,00', '10/08/2026', '1']);
    assert.deepEqual(await naPagina(pg, `return cacParcelas(cacDoc(${JSON.stringify(trocada)}))`), [{ num: 1, venc: '2026-08-10', valor: 10000, saldo: 10000, dias: 0, dataPg: '', valorPg: null, situacao: 'Aberta' }]);
    assert.equal(await naPagina(pg, `return cacParcelas(cacDoc('<table><thead><tr><th>Parcela</th></tr></thead></table>'))`), null);
    assert.deepEqual(await naPagina(pg, `return cacDl(cacDoc('<dl><dt> CPF </dt><dd> 1&nbsp;2 </dd><dt>CPF</dt><dd>outro</dd><dt>Solto</dt></dl>'))`), { cpf: '1 2' });
    assert.deepEqual(await naPagina(pg, `return cacContratos(cacDoc('<a onclick="CentralDetalheCompra(\\'70001\\')"></a><a onclick="CentralDetalheCompra(70002)"></a><a onclick="CentralDetalheCompra(\\'70001\\')"></a>'))`), ['70001', '70002']);
    await pg.fechar();
  });

  test('painel do ER: a consulta CAC continua escolhendo o contrato mais atrasado', async () => {
    const pg = await nav.pagina({ er: true, clientes: [cliente('10101', { contas: [{ conta: '9001', contratos: [contrato('70001', { pagas: 3 }), contrato('70002', { pagas: 1, parciais: [4000], valor: 128450 })] }] })] });
    await pg.na(cpf => { document.querySelector('#mf-cac-termo').value = cpf; document.querySelector('#mf-cac-buscar').click(); }, CPF.a);
    await pg.ate(() => /"etapa":"resultado"/.test(sessionStorage.getItem('mfCacEstado') || ''));
    const r = await pg.na(() => JSON.parse(sessionStorage.getItem('mfCacEstado')).resultado);
    assert.deepEqual([r.contrato, r.outrosContratos, r.cliente, r.campos.valorParcela, r.campos.parcelasAtraso, r.campos.parcelaAtual, r.campos.ultimaVencida, r.parcelas.length],
      ['70002', ['70001'], { nome: 'Cliente Exemplo A', cpf: CPF.a }, 'R$ 1.284,50', '3', '2', '4', 12]);
    assert.deepEqual(await pg.na(() => teste.pedidos.map(x => x.metodo + ' ' + x.rota).filter(x => /Central|BuscaCartao|DetalheCompra/.test(x))),
      ['GET CentralPesquisaCliente', 'GET BuscaCartao', 'POST CentralInicio', 'GET CentralCompras', 'GET DetalheCompra', 'GET DetalheCompra']);
    await pg.fechar();
  });
});
