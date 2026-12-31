// Parcela Já: conversa certa, Fôlego, textos escritos à mão e leitura da conversa pela IA. Rodar com: node --test
// Primeiro as regras; depois, a página simulada. Só dados fictícios.
import test, { before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import { funcoesDoScript } from './apoio.mjs';
import { abrirNavegador, navegador, conversa, cliente, contrato, CPF } from './pagina-simulada.mjs';

const R = funcoesDoScript('rnAcordo', 'rnIa', 'rnConversaNova', 'rnConversaPasso', 'rnConversaClique');
const igual = assert.deepEqual;

/* ---- Fôlego ---- */
const folego = (v, res = 'solicitou') => ({ mod: 'folego', res, tx: {}, plano: [], total: 10, pagamento: { chave_pix: 'chave-ficticia' },
  v: { nome: 'Cliente Exemplo A', cpf: CPF.a, proposta: '10101', tratamento: 'Senhor', parcela_negociada: '4', prazo_dias_uteis: '5', valor_total_juros: '300,00', valor_pago_parcial: '100,00', data_pagamento: '2026-12-30', valor_restante: '200,00', data_restante: '2027-01-10', ...v } });

test('26: Fôlego com o pago maior que o total não gera mensagem nem parcelas', () => {
  const ruim = folego({ valor_pago_parcial: '1.000,00' }), erro = /é maior que o total com juros/;
  for (const etapa of ['grupo', 'confirmacao', 'pagamento']) { const m = R.rnAcordo.mensagem(ruim, etapa); assert.match(m.faltam.join(' | '), erro, etapa); igual(m.texto, '', etapa); }
  assert.match(R.rnAcordo.montarParcelas(ruim).faltam.join(' | '), erro);
  for (const etapa of ['grupo', 'confirmacao', 'pagamento']) assert.notEqual(R.rnAcordo.mensagem(folego(), etapa).texto, '', etapa);
});

test('27: regra da equipe: no Fôlego, a 1ª linha é sempre a entrada paga, pedido ou fechado, como no painel do ER', () => {
  const linhas = res => R.rnAcordo.montarParcelas(folego({}, res)).linhas.map(l => [l.situacao, l.pago]);
  for (const res of ['solicitou', 'fechou']) igual(linhas(res), [['Efetivado (Entrada)', 'R$ 100,00'], ['Em Aberto', 'N/A']]);
});

test('104: Fôlego: a data do restante já passou ou não vem depois do pagamento: avisa', () => {
  const iso = n => new Date(Date.now() + n * 864e5).toLocaleDateString('sv'), avisos = (v, res, etapa = 'grupo') => R.rnAcordo.mensagem(folego(v, res), etapa).avisos.join(' | ');
  for (const etapa of ['grupo', 'confirmacao', 'pagamento']) assert.match(avisos({ data_pagamento: iso(-9), data_restante: iso(-2) }, 'fechou', etapa), /Data do restante \(\d\d\/\d\d\/\d{4}\): já passou/, etapa);
  igual(avisos({ data_pagamento: iso(-9), data_restante: iso(-2) }, 'finalizou'), '');   // concluído: já foi pago
  assert.match(avisos({ data_pagamento: iso(3), data_restante: iso(3) }, 'fechou'), /não vem depois do pagamento parcial/);
  igual(avisos({ data_pagamento: iso(0), data_restante: iso(9) }, 'fechou'), '');
});

test('105: "3 a 5" nas parcelas negociadas sai como frase certa', () => {
  const ref = t => { const a = folego({ parcela_negociada: t }); return [R.rnAcordo.mensagem(a, 'confirmacao').texto.match(/acordo referente (.*?) do seu contrato/)[1], R.rnAcordo.mensagem(a, 'grupo').texto.match(/negociada\(s\): (.*)/)[1]]; };
  igual(ref('3 a 5'), ['às 3ª a 5ª parcelas', '3° a 5° parcelas']); igual(ref('3ª até 5ª'), ['às 3ª a 5ª parcelas', '3° a 5° parcelas']); igual(ref('2, 4 a 6'), ['às 2ª e 4ª a 6ª parcelas', '2° e 4° a 6° parcelas']);
  igual(ref('4'), ['à 4ª parcela', '4° parcela']); igual(ref('4 e 5'), ['às 4ª e 5ª parcelas', '4° e 5° parcelas']); igual(ref('5 a 3')[1], '5 a 3');
  igual(['3 a 5', '3 e 5', '2, 4 a 6', ''].map(R.rnAcordo.parcelasNums), [[3, 4, 5], [3, 5], [2, 4, 5, 6], []]);
});

/* ---- leitura da conversa pela IA ---- */
const M = (...l) => l.map(([quem, texto, data = '2026-12-28'], i) => ({ n: i + 1, quem: quem === 'C' ? 'Cliente' : 'Equipe', texto, data, hora: '14:3' + (i % 10) }));
const confere = (m, l) => R.rnIa.conferir({ campos: l.map(([campo, valor, mensagem, frase]) => ({ campo, valor, mensagem, frase })) }, m, { total: 24 });
const valores = r => Object.fromEntries(Object.entries(r.campos).map(([k, f]) => [k, f.valor]));

test('33: o cliente pede outra data depois da resposta da equipe: o Liberado cai e o painel diz por quê', () => {
  const equipe = [['modalidade', 'renegociacao', 1, 'renegociar'], ['liberado_quantidade', '12', 2, '12 parcelas'], ['liberado_valor_parcela', '200,00', 2, '200,00'], ['liberado_data_entrada', '2027-01-05', 2, 'entrada em 05/01']];
  const conversaCom = pede => M(['C', 'quero renegociar'], ['E', 'Liberado 12 parcelas de 200,00, entrada em 05/01'], ['C', pede]);
  const outra = confere(conversaCom('consigo só dia 10'), [...equipe, ['pedido_data', '2027-01-10', 3, 'dia 10']]);
  igual([outra.pediuDepois, valores(outra)], [true, { data_escolhida: '2027-01-10' }]);
  const mesma = confere(conversaCom('certo, dia 5 eu pago'), [...equipe, ['pedido_data', '2027-01-05', 3, 'dia 5']]);
  igual([mesma.pediuDepois, valores(mesma).aceita_quantidade_parcelas], [false, '12']);
  // pediu antes e a equipe respondeu com outra: vale a da equipe
  const antes = confere(M(['C', 'quero renegociar, dia 10'], ['E', 'Liberado 12 parcelas de 200,00, entrada em 05/01']), [...equipe, ['pedido_data', '2027-01-10', 1, 'dia 10']]);
  igual(antes.pediuDepois, false);
});

test('34: "entrada + 11x" são 12, mesmo se a IA copiar só "11x"; "pago 100 dia 5" é dinheiro', () => {
  const de = (texto, campo, valor, frase) => valores(confere(M(['C', texto]), [['modalidade', 'renegociacao', 1, texto], [campo, valor, 1, frase]])).quantidade_parcelas;
  igual(de('Entrada + 11x de 200', 'pedido_quantidade', '11', '11x'), '12');
  igual(de('Entrada + 11x de 200', 'pedido_parcelas_alem_da_entrada', '11', '11x'), '12');
  igual(de('12x já com a entrada', 'pedido_quantidade', '12', '12x'), '12');
  igual(de('quero em 11x', 'pedido_quantidade', '11', '11x'), '11');
  const centavos = t => R.rnIa.dinheiros(R.rnIa.emNumeros(t));
  igual(centavos('pago 100 dia 5'), [10000, 500]); igual(centavos('em 5 dias pago 100'), [10000]); igual(centavos('daqui 1 dia'), []);
  const f = confere(M(['C', 'pago 100 dia 5 e o resto depois']), [['modalidade', 'folego', 1, 'o resto depois'], ['folego_valor_agora', '100', 1, 'pago 100 dia 5'], ['folego_data_agora', '2027-01-05', 1, 'pago 100 dia 5']]);
  igual(valores(f), { valor_pago_parcial: '100,00', data_pagamento: '2027-01-05' });
});

test('35: outra pessoa com o mesmo sobrenome não é tratada como o cliente', () => {
  const limpar = R.rnIa.esconder({ nomes: ['JOAO MODELO SILVA'] });
  for (const [de, para] of [['a Maria Silva também quer', 'a [NOME] também quer'], ['é da minha esposa maria silva', 'é da minha esposa [NOME]'], ['Beltrana da Silva pagou', '[NOME] pagou'],
    ['sou o João Silva', 'sou o [CLIENTE]'], ['Senhor Silva, bom dia', 'Senhor [CLIENTE], bom dia'], ['Olá João', 'Olá [CLIENTE]'], ['Bom Dia Modelo Silva', 'Bom Dia [CLIENTE]'], ['pagamento da Silva', 'pagamento da [CLIENTE]'], ['JOÃO MODELO SILVA', '[CLIENTE]']]) igual(limpar(de), para, de);
});

/* ---- conversa fora da lista ---- */
test('32: a conversa some da lista na abertura e volta: o telefone e as mensagens dela são aceitos', () => {
  const s = R.rnConversaNova(), tela = { nome: 'contato a', tels: [], cards: [] }; let agora = 0;
  const passar = (n = 1) => { for (let i = 0; i < n; i++) { agora += 700; R.rnConversaPasso(s, { ...tela, agora, estavel: 700, espera: 5000 }); } };
  R.rnConversaClique(s, 'contato a', { ...tela, agora }); passar();
  Object.assign(tela, { nome: '?', tels: ['5511900000001'], cards: [{ ref: {}, texto: 'a1' }] }); passar(4); igual(s.atual.tel, '5511900000001');
  tela.nome = 'contato a'; passar(3); igual([s.atual.nome, s.atual.tel], ['contato a', '']);   // logo depois da troca, ainda pode ser o telefone da outra
  passar(8); igual([s.atual.tel, s.atual.duvida, s.atual.lidas && s.atual.lidas.length], ['5511900000001', false, 1]);
  // de uma conversa com nome, o telefone continua recusado
  tela.nome = 'contato b'; passar(15); igual([s.atual.tel, s.atual.duvida], ['', true]);
});

/* ---- na página ---- */
const CONVERSAS = [conversa('Contato A', '5511900000001', ['Quero negociar.', 'É ' + CPF.a]), conversa('Contato B', '5511900000002', ['Bom dia, preciso de ajuda.'])];
const parcelas = { valor: 28105, total: 10, pagas: 3 };
// a 6ª parcela tem outro valor
const comValor6 = () => { const k = contrato('70001', parcelas); Object.assign(k.parcelas[5], { valor: '500,00', saldo: '500,00' }); return cliente('10101', { contas: [{ conta: '9001', contratos: [k] }] }); };
let nav;
describe('na página do RD', { concurrency: 4, skip: !navegador && 'sem Chrome nem Edge neste computador' }, () => {
  before(async () => { nav = await abrirNavegador(); });
  after(() => nav && nav.fechar());
  const com = (fazer, opcoes = {}) => async () => {
    const p = await nav.pagina({ conversas: CONVERSAS, clientes: [cliente('10101', { contas: [{ conta: '9001', contratos: [contrato('70001', parcelas)] }] }), cliente('10200', { nome: 'Cliente Exemplo B', cpf: CPF.b, contas: [{ conta: '9002', contratos: [contrato('70002', { valor: 20000, total: 10, pagas: 2 })] }] })],
      dados: { negPagamento: { pix: 'chave-ficticia' }, equipeNome: 'Atendente Exemplo' }, ...opcoes });
    try { await fazer(p); igual(await p.na(() => teste.erros), []); } finally { await p.fechar(); }
  };
  const por = (p, campos) => p.na(cs => Object.entries(cs).forEach(([k, v]) => teste.digitar('#ac-' + k, v)), campos);
  const clicar = (p, s) => p.na(x => teste.clicar(x), s), ir = (p, k) => clicar(p, `[data-acao="et:${k}"]`), campo = (p, k) => p.na(x => teste.valor('#ac-' + x), k);
  const contato = (p, i) => p.ate(f => teste.valor('#rn-contato') === f, '(11) 90000000' + (i + 1)), texto = p => p.na(() => teste.texto());
  const hoje = d => { const x = new Date(); x.setDate(x.getDate() + (d || 0)); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  const comecar = async (p, i = 0, cpf = CPF.a) => {
    await p.na(n => teste.abrir(n), i); await contato(p, i);
    await p.na(v => { teste.digitar('#rn-valor', v); teste.clicar('#rn-buscar'); }, cpf); await p.vejo('Fonte: ER');
    await clicar(p, '[data-acao=parcelas]'); await p.vejo('Parcelas consultadas às'); await clicar(p, '[data-acao=iniciar]'); await p.vejo('O que o cliente solicitou');
  };
  const reneg = async (p, ate) => { await comecar(p); await por(p, { abrangencia_tipo: 'inteiro', valor_parcela_acordo: '200,00', quantidade_parcelas: '12' }); await ir(p, 'simulador'); await clicar(p, '[data-acao=usar]'); await p.vejo('Vale para mensagens'); if (ate) await ir(p, ate); };

  test('24: ficha de outra conversa: o acordo novo continua sendo da conversa da ficha', com(async p => {
    await comecar(p); await por(p, { valor_parcela_acordo: '200,00' }); await p.na(() => teste.abrir(1)); await contato(p, 1);
    await clicar(p, '[data-acao=guardados]'); await clicar(p, '[data-retomar]'); await p.vejo('Este acordo é de outra conversa'); await clicar(p, '[data-acao=ver-ficha]'); await p.vejo('Esta ficha é de outra conversa');
    await p.na(() => teste.digitar('#rn-contrato', '1')); await clicar(p, '[data-acao=iniciar]'); await p.vejo('Já há um acordo em andamento'); await clicar(p, '[data-acao=descartar]'); await p.vejo('O que o cliente solicitou');
    await p.vejo('Este acordo é de outra conversa Contato: Contato A, (11) 900000001.');
    await p.na(() => teste.abrir(0)); await p.ate(() => teste.valor('#ac-proposta') === '10101' && !/outra conversa/.test(teste.texto()));
  }, { clientes: [cliente('10101', { contas: [{ conta: '9001', contratos: [contrato('70001', parcelas), contrato('70009', { ...parcelas, data: '05/01/2025' })] }] })] }));

  test('25: Fôlego: o vencimento e o valor original acompanham a parcela, até serem alterados à mão', com(async p => {
    await comecar(p); await por(p, { mod: 'folego' }); const antes = await campo(p, 'vencimento'); igual(await campo(p, 'parcela_negociada'), '4');
    await por(p, { parcela_negociada: '5' }); const depois = await campo(p, 'vencimento'); assert.ok(depois > antes, depois + ' vem depois de ' + antes); igual(await campo(p, 'valor_parcela'), '281,05');
    await por(p, { parcela_negociada: '6' }); igual(await campo(p, 'valor_parcela'), '500,00');
    await por(p, { parcela_negociada: '5 e 6' }); igual([await campo(p, 'vencimento'), await campo(p, 'valor_parcela')], [depois, '']);   // valores diferentes: a pessoa preenche
    await por(p, { parcela_negociada: '99' }); igual([await campo(p, 'vencimento'), await campo(p, 'valor_parcela')], ['', '']);
    await por(p, { parcela_negociada: '4' }); await por(p, { vencimento: '2027-02-03' }); await por(p, { parcela_negociada: '5' }); igual(await campo(p, 'vencimento'), '2027-02-03');
    await por(p, { mod: 'entrada' }); igual(await campo(p, 'valor_parcela'), '281,05');   // na Renegociação, volta a prestação do contrato
  }, { clientes: [comValor6()] }));

  test('26: o restante calculado some quando a conta deixa de valer', com(async p => {
    await comecar(p); await por(p, { mod: 'folego' }); await por(p, { valor_total_juros: '300,00', valor_pago_parcial: '100,00', data_restante: hoje(10) }); igual(await campo(p, 'valor_restante'), '200,00');
    await por(p, { valor_pago_parcial: '1000,00' }); igual(await campo(p, 'valor_restante'), ''); await clicar(p, '[data-acao="et:mensagens"]'); await clicar(p, '[data-seg="msg:pagamento"]');
    await p.vejo('é maior que o total com juros'); igual(await p.na(() => teste.valor('#rn-msg')), '');
  }));

  test('28: texto da planilha escrito à mão: avisa quando os dados mudam e só troca no clique', com(async p => {
    await reneg(p, 'planilha'); await p.na(() => teste.digitar('#tx-acordo', 'Texto escrito à mão, 12 de 200,01')); assert.doesNotMatch(await texto(p), /depois da sua edição/);
    await ir(p, 'liberado'); await por(p, { aceita_quantidade_parcelas: '10', aceita_valor_parcela: '230,00' }); await ir(p, 'planilha');
    await p.vejo('Os dados mudaram depois da sua edição'); await p.vejo('Copiar assim mesmo'); igual(await p.na(() => teste.valor('#tx-acordo')), 'Texto escrito à mão, 12 de 200,01');
    await clicar(p, '[data-vivo=textosAntigos] [data-acao=textos]'); await p.ate(() => /^Prosseguimos com 10 parcelas/.test(teste.valor('#tx-acordo'))); assert.doesNotMatch(await texto(p), /depois da sua edição/);
  }));

  test('29: mudou a data depois de "Usar no Liberado": avisa nas mensagens, nas parcelas e na planilha', com(async p => {
    await reneg(p, 'mensagens'); assert.doesNotMatch(await texto(p), /depois do Liberado/);
    await ir(p, 'pedido'); await por(p, { data_escolhida: hoje(7) });
    for (const k of ['mensagens', 'parcelas', 'planilha']) { await ir(p, k); await p.vejo('Os dados mudaram depois do Liberado'); }
    await clicar(p, '[data-vivo=liberadoAntigo] button'); await p.vejo('A simulação mudou'); await clicar(p, '[data-vivo=origemLiberado] [data-acao=usar]');
    await ir(p, 'mensagens'); await p.vejo('Para o grupo.'); assert.doesNotMatch(await texto(p), /depois do Liberado/);
    // Liberado alterado à mão: a pessoa já decidiu
    await ir(p, 'pedido'); await por(p, { data_escolhida: hoje(9) }); await ir(p, 'liberado'); await por(p, { aceita_data_entrada: hoje(9) }); await ir(p, 'mensagens'); await p.vejo('Para o grupo.'); assert.doesNotMatch(await texto(p), /depois do Liberado/);
  }));

  test('106: nenhuma parcela paga e uma paga em parte: o Excel recebe "0", não vazio', com(async p => {
    await comecar(p); await por(p, { abrangencia_tipo: 'inteiro', quantidade_parcelas: '12' }); await ir(p, 'simulador'); await clicar(p, '[data-acao="parcial:1:descartar"]');
    await p.ate(() => /^Qtd Parc Pagas0/.test(teste.um('[data-vivo=excelDados]').textContent.replace(/\s+/g, '').replace('QtdParcPagas', 'Qtd Parc Pagas')));
  }, { clientes: [cliente('10101', { contas: [{ conta: '9001', contratos: [(() => { const k = contrato('70001', { ...parcelas, pagas: 0 }); k.parcelas[0].saldo = '181,05'; return k; })()] }] })] }));

  test('107: total corrigido no Simulador vale para "A partir da parcela"', com(async p => {
    await comecar(p); await por(p, { abrangencia_tipo: 'apartir', parcela_inicial: '11', quantidade_parcelas: '12' }); await p.vejo('o contrato vai de 1 a 10');
    await ir(p, 'simulador'); await clicar(p, '[data-acao=corrigir]'); await p.na(() => teste.digitar('#sim-total', '12')); await ir(p, 'pedido');
    await p.ate(() => /Quantidade de parcelas/.test(teste.texto()) && !/o contrato vai de/.test(teste.texto()));
  }));

  test('30: telefone corrigido na ficha chega ao acordo já iniciado, e o do acordo volta para a ficha', com(async p => {
    await comecar(p); await clicar(p, '[data-acao=ver-ficha]'); await p.vejo('Fonte: ER'); await p.na(() => teste.digitar('#rn-contato', '11 90000-0009'));
    await clicar(p, '[data-acao=continuar]'); await p.vejo('O que o cliente solicitou'); igual(await campo(p, 'contato'), '(11) 900000009');
    await por(p, { contato: '(11) 900000008' }); await clicar(p, '[data-acao=ver-ficha]'); await p.vejo('Fonte: ER'); igual(await p.na(() => teste.valor('#rn-contato')), '(11) 900000008');
  }));

  test('31: em Configurações, o botão abre a "Configuração do Gemini"', com(async p => {
    await p.na(() => teste.abrir(0)); await contato(p, 0); await clicar(p, '[data-acao=config]'); await p.vejo('Preencher pela conversa'); await clicar(p, '[data-acao=ia-chave]');
    await p.ate(() => { const c = document.querySelector('input[type=password]'); return !!c && c.offsetHeight > 0; });
  }));
});
