// Regras da Renegociação do painel no RD: simulador, datas, bloqueios e textos. Rodar com: node --test
// Lê as regras do script (rnAcordo), entre os marcadores rn:puro. Só dados fictícios.
import test from 'node:test';
import assert from 'node:assert/strict';
import { funcoesDoScript } from './apoio.mjs';

const R = funcoesDoScript('rnAcordo').rnAcordo;

const contrato = { tipo: 'inteiro', prestacaoAtual: 28105, totalParcelas: 12, parcelasPagas: 0, quantidade: 24 };
const de10 = { ...contrato, totalParcelas: 10, quantidade: 12 };

test('contrato de 10: saldo é a prestação vezes as não pagas', () => {
  for (const [pagas, saldo, prestacao] of [[3, 196735, 20001], [5, 140525, 14287]]) {
    const r = R.simularContrato({ ...de10, parcelasPagas: pagas });
    assert.deepEqual([r.saldo, r.prestacao, r.naoPagas], [saldo, prestacao, 10 - pagas]);
  }
});

test('"a partir da" faz a mesma conta do contrato inteiro', () => {
  assert.deepEqual(R.simularContrato({ ...de10, parcelasPagas: 3, tipo: 'apartir' }), R.simularContrato({ ...de10, parcelasPagas: 3 }));
});

test('exemplos conferidos antes continuam iguais', () => {
  for (const [prestacaoAtual, totalParcelas, parcelasPagas, quantidade, saldo, prestacao] of [[28105, 12, 0, 24, 337260, 20346], [20000, 12, 3, 12, 180000, 18300], [25000, 18, 5, 18, 325000, 24032], [19990, 24, 7, 36, 339830, 16033]]) {
    const r = R.simularContrato({ ...contrato, prestacaoAtual, totalParcelas, parcelasPagas, quantidade });
    assert.deepEqual([r.saldo, r.prestacao, r.taxa], [saldo, prestacao, 0.032]);
  }
});

test('entrada substitui a 1ª parcela e não abate o saldo; vazia, vale uma parcela', () => {
  const r = R.simularContrato({ ...contrato, entrada: 50000 });
  assert.deepEqual([r.prestacao, r.total, r.entradaMenor], [20346, 517958, false]);
  const s = R.simularContrato(contrato);
  assert.deepEqual([s.entrada, s.semEntrada, s.total], [20346, true, 24 * 20346]);
  assert.equal(R.simularContrato({ ...contrato, entrada: 10000 }).entradaMenor, true);
});

test('sem cálculo: somente atraso e tipo não escolhido', () => {
  assert.deepEqual(R.simularContrato({ ...contrato, tipo: 'especificas' }), { motivo: 'atraso' });
  assert.deepEqual(R.simularContrato({ ...contrato, tipo: 'especificas', parciais: ['paga'] }), { motivo: 'atraso' });
  assert.deepEqual(R.simularContrato({ ...contrato, tipo: '' }), { motivo: 'tipo' });
});

test('pagamento parcial: descartar, considerar paga ou esperar a escolha', () => {
  for (const tipo of ['inteiro', 'apartir']) {
    const com = (...parciais) => { const r = R.simularContrato({ ...de10, tipo, parcelasPagas: 3, parciais }); return [r.naoPagas, r.saldo, r.prestacao, r.pagas]; };
    assert.deepEqual(com('descartar'), [7, 196735, 20001, 3]);
    assert.deepEqual(com('paga'), [6, 168630, 17144, 4]);
    assert.deepEqual(com('descartar', 'paga'), [6, 168630, 17144, 4]);
    for (const falta of [[undefined], ['paga', undefined]]) assert.deepEqual(R.simularContrato({ ...de10, tipo, parcelasPagas: 3, parciais: falta }), { escolher: true });
  }
  assert.deepEqual(R.simularContrato({ ...de10, parcelasPagas: 9, parciais: ['paga'] }).faltam, ['Sem parcelas a renegociar: todas contam como pagas']);
});

