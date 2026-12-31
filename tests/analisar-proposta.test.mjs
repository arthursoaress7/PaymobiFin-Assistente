// Analisar proposta (uma e em massa) no painel do ER. Só dados fictícios. Rodar com: node --test
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { abrirNavegador, navegador, br, CPF, scriptAtual } from './pagina-simulada.mjs';

const hoje = br(new Date()), cpf = CPF.a.replace(/\D/g, '');
// o que o motor do MobFacil devolve. credito: a decisão dele (A aprovou, R reprovou)
const motor = ({ credito = 'A', score = 600, valor = 100, qtd = 1, final = 'A - Aprovado', motivos = [] } = {}) => ({ statusFinal: final, motivos,
  p1: { id: '1', data: hoje, motivos: [], dados: { PROP_CPF: cpf, PROP_IMEI: '000000000000001', PROP_NOME: 'CLIENTE EXEMPLO A' },
    regras: { calculaRisco: { Status: credito + ' - x', ValorRestritivos: valor, QuantidadeRestritivos: qtd }, classificacaoRiscoDeCredito: { Status: 'A - Aprovado', valorScore: score } } }, p2: null });
const fila = (...linhas) => `<table id="tabPropostasLista"><thead><tr><th>Nº</th><th>x</th><th>Situação</th><th>Cliente</th></tr></thead><tbody>${linhas.map(([n, sit]) => `<tr><td onclick="obj.MostraDetalheProposta('${n}')">${n}</td><td></td><td>${sit}</td><td>CLIENTE ${n}</td></tr>`).join('')}</tbody></table>`;
const historico = manual => `<table><tbody><tr><td>INCLUSAO</td><td>${hoje} 09:00</td><td>LOJA</td></tr><tr><td>${manual ? 'APROVADA' : 'APROVADOR'}</td><td>${hoje} 10:00</td><td>LOGINEXEMPLO I ANALISTA EXEMPLO</td></tr></tbody></table>`;

test('108: base de aparelhos: o médio e o limite seguem a fórmula da tabela de referência da equipe', () => {
  const base = eval('[' + scriptAtual.match(/APARELHOS: \[([\s\S]*?)\r?\n    \]/)[1] + ']'); assert.ok(base.length >= 65);
  for (const [tac, , nome, valorBase, teto, medio, limite] of base) assert.deepEqual([tac, nome, medio, limite].map(x => typeof x === 'number' ? x.toFixed(1) : x), [tac, nome, ((valorBase + teto) / 2).toFixed(1), ((valorBase + teto) / 2 * 0.8).toFixed(1)]);
});

