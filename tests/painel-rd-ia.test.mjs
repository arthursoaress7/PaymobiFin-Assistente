// Preencher pela conversa: o que vai para a IA, o que vale da resposta e o preenchimento no painel. Rodar com: node --test
// Primeiro as regras (rnIa). Depois, em página simulada, o botão com um Gemini falso. Nenhuma chamada real. Só dados fictícios.
import test, { before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import { funcoesDoScript } from './apoio.mjs';
import { abrirNavegador, navegador, conversa, cliente, contrato, CPF } from './pagina-simulada.mjs';

const { rnIa: I, rnAcordo: R, rnConversaJuntar: juntar } = funcoesDoScript('rnIa', 'rnAcordo', 'rnConversaJuntar');
const igual = assert.deepEqual;

/* ---- regras ---- */
const N = I.emNumeros, SEGUNDA = '2026-12-28';
const casos = (f, lista) => lista.forEach(([frase, quer]) => igual(f(N(frase)), quer, frase));
// mensagens já preparadas: [C ou E, texto, data]. Resposta da IA: [campo, valor, mensagem, frase]
const M = (...l) => l.map(([quem, texto, data = SEGUNDA], i) => ({ n: i + 1, quem: quem === 'C' ? 'Cliente' : 'Equipe', texto, data, hora: '14:3' + (i % 10) }));
const resposta = l => ({ campos: l.map(([campo, valor, mensagem, frase]) => ({ campo, valor, mensagem, frase })) });
const confere = (m, l, o) => I.conferir(resposta(l), m, o);
const valores = r => Object.fromEntries(Object.entries(r.campos).map(([k, f]) => [k, f.valor]));

test('esconde nome, CPF, telefone e e-mail; valor, parcela e data do acordo ficam', () => {
  const limpar = I.esconder({ nomes: ['CLIENTE EXEMPLO DIAS'], cpf: CPF.a, proposta: '10101' }, { nomes: ['contato teste', 'Atendente Exemplo'], numeros: ['70001', '000000000000000'] });
  const por = (de, para) => igual(limpar(de), para, de);
  por('Oi, aqui é o Exemplo Dias, em 5 dias pago', 'Oi, aqui é o [CLIENTE], em 5 dias pago');
  por('EXEMPLO falando', '[CLIENTE] falando');
  por(`meu CPF é ${CPF.a} ou ${CPF.a.replace(/\D/g, '')}`, 'meu CPF é [CPF DO CLIENTE] ou [CPF DO CLIENTE]');
  por(`o CPF dela é ${CPF.b}`, 'o CPF dela é [CPF]');
  por('ligue (11) 90000-0001, +55 11 90000-0001, 11900000001 ou 90000-0001', 'ligue [TELEFONE], [TELEFONE], [NUMERO] ou [TELEFONE]');   // sem pontuação, não dá para saber se é CPF ou celular
  por('email cliente.teste@exemplo.invalid', 'email [EMAIL]');
  por('proposta 10101, contrato 70001, IMEI 000000000000000', 'proposta [PROPOSTA DO CLIENTE], contrato [NUMERO], IMEI [NUMERO]');
  por('nascimento 01/02/1980, vence 05/01/2027', 'nascimento [DATA], vence 05/01/2027');
  por('RG 11.222.333-4, CEP 01000-000', 'RG [NUMERO], CEP [NUMERO]');
  por('boleto 00190.00009 01234.567890 12345.678901 1 00000000012345', 'boleto [NUMERO]');
  por('pix 123e4567-e89b-12d3-a456-426614174000 em https://exemplo.invalid/a?b=1', 'pix [CHAVE] em [LINK]');
  for (const fica of ['12 parcelas de R$ 1.234,56 com entrada em 05/01/2027 às 14:33', 'dia 28-12-2026 pago 200', '4ª parcela, 295,50 com juros']) por(fica, fica);
  // nome que também é palavra do assunto: só some junto do resto
  const vale = I.esconder({ nomes: ['Sete Vale'] });
  igual([vale('sete parcelas, vale'), vale('sou o Sete Vale, sete parcelas')], ['sete parcelas, vale', 'sou o [CLIENTE], sete parcelas']);
  igual(I.esconder()('sem dados, nada quebra: 200'), 'sem dados, nada quebra: 200');
});

test('prepara as mensagens: só do cliente e da equipe, com data, numeradas e no limite', () => {
  igual(I.quando('Atendente Exemplo - 7 novembro, 2026 10:33'), { data: '2026-11-07', hora: '10:33' });
  igual(I.quando('Ontem'), { data: '', hora: '' });
  const de = (quem, meta) => ({ quem, texto: 'oi', meta });
  igual(I.autores([de('Atendente', 'Atendente Exemplo - 7 novembro, 2026 10:33'), de('Atendente', 'Atendente Exemplo - 8 novembro, 2026 09:00'), de('Atendente', '8 novembro, 2026 09:01'), de('Cliente', 'Contato - 8 novembro, 2026 09:02')]), ['Atendente Exemplo']);
  const m = (quem, texto, meta = '') => ({ quem, texto, meta });
  igual(I.preparar([m('Sistema', 'transferido'), m('Cliente', 'oi', '28 dezembro, 2026 10:00'), m('Cliente', '0:12', '28 dezembro, 2026 10:01'), m('Atendente', 'olá'), m('Cliente', 'x'.repeat(50), '28 dezembro, 2026 10:02')], t => t.toUpperCase(), { maximo: 9999, porMensagem: 20 }),
    { itens: [{ n: 1, quem: 'Cliente', data: '2026-12-28', hora: '10:00', texto: 'OI' }, { n: 2, quem: 'Equipe', data: '2026-12-28', hora: '', texto: 'OLÁ' }, { n: 3, quem: 'Cliente', data: '2026-12-28', hora: '10:02', texto: 'X'.repeat(20) }], cortadas: 0, semTexto: 1 });
  const longa = I.preparar(Array.from({ length: 5 }, () => m('Cliente', 'x'.repeat(40))), t => t, { maximo: 250, porMensagem: 99 });
  igual([longa.itens.map(x => x.n), longa.cortadas], [[4, 5], 3]);   // ficam as mais recentes
  const corpo = I.pedido(M(['C', 'oi']), '2026-12-29');
  igual(corpo.contents[0].parts[0].text, 'Hoje é 29/12/2026.\n\nConversa:\n{"n":1,"quem":"Cliente","quando":"28/12/2026 14:30","texto":"oi"}');
  igual(corpo.generationConfig.temperature, 0);
});

test('lê dinheiro, quantidade, parcela e data como as pessoas escrevem', () => {
  casos(t => I.dinheiros(t).map(c => c / 100), [['consigo pagar uns 200 por mês', [200]], ['R$ 1.200,50 à vista', [1200.5]], ['duzentos reais', [200]], ['cento e cinquenta por mês', [150]], ['2 mil', [2000]], ['mil e duzentos', [1200]], ['dois mil e quatrocentos', [2400]],
    ['1,5 mil', [1500]], ['12x de 200,01', [200.01]], ['dia 05/01 às 14:33', []], ['em 5 dias pago 100', [100]], ['3,2% de juros', []], ['4ª parcela 281,05', [281.05]]]);
  casos(t => [...new Set(I.quantidades(t))], [['em 12x', [12]], ['doze parcelas', [12]], ['12 vezes de 200', [12]], ['Quantidade de parcelas: 24, incluindo a entrada', [24]], ['Demais parcelas: 23 de R$ 203,46', [23]], ['em 12', [12]], ['12 meses', [12]], ['pago em 05/01', []], ['uns 200 por mês', []]]);
  casos(t => [...new Set(I.numeros(t))].sort((a, b) => a - b), [['a partir da quinta parcela', [5]], ['parcelas 8,9 e 10', [8, 9, 10]], ['a 4ª', [4]], ['primeira parcela', [1]]]);
  // contadas da mensagem, que é de uma segunda-feira
  casos(t => I.datas(t, SEGUNDA), [['pode ser dia 5', ['2027-01-05']], ['dia 30', ['2026-12-30']], ['05/01', ['2027-01-05']], ['5 de janeiro', ['2027-01-05']], ['05/01/2027', ['2027-01-05']], ['hoje', [SEGUNDA]], ['amanhã', ['2026-12-29']], ['depois de amanhã', ['2026-12-30']],
    ['sexta', ['2027-01-01']], ['sexta que vem', ['2027-01-01', '2027-01-08']], ['daqui 10 dias', ['2027-01-07']], ['no fim do mês', ['2026-12-31']], ['10 de dez', ['2026-12-10']], ['dia dez', ['2027-01-10']], ['dia 5 do mês que vem', ['2027-01-05']],
    ['segunda parcela', []], ['5º dia útil', []], ['31/02', []], ['12x de 200,01', []]]);
});

const NEGOCIACAO = M(['E', 'Olá, [CLIENTE]! Pode confirmar seu CPF?'], ['C', 'É [CPF DO CLIENTE]'], ['C', 'quero renegociar meu contrato todo'], ['C', 'consigo pagar uns 200 por mês'], ['C', 'pode ser dia 5'], ['E', 'Vou verificar e já retorno.'],
  ['E', 'Conseguimos 12 parcelas de R$ 200,01, já com a entrada. A primeira em 05/01.', '2026-12-29'], ['C', 'fechado', '2026-12-29']);
test('resposta certa: cada valor vai para o campo dele, com a frase, quem disse e quando', () => {
  const r = confere(NEGOCIACAO, [['modalidade', 'renegociacao', 3, 'quero renegociar meu contrato todo'], ['pedido_abrangencia', 'inteiro', 3, 'renegociar meu contrato todo'], ['pedido_valor_parcela', '200,00', 4, 'uns 200 por mês'], ['pedido_data', '2027-01-05', 5, 'pode ser dia 5'],
    ['liberado_quantidade', '12', 7, '12 parcelas de R$ 200,01, já com a entrada'], ['liberado_valor_parcela', '200,01', 7, '12 parcelas de R$ 200,01'], ['liberado_data_entrada', '2027-01-05', 7, 'A primeira em 05/01'], ['aceite', 'aceitou', 8, 'fechado']]);
  igual(valores(r), { abrangencia_tipo: 'inteiro', valor_parcela_acordo: '200,00', data_escolhida: '2027-01-05', aceita_quantidade_parcelas: '12', aceita_valor_parcela: '200,01', aceita_data_entrada: '2027-01-05' });
  igual([r.tipo, r.aceite.valor, r.pediuDepois, r.antiga], ['entrada', 'aceitou', false, '']);
  igual([r.campos.data_escolhida.trecho, I.origem(r.campos.data_escolhida)], ['pode ser dia 5', 'Cliente, 28/12 às 14:34']);
});

test('o que a IA inventa não passa: fica em branco', () => {
  const so = (nome, m, item, quer = {}) => igual(valores(confere(m, [item])), quer, nome);
  so('frase que não existe', NEGOCIACAO, ['pedido_valor_parcela', '200,00', 4, 'pago 200 todo mês']);
  so('valor fora da frase', NEGOCIACAO, ['pedido_valor_parcela', '210,00', 4, 'consigo pagar uns 200 por mês']);
  so('liberado dito pelo cliente', NEGOCIACAO, ['liberado_valor_parcela', '200,00', 4, 'consigo pagar uns 200 por mês']);
  so('data errada', NEGOCIACAO, ['pedido_data', '2027-01-15', 5, 'pode ser dia 5']);
  so('contrato todo sem estar escrito', NEGOCIACAO, ['pedido_abrangencia', 'inteiro', 4, 'consigo pagar uns 200 por mês']);
  so('campo que não existe', NEGOCIACAO, ['cpf', '123', 2, 'É [CPF DO CLIENTE]']);
  so('uma parcela só', M(['C', 'pago em 1 vez']), ['pedido_quantidade', '1', 1, 'pago em 1 vez']);
  so('oferta da equipe sem resposta do cliente', M(['C', 'oi'], ['E', 'Que tal 12x de 200?']), ['pedido_quantidade', '12', 2, '12x de 200']);
  igual(valores(confere(M(['C', 'a 14ª parcela']), [['folego_parcela', '14', 1, 'a 14ª parcela']], { total: 10 })), {}, 'parcela fora do contrato');
  igual(valores(confere(M(['C', 'em 10x ou 12x']), [['pedido_quantidade', '12', 1, '12x'], ['pedido_quantidade', '10', 1, 'em 10x']])), {}, 'duas quantidades na mesma mensagem');
  for (const quebrada of [null, {}, { campos: 'x' }, { campos: [null, 3, {}] }]) igual(valores(I.conferir(quebrada, NEGOCIACAO)), {});
  // erros que dá para corrigir com o que está escrito
  so('número da mensagem errado, frase em uma só', NEGOCIACAO, ['pedido_valor_parcela', '200,00', 1, 'consigo pagar uns 200 por mês'], { valor_parcela_acordo: '200,00' });
  so('ano errado', NEGOCIACAO, ['pedido_data', '2026-01-05', 5, 'pode ser dia 5'], { data_escolhida: '2027-01-05' });
  so('oferta que o cliente respondeu', M(['E', 'Que tal 12x de 200?'], ['C', 'pode ser']), ['pedido_quantidade', '12', 1, '12x de 200'], { quantidade_parcelas: '12' });
});

test('a entrada conta como a 1ª parcela', () => {
  const m = M(['C', 'entrada de 500 + 11x de 200']), so = item => valores(confere(m, [item]));
  igual(so(['pedido_quantidade', '11', 1, 'entrada de 500 + 11x de 200']), { quantidade_parcelas: '12' });
  igual(so(['pedido_parcelas_alem_da_entrada', '11', 1, '11x de 200']), { quantidade_parcelas: '12' });
  igual(so(['pedido_valor_entrada', '500,00', 1, 'entrada de 500']), { valor_entrada: '500,00' });
  igual(valores(confere(M(['C', '12x já com a entrada']), [['pedido_quantidade', '12', 1, '12x já com a entrada']])), { quantidade_parcelas: '12' });
  igual(valores(confere(M(['C', 'pago 500']), [['pedido_valor_entrada', '500,00', 1, 'pago 500']])), {});   // ninguém falou em entrada
});

test('resposta curta vale pela pergunta de antes', () => {
  const m = M(['E', 'Em quantas vezes?'], ['C', '12'], ['E', 'Qual o melhor dia?'], ['C', '5'], ['E', 'E quanto por mês?'], ['C', '200'], ['E', 'Quanto de entrada?'], ['C', '500']);
  igual(valores(confere(m, [['pedido_quantidade', '12', 2, '12'], ['pedido_data', '2027-01-05', 4, '5'], ['pedido_valor_parcela', '200', 6, '200'], ['pedido_valor_entrada', '500', 8, '500']])),
    { quantidade_parcelas: '12', data_escolhida: '2027-01-05', valor_parcela_acordo: '200,00', valor_entrada: '500,00' });
});

test('Fôlego: parcela, valor de agora, total, restante e datas', () => {
  const m = M(['C', 'não consigo pagar a 4ª parcela inteira'], ['C', 'pago 100 hoje e o resto dia 10'], ['E', 'Certo. Com juros fica R$ 295,50: R$ 100,00 hoje e R$ 195,50 em 10/01.'], ['C', 'paguei os 100 agora']);
  const r = confere(m, [['modalidade', 'folego', 2, 'pago 100 hoje e o resto dia 10'], ['folego_parcela', '4', 1, 'a 4ª parcela'], ['folego_valor_agora', '100,00', 3, 'R$ 100,00 hoje'], ['folego_data_agora', SEGUNDA, 3, 'R$ 100,00 hoje'],
    ['folego_valor_total', '295,50', 3, 'Com juros fica R$ 295,50'], ['folego_valor_restante', '195,50', 3, 'R$ 195,50 em 10/01'], ['folego_data_restante', '2027-01-10', 3, 'R$ 195,50 em 10/01'], ['aceite', 'pagou', 4, 'paguei os 100 agora']], { total: 10 });
  igual(valores(r), { parcela_negociada: '4', valor_pago_parcial: '100,00', data_pagamento: SEGUNDA, valor_total_juros: '295,50', valor_restante: '195,50', data_restante: '2027-01-10' });
  igual([r.tipo, r.aceite.valor], ['folego', 'pagou']);
});

test('vale a última versão; negociação antiga não se mistura; pedido novo derruba a resposta anterior', () => {
  igual(valores(confere(M(['C', 'em 12x'], ['C', 'melhor em 10x']), [['pedido_quantidade', '12', 1, 'em 12x'], ['pedido_quantidade', '10', 2, 'em 10x']])), { quantidade_parcelas: '10' });
  igual(valores(confere(M(['C', 'consigo 150 por mês', '2026-09-01'], ['C', 'em 12x']), [['pedido_valor_parcela', '150,00', 1, '150 por mês'], ['pedido_quantidade', '12', 2, 'em 12x']])), { quantidade_parcelas: '12' });
  igual(confere(M(['C', 'em 12x', '2026-09-01'], ['C', 'oi, segunda via']), [['pedido_quantidade', '12', 1, 'em 12x']]).antiga, '2026-09-01');
  const r = confere(M(['C', 'em 12x'], ['E', 'Liberado: 12x de R$ 200,01'], ['C', 'consegue em 15x?']), [['pedido_quantidade', '15', 3, 'em 15x'], ['liberado_quantidade', '12', 2, '12x de R$ 200,01'], ['liberado_valor_parcela', '200,01', 2, '12x de R$ 200,01'], ['aceite', 'aceitou', 3, 'consegue em 15x?']]);
  igual([valores(r), r.pediuDepois, r.aceite], [{ quantidade_parcelas: '15' }, true, null]);
  igual(valores(confere(M(['C', 'renegociar a partir da quinta parcela']), [['pedido_parcela_inicial', '5', 1, 'a partir da quinta parcela']], { total: 10 })), { parcela_inicial: '5', abrangencia_tipo: 'apartir' });
  igual(valores(confere(M(['C', 'só as parcelas 8,9 e 10 que estão atrasadas']), [['pedido_parcelas_especificas', '8, 9, 10', 1, 'as parcelas 8,9 e 10']], { total: 10 })), { parcelas_especificas: '8, 9 e 10', abrangencia_tipo: 'especificas' });
});

test('aceite: só do cliente, depois da última resposta da equipe e sem “não”', () => {
  const aceite = (m, n, frase) => { const x = confere(m, [['aceite', 'aceitou', n, frase], ['liberado_quantidade', '12', m.find(y => y.quem === 'Equipe').n, '12x de R$ 200,01']]).aceite; return x && x.valor; };
  igual(aceite(M(['E', '12x de R$ 200,01'], ['C', 'fechado']), 2, 'fechado'), 'aceitou');
  igual(aceite(M(['C', 'fechado'], ['E', '12x de R$ 200,01']), 1, 'fechado'), null);
  igual(aceite(M(['E', '12x de R$ 200,01'], ['C', 'assim não dá']), 2, 'assim não dá'), null);
  igual(aceite(M(['E', '12x de R$ 200,01, fechado?'], ['C', 'oi']), 1, 'fechado?'), null);
});

test('junta as mensagens antigas às que já estavam na tela, sem repetir', () => {
  const m = t => ({ quem: 'Cliente', texto: t, meta: '' }), l = s => [...s].map(m), t = x => x && x.map(y => y.texto).join('');
  igual(t(juntar(l('abcd'), l('cd'))), 'abcd');       // vieram antes
  igual(t(juntar(l('abc'), l('cde'))), 'abcde');      // a lista só mostra um trecho
  igual(t(juntar(l('cdef'), l('cd'))), 'cdef');       // chegou mensagem nova no meio da leitura
  igual(t(juntar(l('cd'), l('cd'))), 'cd');
  igual(t(juntar(l('ooocd'), l('ocd'))), 'ooocd');    // textos repetidos
  igual(juntar(l('ab'), l('cd')), null);              // faltou um trecho
});

/* ---- em página simulada ---- */
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const dia = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; }, dois = n => String(n).padStart(2, '0');
const iso = n => { const d = dia(n); return d.getFullYear() + '-' + dois(d.getMonth() + 1) + '-' + dois(d.getDate()); }, ddmm = n => iso(n).slice(5).split('-').reverse().join('/');
// mensagem do RD: texto (">" é da equipe), dias a partir de hoje e hora
const msg = (texto, n, hora) => ({ texto, quando: `${texto[0] === '>' ? 'Atendente Exemplo - ' : ''}${dia(n).getDate()} ${MESES[dia(n).getMonth()]}, ${dia(n).getFullYear()} ${hora}` });
const CHAVE = 'chave-ficticia-1234';
// contrato de 12 parcelas de 100,00 com a 1ª paga: o que a conta do painel dá em 12x para o contrato todo
const emReais = c => R.semCifrao(c), CONTA = emReais(R.simularContrato({ tipo: 'inteiro', prestacaoAtual: 10000, totalParcelas: 12, parcelasPagas: 1, quantidade: 12 }).prestacao);
const RENEG = [msg('Oi, aqui é Exemplo A, do telefone (11) 90000-0001', -1, '14:30'), msg('>Olá! Pode confirmar seu CPF?', -1, '14:31'), msg(`É ${CPF.a}, e-mail cliente@exemplo.invalid`, -1, '14:32'), msg('quero renegociar meu contrato todo', -1, '14:33'),
  msg('consigo pagar uns 120 por mês', -1, '14:34'), msg(`pode ser dia ${dia(7).getDate()}`, -1, '14:35'), msg('', -1, '14:36'), msg(`>Conseguimos 12 parcelas de R$ ${CONTA}, já com a entrada. A primeira em ${ddmm(7)}.`, 0, '10:02'), msg('fechado', 0, '10:05')];