test('parcelas não pagas com valores diferentes: o saldo é a soma delas', () => {
  const base = { ...de10, parcelasPagas: 3, prestacaoAtual: 10000 }, com = (valores, extra) => R.simularContrato({ ...base, valores, ...extra }), iguais = Array(7).fill(28105);
  // a 1ª, já paga, tinha outro valor: vale o das que faltam
  assert.deepEqual([com(iguais).saldo, com(iguais).prestacao, 'maior' in com(iguais)], [196735, 20001, false]);
  const r = com([50000, ...iguais.slice(1)]);
  assert.deepEqual([r.saldo, r.menor, r.maior, r.prestacao], [218630, 28105, 50000, R.calcularPrestacao(218630, 12)]);
  assert.deepEqual(com([50000, ...iguais.slice(1)], { prestacaoAtual: null }), r);   // não precisa da prestação única
  // considerada paga: quem chama tira o valor dela
  assert.equal(com([50000, ...iguais.slice(2)], { parciais: ['paga'] }).saldo, 50000 + 5 * 28105);
  // sem a lista, ou com quantidade que não bate: a prestação atual vale para todas; sem ela, pede
  for (const valores of [null, iguais.slice(1)]) assert.equal(com(valores).saldo, 70000);
  assert.deepEqual(com(iguais.slice(1), { prestacaoAtual: null }), { faltam: ['Prestação atual'] });
});

test('de 2 a 240 parcelas', () => {
  for (const quantidade of [0, 1, 241, 1.5]) assert.equal(R.simularContrato({ ...contrato, quantidade }).faltam.length, 1);
  for (const quantidade of [2, 240]) assert.ok(R.simularContrato({ ...contrato, quantidade }).prestacao);
});

test('dados inválidos do contrato não geram resultado', () => {
  for (const ruim of [{ prestacaoAtual: null }, { prestacaoAtual: 0 }, { parcelasPagas: 12 }, { parcelasPagas: -1 }, { totalParcelas: null }, { entrada: 0 }]) {
    const r = R.simularContrato({ ...contrato, ...ruim });
    assert.equal(r.faltam.length, 1, JSON.stringify(ruim));
    assert.equal(r.prestacao, undefined);
  }
});

test('sugere a menor quantidade que cabe no valor pedido, com uma a menos e uma a mais', () => {
  const pede = (valorPedido, quantidade = null) => R.simularContrato({ ...contrato, quantidade, valorPedido }).sugestao;
  assert.deepEqual(pede(20000), { quantidade: 25, prestacao: 19802, menos: { quantidade: 24, prestacao: 20346 }, mais: { quantidade: 26, prestacao: 19303 } });
  assert.deepEqual(pede(25000), { quantidade: 18, prestacao: 24938, menos: { quantidade: 17, prestacao: 26030 }, mais: { quantidade: 19, prestacao: 23964 } });
  assert.deepEqual(pede(25000, 30), pede(25000)); // continua visível depois de escolher
  assert.deepEqual(pede(10792), { semPrazo: true, cobreJuros: false });
  assert.deepEqual(pede(10793), { semPrazo: true, cobreJuros: true }); // passaria de 240
  assert.equal(pede(10800).quantidade, 229);
  assert.deepEqual([pede(900000).quantidade, pede(900000).menos], [2, null]);
  assert.equal(R.simularContrato({ ...contrato, quantidade: null }).faltam.length, 1);
});

test('conferência com o Excel: só passa com valor igual, aos centavos', () => {
  for (const t of ['203,46', 'R$ 203,46', '203.46']) assert.equal(R.conferirExcel(20346, t).situacao, 'igual', t);
  assert.deepEqual(R.conferirExcel(20346, '203,45'), { situacao: 'diferente', diferenca: -1 });
  assert.equal(R.conferirExcel(20346, '').situacao, 'vazio');
  assert.equal(R.conferirExcel(20346, 'abc').situacao, 'invalido');
});

const tres = (acordo, escolhida, limite) => {
  const d = R.datasAcordo({ acordo, escolhida, limite });
  return R.vencimentos(d.entrada, d.segunda, R.diaVencimento(d.segunda, escolhida), 3);
};
for (const [acordo, escolhida, limite, ...esperado] of [
  ['2027-01-01', '2027-01-15', 20, '2027-01-15', '2027-02-15', '2027-03-15'],
  ['2027-01-01', '2027-01-20', 20, '2027-01-20', '2027-02-20', '2027-03-20'],
  ['2027-01-01', '2027-01-21', 20, '2027-01-01', '2027-01-21', '2027-02-21'],
  ['2027-01-25', '2027-02-14', 20, '2027-01-25', '2027-02-14', '2027-03-14'],
  ['2027-01-20', '2027-01-31', 20, '2027-01-31', '2027-02-28', '2027-03-31'],
  ['2027-01-15', '2027-02-03', 20, '2027-02-03', '2027-03-03', '2027-04-03'],
  ['2027-01-01', '2027-01-21', 25, '2027-01-21', '2027-02-21', '2027-03-21']
]) test(`datas: acordo ${acordo}, escolhida ${escolhida}, limite ${limite}`, () => {
  assert.deepEqual(tres(acordo, escolhida, limite), esperado);
  assert.deepEqual(R.problemasDatas(esperado, acordo), []);
});

