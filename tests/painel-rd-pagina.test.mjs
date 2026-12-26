// Painel Parcela Já em página simulada: RD e ER falsos, no Chrome instalado (ver tests/pagina-simulada.mjs). Rodar com: node --test
// Sem Chrome nem Edge, estes testes são pulados. Só dados fictícios.
import test, { before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import { abrirNavegador, navegador, conversa, cliente, contrato, CPF } from './pagina-simulada.mjs';

const CONVERSAS = [
  conversa('Contato A', '5511900000001', ['Quero negociar meu contrato.', '>Pode confirmar seu CPF?', 'É ' + CPF.a]),
  conversa('Contato B', '5511900000002', ['Bom dia, preciso de ajuda.', '>Bom dia! Como posso ajudar?']),
  conversa('Contato C', '5511900000003', ['Sobre a proposta 10103, por favor.'])
];
let nav;
// toda página termina com as mesmas garantias: sem erro, sem rede, só GET ao ER falso e nada novo no armazenamento
async function com(opcoes, fazer) {
  const p = await nav.pagina({ conversas: CONVERSAS, ...opcoes });
  try {
    await fazer(p);
    const fim = await p.na(() => ({ erros: teste.erros, pedidos: teste.pedidos, gravou: teste.gravou, apagou: teste.apagou }));
    assert.deepEqual(fim.erros, []);
    assert.deepEqual(p.rede, []);
    for (const x of fim.pedidos) assert.deepEqual([x.metodo, x.corpo], ['GET', null]);
    assert.deepEqual(fim.gravou.filter(k => !['rnPos', 'rnTam', 'rnMin'].includes(k)), []);
    // limpeza de opções antigas que iniciarRD() já fazia ao abrir; o painel não apaga nada
    assert.deepEqual(fim.apagou, ['geminiModelo', 'geminiModeloManual', 'rdEscurecerPagina']);
  } finally { await p.fechar(); }
}
const abrir = (p, i) => p.na(n => teste.abrir(n), i);
const pedidos = p => p.na(() => teste.pedidos.map(x => x.rota));

describe('painel no RD, em página simulada', { skip: !navegador && 'sem Chrome nem Edge neste computador' }, () => {
  before(async () => { nav = await abrirNavegador(); });
  after(() => nav && nav.fechar());

  describe('conversa', () => {
    test('sugere o CPF e o telefone, sem consultar o ER', () => com({}, async p => {
      await abrir(p, 0);
      await p.ate(cpf => teste.valor('#rn-valor') === cpf, CPF.a);
      await p.ate(() => teste.valor('#rn-contato') === '(11) 900000001');
      await p.vejo('CPF sugerido pela conversa: confira.');
      assert.deepEqual(await pedidos(p), []);
    }));

    test('só a proposta citada: sugere a proposta; sem dados, fica vazio', () => com({}, async p => {
      await abrir(p, 2);
      await p.ate(() => teste.valor('#rn-valor') === '10103' && teste.valor('#rn-tipo') === 'Proposta');
      await abrir(p, 1);
      await p.ate(() => teste.valor('#rn-contato') === '(11) 900000002');
      await p.dormir(1200);
      assert.equal(await p.na(() => teste.valor('#rn-valor')), '');
    }));

    test('cinco trocas rápidas não deixam dado da anterior', () => com({ conversas: [
      { ...CONVERSAS[0], tempos: [40, 900, 1500] }, { ...CONVERSAS[1], tempos: [40, 1800, 2600] }, { ...CONVERSAS[2], tempos: [40, 300, 200] }] }, async p => {
      await abrir(p, 0); await p.ate(cpf => teste.valor('#rn-valor') === cpf, CPF.a);
      // guarda tudo o que o painel mostrar enquanto a conversa B estiver aberta
      for (const i of [2, 0, 2, 0]) { await abrir(p, i); await p.dormir(150); }
      await p.na(() => {
        teste.visto = []; teste.abrir(1);
        teste.olho = setInterval(() => { if (document.querySelector('.nome').textContent === 'Contato B') teste.visto.push([Date.now(), teste.valor('#rn-valor'), teste.valor('#rn-contato')]); }, 20);
      });
      await p.ate(() => teste.valor('#rn-contato') === '(11) 900000002');
      await p.dormir(2500);
      const r = await p.na(() => { const t0 = teste.visto[0][0]; return { depois: teste.visto.filter(v => v[0] - t0 > 250).map(v => v[1] + '|' + v[2]), valor: teste.valor('#rn-valor') }; });
      assert.deepEqual([...new Set(r.depois)], ['|', '|(11) 900000002']); // limpo e, depois, só o que é da B
      assert.equal(r.valor, '');
    }));

    test('o que a pessoa digitou não é trocado pela sugestão; o CPF que chega depois é sugerido', () => com({}, async p => {
      await abrir(p, 1); await p.ate(() => teste.valor('#rn-contato') === '(11) 900000002');
      await p.na(cpf => teste.chegou('meu cpf é ' + cpf), CPF.b);
      await p.ate(cpf => teste.valor('#rn-valor') === cpf, CPF.b);
      await p.na(() => { teste.digitar('#rn-valor', '000'); teste.digitar('#rn-contato', '(11) 900000009'); teste.chegou('mais uma mensagem'); });
      await p.dormir(1800);
      assert.deepEqual(await p.na(() => [teste.valor('#rn-valor'), teste.valor('#rn-contato')]), ['000', '(11) 900000009']);
    }));
  });
});