describe('Analisar proposta', { skip: !navegador && 'sem Chrome nem Edge neste computador', concurrency: 5 }, () => {
  let nav;
  before(async () => { nav = await abrirNavegador(); });
  after(() => nav && nav.fechar());

  const com = ({ sit = 'REPROVADA', mt = motor(), rotas = {}, dados = {}, naFila = [['1', 'x'], ['2', 'x']] }, fazer) => async () => {
    const pagina = `<dl><dt>Situação</dt><dd>${sit}</dd></dl><dl><dt>Data da Proposta</dt><dd>${hoje}</dd></dl><dl><dt>Digitador</dt><dd>000 VENDEDOR A - LOJA</dd></dl>`;
    const textos = { MesaAnaliseProposta: pagina, FilaPropostasLista: fila(...naFila), MesaAnaliseHistorico: historico(true), DetalhePropostaFormalizacao: '<dl><dt>Ponto de Atendimento</dt><dd>EMPRESA - LOJA A (12)</dd></dl>',
      DetalhePropostaAnalise: '<a class="item-analise-menu-option"><div class="menu-option--body"><span>IDADE</span><span>APROVADO</span></div></a><div></div>' };
    const p = await nav.pagina({ er: true, dados, clientes: ['1', '2'].map(n => ({ proposta: n, nome: 'CLIENTE EXEMPLO A', cpf: CPF.a })),
      cenario: { rotas: { ...Object.fromEntries(Object.entries(textos).map(([k, v]) => [k, { texto: v }])), MesaAnaliseMobFacil: x => ({ texto: '<iframe src="https://motor.invalid/' + x.lngProposta + '"></iframe>' }), ...rotas }, mt } });
    try {
      await p.na(() => {
        document.body.insertAdjacentHTML('beforeend', '<input type="hidden" id="txtCaminhoSistema" value="/ErCardWeb/">');
        new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(f => { const id = f.tagName === 'IFRAME' && (f.src.match(/motor\.invalid\/(\d+)/) || [])[1]; if (id && teste.cenario.mt) GM_setValue('anMotor', { ...teste.cenario.mt, id, pedido: GM_getValue('anPedido', {}).nonce }); }))).observe(document.body, { childList: true });
        window.q = s => document.querySelector('#mf-p ' + s); window.texto = s => q(s).textContent;
        window.massa = ids => { q('#mf-an-ids').value = ids; q('#mf-an-massa').click(); };
        window.uma = id => { q('#mf-an-id').value = id; q('#mf-an-ir').click(); };
        window.copiado = b => { teste.copiados.length = 0; q(b).click(); return teste.copiados[0]; };
      });
      await fazer(p); assert.deepEqual(await p.na(() => teste.erros), []);
    } finally { await p.fechar(); }
  };
  const resultado = async (p, ids = '1') => { await p.na(x => massa(x), ids); await p.ate(() => /analisada\(s\) em/.test(texto('#mf-an-mst'))); return p.na(() => q('#mf-an-mlista').textContent); };

  test('81: aparelho fora da base não confirma uma reprovação de crédito errada', com({ mt: motor({ credito: 'R', final: 'R - Reprovado' }) }, async p => {
    assert.match(await resultado(p), /❌ Reprovada pelo crédito, mas DENTRO da política da equipe: o MobFacil reprovou errado\. Confira também: IMEI na base/);
  }));
  test('81: reprovada só com o aparelho fora da base: pede para conferir', com({ mt: motor() }, async p => {
    assert.match(await resultado(p), /⚠️ Reprovada, mas nenhum motivo de política foi encontrado: conferir \(IMEI na base/);
  }));
  test('82: crédito fora da política que o MobFacil aprovou: a reprovação confere, sem dizer que estava dentro', com({ mt: motor({ valor: 9000 }) }, async p => {
    const t = await resultado(p); assert.match(t, /✅ Reprovação confere: Política de faixa/); assert.doesNotMatch(t, /estava dentro da política/);
  }));
  test('83: sem a aba Cliente, a conferência do CPF aparece como não confirmada', com({ sit: 'EFETIVADA', rotas: { MesaAnaliseCliente: { status: 500, texto: '' } } }, async p => {
    await p.na(() => uma('1')); await p.ate(() => q('#mf-an-res').style.display !== 'none'); assert.match(await p.na(() => texto('#mf-an-lista')), /❔CPF analisado pelo MobFacilnão deu para ler o CPF da proposta na aba Cliente \(aba Cliente respondeu HTTP 500\)/);
  }));
  test('84: KYC da BMP só fica ✅ se a proposta estava na Fila lida', async () => {
    for (const [naFila, certo] of [[[['2', 'x']], /❔Impeditivo da BMP \(KYC\)a proposta não apareceu na Fila/], [[['1', 'x']], /✅Impeditivo da BMP \(KYC\)sem o ícone/]]) await com({ sit: 'EFETIVADA', naFila }, async p => {
      await p.na(() => uma('1')); await p.ate(() => q('#mf-an-res').style.display !== 'none'); assert.match(await p.na(() => texto('#mf-an-lista')), certo);
    })();
  });

  test('85: histórico que não abriu: a proposta fica na lista e o Excel diz que ela ficou fora', com({ sit: 'EFETIVADA', naFila: [['1', 'EFETIVADA'], ['2', 'EFETIVADA']], rotas: { MesaAnaliseHistorico: `(x => x.lngProposta === '2' ? { status: 500, texto: 'erro' } : { texto: ${JSON.stringify(historico(true))} })` } }, async p => {
    await p.na(() => { teste.cenario.rotas.MesaAnaliseHistorico = eval(teste.cenario.rotas.MesaAnaliseHistorico); q('#mf-an-tipo').value = 'man'; q('#mf-an-buscar').click(); }); await p.ate(() => /Clique em "Analisar todas"/.test(texto('#mf-an-mst')));
    const r = await p.na(() => [q('#mf-an-ids').value, texto('#mf-an-mst')]); assert.equal(r[0], '1\n2'); assert.match(r[1], /^1 proposta\(s\)[\s\S]*Não deu para ler o histórico de 2/);
    await resultado(p, '1\n2'); const x = await p.na(() => [copiado('#mf-an-mman').split('\n').length, texto('#mf-msg')]); assert.equal(x[0], 1); assert.match(x[1], /Fora do Excel, porque o histórico não foi lido: 2\./);
  }));
  test('86: MobFacil não lido: o Excel traz N/A, não "Sem derivação"', com({ sit: 'EFETIVADA', rotas: { MesaAnaliseMobFacil: { texto: ' ' } } }, async p => {
    await resultado(p); assert.equal(await p.na(() => copiado('#mf-an-mman').split('\t')[7]), 'N/A');
  }));

  test('87: outra aba analisando: esta espera, em vez de derrubar a outra', com({ dados: { abasOcupadas: { outra: { roda: ['uma análise de proposta'], perde: [], ts: Date.now() + 60000 } } } }, async p => {
    const r = await p.na(() => { uma('1'); massa('1'); return [texto('#mf-an-st'), texto('#mf-an-mst'), teste.gravou.includes('anPedido')]; });
    assert.match(r[0], /Outra aba está analisando/); assert.match(r[1], /Outra aba está analisando/); assert.equal(r[2], false);
  }));

  test('88: "Parar" solta a análise na hora, mesmo com o ER sem responder', com({ rotas: { MesaAnaliseProposta: x => (x.lngProposta === '2' ? { texto: '', atraso: 1e6 } : null) } }, async p => {
    await p.na(() => massa('1\n2')); await p.ate(() => /Proposta 2 \(2 de 2\)/.test(texto('#mf-an-mst'))); await p.na(() => q('#mf-an-parar').click());
    await p.ate(() => /^Parado: 1 de 2 analisadas/.test(texto('#mf-an-mst'))); assert.deepEqual(await p.na(() => [q('#mf-an-massa').disabled, q('#mf-an-ir').disabled]), [false, false]);
  }));
  test('88: consulta sem resposta tem tempo máximo: a análise continua com o que deu para ler', com({ rotas: { MesaAnaliseProposta: { texto: '', atraso: 1e6 } } }, async p => {
    await p.na(() => { const st = window.setTimeout; window.setTimeout = (f, ms) => st(f, ms === 30000 ? 300 : ms); uma('1'); });
    await p.ate(() => /a página da proposta não abriu \(o ER não respondeu em 30 s\)/.test(texto('#mf-an-st')));
  }));
});