test('datas que só avisam', () => {
  assert.deepEqual(R.problemasDatas(tres('2027-01-01', '2027-03-15'), '2027-01-01'), ['2ª parcela: há mês sem parcela antes dela']);
  assert.ok(R.datasAcordo({ acordo: '2027-01-02', escolhida: '2027-01-01' }).erro);
  const p = (...d) => R.problemasDatas(d, '2027-01-01');
  assert.deepEqual(p('2027-01-05', '2027-01-20'), ['2ª parcela: mês repetido']);
  assert.deepEqual(p('2027-01-01', '2027-01-20'), []); // exceção: entrada no dia do acordo
  assert.deepEqual(p('2027-01-01', '2027-01-20', '2027-01-30'), ['3ª parcela: mês repetido']);
  assert.deepEqual(p('2027-01-05', '2027-02-05', '2027-04-05'), ['3ª parcela: há mês sem parcela antes dela']);
  assert.deepEqual(p('2026-12-31', '2027-01-31'), ['Entrada: antes da data do acordo']);
  assert.deepEqual(p('2027-01-05', ''), []);
  assert.deepEqual(R.datasVazias(['2027-01-05', '']), ['2ª parcela: falta a data']); // obrigatória
});

test('dia 31 volta depois do mês curto, inclusive em ano bissexto', () => {
  assert.deepEqual(R.vencimentos('2027-12-31', '2028-01-31', 31, 5), ['2027-12-31', '2028-01-31', '2028-02-29', '2028-03-31', '2028-04-30']);
  assert.equal(R.diaVencimento('2027-02-28', '2027-01-31'), 31);
  assert.equal(R.diaVencimento('2027-02-10', '2027-01-31'), 10); // trocada à mão
});

test('FPD', () => {
  const p = (...x) => x.map(([venc, pago], i) => ({ num: i + 1, venc, pago })), hoje = '2026-12-26';
  assert.equal(R.calcularFpd(p(['2026-12-25', 0], ['2027-01-25', 0]), hoje), 'SIM');
  assert.equal(R.calcularFpd(p(['2026-12-25', 1], ['2027-01-25', 0]), hoje), 'NÃO');
  assert.equal(R.calcularFpd(p(['2026-12-25', 0], ['2027-01-25', 100]), hoje), 'NÃO');
  assert.equal(R.calcularFpd(p(['2026-12-26', 0]), hoje), 'NÃO');
  assert.equal(R.calcularFpd([], hoje), '');
  assert.equal(R.calcularFpd(null, hoje), '');
  // o ER não trouxe a 1ª parcela, ou o vencimento dela: não dá para dizer SIM. Com qualquer pagamento, é NÃO
  const semPrimeira = p(['2026-10-25', 0], ['2026-11-25', 0]).slice(1);
  assert.equal(R.calcularFpd(semPrimeira, hoje), '');
  assert.equal(R.calcularFpd([...semPrimeira, { num: 3, venc: '2026-12-25', pago: 1 }], hoje), 'NÃO');
  for (const venc of ['', undefined]) assert.equal(R.calcularFpd(p([venc, 0], ['2026-11-25', 0]), hoje), '');
});

test('tratamento: começa sem escolha e trava só a confirmação', () => {
  assert.equal(R.CAMPOS.tratamento[2][0][0], '');
  const a = novo({ ...lib, tratamento: '' });
  assert.deepEqual(['grupo', 'confirmacao', 'pagamento'].map(e => R.mensagem(a, e).faltam), [[], ['Tratamento'], []]);
  a.v.tratamento = 'Senhora'; assert.match(R.mensagem(a, 'confirmacao').texto, /^Senhora Cliente, conforme/);
});

test('texto da planilha apagado vai em branco; sem mexer, vai o automático', () => {
  const a = novo(lib), coluna = () => R.linhasPlanilha(a, 'neg', [])[0].slice(15, 18);
  assert.match(coluna()[2], /^Prosseguimos com 24 parcelas/);
  a.tx = { acordo: '' }; assert.deepEqual([coluna()[0], coluna()[2]], ['A partir da 3°', '']);
  a.tx = { acordo: 'Texto da pessoa' }; assert.equal(coluna()[2], 'Texto da pessoa');
});

