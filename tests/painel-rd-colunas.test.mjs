// Planilha do acordo: painel do RD x painel atual (página do ER). Mesmos dados nos dois, mesma linha copiada. Rodar com: node --test
// As regras estão duplicadas por enquanto (seção 7 de docs/painel-rd/plano.md): se um lado mudar, este teste avisa. Só dados fictícios.
import test, { before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { funcoesDoScript } from './apoio.mjs';
import { abrirNavegador, navegador, conversa, cliente, contrato, CPF } from './pagina-simulada.mjs';

const script = fs.readFileSync(new URL('../paymobifin-assistente.user.js', import.meta.url), 'utf8');
const { COLUNAS } = funcoesDoScript('rnAcordo').rnAcordo;
// as colunas do painel atual, lidas do próprio script
const doPainelAtual = nome => new Function('return ' + script.match(new RegExp('const ' + nome + ' = (\\[\\[[\\s\\S]*?\\]\\]);'))[1])();

test('colunas: mesma ordem, nomes e quantidade do painel atual', () => {
  const neg = doPainelAtual('AT_COL_NEG'), ren = doPainelAtual('AT_COL_RENEG');
  assert.deepEqual([neg.length, ren.length], [30, 27]);
  assert.deepEqual(COLUNAS.neg, neg);
  assert.deepEqual(COLUNAS.ren, ren);
});

describe('linhas copiadas nos dois painéis', { skip: !navegador && 'sem Chrome nem Edge neste computador' }, () => {
  let nav;
  before(async () => { nav = await abrirNavegador(); });
  after(() => nav && nav.fechar());

  const dados = { equipeNome: 'Atendente Exemplo', negPagamento: { pix: 'chave-ficticia' } };
  const dois = n => String(n).padStart(2, '0');
  const mes = (n, dia) => { const h = new Date(), x = new Date(h.getFullYear(), h.getMonth() + n, 1); return x.getFullYear() + '-' + dois(x.getMonth() + 1) + '-' + dois(dia); };
  const D = mes(0, 10);   // dia 10 existe em todo mês: o dia 31 é uma diferença já decidida
  // um valor diferente em cada coluna do acompanhamento: coluna trocada aparece
  const NEG = { data_envio: mes(0, 11), data_1pag: mes(0, 12), vencimentos: mes(1, 13), parcelas_negociadas: 'Parcelas exemplo', qtd_parcelas_neg: '15', contrato_novo: '80001', data_reneg: mes(0, 14) }, REN = { obs_reneg: 'Observação da planilha' };
  const ESCOLHAS = ['pag_entrada', 'boleto_disp', 'regua', 'recebeu_boletos', 'concluida'];

  // preenche o acordo no RD e devolve o que foi copiado e todos os campos da tela
  async function noRD({ pedido, liberado, mod, res = {}, paga }) {
    const p = await nav.pagina({ dados, conversas: [conversa('Contato A', '5511900000001', ['É ' + CPF.a])],
      clientes: [cliente('10101', { contas: [{ conta: '9001', contratos: [contrato('70001', { valor: 28105, total: 10, pagas: 3 })] }] })] });
    try {
      const v = {};
      const clicar = async s => { await p.na(x => teste.clicar(x), s); };
      const por = campos => p.na(cs => Object.entries(cs).forEach(([k, x]) => teste.digitar('#ac-' + k, x)), campos);
      const ler = async () => Object.assign(v, await p.na(() => Object.fromEntries([...document.getElementById('parcela-ja').shadowRoot.querySelectorAll('.rn-corpo [id^=ac-]')].map(x => [x.id.slice(3), x.type === 'checkbox' ? x.checked : x.value]))));
      const copiar = async () => { const n = await p.na(() => teste.copiados.length); await clicar('[data-acao=copiar-planilha]'); await p.ate(a => teste.copiados.length > a, n); return p.na(() => teste.copiados.at(-1)); };
      await p.na(() => teste.abrir(0)); await p.ate(() => teste.valor('#rn-contato') === '(11) 900000001');
      await p.na(c => { teste.digitar('#rn-valor', c); teste.clicar('#rn-buscar'); }, CPF.a); await p.vejo('Fonte: ER');
      await clicar('[data-acao=parcelas]'); await p.vejo('Parcelas consultadas às'); await clicar('[data-acao=iniciar]');
      await ler();   // o que o ER preenche sozinho, antes de a tela esconder algum campo (ex.: a partir de qual parcela)
      if (mod) await por({ mod });
      await por(mod ? pedido : { data_acordo: D, data_escolhida: D, ...pedido }); await ler();
      if (liberado) { await clicar('[data-acao="et:liberado"]'); await por(liberado); await ler(); }
      const saida = { v };
      for (const aba of ['neg', 'ren']) {
        await clicar('[data-acao="et:pedido"]'); await por({ res: res[aba] || 'solicitou' });
        if (aba === 'ren') { await clicar('[data-acao="et:parcelas"]'); if (paga) await por(paga); await clicar('[data-acao=montar]'); await p.vejo('linhas montadas'); }
        await clicar('[data-acao="et:planilha"]'); await clicar(`[data-seg="aba:${aba}"]`); await por(aba === 'neg' ? NEG : REN);
        await p.na(ks => ks.forEach(k => { const s = teste.um('#ac-' + k); if (s) teste.digitar('#ac-' + k, s.options[s.options.length - 1].value); }), ESCOLHAS);
        await ler(); saida[aba] = await copiar();
      }
      assert.deepEqual(await p.na(() => teste.erros), []); assert.deepEqual(p.rede, []); saida.historico = await p.na(() => teste.dados.mfAcordos || null);
      return saida;
    } finally { await p.fechar(); }
  }
  // os mesmos campos no Atendimento do painel atual
  async function noER(v, mod, res = {}) {
    const p = await nav.pagina({ er: true, dados: { ...dados, atModelo: 'negociacao', negModalidade: 'entrada' } }), saida = {};
    try {
      // no painel atual, a parcela inicial também vem do ER e continua valendo quando a modalidade muda
      await p.na((x, m) => {
        document.querySelector('.mf-at-seg [data-at=negociacao]').click();
        const c = document.querySelector('[data-campo=parcela_inicial]'); c.value = x; c.dispatchEvent(new Event('input', { bubbles: true }));
        if (m) { const s = document.querySelector('#mf-at-modalidade'); s.value = m; s.dispatchEvent(new Event('change', { bubbles: true })); }
      }, v.parcela_inicial, mod);
      for (const [aba, nome] of [['neg', 'negociacao'], ['ren', 'renegociacao']]) {
        await p.na(n => document.querySelector(`.mf-at-seg [data-at=${n}]`).click(), nome);
        await p.na((vs, r) => {
          const visto = document.querySelector('#mf-ng-frase-tipo'); visto.value = r; visto.dispatchEvent(new Event('change', { bubbles: true }));
          for (const [k, x] of Object.entries(vs)) document.querySelectorAll(`[data-campo="${k}"]`).forEach(c => {
            if (c.type === 'checkbox') c.checked = x; else c.value = x;
            if (c.type !== 'checkbox' && c.value !== x) throw new Error('o painel atual não aceita ' + k + ' = ' + x);
            c.dispatchEvent(new Event(c.tagName === 'SELECT' || c.type === 'checkbox' ? 'change' : 'input', { bubbles: true }));
          });
        }, v, res[aba] || 'solicitou');
        await p.dormir(50);
        saida[aba] = await p.na(ren => {
          if (ren) document.querySelector('#mf-at-plano-gerar').click();
          document.querySelector('#mf-ng-frases').click(); const n = teste.copiados.length; document.querySelector('#mf-at-copiar').click();
          return teste.copiados.length > n ? teste.copiados.at(-1) : 'não copiou';
        }, aba === 'ren');
      }
      assert.deepEqual(await p.na(() => teste.erros), []); assert.deepEqual(p.rede, []); saida.historico = await p.na(() => teste.dados.mfAcordos || null);
      return saida;
    } finally { await p.fechar(); }
  }
  const linhas = (t, cols) => t.split('\n').map(l => { const c = l.split('\t'); assert.equal(c.length, cols.length); return Object.fromEntries(cols.map(([n], i) => [n, c[i]])); });
  async function comparar(caso) {
    const rd = await noRD(caso), v = { ...rd.v };
    for (const k of ['res', 'mod', 'data_acordo', 'data_escolhida', 'paga_data', 'paga_valor']) delete v[k];   // só existem no RD
    if (!caso.mod) Object.assign(v, { data_entrada: v.aceita_data_entrada, proximo_vencimento: v.aceita_proximo_vencimento });   // no RD, calculadas
    const er = await noER(v, caso.mod, caso.res);
    for (const aba of ['neg', 'ren']) assert.deepEqual(linhas(rd[aba], COLUNAS[aba]), linhas(er[aba], COLUNAS[aba]), aba);
    return { ...rd, er };
  }

  test('Renegociação, contrato inteiro, liberado diferente do pedido', async () => {
    const r = await comparar({ pedido: { abrangencia_tipo: 'inteiro', valor_parcela_acordo: '200,00', quantidade_parcelas: '12', observacoes: 'Observação exemplo' },
      liberado: { aceita_quantidade_parcelas: '12', aceita_valor_parcela: '200,01' }, res: { ren: 'fechou' }, paga: { paga_data: D, paga_valor: '200,01' } });
    assert.equal(r.ren.split('\n').length, 12);
  });
  test('Renegociação a partir de uma parcela, com entrada de outro valor', () => comparar({ pedido: { abrangencia_tipo: 'apartir', parcela_inicial: '4', valor_parcela_acordo: '250,00', quantidade_parcelas: '6' },
    liberado: { aceita_quantidade_parcelas: '6', aceita_valor_parcela: '260,00', aceita_valor_entrada: '300,00' }, res: { ren: 'fechou' }, paga: { paga_data: D, paga_valor: '300,00' } }));
  test('Fôlego fechado: mesmas linhas, e o registro do histórico é igual ao que o painel atual faz', async () => {
    const r = await comparar({ mod: 'folego', pedido: { valor_total_juros: '300,00', valor_pago_parcial: '100,00', data_pagamento: D, data_restante: mes(1, 10) }, res: { ren: 'fechou' } });
    const [doRD, doER] = [r.historico, r.er.historico].map(h => { assert.deepEqual([h.versao, h.itens.length], [1, 1]); return h.itens[0]; });
    assert.deepEqual(Object.keys(doRD).sort(), Object.keys(doER).sort());
    // os dois guardam o mesmo acordo; mudam só a identificação, a hora e os campos que o Fôlego não usa
    const nucleo = ({ id, criadoEm, atualizadoEm, criadoPor, atualizadoPor, valores, ...x }) => x;
    assert.deepEqual(nucleo(doRD), nucleo(doER));
    const soNoRD = Object.entries(doRD.valores).filter(([k, x]) => doER.valores[k] !== x).map(([k]) => k);
    assert.deepEqual([soNoRD, 'prazo_dias_uteis' in doER.valores], [['prazo_dias_uteis'], false]);   // o painel atual só preenche a validade na mensagem de pagamento
    for (const x of [CPF.a, CPF.a.replace(/\D/g, '')]) assert.equal(JSON.stringify([doRD, doER]).includes(x), false);

    // o painel atual lista o acordo do RD em aberto, abre no Atendimento e copia as mesmas linhas (sem o CPF, que não é guardado)
    const p = await nav.pagina({ er: true, dados: { ...dados, mfAcordos: r.historico, abaPainel: 'his' } });
    try {
      await p.ate(() => /acordos em aberto \(1\)/.test((document.querySelector('#mf-hs-folego') || {}).textContent));
      const t = await p.na(() => document.querySelector('#mf-hs-folego').textContent); for (const x of ['Proposta 10101 · Cliente Exemplo A', 'Atendente Exemplo', 'Restante R$ 200,00', 'Cliente cumpriu']) assert.ok(t.includes(x), x);
      await p.na(() => document.querySelector('#mf-hs-lista .mf-hs-item').click());
      await p.na(() => { window.confirm = () => true; });   // "Substituir os dados do Atendimento?" (o nome da equipe já vem preenchido)
      await p.na(() => [...document.querySelectorAll('#mf-hs-lista button')].find(b => b.textContent === 'Abrir no Atendimento').click()); await p.dormir(50);
      await p.na(() => document.querySelector('#mf-at-copiar').click());
      const copiou = linhas(await p.na(() => teste.copiados.at(-1)), COLUNAS.ren), certas = linhas(r.ren, COLUNAS.ren).map(l => ({ ...l, CPF: '' }));
      assert.deepEqual(copiou, certas); assert.deepEqual(await p.na(() => teste.erros), []);
    } finally { await p.fechar(); }
  });
});
