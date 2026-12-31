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
// historico: true nos testes do Fôlego fechado, o único caso em que o painel grava dados do cliente (nunca o CPF)
async function com({ historico = false, ...opcoes }, fazer) {
  const p = await nav.pagina({ conversas: CONVERSAS, ...opcoes });
  try {
    await fazer(p);
    const fim = await p.na(() => ({ erros: teste.erros, pedidos: teste.pedidos, gravou: teste.gravou, apagou: teste.apagou, salvo: JSON.stringify(teste.dados.mfAcordos || '') }));
    assert.deepEqual(fim.erros, []);
    assert.deepEqual(p.rede, []);
    for (const x of fim.pedidos) assert.deepEqual([x.metodo, x.corpo], ['GET', null]);
    assert.deepEqual(fim.gravou.filter(k => !['rnPos', 'rnTam', 'rnMin', ...(historico ? ['mfAcordos', 'equipeVersao', 'equipeId'] : [])].includes(k)), []);
    for (const c of Object.values(CPF)) for (const x of [c, c.replace(/\D/g, '')]) assert.equal(fim.salvo.includes(x), false);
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

  test('conversa fora da lista do RD: vale o telefone, e a ficha anterior sai', () => com({ clientes: [cliente('10101')] }, async p => {
    await p.na(cpf => { teste.digitar('#rn-valor', cpf); teste.clicar('#rn-buscar'); }, CPF.a); await p.vejo('Cliente Exemplo A');
    await p.na(() => { teste.conversas[1].nome = 'Fora da lista'; teste.abrir(1); });
    await p.ate(() => teste.valor('#rn-contato') === '(11) 900000002');
    assert.doesNotMatch(await p.na(() => teste.texto()), /Exemplo A/);
  }));

  describe('busca e escolha', () => {
    const varias = [cliente('10101', { data: '10/08/2026' }), cliente('10102', { situacao: '20 - Cancelada', data: '12/09/2026', filial: 'Loja Mais Nova' }), cliente('10103', { data: '02/03/2026' }),
      cliente('10200', { nome: 'Cliente Exemplo B', cpf: CPF.b }), cliente('10201', { nome: 'Cliente Exemplo A', cpf: CPF.c })];
    const buscar = (p, tipo, valor) => p.na((t, v) => { teste.digitar('#rn-tipo', t); teste.digitar('#rn-valor', v); teste.clicar('#rn-buscar'); }, tipo, valor);

    test('CPF sugerido: só consulta no clique; com uma proposta, abre a ficha', () => com({ clientes: [cliente('10101')] }, async p => {
      await abrir(p, 0); await p.ate(cpf => teste.valor('#rn-valor') === cpf, CPF.a);
      assert.deepEqual(await pedidos(p), []);
      await p.na(() => teste.clicar('#rn-buscar'));
      await p.vejo('Cliente Exemplo A');
      await p.vejo('Dados do contrato original (ER). Se o contrato já foi renegociado, estes valores não valem: consulte a régua.');
      const mesa = await p.na(() => teste.pedidos.filter(x => x.rota === 'MesaCreditoLista').map(x => JSON.parse(x.p.strDados).strNomePesquisa));
      assert.deepEqual(mesa, [CPF.a.replace(/\D/g, '')]);
    }));

    test('CPF com várias propostas: lista da mais recente, destaca a efetivada e espera a escolha', () => com({ clientes: varias }, async p => {
      await buscar(p, 'CPF', CPF.a); await p.vejo('3 propostas encontradas');
      const r = await p.na(() => ({ ordem: [...teste.um('.rn-lista').querySelectorAll('[data-escolher]')].map(b => b.dataset.escolher), sugerida: teste.texto('.rn-sugerida') }));
      assert.deepEqual(r.ordem, ['10102', '10101', '10103']);
      assert.match(r.sugerida, /Proposta 10101,.*Efetivada mais recente/);
      assert.equal(await p.na(() => !!teste.um('.rn-dados')), false);
      await p.na(() => teste.clicar('[data-escolher="10103"]'));
      await p.ate(() => /10103/.test(teste.texto('.rn-dados') || ''));
    }));

    test('nome: sempre lista, mesmo com um resultado; homônimos aparecem sem destaque', () => com({ clientes: varias }, async p => {
      await buscar(p, 'Nome', 'exemplo b'); await p.vejo('1 proposta encontrada');
      await buscar(p, 'Nome', 'Cliente Exemplo A'); await p.vejo('4 propostas encontradas'); await p.vejo('Pode haver pessoas com o mesmo nome');
      assert.equal(await p.na(() => teste.um('.rn-sugerida')), null);
    }));

    test('proposta: só a de número igual', () => com({ clientes: varias, cenario: { rotas: { MesaCreditoLista: () => teste.er('MesaCreditoLista', { strDados: '{"strNomePesquisa":"Cliente"}' }) } } }, async p => {
      await buscar(p, 'Proposta', '10200'); await p.ate(() => /10200/.test(teste.texto('.rn-dados') || ''));
      await p.na(() => teste.clicar('[data-acao=nova]')); await buscar(p, 'Proposta', '10999'); await p.vejo('Nenhuma proposta encontrada');
    }));

    test('telefone nunca é buscado, em nenhum dos três tipos', () => com({}, async p => {
      await abrir(p, 0); await p.ate(() => teste.valor('#rn-contato') === '(11) 900000001');
      for (const tipo of ['CPF', 'Proposta', 'Nome']) for (const fone of ['11900000001', '(11) 900000001', '900000001', '5511900000001']) {
        await buscar(p, tipo, fone); await p.ate(() => teste.um('#rn-valor').getAttribute('aria-invalid') === 'true');
      }
      assert.deepEqual(await pedidos(p), []);
    }));

    for (const [nome, cenario, dados, texto, tentar] of [
      ['ER nunca aberto', {}, { erBase: '' }, 'Abra o ER uma vez neste navegador', false],
      ['sessão expirada', { rotas: { MesaCreditoLista: 'login' } }, {}, 'Sessão do ER expirada', false],
      ['conta sem acesso', { rotas: { MesaCreditoLista: '<div>Aprovador EXEMPLO n&#227;o cadastrado.</div>' } }, {}, 'Esta conta não consulta a Mesa de Crédito', false],
      ['nenhum resultado', {}, {}, 'Nenhuma proposta encontrada Confira o dado com o cliente.', false],
      ['ER com erro 500', { rotas: { MesaCreditoLista: { status: 500, texto: '' } } }, {}, 'O ER não respondeu', true],
      ['ER sem rede', { rotas: { MesaCreditoLista: { semRede: true } } }, {}, 'O ER não respondeu', true],
      ['ER sem resposta no tempo', { rotas: { MesaCreditoLista: { semTempo: true } } }, {}, 'O ER não respondeu', true],
      ['ER sem a lista', { rotas: { MesaCreditoLista: '<div>Página diferente</div>' } }, {}, 'O ER respondeu sem a lista de propostas', true]
    ]) test('aviso: ' + nome, () => com({ cenario, dados }, async p => {
      await buscar(p, 'CPF', CPF.a); await p.vejo(texto);
      assert.equal(await p.na(() => !!teste.um('.pj-aviso [data-acao=buscar]')), tentar);
      assert.equal(await p.na(() => teste.valor('#rn-valor')), CPF.a);   // o dado continua para buscar de novo
      if (!tentar) return;
      await p.mudarCenario({}); await p.na(() => teste.clicar('.pj-aviso [data-acao=buscar]')); await p.vejo('Nenhuma proposta encontrada');
    }));

    test('clique repetido durante a busca faz uma consulta só', () => com({ clientes: [cliente('10101')], cenario: { atrasos: { MesaCreditoLista: 500 } } }, async p => {
      await buscar(p, 'CPF', CPF.a); await p.na(() => { for (let i = 0; i < 5; i++) teste.clicar('#rn-buscar'); });
      await p.vejo('Cliente Exemplo A');
      assert.equal((await pedidos(p)).filter(r => r === 'MesaCreditoLista').length, 1);
    }));

    test('resposta atrasada: a busca antiga não troca o resultado da nova', () => com({ clientes: varias, cenario: { rotas: {
      MesaCreditoLista: p => ({ texto: teste.er('MesaCreditoLista', p), atraso: /12345678909/.test(p.strDados) ? 900 : 100 }) } } }, async p => {
      await buscar(p, 'CPF', CPF.a); await p.dormir(60);
      await buscar(p, 'CPF', CPF.b); await p.vejo('Cliente Exemplo B');
      await p.dormir(1200);
      assert.match(await p.na(() => teste.texto()), /Cliente Exemplo B/);
      assert.equal(await p.na(() => !!teste.um('.rn-lista')), false);
    }));

    test('troca de conversa durante a busca e com a ficha aberta: nada da anterior aparece', () => com({ clientes: [cliente('10101')], cenario: { atrasos: { MesaCreditoLista: 700 } } }, async p => {
      await abrir(p, 0); await p.ate(cpf => teste.valor('#rn-valor') === cpf, CPF.a);
      await p.na(() => teste.clicar('#rn-buscar')); await p.dormir(100);
      await abrir(p, 1); await p.ate(() => teste.valor('#rn-contato') === '(11) 900000002');
      await p.dormir(1200);
      assert.doesNotMatch(await p.na(() => teste.texto()), /Exemplo A|10101/);
      await abrir(p, 0); await p.ate(cpf => teste.valor('#rn-valor') === cpf, CPF.a);
      await p.na(() => teste.clicar('#rn-buscar')); await p.vejo('Cliente Exemplo A');
      await abrir(p, 1); await p.ate(() => teste.valor('#rn-contato') === '(11) 900000002');
      assert.doesNotMatch(await p.na(() => teste.texto()), /Exemplo A|10101/);
    }));

    test('a resposta não tira a pessoa do campo de mensagem, e o texto do ER não vira HTML', () => com({ clientes: [cliente('10101', { nome: '&lt;img src=x onerror=alert(1)&gt; Exemplo' })], cenario: { atrasos: { MesaCreditoLista: 400 } } }, async p => {
      await buscar(p, 'CPF', CPF.a); await p.na(() => document.querySelector('#escrever').focus());
      await p.vejo('<img src=x onerror=alert(1)> Exemplo');
      assert.deepEqual(await p.na(() => [document.activeElement.id, !!teste.um('img')]), ['escrever', false]);
    }));
  });

  describe('ficha', () => {
    const buscar = p => p.na(v => { teste.digitar('#rn-valor', v); teste.clicar('#rn-buscar'); }, CPF.a);
    const FALTA = ['MesaAnaliseCliente', 'DetalheProposta', 'MesaAnaliseProposta'];

    test('mostra os campos, a fonte e a hora, e copia cada um', () => com({ clientes: [cliente('10101')] }, async p => {
      await buscar(p); await p.vejo('Fonte: ER, contrato original. Consultado às ');
      assert.equal(await p.na(() => teste.texto('.rn-dados')), 'CPF 123.456.789-09 Proposta 10101 Data 10/08/2026 IMEI 000000000000000 Filial Loja Exemplo Vendedor VENDEDOR EXEMPLO');
      await p.na(() => teste.um('.rn-corpo').querySelectorAll('[data-copiar]').forEach(b => b.click()));
      assert.deepEqual(await p.na(() => teste.copiados), ['Cliente Exemplo A', CPF.a, '10101', '10/08/2026', '000000000000000', 'Loja Exemplo', 'VENDEDOR EXEMPLO']);
      assert.deepEqual((await pedidos(p)).sort(), ['DetalheProposta', 'MesaAnaliseCliente', 'MesaCreditoLista']);   // nada do CAC
    }));

    test('sem acesso à cópia, avisa', () => com({ clientes: [cliente('10101')], cenario: { semCopia: true } }, async p => {
      await buscar(p); await p.vejo('Fonte: ER'); await p.na(() => teste.clicar('[data-copiar]'));
      assert.match(await p.na(() => teste.texto('#rn-fala')), /Não foi possível copiar/);
    }));

    test('campo que o ER não trouxe fica em branco, com aviso, sem pegar o vizinho', () => com({ clientes: [cliente('10101', { vendedor: '', imei: '' })] }, async p => {
      await buscar(p); await p.vejo('O ER não informou: IMEI, vendedor.');
      assert.match(await p.na(() => teste.texto('.rn-dados')), /IMEI Não informado .* Vendedor Não informado$/);
    }));

    test('CPF do cadastro diferente do buscado: não abre a ficha', () => com({ clientes: [cliente('10101', { cpfCadastro: CPF.b })] }, async p => {
      await buscar(p); await p.vejo('O CPF do cadastro é diferente do buscado');
      assert.doesNotMatch(await p.na(() => teste.texto()), /Exemplo A|111\.444/);
    }));

    test('cadastro sem CPF: ficha com alerta', () => com({ clientes: [cliente('10101', { cpfCadastro: '' })] }, async p => {
      await buscar(p); await p.vejo('CPF não conferido');
    }));

    test('sessão que expira ao abrir a ficha, ER fora e volta à lista', () => com({ clientes: [cliente('10101'), cliente('10102')], cenario: { rotas: Object.fromEntries(FALTA.map(r => [r, 'login'])) } }, async p => {
      await buscar(p); await p.vejo('2 propostas'); await p.na(() => teste.clicar('[data-escolher="10101"]'));
      await p.vejo('Sessão do ER expirada'); await p.vejo('2 propostas');
      await p.mudarCenario({ rotas: Object.fromEntries(FALTA.map(r => [r, { status: 500, texto: '' }])) });
      await p.na(() => teste.clicar('[data-escolher="10101"]')); await p.vejo('O ER não respondeu');
      await p.mudarCenario({ rotas: { DetalheProposta: { status: 500, texto: '' }, MesaAnaliseProposta: { status: 500, texto: '' } } });
      await p.na(() => teste.clicar('[data-escolher="10101"]')); await p.vejo('IMEI e vendedor podem existir');
    }));

    test('troca de conversa enquanto a ficha abre: nada aparece na outra', () => com({ clientes: [cliente('10101')], cenario: { atrasos: { MesaAnaliseCliente: 700 } } }, async p => {
      await abrir(p, 0); await p.ate(cpf => teste.valor('#rn-valor') === cpf, CPF.a);
      await p.na(() => teste.clicar('#rn-buscar')); await p.vejo('Abrindo a ficha');
      await abrir(p, 1); await p.ate(() => teste.valor('#rn-contato') === '(11) 900000002'); await p.dormir(1200);
      assert.doesNotMatch(await p.na(() => teste.texto()), /Exemplo A|10101|Fonte/);
    }));
  });

  describe('parcelas', () => {
    const CAC = ['CentralPesquisaCliente', 'BuscaCartao', 'CentralCompras', 'DetalheCompra'], cac = async p => (await pedidos(p)).filter(r => CAC.includes(r));
    const ficha = async p => { await p.na(v => { teste.digitar('#rn-valor', v); teste.clicar('#rn-buscar'); }, CPF.a); await p.vejo('Fonte: ER'); };
    const ver = p => p.na(() => teste.clicar('[data-acao=parcelas]'));
    const com1 = (...contratos) => [cliente('10101', { contas: [{ conta: '9001', contratos }] })];
    const resumo = p => p.na(() => teste.texto('.rn-valores'));

    test('só no clique; repetido abre um protocolo; o resultado é reaproveitado', () => com({ clientes: com1(contrato('70001', { pagas: 1 })), cenario: { atrasos: { BuscaCartao: 300 } } }, async p => {
      await ficha(p); await p.vejo('A consulta abre um protocolo no ER.'); await p.dormir(500);
      assert.deepEqual(await cac(p), []);
      await p.na(() => { for (let i = 0; i < 5; i++) teste.clicar('[data-acao=parcelas]'); });
      await p.vejo('Em atraso'); assert.deepEqual(await cac(p), CAC);
      assert.match(await resumo(p), /^Valor da parcela R\$ 100,00 Parcelas em atraso 3 Dias de atraso 65 Vencimento mais antigo \d\d\/\d\d\/\d{4}$/);
      await p.na(() => { teste.um('.rn-valores').querySelector('[data-copiar]').click(); teste.digitar('#rn-contato', '(11) 900000009'); });
      await p.dormir(300); assert.deepEqual(await cac(p), CAC);
      assert.deepEqual(await p.na(() => teste.copiados), ['R$ 100,00']);
    }));

    test('sem atraso, paga no meio e saldo parcial', () => com({ clientes: com1(contrato('70001', { pagas: 4 }), contrato('70002', { pagas: 2, parciais: [4000], valor: 128450 })) }, async p => {
      // os dois têm a data da proposta: abre o mais atrasado e pede para conferir
      await ficha(p); await ver(p); await p.vejo('Em atraso'); await p.vejo('Há mais de um contrato com a data desta proposta.');
      await p.na(() => teste.digitar('#rn-contrato', '0')); await p.vejo('Em dia');
      assert.equal(await resumo(p), 'Valor da parcela R$ 100,00 Parcelas em atraso 0 Dias de atraso 0 Vencimento mais antigo —');
      await p.vejo('O cliente tem 2 contratos. Confira qual está em negociação.');
      assert.deepEqual(await p.na(() => [...teste.um('#rn-contrato').options].map(o => o.text)), ['70001, de 10/08/2026, 12 parcelas', '70002, de 10/08/2026, 12 parcelas']);
      await p.na(() => teste.digitar('#rn-contrato', '1')); await p.vejo('Em atraso');
      assert.match(await resumo(p), /R\$ 1\.284,50 Parcelas em atraso 2 Dias de atraso 35/);
      const l = await p.na(() => [...teste.um('.rn-tabela tbody').rows].slice(0, 4).map(r => [...r.cells].map(c => c.textContent)));
      assert.deepEqual(l.map(x => [x[0], x[2], x[4]]), [['1', '1.284,50', '1.284,50'], ['2', '1.284,50', '1.284,50'], ['3', '1.284,50', '40,00'], ['4', '1.284,50', '—Sem pagamento']]);
      assert.equal((await cac(p)).filter(r => r === 'BuscaCartao').length, 1);   // trocar de contrato não consulta de novo
    }));

    test('vários contratos: abre o da proposta da ficha; outro de data diferente avisa', () => com({ clientes: com1(contrato('70002', { data: '05/01/2025', valor: 128450, mesesAtras: 9 }), contrato('70001', { pagas: 4 })) }, async p => {
      await ficha(p); await ver(p); await p.vejo('Em dia');
      assert.deepEqual(await p.na(() => [teste.valor('#rn-contrato'), teste.texto().includes('pode não ser o da proposta')]), ['1', false]);
      await p.na(() => teste.digitar('#rn-contrato', '0')); await p.vejo('Este contrato pode não ser o da proposta');
      await p.vejo('O contrato 70002 é de 05/01/2025 e a proposta 10101 é de 10/08/2026');
    }));
    test('um contrato só, de outra data: também avisa', () => com({ clientes: com1(contrato('70002', { data: '05/01/2025' })) }, async p => { await ficha(p); await ver(p); await p.vejo('Este contrato pode não ser o da proposta'); }));

    test('tabela ausente: avisa e não estima', () => com({ clientes: com1(contrato('70001', { semTabela: true })) }, async p => {
      await ficha(p); await ver(p); await p.vejo('O ER não trouxe a lista de parcelas');
      assert.deepEqual(await p.na(() => [teste.um('.rn-valores'), teste.um('.rn-tabela')]), [null, null]);
    }));

    test('duas contas: escolhe qual abrir, um protocolo por clique', () => com({ clientes: [cliente('10101', { contas: [{ conta: '9001', contratos: [contrato('70001')] }, { conta: '9002', contratos: [contrato('70002')] }] })] }, async p => {
      await ficha(p); await ver(p); await p.vejo('Este CPF tem 2 contas no CAC.'); assert.deepEqual(await cac(p), CAC.slice(0, 1));
      await p.na(() => teste.clicar('[data-conta="1"]')); await p.vejo('Contrato 70002'); assert.deepEqual(await cac(p), CAC);
      await p.na(() => teste.clicar('[data-acao=contas]')); await p.vejo('Este CPF tem 2 contas'); assert.deepEqual(await cac(p), CAC);
      await p.na(() => teste.clicar('[data-conta="0"]')); await p.vejo('Contrato 70001');
      assert.equal((await cac(p)).filter(r => r === 'BuscaCartao').length, 2);
    }));

    test('contrato de outro CPF fica de fora', () => com({ clientes: com1(contrato('70001'), contrato('70002', { cpf: CPF.b })) }, async p => {
      await ficha(p); await ver(p); await p.vejo('Deixei de fora um contrato de outro CPF.'); await p.vejo('Contrato 70001');
    }));

    test('sem o CPF do cadastro, o botão fica bloqueado', () => com({ clientes: [cliente('10101', { cpfCadastro: '' })] }, async p => {
      await ficha(p); await ver(p); await p.dormir(200); assert.deepEqual(await cac(p), []);
    }));

    test('troca de conversa: para antes do protocolo, e a resposta atrasada não aparece', () => com({ clientes: com1(contrato('70001')), cenario: { atrasos: { CentralPesquisaCliente: 700, CentralCompras: 900 } } }, async p => {
      const daA = async () => { await abrir(p, 0); await p.ate(cpf => teste.valor('#rn-valor') === cpf, CPF.a); await p.na(() => teste.clicar('#rn-buscar')); await p.vejo('Fonte: ER'); await ver(p); };
      const naB = async () => { await abrir(p, 1); await p.ate(() => teste.valor('#rn-contato') === '(11) 900000002'); await p.dormir(1300); assert.doesNotMatch(await p.na(() => teste.texto()), /Exemplo A|Parcelas|70001/); };
      await daA(); await naB(); assert.deepEqual(await cac(p), ['CentralPesquisaCliente']);
      await daA(); await p.ate(() => teste.pedidos.some(x => x.rota === 'CentralCompras')); await naB();
      assert.equal((await cac(p)).includes('DetalheCompra'), false);
    }));

    const erro500 = { status: 500, texto: '' }, cartao = extra => JSON.stringify([{ strResultado: '', strValidarDadosCliente: 'N', lngProtocoloAtendimento: 1, ...extra }]);
    for (const [nome, rotas, texto, tentar] of [
      ['sessão expirada na pesquisa', { CentralPesquisaCliente: 'login' }, 'Sessão do ER expirada Entre no ER e clique em “Ver parcelas” de novo.'],
      ['sessão expirada ao abrir a conta', { BuscaCartao: 'login' }, 'Sessão do ER expirada'],
      ['sessão expirada nos contratos', { CentralCompras: 'login' }, 'Sessão do ER expirada'],
      ['sessão expirada no detalhe', { DetalheCompra: 'login' }, 'Sessão do ER expirada'],
      ['conta sem acesso ao CAC', { CentralPesquisaCliente: '<div>Usu&#225;rio sem direito</div>' }, 'Esta conta não consulta o CAC'],
      ['acesso negado', { CentralPesquisaCliente: { status: 403, texto: '' } }, 'Esta conta não consulta o CAC'],
      ['CPF que o CAC não achou', { CentralPesquisaCliente: '<div>Nenhum registro selecionado</div>' }, 'O CAC não encontrou este CPF'],
      ['confirmação de identidade', { BuscaCartao: cartao({ strValidarDadosCliente: 'S' }) }, 'O CAC pede para confirmar a identidade'],
      ['aviso do próprio CAC', { BuscaCartao: cartao({ strResultado: '<b>Conta bloqueada &lt;i&gt;</b>' }) }, 'O CAC não abriu este cliente Conta bloqueada <i>'],
      ['cliente sem contrato', { CentralCompras: '<div></div>' }, 'Nenhum contrato no CAC'],
      ['ER fora na pesquisa', { CentralPesquisaCliente: erro500 }, 'O ER não respondeu Tentar de novo pode abrir outro protocolo no ER.', true],
      ['ER fora ao abrir a conta', { BuscaCartao: { semTempo: true } }, 'O ER não respondeu', true],
      ['resposta sem os dados da conta', { BuscaCartao: '<div></div>' }, 'O ER não respondeu', true],
      ['ER fora nos contratos', { CentralCompras: { semRede: true } }, 'O ER não respondeu', true],
      ['ER fora em todos os detalhes', { DetalheCompra: erro500 }, 'O ER não respondeu', true]
    ]) test('aviso: ' + nome, () => com({ clientes: com1(contrato('70001'), contrato('70002')), cenario: { rotas } }, async p => {
      await ficha(p); await ver(p); await p.vejo(texto);
      assert.equal(await p.na(() => teste.um('.rn-valores')), null);
      assert.equal((await cac(p)).filter(r => r === 'BuscaCartao').length <= 1, true);
      assert.equal(await p.na(() => !!teste.um('.pj-aviso [data-acao=parcelas]')), !!tentar);
      await p.mudarCenario({}); await ver(p); await p.vejo('O cliente tem 2 contratos');   // dá para continuar da própria ficha
    }));

    test('um contrato sem resposta não derruba os outros; mais de cinco, avisa', () => com({ clientes: com1(...[1, 2, 3, 4, 5, 6].map(n => contrato('7000' + n))),
      cenario: { rotas: { DetalheCompra: p => (p.strAutorizacao === '70002' ? { status: 500, texto: '' } : null) } } }, async p => {
      await ficha(p); await ver(p); await p.vejo('O ER não respondeu a um contrato: confira no CAC.');
      await p.vejo('O cliente tem 6 contratos. Li os 5 primeiros'); assert.equal(await p.na(() => teste.um('#rn-contrato').options.length), 4);
      assert.equal((await cac(p)).filter(r => r === 'DetalheCompra').length, 5);
    }));

    test('toda ficha tem o aviso do contrato original e nenhuma diz se foi renegociado', () => com({ clientes: [cliente('10101'), cliente('10102', { cpf: CPF.b, vendedor: '', contas: [{ conta: '9002', contratos: [contrato('70002', { semTabela: true })] }] })] }, async p => {
      const AVISO = 'Dados do contrato original (ER). Se o contrato já foi renegociado, estes valores não valem: consulte a régua.';
      for (const cpf of [CPF.a, CPF.b]) {
        await p.na(v => { teste.digitar('#rn-valor', v); teste.clicar('#rn-buscar'); }, cpf); await p.vejo('Fonte: ER'); await ver(p); await p.vejo('Parcelas consultadas às');
        const t = await p.na(() => teste.texto());
        assert.equal(t.split(AVISO).length, 2); assert.doesNotMatch(t.replace(AVISO, ''), /renegocia/i);
        await p.na(() => teste.clicar('[data-acao=nova]'));
      }
    }));
  });

  describe('acordo', () => {
    const PG = { pix: 'chave-ficticia', banco: 'Banco Exemplo', agencia: '0000', conta: '00000-0' };
    // contrato de 10, 3 pagas, sem atraso na 1ª em aberto depender do dia: 281,05 como nas tabelas da especificação
    const de10 = (extra = {}) => [cliente('10101', { contas: [{ conta: '9001', contratos: [contrato('70001', { valor: 28105, total: 10, pagas: 3, ...extra })] }] })];
    const outro = cliente('10200', { nome: 'Cliente Exemplo B', cpf: CPF.b, contas: [{ conta: '9002', contratos: [contrato('70002', { valor: 20000, total: 10, pagas: 2 })] }] });
    const comecar = async (p, conv = 0, cpf = CPF.a) => {
      await abrir(p, conv); await p.ate(f => teste.valor('#rn-contato') === f, '(11) 90000000' + (conv + 1));
      await p.na(v => { teste.digitar('#rn-valor', v); teste.clicar('#rn-buscar'); }, cpf); await p.vejo('Fonte: ER');
      await p.na(() => teste.clicar('[data-acao=parcelas]')); await p.vejo('Parcelas consultadas às'); await p.na(() => teste.clicar('[data-acao=iniciar]')); await p.vejo('O que o cliente solicitou');
    };
    const por = (p, campos) => p.na(cs => Object.entries(cs).forEach(([k, v]) => teste.digitar('#ac-' + k, v)), campos);
    const ir = async (p, k) => { await p.na(x => teste.clicar('[data-acao="et:' + x + '"]'), k); };
    const clicar = (p, s) => p.na(x => teste.clicar(x), s);
    const hoje = d => { const x = new Date(); x.setDate(x.getDate() + (d || 0)); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
    const copiado = p => p.na(() => teste.copiados[teste.copiados.length - 1]);
    const base = { clientes: de10(), dados: { negPagamento: PG, equipeNome: 'Atendente Exemplo' } };

    test('só começa depois das parcelas; o pedido traz os dados do ER e nada do que o cliente pediu', () => com(base, async p => {
      await abrir(p, 0); await p.ate(() => teste.valor('#rn-contato') === '(11) 900000001');
      await p.na(v => { teste.digitar('#rn-valor', v); teste.clicar('#rn-buscar'); }, CPF.a); await p.vejo('Veja as parcelas para iniciar um acordo.');
      assert.equal(await p.na(() => !!teste.um('[data-acao=iniciar],.rn-etapas')), false);
      await clicar(p, '[data-acao=parcelas]'); await p.vejo('Em atraso'); await clicar(p, '[data-acao=iniciar]');
      const v = await p.na(() => Object.fromEntries(['proposta', 'nome', 'cpf', 'imei', 'filial', 'atendente', 'contato', 'valor_parcela', 'fpd', 'parcelas_atraso', 'parcelas_atraso_lista', 'dias_atraso', 'parcela_atual', 'parcela_inicial', 'data_proposta', 'valor_parcela_acordo', 'quantidade_parcelas', 'valor_entrada'].map(k => [k, teste.valor('#ac-' + k)])));
      assert.deepEqual(v, { proposta: '10101', nome: 'Cliente Exemplo A', cpf: CPF.a, imei: '000000000000000', filial: 'Loja Exemplo', atendente: 'VENDEDOR EXEMPLO', contato: '(11) 900000001', valor_parcela: '281,05', fpd: 'NÃO',
        parcelas_atraso: '1', parcelas_atraso_lista: '4', dias_atraso: '5', parcela_atual: '4', parcela_inicial: '4', data_proposta: '2026-08-10', valor_parcela_acordo: '', quantidade_parcelas: '', valor_entrada: '' });
      await p.vejo('Dados do contrato original (ER).');
      assert.equal(await p.na(() => teste.um('#ac-valor_parcela').readOnly), false);   // valor do ER é sugestão editável
    }));

    test('Renegociação do pedido à planilha: 281,05, 10 parcelas, 3 pagas, 12x = 200,01', () => com(base, async p => {
      await comecar(p); await por(p, { abrangencia_tipo: 'inteiro', valor_parcela_acordo: '200,00', quantidade_parcelas: '12' });
      await clicar(p, '[data-acao=ver-negociacao]'); await p.vejo('1 linha, 30 colunas.'); await clicar(p, '[data-acao=copiar-planilha]'); await p.vejo('Acordo copiado');
      const neg = (await copiado(p)).split('\t'); assert.equal(neg.length, 30); assert.deepEqual([neg[0], neg[2], neg[7], neg[17]], ['10101', CPF.a, '(11) 900000001', '']);
      assert.match(neg[16], /^Cliente solicitou 12 parcelas de R\$ 200,00/);
      await ir(p, 'simulador'); await p.vejo('Contrato de 10 parcelas, 3 pagas. Renegociando 7: 7 x R$ 281,05 = R$ 1.967,35'); await p.vejo('+ 11x R$ 200,01'); await p.vejo('Total R$ 2.400,12'); await p.vejo('Valor não conferido no Excel');
      await p.na(() => { teste.um('[data-dobra=excel]').open = true; teste.digitar('#rn-excel', '200,01'); }); await p.vejo('Igual ao Excel');
      await clicar(p, '[data-acao=usar]'); await p.vejo('Conferido com o Excel');
      assert.deepEqual(await p.na(() => ['quantidade_parcelas', 'valor_parcela'].map(k => teste.valor('#ac-aceita_' + k))), ['12', '200,01']);
      await ir(p, 'mensagens'); await clicar(p, '[data-seg="msg:pagamento"]'); await clicar(p, '[data-acao=copiar-msg]');
      assert.match(await copiado(p), /Quantidade de parcelas: 12, incluindo a entrada\nValor da entrada: R\$ 200,01[\s\S]*Chave PIX: chave-ficticia/);
      assert.equal(await p.na(() => teste.valor('#ac-pix_enviado')), hoje());
      await p.na(() => teste.clicar('[data-acao="et:planilha"]')); await clicar(p, '[data-seg="aba:ren"]'); await p.vejo('Falta para copiar'); await p.vejo('Entrada paga, com data e valor');
      const antes = await p.na(() => teste.copiados.length); await clicar(p, '[data-acao=copiar-planilha]'); assert.equal(await p.na(() => teste.copiados.length), antes);
      await ir(p, 'parcelas'); await por(p, { paga_data: hoje(), paga_valor: '200,01' }); await clicar(p, '[data-acao=montar]'); await p.vejo('12 linhas montadas');
      await ir(p, 'planilha'); await p.vejo('1 linha por parcela, 27 colunas.'); await clicar(p, '[data-acao=copiar-planilha]'); await p.vejo('Acordo copiado');
      const ren = (await copiado(p)).split('\n').map(l => l.split('\t'));
      assert.deepEqual([ren.length, ...new Set(ren.map(l => l.length))], [12, 27]);
      assert.deepEqual(ren.map(l => l[18]), ['Efetivado (Entrada)', ...Array(11).fill('Em Aberto')]);
      assert.deepEqual([ren[0][2], ren[0][13], ren[0][14], ren[1][14], ren[11][17]], ['Atendente Exemplo', 'R$ 200,01', 'R$ 200,01', 'N/A', 'Pagamento Parcela 12/12']);
    }));

    test('pagamento parcial: pergunta antes de calcular', () => com({ ...base, clientes: de10({ parciais: [10000] }) }, async p => {
      await comecar(p); await por(p, { abrangencia_tipo: 'inteiro', valor_parcela_acordo: '200,00', quantidade_parcelas: '12' }); await ir(p, 'simulador');
      await p.vejo('A parcela 4 tem pagamento parcial: R$ 100,00 de R$ 281,05.'); assert.equal(await p.na(() => !!teste.um('.rn-resultado')), false);
      await clicar(p, '[data-acao="parcial:4:descartar"]'); await p.vejo('11x R$ 200,01'); await clicar(p, '[data-acao="parcial:4:paga"]'); await p.vejo('11x R$ 171,44');
    }));

    // troca o valor de algumas parcelas do contrato de 10, 3 pagas
    const comValores = (vs, extra) => { const cs = de10(extra); cs[0].contas[0].contratos[0].parcelas.forEach((q, i) => { if (!vs[i]) return; q.valor = vs[i]; if (q.saldo === '0,00') q.valorPg = vs[i]; else if (!q.valorPg) q.saldo = vs[i]; }); return cs; };

    test('a 1ª parcela, já paga, tinha outro valor: o saldo usa o das que faltam', () => com({ ...base, clientes: comValores(['100,00']) }, async p => {
      await comecar(p); assert.equal(await p.na(() => teste.valor('#ac-valor_parcela')), '100,00'); await por(p, { abrangencia_tipo: 'inteiro', valor_parcela_acordo: '200,00', quantidade_parcelas: '12' }); await ir(p, 'simulador');
      await p.vejo('Renegociando 7: 7 x R$ 281,05 = R$ 1.967,35'); await p.vejo('+ 11x R$ 200,01'); await clicar(p, '[data-acao=corrigir]'); assert.equal(await p.na(() => teste.valor('#sim-prestacao')), '281,05');
    }));

    test('parcelas em aberto com valores diferentes: soma cada uma; a correção vale para todas', () => com({ ...base, clientes: comValores([, , , '500,00']) }, async p => {
      await comecar(p); await por(p, { abrangencia_tipo: 'inteiro', valor_parcela_acordo: '200,00', quantidade_parcelas: '12' }); await ir(p, 'simulador');
      await p.vejo('Renegociando 7, com valores de R$ 281,05 a R$ 500,00. Soma: R$ 2.186,30'); await p.vejo('+ 11x R$ 222,27');
      assert.match(await p.na(() => { teste.um('[data-dobra=excel]').open = true; return teste.texto('.rn-excel'); }), /Qtd Parc Pagas 3 Prestação \(média das em aberto\) 312,32857143 /);   // x 7 = 2.186,30
      await clicar(p, '[data-acao=corrigir]'); await p.vejo('São valores diferentes. Se preencher, vale para todas.'); assert.equal(await p.na(() => teste.valor('#sim-prestacao')), '');
      await p.na(() => teste.digitar('#sim-prestacao', '300,00')); await p.vejo('Renegociando 7: 7 x R$ 300,00 = R$ 2.100,00'); await p.na(() => teste.digitar('#sim-prestacao', '')); await p.vejo('Soma: R$ 2.186,30');
      await p.na(() => teste.digitar('#sim-pagas', '4')); await p.vejo('Para simular, corrija Prestação atual'); assert.equal(await p.na(() => !!teste.um('.rn-resultado')), false);   // a quantidade não bate com a lista: não adivinha
      await ir(p, 'pedido'); await por(p, { valor_parcela: '250,00' }); await ir(p, 'simulador'); await p.vejo('Renegociando 6: 6 x R$ 250,00 = R$ 1.500,00');
    }));

    test('valores diferentes e pagamento parcial: cada opção soma o que sobra', () => com({ ...base, clientes: comValores([, , , , '500,00'], { parciais: [10000] }) }, async p => {
      await comecar(p); await por(p, { abrangencia_tipo: 'inteiro', valor_parcela_acordo: '200,00', quantidade_parcelas: '12' }); await ir(p, 'simulador'); await p.vejo('Descartar o valor pago Saldo R$ 2.186,30'); await p.vejo('Considerar a parcela paga Saldo R$ 1.905,25');
      await clicar(p, '[data-acao="parcial:4:paga"]'); await p.vejo('Renegociando 6, com valores de R$ 281,05 a R$ 500,00. Soma: R$ 1.905,25');
    }));

    test('parcela em aberto sem valor no ER: avisa que a conta usa uma prestação só', () => com({ ...base, clientes: comValores([, , , , ' ']) }, async p => {
      await comecar(p); await por(p, { abrangencia_tipo: 'inteiro' }); await ir(p, 'simulador'); await p.vejo('Renegociando 7: 7 x R$ 281,05'); await p.vejo('O ER não trouxe o valor de todas as parcelas');
    }));

    test('Fôlego: total com juros digitado à mão, duas linhas', () => com(base, async p => {
      await comecar(p); await p.na(() => teste.digitar('#ac-mod', 'folego')); await p.vejo('Informe o total com juros');
      assert.equal(await p.na(() => teste.valor('#ac-valor_total_juros')), '');
      await por(p, { valor_total_juros: '300,00', valor_pago_parcial: '100,00', data_restante: hoje(10) }); assert.equal(await p.na(() => teste.valor('#ac-valor_restante')), '200,00');
      await ir(p, 'parcelas'); await clicar(p, '[data-acao=montar]'); await p.vejo('2 linhas montadas');
      await ir(p, 'planilha'); await clicar(p, '[data-seg="aba:ren"]'); await clicar(p, '[data-acao=copiar-planilha]'); await p.vejo('Acordo copiado');
      assert.deepEqual((await copiado(p)).split('\n').map(l => l.split('\t')[13]), ['R$ 100,00', 'R$ 200,00']);
    }));

    // Fôlego preenchido, na etapa pedida
    const folego = async (p, etapa, campos = {}) => {
      await comecar(p); await por(p, { mod: 'folego' }); await por(p, { res: 'fechou' }); await por(p, { valor_total_juros: '300,00', valor_pago_parcial: '100,00', data_restante: hoje(10), ...campos }); await ir(p, etapa);
    };
    const salvos = p => p.na(() => (teste.dados.mfAcordos || { itens: [] }).itens), versao = p => p.na(() => teste.dados.equipeVersao || 0), copiarMsg = p => clicar(p, '[data-acao=copiar-msg]');

    test('Fôlego fechado: copiar registra no histórico uma vez e atualiza se mudar', () => com({ ...base, historico: true }, async p => {
      await folego(p, 'mensagens'); await p.vejo('Ao copiar, o acordo vai para o histórico, com nome, proposta e contato. O CPF não vai.'); assert.deepEqual(await salvos(p), []);
      await copiarMsg(p); await p.vejo('Registrado no histórico'); assert.match(await copiado(p), /^\*/);
      let [r, ...resto] = await salvos(p); const id = r.id;
      assert.deepEqual([resto.length, r.tipo, r.modalidade, r.status, r.cliente, r.valores.valor_total_juros, r.plano.length, r.criadoPorNome, r.rev, await versao(p)], [0, 'renegociacao', 'folego', 'realizado', { nome: 'Cliente Exemplo A', proposta: '10101', contato: '(11) 900000001' }, '300,00', 2, 'Atendente Exemplo', 1, 1]);
      assert.match(await p.na(() => teste.dados.equipeId), /^u[a-z0-9]{8,}$/); assert.equal(r.criadoPor, await p.na(() => teste.dados.equipeId));
      await copiarMsg(p); await p.vejo('Já estava no histórico'); assert.deepEqual([(await salvos(p)).length, await versao(p)], [1, 1]);
      // confirmação e pagamento não registram; a planilha, com o que foi preenchido depois, atualiza
      await clicar(p, '[data-seg="msg:pagamento"]'); await copiarMsg(p); assert.equal(await versao(p), 1);
      await ir(p, 'parcelas'); await clicar(p, '[data-acao=montar]'); await ir(p, 'planilha'); await clicar(p, '[data-acao=copiar-planilha]'); await p.vejo('Acordo copiado'); assert.equal(await versao(p), 1);   // aba Negociação
      await clicar(p, '[data-seg="aba:ren"]'); await p.vejo('Já estava no histórico'); await por(p, { obs_reneg: 'Observação da planilha' }); await p.vejo('Mudou depois do registro');
      await clicar(p, '[data-acao=copiar-planilha]'); await p.vejo('Histórico atualizado'); [r, ...resto] = await salvos(p);
      assert.deepEqual([resto.length, r.id, r.rev, r.valores.obs_reneg, r.revisoes[0].mudancas], [0, id, 2, 'Observação da planilha', [{ campo: 'Observação (todas as linhas)', de: '', para: 'Observação da planilha' }]]);
      // voltou atrás depois de registrar
      await ir(p, 'pedido'); await por(p, { res: 'solicitou' }); await ir(p, 'mensagens'); await clicar(p, '[data-seg="msg:grupo"]'); await p.vejo('Este acordo está no histórico como realizado'); await copiarMsg(p); assert.equal(await versao(p), 2);
    }));

    test('proposta que já está no histórico: pergunta antes de mexer', () => {
      const dia = Date.now() - 864e5, reg = (id, proposta) => ({ id, tipo: 'negociacao', modalidade: 'entrada', status: 'pendente', cliente: { nome: 'Cliente Exemplo', proposta, contato: '' }, valores: { proposta }, textos: { pedido: 'Pedido anterior', acordo: '', parcela: '' }, plano: [], obs: '', criadoEm: dia, criadoPor: 'u2', criadoPorNome: 'Outra Pessoa', atualizadoEm: dia, atualizadoPor: 'u2', atualizadoPorNome: 'Outra Pessoa', rev: 1, revisoes: [] });
      const itens = [reg('ac-a', '10101'), reg('ac-b', '10202')];
      return com({ ...base, historico: true, dados: { ...base.dados, equipeId: 'u1', equipeVersao: 7, mfAcordos: { versao: 1, itens } } }, async p => {
        await folego(p, 'mensagens'); await copiarMsg(p); await p.vejo('Já existe registro da proposta 10101'); await p.vejo('Renegociação (entrada + parcelas): Solicitação pendente'); await p.vejo('por Outra Pessoa.');
        assert.deepEqual([await salvos(p), await versao(p), await p.na(() => teste.copiados.length)], [itens, 7, 1]);   // copiou, e nada mudou no histórico
        await clicar(p, '[data-acao="registro:deixar"]'); await p.vejo('Este acordo não foi para o histórico'); assert.deepEqual(await salvos(p), itens);
        await copiarMsg(p); await clicar(p, '[data-acao="registro:atualizar"]'); await p.vejo('Histórico atualizado'); let l = await salvos(p);
        assert.deepEqual([l.length, l[0].id, l[0].rev, l[0].status, l[0].criadoPorNome, l[0].atualizadoPor, l[1], await versao(p)], [2, 'ac-a', 2, 'realizado', 'Outra Pessoa', 'u1', itens[1], 8]);
        // outra pessoa conclui no ER: não volta a ser realizado sem perguntar
        await p.na(() => Object.assign(teste.dados.mfAcordos.itens[0], { status: 'finalizado', rev: 3 })); await copiarMsg(p); await p.vejo('Acordo finalizado'); assert.equal((await salvos(p))[0].status, 'finalizado');
        await clicar(p, '[data-acao="registro:novo"]'); await p.vejo('Registrado no histórico'); l = await salvos(p); assert.deepEqual([l.length, l[0].status, l[2].cliente.proposta, l[2].rev], [3, 'finalizado', '10101', 1]);
      });
    });

    test('copia mesmo quando não dá para registrar, e diz o motivo', async () => {
      const nova = { versao: 2, itens: [] };
      await Promise.all([
        com({ ...base, historico: true, dados: { ...base.dados, equipeId: 'u1', mfAcordos: nova } }, async p => {
          await folego(p, 'mensagens'); await copiarMsg(p); await p.vejo('Copiado, mas não foi para o histórico O histórico foi salvo por uma versão mais nova do script.');
          assert.deepEqual(await p.na(() => [teste.copiados.length, teste.dados.mfAcordos, teste.dados.equipeVersao || 0]), [1, nova, 0]);
        }),
        com(base, async p => {
          await folego(p, 'mensagens', { contato: '123' }); await copiarMsg(p); await p.vejo('Copiado, mas não foi para o histórico. Preencha e copie de novo Número de contato válido'); assert.equal(await p.na(() => teste.copiados.length), 1);
        }),
        com({ ...base, cenario: { semCopia: true } }, async p => { await folego(p, 'mensagens'); await copiarMsg(p); await p.vejo('Não foi possível copiar.'); }),   // não copiou: não registra
      ]);
    });

    test('pedido do Fôlego e Renegociação fechada não vão para o histórico', () => com(base, async p => {
      await folego(p, 'pedido'); await por(p, { res: 'solicitou' }); await ir(p, 'mensagens'); assert.doesNotMatch(await p.na(() => teste.texto()), /histórico/); await copiarMsg(p);
      await ir(p, 'pedido'); await por(p, { mod: 'entrada' }); await por(p, { abrangencia_tipo: 'inteiro', valor_parcela_acordo: '200,00', quantidade_parcelas: '12' }); await ir(p, 'simulador'); await clicar(p, '[data-acao=usar]');
      await ir(p, 'parcelas'); await por(p, { paga_data: hoje(), paga_valor: '200,01' }); await clicar(p, '[data-acao=fechou]'); await ir(p, 'mensagens'); await copiarMsg(p); assert.match(await copiado(p), /ACORDO REALIZADO/);
    }));

    test('sem a chave PIX, a mensagem fica bloqueada e diz onde cadastrar', () => com({ clientes: de10() }, async p => {
      await comecar(p); await por(p, { abrangencia_tipo: 'inteiro', valor_parcela_acordo: '200,00', quantidade_parcelas: '12' }); await ir(p, 'simulador'); await clicar(p, '[data-acao=usar]');
      await ir(p, 'mensagens'); await clicar(p, '[data-seg="msg:pagamento"]'); await p.vejo('Configurações > Gerador de negociações'); await clicar(p, '[data-acao=copiar-msg]');
      assert.deepEqual(await p.na(() => [teste.copiados.length, teste.valor('#rn-msg')]), [0, '']);
      await ir(p, 'planilha'); await clicar(p, '[data-seg="aba:ren"]'); await p.vejo('Responsável pela negociação');   // sem o nome da equipe
    }));

    test('contrato sem a lista de parcelas: FPD em branco e editável', () => com({ clientes: de10({ semTabela: true }) }, async p => {
      await comecar(p); assert.deepEqual(await p.na(() => [teste.valor('#ac-fpd'), teste.um('#ac-fpd').tagName, teste.valor('#ac-valor_parcela')]), ['', 'SELECT', '']);
      await ir(p, 'simulador'); await p.vejo('Escolha o que foi renegociado');
    }));

    test('lista sem a 1ª parcela: FPD em branco e editável, com o motivo', () => {
      const clientes = de10({}); const c = clientes[0].contas[0].contratos[0] = contrato('70001', { valor: 28105, total: 10 }); c.parcelas.shift();
      return com({ ...base, clientes }, async p => {
        await comecar(p); assert.deepEqual(await p.na(() => [teste.valor('#ac-fpd'), teste.um('#ac-fpd').tagName]), ['', 'SELECT']);
        await p.na(() => { teste.um('[data-dobra=cliente]').open = true; }); await p.vejo('O ER não trouxe a 1ª parcela ou o vencimento dela: preencha.');
      });
    });

    // acordo com o Liberado completo, na etapa pedida
    const liberado = async (p, etapa) => {
      await comecar(p); await por(p, { abrangencia_tipo: 'inteiro', valor_parcela_acordo: '200,00', quantidade_parcelas: '12' }); await ir(p, 'simulador'); await clicar(p, '[data-acao=usar]'); await ir(p, etapa);
    };

    test('tratamento sem opção marcada: a confirmação espera a escolha', () => com(base, async p => {
      await liberado(p, 'mensagens'); await clicar(p, '[data-seg="msg:confirmacao"]'); await p.vejo('Para a mensagem, preencha Tratamento');
      await clicar(p, '[data-acao=copiar-msg]'); assert.deepEqual(await p.na(() => [teste.copiados.length, teste.valor('#rn-msg')]), [0, '']);
      await clicar(p, '[data-acao="tratar:Senhora"]'); await clicar(p, '[data-acao=copiar-msg]'); assert.match(await copiado(p), /^Senhora Cliente, conforme sua solicitação/);
      assert.deepEqual(await p.na(() => [...document.getElementById('parcela-ja').shadowRoot.querySelectorAll('[data-acao^=tratar]')].map(b => b.getAttribute('aria-pressed'))), ['false', 'true']);
    }));

    test('entrada paga: preenche a data da renegociação e avisa que a operação ainda é a do pedido', () => com(base, async p => {
      await liberado(p, 'parcelas'); await por(p, { paga_data: hoje(-1), paga_valor: '200,01' }); await p.vejo('A entrada está paga, mas a operação é “Cliente solicitou”');
      await ir(p, 'mensagens'); await p.vejo('A entrada está paga'); await clicar(p, '[data-acao=fechou]'); assert.match(await p.na(() => teste.valor('#rn-msg')), /^\*RENEGOCIAÇÃO — ACORDO REALIZADO\*/);
      assert.doesNotMatch(await p.na(() => teste.texto()), /A entrada está paga/); await ir(p, 'pedido'); assert.equal(await p.na(() => teste.valor('#ac-res')), 'fechou');
      const reneg = async () => { await ir(p, 'planilha'); await clicar(p, '[data-seg="aba:ren"]'); return p.na(() => teste.valor('#ac-data_reneg')); }, paga = async d => { await ir(p, 'parcelas'); await por(p, { paga_data: d }); };
      assert.equal(await reneg(), hoje(-1)); await p.vejo('Vem com a data da entrada paga: confira.');
      await paga(hoje()); assert.equal(await reneg(), hoje());   // acompanha
      await por(p, { data_reneg: hoje(-3) }); await paga(hoje(-1)); assert.equal(await reneg(), hoje(-3));   // o que a pessoa digitou fica
      await por(p, { data_reneg: '' }); await paga(hoje()); assert.equal(await reneg(), '');
    }));

    test('texto da planilha apagado vai em branco, como na tela; "Gerar textos" traz de volta', () => com(base, async p => {
      await liberado(p, 'planilha'); const acordo = async () => { await clicar(p, '[data-acao=copiar-planilha]'); return (await copiado(p)).split('\t')[17]; };
      assert.match(await acordo(), /^Prosseguimos com 12 parcelas/);
      await p.na(() => teste.digitar('#tx-acordo', '')); await p.vejo('Você apagou, e vai em branco: Acordo Realizado.'); assert.equal(await acordo(), ''); assert.equal(await p.na(() => teste.valor('#tx-acordo')), '');
      await p.na(() => teste.digitar('#tx-pedido', '')); await clicar(p, '[data-acao=copiar-planilha]'); await p.vejo('Os textos estão em branco Você apagou os dois.');
      await clicar(p, '[data-acao=textos]'); assert.match(await acordo(), /^Prosseguimos com 12 parcelas/);
    }));

    test('prazo do contrato diferente da lista: avisa no simulador', () => com({ ...base, clientes: de10({ prazo: 12 }) }, async p => {
      await comecar(p); await por(p, { abrangencia_tipo: 'inteiro' }); await ir(p, 'simulador'); await p.vejo('O contrato diz 12 e a lista do ER traz 10.');
    }));

    test('limite de dias: muda o cálculo, não é guardado', () => com(base, async p => {
      await comecar(p); await por(p, { data_escolhida: hoje(20) }); await p.vejo('A data escolhida é o 21º dia do prazo e o limite é 20.');
      await clicar(p, '[data-acao=config]'); await p.vejo('Vale até recarregar a página: ainda não é guardado.'); await p.na(() => teste.digitar('#cfg-limite', '25'));
      await p.na(() => teste.clicar('.rn-passos [data-acao=config]')); await p.vejo('A data escolhida está dentro do limite de 25 dias');
    }));

    const contato = (p, i) => p.ate(f => teste.valor('#rn-contato') === f, '(11) 90000000' + (i + 1));

    test('troca de conversa: guarda o acordo sem mostrar nada dele; ao voltar, retoma na mesma etapa, sem consultar o ER', () => com(base, async p => {
      await comecar(p); await por(p, { abrangencia_tipo: 'inteiro', valor_parcela_acordo: '200,00', quantidade_parcelas: '12' }); await ir(p, 'simulador'); await clicar(p, '[data-acao=usar]'); await p.vejo('Vale para mensagens');
      await abrir(p, 1); await contato(p, 1); await p.vejo('Acordos em andamento (1)');
      assert.doesNotMatch(await p.na(() => teste.texto()), /Exemplo A|10101/); assert.equal(await p.na(() => !!teste.um('[data-acao^=copiar], [data-copiar], #rn-msg')), false);
      const antes = (await pedidos(p)).length;
      await abrir(p, 0); await p.ate(() => teste.valor('#ac-aceita_valor_parcela') === '200,01');
      assert.doesNotMatch(await p.na(() => teste.texto()), /outra conversa/); assert.equal((await pedidos(p)).length, antes);
      await abrir(p, 1); await contato(p, 1); await p.vejo('Acordos em andamento (1)');   // voltar para a lista não duplica
    }));

    test('acordo copiado também fica guardado: o cliente só paga depois', () => com(base, async p => {
      await comecar(p); await por(p, { valor_parcela_acordo: '200,00' }); await clicar(p, '[data-acao=ver-negociacao]'); await clicar(p, '[data-acao=copiar-planilha]'); await p.vejo('Acordo copiado');
      await abrir(p, 1); await contato(p, 1); await clicar(p, '[data-acao=guardados]'); await p.vejo('Acordo copiado');
      await abrir(p, 0); await p.vejo('1 linha, 30 colunas.'); await p.vejo('Acordo copiado'); await ir(p, 'pedido'); assert.equal(await p.na(() => teste.valor('#ac-valor_parcela_acordo')), '200,00');
      await por(p, { valor_parcela_acordo: '210,00' }); await abrir(p, 1); await contato(p, 1); await clicar(p, '[data-acao=guardados]'); await p.vejo('Mudou depois de copiar');
      assert.equal((await pedidos(p)).filter(r => r === 'BuscaCartao').length, 1);   // um protocolo só
    }));

    test('dois acordos ao mesmo tempo: cada um volta na conversa dele, sem misturar', () => com({ ...base, clientes: [...de10(), outro] }, async p => {
      await comecar(p); await por(p, { valor_parcela_acordo: '200,00' }); await comecar(p, 1, CPF.b); await por(p, { valor_parcela_acordo: '150,00' });
      assert.deepEqual(await p.na(() => ['proposta', 'nome', 'contato', 'valor_parcela'].map(k => teste.valor('#ac-' + k))), ['10200', 'Cliente Exemplo B', '(11) 900000002', '200,00']);
      await abrir(p, 0); await p.ate(() => teste.valor('#ac-valor_parcela_acordo') === '200,00');
      assert.deepEqual(await p.na(() => ['proposta', 'nome', 'contato', 'valor_parcela'].map(k => teste.valor('#ac-' + k))), ['10101', 'Cliente Exemplo A', '(11) 900000001', '281,05']);
      await abrir(p, 1); await p.ate(() => teste.valor('#ac-valor_parcela_acordo') === '150,00');
      await abrir(p, 2); await contato(p, 2); await p.vejo('Acordos em andamento (2)');
    }));

    test('lista de acordos: só mostra os clientes no clique; continua e descarta', () => com(base, async p => {
      await comecar(p); await por(p, { valor_parcela_acordo: '200,00' }); await abrir(p, 1); await contato(p, 1);
      await clicar(p, '[data-acao=guardados]'); await p.vejo('Cliente Exemplo A Proposta 10101, em Pedido. Contato: Contato A, (11) 900000001.'); await p.vejo('Não copiado');
      await clicar(p, '[data-retomar]'); await p.vejo('Este acordo é de outra conversa Contato: Contato A, (11) 900000001.'); assert.equal(await p.na(() => teste.valor('#ac-contato')), '(11) 900000001');
      await clicar(p, '[data-acao=ver-ficha]'); await p.vejo('Esta ficha é de outra conversa'); assert.equal(await p.na(() => teste.valor('#rn-contato')), '(11) 900000001');
      await clicar(p, '[data-acao=nova]'); await p.vejo('Busque por CPF, proposta ou nome.'); assert.equal(await p.na(() => teste.valor('#rn-contato')), '(11) 900000002');   // guarda; o contato é o da conversa aberta
      await clicar(p, '[data-descartar]'); await p.vejo('Acordo não copiado'); await clicar(p, '[data-acao=continuar]'); await p.vejo('O que o cliente solicitou');
      await abrir(p, 2); await contato(p, 2); assert.doesNotMatch(await p.na(() => teste.texto()), /Exemplo A|10101/);   // a lista fecha ao trocar de conversa
      await clicar(p, '[data-acao=guardados]'); await clicar(p, '[data-descartar]'); await clicar(p, '[data-acao=descartar]'); await p.ate(() => !!teste.um('#rn-valor'));
      assert.doesNotMatch(await p.na(() => teste.texto()), /Exemplo A|10101|Acordo/);
    }));

    test('contato com o mesmo nome e outro telefone não retoma o acordo', () => com({ ...base, conversas: [CONVERSAS[0], CONVERSAS[1], { ...CONVERSAS[1], nome: 'Contato A', fone: '5511900000003' }] }, async p => {
      await comecar(p); await por(p, { valor_parcela_acordo: '200,00' }); await abrir(p, 1); await contato(p, 1);
      await abrir(p, 2); await contato(p, 2); await p.dormir(1500); await p.vejo('Acordos em andamento (1)'); assert.doesNotMatch(await p.na(() => teste.texto()), /Exemplo A|Esta conversa tem um acordo/);
    }));

    test('voltou e começou a digitar antes do telefone: não troca a tela, oferece o acordo', () => com({ ...base, conversas: [{ ...CONVERSAS[0], tempos: [40, 1200, 300] }, CONVERSAS[1]] }, async p => {
      await comecar(p); await por(p, { valor_parcela_acordo: '200,00' }); await abrir(p, 1); await contato(p, 1);
      await abrir(p, 0); await p.ate(() => document.querySelector('.nome').textContent === 'Contato A' && teste.valor('#rn-contato') === ''); await p.na(() => teste.digitar('#rn-valor', '000'));
      await p.vejo('Esta conversa tem um acordo Cliente Exemplo A. Proposta 10101, em Pedido.'); assert.equal(await p.na(() => teste.valor('#rn-valor')), '000');
      await clicar(p, '[data-acao=retomar]'); await p.ate(() => teste.valor('#ac-valor_parcela_acordo') === '200,00');
    }));

    test('novo atendimento encerra o acordo copiado; sem copiar, pergunta', () => com(base, async p => {
      await comecar(p); await por(p, { valor_parcela_acordo: '200,00' }); await clicar(p, '[data-acao=ver-negociacao]'); await clicar(p, '[data-acao=novo]'); await p.vejo('Você vai sair deste cliente.');
      await clicar(p, '[data-acao=continuar]'); await p.vejo('1 linha, 30 colunas.'); await clicar(p, '[data-acao=copiar-planilha]'); await p.vejo('Acordo copiado');
      await clicar(p, '[data-acao=novo]'); await p.vejo('Busque por CPF, proposta ou nome.'); assert.doesNotMatch(await p.na(() => teste.texto()), /Exemplo A|10101|Acordos em andamento/);
    }));

    test('um acordo por conversa: outra busca guarda; começar outro pergunta antes', () => com({ ...base, clientes: [...de10(), outro] }, async p => {
      await comecar(p); await por(p, { valor_parcela_acordo: '200,00' }); await clicar(p, '[data-acao=ver-ficha]'); await clicar(p, '[data-acao=nova]'); await p.vejo('Esta conversa tem um acordo');
      await p.na(v => { teste.digitar('#rn-valor', v); teste.clicar('#rn-buscar'); }, CPF.b); await p.vejo('Cliente Exemplo B'); await clicar(p, '[data-acao=parcelas]'); await p.vejo('Contrato 70002'); await clicar(p, '[data-acao=iniciar]');
      await p.vejo('Já há um acordo em andamento Cliente Exemplo A Proposta 10101, contrato 70001. Ainda não copiado.'); await clicar(p, '[data-acao=descartar]'); await p.vejo('contrato 70002');
      assert.equal(await p.na(() => teste.valor('#ac-valor_parcela_acordo')), ''); await abrir(p, 1); await contato(p, 1); await p.vejo('Acordos em andamento (1)');
    }));

    test('limite de dias: o acordo guardado continua com o dele', () => com(base, async p => {
      await comecar(p); await por(p, { data_escolhida: hoje(20) }); await p.vejo('o limite é 20'); await abrir(p, 1); await contato(p, 1);
      await clicar(p, '[data-acao=config]'); await p.vejo('ficam com o limite que já tinham'); await p.na(() => teste.digitar('#cfg-limite', '25')); await p.na(() => teste.clicar('.rn-passos [data-acao=config]'));
      await abrir(p, 0); await p.vejo('A data escolhida é o 21º dia do prazo e o limite é 20.'); await clicar(p, '[data-acao=config]'); assert.equal(await p.na(() => teste.valor('#cfg-limite')), '20');
    }));

    test('abrir outra conta do CAC não perde o acordo', () => com({ ...base, clientes: [cliente('10101', { contas: [{ conta: '9001', contratos: [contrato('70001')] }, { conta: '9002', contratos: [contrato('70002')] }] })] }, async p => {
      await abrir(p, 0); await p.ate(() => teste.valor('#rn-contato') === '(11) 900000001'); await p.na(v => { teste.digitar('#rn-valor', v); teste.clicar('#rn-buscar'); }, CPF.a); await p.vejo('Fonte: ER');
      await clicar(p, '[data-acao=parcelas]'); await p.vejo('2 contas'); await clicar(p, '[data-conta="0"]'); await p.vejo('Contrato 70001'); await clicar(p, '[data-acao=iniciar]'); await por(p, { valor_parcela_acordo: '200,00' });
      await clicar(p, '[data-acao=ver-ficha]'); await clicar(p, '[data-acao=contas]'); await p.vejo('2 contas'); await p.vejo('Continuar acordo');
      await clicar(p, '[data-conta="1"]'); await p.vejo('Contrato 70002'); await clicar(p, '[data-acao=iniciar]'); await p.vejo('Já há um acordo em andamento');
      await clicar(p, '[data-acao=continuar]'); await p.vejo('contrato 70001'); assert.equal(await p.na(() => teste.valor('#ac-valor_parcela_acordo')), '200,00');
    }));

    test('se a cópia falhar, avisa e o acordo continua como não copiado', () => com({ ...base, cenario: { semCopia: true } }, async p => {
      await comecar(p); await por(p, { valor_parcela_acordo: '200,00' }); await clicar(p, '[data-acao=ver-negociacao]'); await clicar(p, '[data-acao=copiar-planilha]'); await p.vejo('Não foi possível copiar. Tente de novo.');
      await abrir(p, 1); await contato(p, 1); await clicar(p, '[data-acao=guardados]'); await p.vejo('Não copiado');
    }));
  });

  for (const quebrado of [false, true]) test('a análise e o encerramento com IA continuam na página' + (quebrado ? ', mesmo se o painel falhar ao abrir' : ''), () => com({ dados: quebrado ? { quebrar: 'rnPos' } : {} }, async p => {
    await abrir(p, 0); await p.ate(() => /Analisar \(IA\)/.test(document.body.innerText) && /Encerrar com IA/.test(document.body.innerText));
    assert.equal(await p.na(() => document.querySelectorAll('#parcela-ja').length), quebrado ? 0 : 1);
  }));
});