const novo = (v, extra) => ({ mod: 'entrada', res: 'solicitou', tx: {}, plano: [], total: 12, limite: 20, pagamento: { chave_pix: 'chave-pix-ficticia' }, ...extra,
  v: { proposta: '000105', nome: 'Cliente Exemplo', cpf: '444.444.444-44', abrangencia_tipo: 'apartir', parcela_inicial: '3', data_acordo: '2027-01-01', data_escolhida: '2027-01-15', data_entrada: '2027-01-15', proximo_vencimento: '2027-02-15', valor_parcela_acordo: '200,00', tratamento: 'Senhor', prazo_dias_uteis: '5', ...v } });
const lib = { aceita_valor_entrada: '500,00', aceita_data_entrada: '2027-01-15', aceita_quantidade_parcelas: '24', aceita_valor_parcela: '203,46', aceita_proximo_vencimento: '2027-02-15' };

test('frase do pedido sem quantidade', () => {
  assert.equal(R.frases(novo({ valor_entrada: '500,00' })).pedido, 'Cliente solicitou parcelas de R$ 200,00, sendo a 1ª (entrada) de R$ 500,00 em 15/01/2027 e as demais a partir de 15/02/2027');
  assert.equal(R.frases(novo({})).pedido, 'Cliente solicitou parcelas de R$ 200,00, sendo a 1ª (entrada) em 15/01/2027 e as demais a partir de 15/02/2027');
});

test('Liberado vazio: pedido sai sem condições aceitas e nada herda o valor pedido', () => {
  const a = novo({ quantidade_parcelas: '24', valor_entrada: '500,00' }), m = R.mensagem(a, 'grupo');
  assert.deepEqual([m.faltam, m.avisos], [[], []]);
  assert.match(m.texto, /Condições solicitadas/);
  assert.doesNotMatch(m.texto, /Condições aceitas/);
  assert.equal(R.linhasPlanilha(a, 'neg', [])[0][17], '');
  for (const e of ['confirmacao', 'pagamento']) assert.ok(R.mensagem(a, e).faltam.includes('Completar o Liberado'));
  assert.equal(R.montarParcelas(a).linhas.length, 0);
});

test('Liberado completo: segue sem depender do Excel', () => {
  const a = novo(lib);
  for (const e of ['grupo', 'confirmacao', 'pagamento']) assert.deepEqual(R.mensagem(a, e).faltam, [], e);
  assert.equal(R.montarParcelas(a).linhas.length, 24);
});

test('acordo realizado só com a entrada paga', () => {
  const a = novo(lib, { res: 'fechou' });
  assert.deepEqual(R.mensagem(a, 'grupo').faltam, ['Entrada paga, com data e valor (etapa Parcelas)']);
  Object.assign(a.v, { paga_data: '2027-01-15', paga_valor: '500,00' });
  assert.match(R.mensagem(a, 'grupo').texto, /R\$ 500,00 \+ 23x R\$ 203,46\nVencimento: Todo dia 15/);
});

test('Valor Pago é o realmente pago, sem recalcular', () => {
  const a = novo({ ...lib, aceita_valor_entrada: '' }, { res: 'fechou' });
  assert.equal(R.montarParcelas(a).linhas[0].pago, '');
  Object.assign(a.v, { paga_data: '2027-01-15', paga_valor: '200,00' });
  const l = R.montarParcelas(a).linhas;
  assert.deepEqual([l[0].valor, l[0].pago, l[1].valor, l[1].pago], [20346, 'R$ 200,00', 20346, 'N/A']);
  assert.equal(R.linhasPlanilha(a, 'ren', l)[0][14], 'R$ 200,00');
});

test('validade: 5 dias úteis, com o envio como 1º dia', () => {
  for (const [envio, ate] of [['2027-01-04', '2027-01-08'], ['2027-01-08', '2027-01-14'], ['2027-01-09', '2027-01-15'], ['2027-01-10', '2027-01-15']]) assert.equal(R.validoAte(envio, '5'), ate, envio);
  for (const dias of ['', '0', 'x']) assert.equal(R.validoAte('2027-01-04', dias), '');
  const a = novo({ ...lib, pix_enviado: '2027-01-04' });
  assert.deepEqual([R.venceu(a, '2027-01-08'), R.venceu(a, '2027-01-09')], [false, true]);
  a.v.paga_data = '2027-01-08'; assert.equal(R.venceu(a, '2027-02-01'), false);
  a.v.paga_data = '2027-01-09'; assert.equal(R.venceu(a, '2027-01-09'), true);
  a.v.pix_enviado = ''; assert.equal(R.venceu(a, '2027-02-01'), false);
  assert.equal(R.venceu({ ...a, mod: 'folego', v: { ...a.v, pix_enviado: '2027-01-04' } }, '2027-02-01'), false);
});

