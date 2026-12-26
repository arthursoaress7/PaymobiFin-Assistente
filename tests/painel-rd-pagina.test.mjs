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
      await ficha(p); await ver(p); await p.vejo('Em dia');
      assert.equal(await resumo(p), 'Valor da parcela R$ 100,00 Parcelas em atraso 0 Dias de atraso 0 Vencimento mais antigo —');
      await p.vejo('O cliente tem 2 contratos. Confira qual está em negociação.');
      assert.deepEqual(await p.na(() => [...teste.um('#rn-contrato').options].map(o => o.text)), ['70001, de 10/08/2026, 12 parcelas', '70002, de 10/08/2026, 12 parcelas']);
      await p.na(() => teste.digitar('#rn-contrato', '1')); await p.vejo('Em atraso');
      assert.match(await resumo(p), /R\$ 1\.284,50 Parcelas em atraso 2 Dias de atraso 35/);
      const l = await p.na(() => [...teste.um('.rn-tabela tbody').rows].slice(0, 4).map(r => [...r.cells].map(c => c.textContent)));
      assert.deepEqual(l.map(x => [x[0], x[2], x[4]]), [['1', '1.284,50', '1.284,50'], ['2', '1.284,50', '1.284,50'], ['3', '1.284,50', '40,00'], ['4', '1.284,50', '—Sem pagamento']]);
      assert.equal((await cac(p)).filter(r => r === 'BuscaCartao').length, 1);   // trocar de contrato não consulta de novo
    }));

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

  for (const quebrado of [false, true]) test('a análise e o encerramento com IA continuam na página' + (quebrado ? ', mesmo se o painel falhar ao abrir' : ''), () => com({ dados: quebrado ? { quebrar: 'rnPos' } : {} }, async p => {
    await abrir(p, 0); await p.ate(() => /Analisar \(IA\)/.test(document.body.innerText) && /Encerrar com IA/.test(document.body.innerText));
    assert.equal(await p.na(() => document.querySelectorAll('#parcela-ja').length), quebrado ? 0 : 1);
  }));
});
