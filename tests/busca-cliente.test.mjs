// "Buscar cliente" do painel do ER: não pode depender de haver propostas no dia. Só dados fictícios. Rodar com: node --test
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { abrirNavegador, navegador, cliente, CPF } from './pagina-simulada.mjs';

const VAZIA = '<div>Não foi localizada nenhuma proposta nas condições apresentadas</div>', TABELA = '<table id="tabMesaCreditoLista"><thead><tr><th>Proposta</th></tr></thead><tbody></tbody></table>';

describe('Buscar cliente', { skip: !navegador && 'sem Chrome nem Edge neste computador' }, () => {
  let nav;
  before(async () => { nav = await abrirNavegador(); });
  after(() => nav && nav.fechar());

  // mesa: o que a tela da Mesa mostra (null = outra tela aberta). O menu do ER falso abre a Mesa com "aoAbrir"
  async function com({ mesa = null, aoAbrir = VAZIA, rotas = {} }, fazer) {
    const p = await nav.pagina({ er: true, clientes: [cliente('10101')], cenario: { rotas: { FilaPropostasLista: VAZIA, ...rotas } } });
    try {
      await p.na((atual, depois) => {
        const d = document.createElement('div'); d.id = 'divPrincipal'; document.body.prepend(d);
        const mostrar = h => { d.innerHTML = h === null ? '<div>Outra tela</div>' : h.startsWith('!') ? h.slice(1) : '<div id="divMesaCredito">' + h + '</div>'; };
        const a = document.createElement('a'); a.href = '.'; a.setAttribute('onclick', "MostraConsulta('MesaCredito')"); document.body.prepend(a);
        window.abriu = 0; window.MostraConsulta = () => { window.abriu++; mostrar(depois); };
        mostrar(atual);
      }, mesa, aoAbrir);
      await fazer(p);
      assert.deepEqual(await p.na(() => teste.erros), []);
    } finally { await p.fechar(); }
  }
  const buscar = (p, t) => p.na(x => { document.querySelector('#mf-bs-termo').value = x; document.querySelector('#mf-bs-buscar').click(); }, t);
  const achou = p => p.ate(() => document.querySelector('#mf-bs-res').innerText.includes('Cliente Exemplo A'));
  const aviso = (p, t) => p.ate(x => document.querySelector('#mf-msg').textContent.includes(x), t);
  const abriu = p => p.na(() => window.abriu);

  for (const [caso, mesa] of [['a Mesa está aberta sem propostas no dia', VAZIA], ['a Mesa está aberta com propostas', TABELA], ['outra tela está aberta', null]])
    test('acha o cliente por CPF, proposta e nome, sem trocar de tela, quando ' + caso, async () => {
      for (const termo of [CPF.a, '10101', 'exemplo']) await com({ mesa }, async p => { await buscar(p, termo); await achou(p); assert.equal(await abriu(p), 0); });
    });

  test('cliente que não existe, em dia sem propostas: diz que não encontrou', () => com({ mesa: VAZIA }, async p => {
    await p.na(() => { document.querySelector('#mf-bs-cac').checked = false; });
    await buscar(p, 'ninguém'); await aviso(p, 'Nenhum cliente encontrado na Mesa nem na Fila para "ninguém".');
  }));

  test('o servidor recusa com a Mesa fechada: abre a Mesa pelo menu e consulta de novo', () =>
    com({ rotas: { MesaCreditoLista: () => (window.abriu ? null : { status: 500 }) } }, async p => { await buscar(p, CPF.a); await achou(p); assert.equal(await abriu(p), 1); }));

  test('conta que não usa a Mesa: diz o motivo e solta o botão', () => {
    const recusa = '<div>Aprovador FULANO não cadastrado.</div>';
    return com({ aoAbrir: '!' + recusa, rotas: { MesaCreditoLista: recusa } }, async p => {
      await buscar(p, CPF.a); await aviso(p, 'Esta conta não usa a Mesa de Crédito');
      await p.ate(() => !document.querySelector('#mf-bs-buscar').disabled); assert.equal(await p.na(() => document.querySelector('#mf-bs-st').textContent), '');
    });
  });

  test('sessão expirada em dia sem propostas: não diz só que o cliente não existe', () =>
    com({ mesa: VAZIA, rotas: { MesaCreditoLista: 'login', FilaPropostasLista: 'login' } }, async p => {
      await p.na(() => { document.querySelector('#mf-bs-cac').checked = false; });
      await buscar(p, CPF.a); await aviso(p, 'sessão expirada');
    }));

  test('Relatórios, "Ler da tela" em dia sem propostas: responde na hora, sem reabrir a Mesa', () => com({ mesa: VAZIA }, async p => {
    await p.na(() => document.querySelector('#mf-tela').click());
    await p.ate(() => /Não achei propostas na tela|Nenhuma proposta desse tipo/.test(document.querySelector('#mf-msg').textContent)); assert.equal(await abriu(p), 0);
  }));
});