const semEntrada = { ...lib, aceita_valor_entrada: '', aceita_data_entrada: '2027-01-01', aceita_proximo_vencimento: '2027-01-21', data_escolhida: '2027-01-21' };
test('confirmação e pagamento com as linhas novas', () => {
  const a = novo(semEntrada);
  assert.match(R.mensagem(a, 'confirmacao').texto, /\n\n\* 1ª parcela \(entrada\): R\$ 203,46, em 01\/01\/2027\.\n\* Demais parcelas: 23 de R\$ 203,46\.\n\* Próximo vencimento: 21\/01\/2027\.\n\n/);
  const t = R.mensagem(a, 'pagamento').texto;
  assert.match(t, /\n\nQuantidade de parcelas: 24, incluindo a entrada\nValor da entrada: R\$ 203,46\nValor das demais parcelas: R\$ 203,46\nData do primeiro vencimento após a entrada: 21\/01\/2027\n\n/);
  assert.match(t, /Este acordo é válido por 5 dias úteis\. Caso o pagamento seja realizado dentro desse prazo, o seu próximo vencimento será no dia 21\/01\/2027\. Se o pagamento não for/);
});

test('nenhuma mensagem cita o limite interno', () => {
  for (const t of Object.values(R.MODELOS)) assert.doesNotMatch(t, /limite/i);
  for (const limite of [20, 37]) for (const res of ['solicitou', 'fechou']) for (const e of ['grupo', 'confirmacao', 'pagamento']) {
    const m = R.mensagem(novo({ ...semEntrada, paga_data: '2027-01-01', paga_valor: '203,46' }, { limite, res }), e);
    assert.ok(m.texto.length > 50);
    assert.doesNotMatch(m.texto, new RegExp('limite|\\b' + limite + ' dias|\\b' + limite + 'º', 'i'));
  }
});

test('24 linhas, com a entrada na 1ª', () => {
  const l = R.montarParcelas(novo(lib)).linhas;
  assert.equal(l.length, 24);
  assert.equal(l.reduce((t, x) => t + x.valor, 0), 517958);
  assert.deepEqual([l[0].situacao, l[1].situacao, l[23].venc], ['Efetivado (Entrada)', 'Em Aberto', '2028-12-15']);
});

test('dia 31 nas parcelas e na mensagem', () => {
  const a = novo({ ...lib, data_acordo: '2027-01-20', data_escolhida: '2027-01-31', aceita_data_entrada: '2027-01-31', aceita_proximo_vencimento: '2027-02-28', paga_data: '2027-01-31', paga_valor: '500' }, { res: 'fechou' });
  assert.deepEqual(R.montarParcelas(a).linhas.slice(0, 4).map(x => x.venc), ['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']);
  assert.match(R.mensagem(a, 'grupo').texto, /Todo dia 31/);
});

test('uma parcela só não é renegociação: bloqueia no pedido e no Liberado, em qualquer tipo', () => {
  for (const abrangencia_tipo of ['inteiro', 'especificas']) {
    const a = novo({ ...lib, abrangencia_tipo, parcelas_especificas: '1', aceita_quantidade_parcelas: '1' });
    assert.deepEqual(R.faltaLiberado(a), ['Quantidade de parcelas (2 a 240)']);
    assert.equal(R.montarParcelas(a).linhas.length, 0);
    for (const e of ['confirmacao', 'pagamento']) assert.equal(R.mensagem(a, e).texto, '');
  }
  assert.deepEqual(R.faltando(novo({ quantidade_parcelas: '1' })), ['Quantidade de parcelas (2 ou mais, ou vazio)']);
  assert.deepEqual(R.faltaLiberado(novo({ ...lib, aceita_quantidade_parcelas: '2' })), []);
});

test('obrigatórios do pedido', () => {
  assert.deepEqual(R.faltando(novo({})), []);
  for (const k of ['nome', 'cpf', 'data_acordo', 'data_escolhida', 'valor_parcela_acordo']) assert.equal(R.faltando(novo({ [k]: '' })).length, 1, k);
  assert.deepEqual(R.faltando(novo({ parcela_inicial: '13' })), ['A partir da parcela: o contrato vai de 1 a 12']);
  const mes = novo({ data_escolhida: '2027-03-15' });
  assert.deepEqual([R.faltando(mes), R.avisosPedido(mes)], [[], ['2ª parcela: há mês sem parcela antes dela']]);
  assert.deepEqual(R.avisosPedido(novo({ data_escolhida: '2026-12-31' })), ['A data escolhida é anterior à data do acordo: escolha outra']);
});