const PEDIU = [['modalidade', 'renegociacao', 'quero renegociar meu contrato todo'], ['pedido_abrangencia', 'inteiro', 'renegociar meu contrato todo'], ['pedido_valor_parcela', '120,00', 'uns 120 por mês'], ['pedido_data', iso(7), `pode ser dia ${dia(7).getDate()}`]];
const RESPONDEU = [['liberado_quantidade', '12', `12 parcelas de R$ ${CONTA}, já com a entrada`], ['liberado_valor_parcela', CONTA, `12 parcelas de R$ ${CONTA}`], ['liberado_data_entrada', iso(7), `A primeira em ${ddmm(7)}`], ['aceite', 'aceitou', 'fechado']];
const FOLEGO = [msg('não consigo pagar a 3ª parcela inteira', 0, '09:00'), msg('pago 40 hoje e o resto em 10 dias', 0, '09:01'), msg('>Certo. Com juros fica R$ 110,00: R$ 40,00 hoje e R$ 70,00 em 10 dias.', 0, '09:02'), msg('paguei agora', 0, '09:10')];
const ACHOU_FOLEGO = [['modalidade', 'folego', 'pago 40 hoje e o resto em 10 dias'], ['folego_parcela', '3', 'a 3ª parcela'], ['folego_valor_agora', '40,00', 'R$ 40,00 hoje'], ['folego_data_agora', iso(0), 'R$ 40,00 hoje'], ['folego_valor_total', '110,00', 'Com juros fica R$ 110,00'],
  ['folego_valor_restante', '70,00', 'R$ 70,00 em 10 dias'], ['folego_data_restante', iso(10), 'R$ 70,00 em 10 dias'], ['aceite', 'pagou', 'paguei agora']];

let nav;
// toda página termina com as mesmas garantias: sem erro, sem rede, ER só com GET, nada novo salvo e nada da conversa nem da chave no console
async function com({ chave = CHAVE, msgs = RENEG, antigas, ia = [...PEDIU, ...RESPONDEU], cenario = {}, encerra = false, ...opcoes }, fazer) {
  const p = await nav.pagina({ conversas: [conversa('Contato A', '5511900000001', msgs, { antigas }), conversa('Contato B', '5511900000002', ['Bom dia, preciso de ajuda.'])], clientes: [cliente('10101')], dados: chave ? { geminiChave: chave } : {}, cenario: { ia, ...cenario }, ...opcoes });
  try {
    await fazer(p);
    const fim = await p.na(() => ({ erros: teste.erros, pedidos: teste.pedidos, gravou: teste.gravou, logs: teste.logs.join('\n') }));
    igual(fim.erros, []); igual(p.rede, []);
    for (const x of fim.pedidos) igual([x.metodo, !!x.corpo, !!x.chave], /:generateContent$/.test(x.rota) ? ['POST', true, true] : ['GET', false, x.rota === 'models']);
    if (!encerra) igual(fim.gravou.filter(k => !['rnPos', 'rnTam', 'rnMin'].includes(k)), []);
    assert.doesNotMatch(fim.logs, /ficticia|Exemplo|parcela|900000001|123\.?456/i);
  } finally { await p.fechar(); }
}
const abrir = (p, i) => p.na(n => teste.abrir(n), i);
async function iniciar(p) {
  await abrir(p, 0); await p.ate(() => teste.valor('#rn-contato') === '(11) 900000001');
  await p.na(cpf => { teste.digitar('#rn-valor', cpf); teste.clicar('#rn-buscar'); }, CPF.a); await p.vejo('Fonte: ER');
  await p.na(() => teste.clicar('[data-acao=parcelas]')); await p.vejo('Parcelas consultadas às');
  await p.na(() => teste.clicar('[data-acao=iniciar]')); await p.vejo('O que o cliente solicitou');
}
const clicar = (p, s) => p.na(x => teste.clicar(x), s), ir = (p, k) => clicar(p, `[data-acao="et:${k}"]`);
const ler = async p => { await p.ate(() => { const b = teste.um('[data-acao=ia]'); return b && !b.hasAttribute('aria-disabled'); }); await clicar(p, '[data-acao=ia]'); };
const preencher = async p => { await iniciar(p); await ler(p); await p.vejo('Preenchido pela conversa: confira.'); };
const campos = (p, ...ks) => p.na(l => Object.fromEntries(l.map(k => [k, teste.valor('#ac-' + k)])), ks);
const fonte = (p, k) => p.na(x => teste.texto(`#ac-${x}-ajuda`), k), bloco = p => p.na(() => teste.texto('#rn-ia'));
const daIA = p => p.na(() => teste.pedidos.filter(x => /:generateContent$/.test(x.rota)));

describe('preencher pela conversa, em página simulada', { skip: !navegador && 'sem Chrome nem Edge neste computador' }, () => {
  before(async () => { nav = await abrirNavegador(); });
  after(() => nav && nav.fechar());

  test('usa a mesma chave do “Encerrar com IA”; trocar a chave lá troca a do painel', () => com({ encerra: true, cenario: {
    ia: (pedido, responde) => responde(/^Você classifica/.test(pedido.systemInstruction.parts[0].text) ? { tabulacao: 'PaymobiFin - Negociação', solicitacao: 'Negociação', observacoes: 'N/A', tipo_atendimento: 'Cliente', nome_cliente: '' } : { campos: [] }) } }, async p => {
    // 1. o encerramento, pelo botão “Analisar (IA)” do topo do atendimento
    await abrir(p, 0);
    await p.ate(() => { const b = [...document.querySelectorAll('button')].find(x => /Analisar \(IA\)/.test(x.textContent) && x.offsetHeight); if (b) b.click(); return !!b; });
    await p.ate(() => teste.pedidos.some(x => /:generateContent$/.test(x.rota)));
    // 2. o painel
    await iniciar(p); await ler(p); await p.vejo('Não achei uma negociação clara na conversa');
    const [doEncerramento, doPainel, ...mais] = await daIA(p);
    igual(mais, []);
    assert.match(doEncerramento.corpo, /Você classifica atendimentos/); assert.match(doPainel.corpo, /aponta onde está escrito o que foi negociado/);
    igual([doEncerramento.chave, doPainel.chave], [CHAVE, CHAVE]);
    igual(doPainel.rota, doEncerramento.rota);   // e o mesmo modelo
    // 3. outra chave, salva em “Configuração do Gemini”: a do painel é a nova
    await p.na(() => { const c = document.querySelector('input[type=password]'); c.focus(); c.value = 'chave-ficticia-9876'; c.dispatchEvent(new Event('change')); });
    await ler(p); await p.ate(() => teste.pedidos.filter(x => /:generateContent$/.test(x.rota)).length === 3);
    igual((await daIA(p))[2].chave, 'chave-ficticia-9876');
    await clicar(p, '[data-acao=config]'); await p.vejo('Usa a mesma chave do Gemini do painel “Encerrar com IA”, com final 9876.');
    igual(await p.na(() => teste.gravou.filter(k => /gemini|chave/i.test(k))), ['geminiChave']);   // o painel não tem chave própria
  }));

  test('o que vai para a IA: a conversa, sem nome, CPF, telefone, e-mail nem proposta; só no clique', () => com({ msgs: [...RENEG, msg('proposta 10101, falei com Vendedor Exemplo, CPF da minha irmã 111.444.777-35', 0, '10:06'), '#conversa transferida para Atendente Exemplo',
    { texto: '>Sou o Operador Fictício', quando: 'Operador Fictício - 1 dezembro, 2026 10:33' }] }, async p => {
    await iniciar(p); await p.dormir(900); igual(await daIA(p), []);
    await ler(p); await p.vejo('Preenchido pela conversa');
    const [{ corpo }, ...mais] = await daIA(p); igual(mais, []);
    const enviado = JSON.parse(corpo).contents[0].parts[0].text;
    for (const x of ['Exemplo', 'Contato', 'EXEMPLO', '90000', CPF.a, CPF.b, '123456789', '111444777', '@', '10101', '70001', 'transferida', 'Operador', 'Fictício', CHAVE]) assert.equal(enviado.includes(x), false, x);
    for (const x of ['consigo pagar uns 120 por mês', `12 parcelas de R$ ${CONTA}`, 'É [CPF DO CLIENTE]', 'aqui é [CLIENTE]', 'proposta [PROPOSTA DO CLIENTE]', 'minha irmã [CPF]', 'Sou o [NOME]', '"quem":"Equipe"']) assert.ok(enviado.includes(x), x);
  }));

  test('preenche o Pedido e o Liberado, com a frase de cada campo; a operação só muda no clique', () => com({}, async p => {
    await preencher(p);
    assert.match(await bloco(p), new RegExp(`Li 8 mensagens, de ${ddmm(-1)} a ${ddmm(0)}\\. Não li 1 sem texto \\(áudio, foto ou arquivo\\)\\.`));
    igual(await campos(p, 'abrangencia_tipo', 'valor_parcela_acordo', 'data_escolhida', 'quantidade_parcelas', 'data_acordo'), { abrangencia_tipo: 'inteiro', valor_parcela_acordo: '120,00', data_escolhida: iso(7), quantidade_parcelas: '', data_acordo: iso(0) });
    igual(await fonte(p, 'valor_parcela_acordo'), `“uns 120 por mês” Cliente, ${ddmm(-1)} às 14:34`);
    igual(await fonte(p, 'quantidade_parcelas'), 'Não está na conversa.');
    // o cliente aceitou: só avisa
    await p.vejo(`O cliente parece ter aceitado “fechado”, em ${ddmm(0)} às 10:05.`); igual(await p.na(() => teste.valor('#ac-res')), 'solicitou');
    await clicar(p, '[data-acao=fechou]'); igual(await p.na(() => teste.valor('#ac-res')), 'fechou');
    assert.doesNotMatch(await p.na(() => teste.texto()), /parece ter aceitado/);
    await ir(p, 'liberado'); await p.vejo('Preenchido pela resposta da equipe: confira.');
    igual(await campos(p, 'aceita_quantidade_parcelas', 'aceita_valor_parcela', 'aceita_data_entrada', 'aceita_proximo_vencimento', 'aceita_valor_entrada'), { aceita_quantidade_parcelas: '12', aceita_valor_parcela: CONTA, aceita_data_entrada: iso(7), aceita_proximo_vencimento: R.somarMeses(iso(7), 1), aceita_valor_entrada: '' });
    igual(await fonte(p, 'aceita_data_entrada'), `“A primeira em ${ddmm(7)}.” Equipe, ${ddmm(0)} às 10:02`.replace('.”', '”'));
    await p.vejo(`Igual à simulação: 12x de R$ ${CONTA}`);
  }));

  test('o que a pessoa digitou não é trocado; “Desfazer” volta só o que a leitura pôs', () => com({}, async p => {
    await iniciar(p);
    const antes = await campos(p, 'abrangencia_tipo', 'parcela_inicial', 'data_escolhida', 'quantidade_parcelas');
    await p.na(() => { teste.digitar('#ac-valor_parcela_acordo', '150'); teste.digitar('#ac-observacoes', 'Observação exemplo'); });
    await ler(p); await p.vejo('Preenchido pela conversa: confira.');
    igual(await campos(p, 'valor_parcela_acordo', 'data_escolhida', 'observacoes'), { valor_parcela_acordo: '150', data_escolhida: iso(7), observacoes: 'Observação exemplo' });
    assert.match(await fonte(p, 'valor_parcela_acordo'), /^Na conversa: R\$ 120,00 “uns 120 por mês” Cliente/);
    await p.na(() => teste.digitar('#ac-quantidade_parcelas', '10'));   // depois da leitura
    await ir(p, 'liberado'); await p.na(() => teste.digitar('#ac-aceita_valor_parcela', '99,00')); await ir(p, 'pedido');
    await clicar(p, '[data-acao=ia-desfazer]'); await p.vejo('Preencher pela conversa');
    igual(await campos(p, 'abrangencia_tipo', 'parcela_inicial', 'data_escolhida', 'quantidade_parcelas', 'valor_parcela_acordo'), { ...antes, quantidade_parcelas: '10', valor_parcela_acordo: '150' });
    igual(await fonte(p, 'data_escolhida'), 'Vem com hoje: confira.');
    await ir(p, 'liberado');
    igual(await campos(p, 'aceita_quantidade_parcelas', 'aceita_valor_parcela', 'aceita_data_entrada'), { aceita_quantidade_parcelas: '', aceita_valor_parcela: '99,00', aceita_data_entrada: iso(0) });
    // as datas do Liberado voltam a acompanhar o Pedido
    await ir(p, 'pedido'); await p.na(d => teste.digitar('#ac-data_escolhida', d), iso(3)); await ir(p, 'liberado');
    igual(await campos(p, 'aceita_data_entrada'), { aceita_data_entrada: iso(3) });
  }));

  test('Fôlego: troca a modalidade, preenche tudo e traz o vencimento da parcela; “Desfazer” volta à Renegociação', () => com({ msgs: FOLEGO, ia: ACHOU_FOLEGO }, async p => {
    await preencher(p);
    igual(await p.na(() => teste.valor('#ac-mod')), 'folego');
    const venc = R.somarMeses(iso(0), 0) && contrato('70001').parcelas[2].venc.split('/').reverse().join('-');
    igual(await campos(p, 'parcela_negociada', 'vencimento', 'valor_pago_parcial', 'data_pagamento', 'valor_total_juros', 'valor_restante', 'data_restante'),
      { parcela_negociada: '3', vencimento: venc, valor_pago_parcial: '40,00', data_pagamento: iso(0), valor_total_juros: '110,00', valor_restante: '70,00', data_restante: iso(10) });
    igual(await fonte(p, 'vencimento'), 'Da 3ª parcela, na lista do ER.');
    await p.vejo('Obrigatórios preenchidos'); await p.vejo('O cliente diz que pagou “paguei agora”');
    await clicar(p, '[data-acao=ia-desfazer]');
    igual(await p.na(() => teste.valor('#ac-mod')), 'entrada');
    await p.na(() => teste.digitar('#ac-mod', 'folego'));
    igual(await campos(p, 'valor_pago_parcial', 'valor_total_juros', 'valor_restante', 'data_restante'), { valor_pago_parcial: '', valor_total_juros: '', valor_restante: '', data_restante: '' });
  }));

  test('a pessoa já trabalhou em outra modalidade: a IA não troca, avisa e espera o clique', () => com({ msgs: FOLEGO, ia: ACHOU_FOLEGO }, async p => {
    await iniciar(p); await p.na(() => teste.digitar('#ac-valor_parcela_acordo', '150')); await ler(p);
    await p.vejo('A conversa parece ser sobre o Fôlego'); assert.match(await bloco(p), /^Conversa lida\. Li 4 mensagens/);
    igual(await campos(p, 'mod', 'valor_parcela_acordo'), { mod: 'entrada', valor_parcela_acordo: '150' });
    await clicar(p, '[data-acao=ia-modalidade]'); await p.vejo('Preenchido pela conversa: confira.');
    igual(await campos(p, 'mod', 'valor_pago_parcial'), { mod: 'folego', valor_pago_parcial: '40,00' });
  }));

  test('sem chave: nada é enviado; o botão abre a configuração do “Encerrar com IA” e, com a chave salva, funciona', () => com({ chave: '', encerra: true }, async p => {
    await iniciar(p); await ler(p); await p.vejo('Falta a chave do Gemini');
    igual(await p.na(() => teste.pedidos.filter(x => 'chave' in x)), []);
    await clicar(p, '[data-acao=ia-chave]');
    assert.ok(await p.na(() => { const c = document.querySelector('input[type=password]'); return c.offsetHeight > 0 && document.activeElement === c; }));
    await p.na(k => { const c = document.querySelector('input[type=password]'); c.value = k; c.dispatchEvent(new Event('change')); }, CHAVE);
    await ler(p); await p.vejo('Preenchido pela conversa: confira.');
    igual((await daIA(p))[0].chave, CHAVE);
  }));

  test('a IA falhou ou respondeu fora do combinado: nada muda e dá para tentar de novo', () => com({ cenario: { ia: () => ({ status: 403, texto: '{"error":{"message":"sem permissão"}}' }) } }, async p => {
    await iniciar(p); const antes = await campos(p, 'abrangencia_tipo', 'data_escolhida', 'valor_parcela_acordo');
    await ler(p); await p.vejo('A IA não leu a conversa'); await p.vejo('Chave do Gemini recusada'); assert.ok(await p.na(() => !!teste.um('[data-acao=ia-chave]')));
    igual(await campos(p, 'abrangencia_tipo', 'data_escolhida', 'valor_parcela_acordo'), antes);
    await p.mudarCenario({ ia: () => ({ texto: '{"candidates":[{"content":{"parts":[{"text":"{\\"outra\\":1}"}]}}]}' }) }); await ler(p); await p.vejo('Resposta do Gemini fora do formato.');
    await p.mudarCenario({ ia: [['pedido_valor_parcela', '500,00', 'uns 120 por mês'], ['liberado_quantidade', '12', 'frase inventada']] }); await ler(p); await p.vejo('Não achei uma negociação clara na conversa');
    igual(await campos(p, 'abrangencia_tipo', 'data_escolhida', 'valor_parcela_acordo'), antes);
    await p.mudarCenario({ ia: PEDIU }); await ler(p); await p.vejo('Preenchido pela conversa: confira.');
  }));

  test('trocou de conversa enquanto a IA lia: o preenchimento espera e entra só no acordo certo', () => com({ cenario: { atrasoIa: 1500 } }, async p => {
    await iniciar(p); await ler(p); await p.vejo('A IA está lendo 8 mensagens…');
    await abrir(p, 1); await p.ate(() => teste.valor('#rn-contato') === '(11) 900000002');
    await p.dormir(1700); assert.doesNotMatch(await p.na(() => teste.texto()), /confira|120,00/);
    await abrir(p, 0); await p.vejo('Preenchido pela conversa: confira.');
    igual(await campos(p, 'valor_parcela_acordo'), { valor_parcela_acordo: '120,00' });
  }));

  test('mudou de conversa durante a leitura das antigas: nada vai para a IA; em outra conversa, o botão fica parado', () => com({ msgs: Array.from({ length: 14 }, (_, i) => msg('mensagem ' + i, -1, '10:' + dois(i))), antigas: Array.from({ length: 6 }, (_, k) => [msg('antiga ' + k, -2, '09:00')]) }, async p => {
    await iniciar(p); await ler(p); await abrir(p, 1); await p.dormir(1500);
    igual(await daIA(p), []);
    await clicar(p, '[data-acao=guardados]'); await clicar(p, '[data-retomar="0"]'); await p.vejo('Este acordo é de outra conversa');
    await p.ate(() => teste.um('[data-acao=ia]').getAttribute('aria-disabled') === 'true'); await p.vejo('Abra a conversa deste acordo no RD.');
    await clicar(p, '[data-acao=ia]'); await p.dormir(300); igual(await daIA(p), []);
  }));

  test('conversa reaberta: o RD redesenha as mensagens; o painel espera reconhecer e lê, sem dar erro', () => com({}, async p => {
    await iniciar(p); await p.ate(() => !teste.um('[data-acao=ia]').hasAttribute('aria-disabled'));
    await p.na(() => { teste.mensagens(teste.conversas[0].msgs); teste.clicar('[data-acao=ia]'); });
    await p.vejo('Lendo a conversa…'); await p.vejo('Preenchido pela conversa: confira.');
    // mensagens de outra pessoa com o mesmo nome: nada vai para a IA
    await p.na(() => { document.querySelector('.fone').textContent = '5511900000003'; teste.mensagens([{ texto: 'quero pagar 999', quando: '1 dezembro, 2026 10:33' }]); teste.clicar('[data-acao=ia]'); });
    await p.vejo('A conversa mudou durante a leitura'); igual((await daIA(p)).length, 1);
  }));

  for (const mantemRolagem of [false, true]) test(`conversa longa: carrega as mensagens antigas e devolve a rolagem (${mantemRolagem ? 'o RD mantém a posição' : 'o RD fica no começo'})`, () => com({ cenario: { mantemRolagem },
    msgs: [...Array.from({ length: 12 }, (_, i) => msg('mensagem ' + i, 0, '11:' + dois(i))), msg('', 0, '11:30')], antigas: [RENEG.slice(4), RENEG.slice(0, 4), [msg('0:12', -2, '08:00'), msg('primeira de todas', -2, '08:01')]] }, async p => {
    await iniciar(p);
    const daBase = () => p.na(() => { const c = document.querySelector('#chat-show-messages'); return Math.round(c.scrollHeight - c.scrollTop); });
    await p.na(() => { const c = document.querySelector('#chat-show-messages'); c.scrollTop = c.scrollHeight - 340; }); const antes = await daBase();
    await ler(p); await p.vejo('Preenchido pela conversa: confira.');
    assert.match(await bloco(p), new RegExp(`Li 21 mensagens, de ${ddmm(-2)} a ${ddmm(0)}\\. Não li 3 sem texto`));
    assert.ok(Math.abs(await daBase() - antes) <= 2, 'a rolagem não voltou ao lugar');
    const textos = JSON.parse((await daIA(p))[0].corpo).contents[0].parts[0].text.split('\n').filter(x => x[0] === '{').map(x => JSON.parse(x).texto);
    igual([textos[0], textos[textos.length - 1], new Set(textos).size], ['primeira de todas', 'mensagem 11', 21]);   // tudo, na ordem e sem repetir
  }));

  test('a equipe respondeu outro valor: avisa e oferece a conta; sem o valor, o painel calcula e diz', () => com({ msgs: [...RENEG.slice(0, 6), msg('>Liberado: 12x de R$ 130,00', 0, '10:02')], ia: [...PEDIU, ['liberado_quantidade', '12', '12x de R$ 130,00'], ['liberado_valor_parcela', '130,00', '12x de R$ 130,00']] }, async p => {
    await preencher(p); await ir(p, 'liberado');
    await p.vejo(`Diferente da simulação Em 12x, a conta dá R$ ${CONTA}. A equipe respondeu R$ 130,00.`);
    await p.na(() => teste.digitar('#ac-aceita_quantidade_parcelas', '10')); await p.vejo('Valor da conversa: não foi recalculado');
    await p.na(() => teste.digitar('#ac-aceita_quantidade_parcelas', '12')); await clicar(p, '[data-acao=recalcular]');
    igual(await campos(p, 'aceita_valor_parcela'), { aceita_valor_parcela: CONTA });
    assert.match(await fonte(p, 'aceita_valor_parcela'), /Na conversa: R\$ 130,00 “12x de R\$ 130,00” Equipe/);
    // de novo, sem o valor
    await p.mudarCenario({ ia: [...PEDIU, ['liberado_quantidade', '12', '12x de R$ 130,00']] });
    await p.na(() => ['quantidade_parcelas', 'valor_parcela'].forEach(k => teste.digitar('#ac-aceita_' + k, ''))); await ir(p, 'pedido'); await ler(p); await p.ate(() => teste.pedidos.filter(x => /:generateContent$/.test(x.rota)).length === 2); await p.vejo('Preenchido pela conversa: confira.');
    await ir(p, 'liberado'); igual(await campos(p, 'aceita_quantidade_parcelas', 'aceita_valor_parcela'), { aceita_quantidade_parcelas: '12', aceita_valor_parcela: CONTA });
    igual(await fonte(p, 'aceita_valor_parcela'), 'Solicitado: R$ 120,00 Calculado pela simulação: a equipe não disse o valor.');
  }));

  test('o cliente pediu outra condição depois da resposta: o Liberado fica em branco e o painel diz por quê', () => com({ msgs: [...RENEG.slice(0, 8), msg('consegue em 15x?', 0, '10:05')], ia: [...PEDIU, ['pedido_quantidade', '15', 'em 15x'], ...RESPONDEU.slice(0, 3)] }, async p => {
    await preencher(p); await p.vejo('O cliente pediu outra condição depois da resposta da equipe');
    igual(await campos(p, 'quantidade_parcelas'), { quantidade_parcelas: '15' });
    await ir(p, 'liberado'); igual(await campos(p, 'aceita_quantidade_parcelas', 'aceita_valor_parcela'), { aceita_quantidade_parcelas: '', aceita_valor_parcela: '' });
    assert.match(await fonte(p, 'aceita_valor_parcela'), /O cliente pediu outra condição depois da resposta\.$/);
  }));

  test('“Ler de novo” tira o que não está mais na conversa e respeita a simulação escolhida', () => com({}, async p => {
    await preencher(p);
    await p.mudarCenario({ ia: [...PEDIU.slice(0, 2), ['pedido_quantidade', '12', '12 parcelas']] }); await ler(p);
    await p.ate(() => teste.valor('#ac-quantidade_parcelas') === '12'); igual(await campos(p, 'valor_parcela_acordo', 'data_escolhida'), { valor_parcela_acordo: '', data_escolhida: iso(0) });
    await ir(p, 'liberado'); igual(await campos(p, 'aceita_quantidade_parcelas', 'aceita_valor_parcela'), { aceita_quantidade_parcelas: '', aceita_valor_parcela: '' });
    await ir(p, 'simulador'); await clicar(p, '[data-acao=usar]');
    await p.mudarCenario({ ia: [...PEDIU, ['liberado_quantidade', '12', '12 parcelas'], ['liberado_valor_parcela', CONTA, `R$ ${CONTA}`]] }); await ir(p, 'pedido'); await ler(p);
    await p.ate(() => teste.valor('#ac-valor_parcela_acordo') === '120,00'); await clicar(p, '[data-acao=ia-desfazer]');
    await ir(p, 'liberado'); igual(await campos(p, 'aceita_quantidade_parcelas', 'aceita_valor_parcela', 'aceita_data_entrada'), { aceita_quantidade_parcelas: '12', aceita_valor_parcela: CONTA, aceita_data_entrada: iso(0) });
  }));
});
