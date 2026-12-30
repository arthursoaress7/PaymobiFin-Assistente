// Interface do painel Parcela Já: barras presas, foco, etapas, plano em linhas, duplo clique e motivo do bloqueio. Rodar com: node --test
// Em página simulada (ver tests/pagina-simulada.mjs). Sem Chrome nem Edge, estes testes são pulados. Só dados fictícios.
import test, { before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import { abrirNavegador, navegador, conversa, cliente, contrato, CPF } from './pagina-simulada.mjs';

describe('interface do painel no RD', { skip: !navegador && 'sem Chrome nem Edge neste computador' }, () => {
  let nav;
  before(async () => { nav = await abrirNavegador(); });
  after(() => nav && nav.fechar());

  const base = { altura: 650, dados: { equipeNome: 'Atendente Exemplo', negPagamento: { pix: 'chave-ficticia' } }, conversas: [conversa('Contato A', '5511900000001', ['É ' + CPF.a])] };
  const de10 = extra => [cliente('10101', { contas: [{ conta: '9001', contratos: [contrato('70001', { valor: 28105, total: 10, pagas: 3, ...extra })] }] })];
  async function com(opcoes, fazer) {
    const p = await nav.pagina({ clientes: de10(), ...base, ...opcoes });
    try { await fazer(p); assert.deepEqual(await p.na(() => teste.erros), []); assert.deepEqual(p.rede, []); } finally { await p.fechar(); }
  }
  const clicar = (p, s) => p.na(x => teste.clicar(x), s);
  const ir = (p, k) => clicar(p, `[data-acao="et:${k}"]`);
  const por = (p, campos) => p.na(cs => Object.entries(cs).forEach(([k, v]) => teste.digitar('#ac-' + k, v)), campos);
  const rolar = (p, y) => p.na(v => { teste.um('.rn-corpo').scrollTop = v; }, y);
  const etapa = p => p.na(() => teste.texto('.rn-titulo'));
  const hoje = () => { const x = new Date(); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  const ficha = async p => {
    await p.na(() => teste.abrir(0)); await p.ate(() => teste.valor('#rn-contato') === '(11) 900000001');
    await p.na(v => { teste.digitar('#rn-valor', v); teste.clicar('#rn-buscar'); }, CPF.a); await p.vejo('Fonte: ER');
  };
  const acordo = async p => { await ficha(p); await clicar(p, '[data-acao=parcelas]'); await p.vejo('Parcelas consultadas às'); await clicar(p, '[data-acao=iniciar]'); };
  const liberado = async p => { await acordo(p); await por(p, { abrangencia_tipo: 'inteiro', valor_parcela_acordo: '200,00', quantidade_parcelas: '12' }); await ir(p, 'simulador'); await clicar(p, '[data-acao=usar]'); };
  const montado = async p => { await liberado(p); await ir(p, 'parcelas'); await por(p, { paga_data: hoje(), paga_valor: '200,01' }); await clicar(p, '[data-acao=montar]'); await p.vejo('12 linhas montadas'); };
  // o elemento está entre o cabeçalho e o rodapé, sem nada por cima?
  const aVista = (p, s) => p.na(x => {
    const c = q => teste.um(q).getBoundingClientRect(), r = x ? c(x) : teste.um('.rn-corpo').getRootNode().activeElement.getBoundingClientRect();
    return r.top >= c('.rn-cabeca').bottom - 1 && r.bottom <= c('.rn-passos').top + 1;
  }, s || '');
  // mouse de verdade no meio do elemento: vezes = 2 é o duplo clique
  async function mouse(p, s, vezes = 1) {
    const [x, y] = await p.na(q => { const r = teste.um(q).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, s);
    for (let n = 1; n <= vezes; n++) for (const type of ['mousePressed', 'mouseReleased']) await p.cdp('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: n });
  }

  // aperta no meio do elemento, anda dx e dy com o botão apertado e solta
  async function arrastar(p, s, dx, dy) {
    const [x, y] = await p.na(q => { const r = teste.um(q).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, s);
    const m = (type, i, buttons) => p.cdp('Input.dispatchMouseEvent', { type, x: x + dx * i, y: y + dy * i, button: 'left', buttons, clickCount: 1 });
    await m('mousePressed', 0, 1); for (const i of [0.25, 0.5, 0.75, 1]) await m('mouseMoved', i, 1); await m('mouseReleased', 1, 0);
  }

  test('minimizado, o painel também é arrastado; o clique continua abrindo', () => com({}, async p => {
    const onde = s => p.na(q => { const r = teste.um(q).getBoundingClientRect(); return [r.left, r.top, innerWidth - r.right, innerHeight - r.bottom].map(Math.round); }, s);
    const fechado = () => p.na(() => !teste.um('.rn-reabrir').hidden && teste.um('.rn-moldura').hidden), salva = () => p.na(() => teste.dados.rnPos), B = '.rn-reabrir';
    const noCanto = async () => assert.ok((await onde(B)).slice(2).every(v => v === 8 || v === 9), 'fora do canto: ' + await onde(B));   // 8px de folga; a largura do botão tem fração
    await clicar(p, '[data-acao=minimizar]'); assert.ok(await fechado());
    const antes = await onde(B); await arrastar(p, B, -300, 200);
    const depois = await onde(B); assert.deepEqual(depois.slice(0, 2), [antes[0] - 300, antes[1] + 200]);
    assert.ok(await fechado(), 'soltar não abre'); assert.deepEqual(await salva(), { x: depois[0], y: depois[1] });
    // a mão treme um pouco no clique: abre, e o lugar não muda
    await arrastar(p, B, 1, 1); assert.ok(!(await fechado())); assert.equal((await onde('.rn-moldura'))[0], depois[0]); assert.deepEqual(await salva(), { x: depois[0], y: depois[1] });
    // minimizado de novo, volta para onde foi deixado
    await clicar(p, '[data-acao=minimizar]'); assert.deepEqual(await onde(B), depois);
    // não sai da janela. Aberto dali, o painel cabe inteiro; minimizado, o botão volta para o canto
    await arrastar(p, B, 3000, 3000); await noCanto();
    await mouse(p, B); assert.ok(!(await fechado())); assert.ok((await onde('.rn-moldura')).every(v => v >= 8), 'fora da janela');
    await clicar(p, '[data-acao=minimizar]'); await noCanto();
    // teclado: a seta move 16px, sem abrir; Enter abre, mesmo logo depois de arrastar
    const canto = await onde(B); await p.tecla('ArrowLeft'); await p.tecla('ArrowUp');
    assert.deepEqual((await onde(B)).slice(0, 2), [canto[0] - 16, canto[1] - 16]); assert.ok(await fechado()); assert.deepEqual(await salva(), { x: canto[0] - 16, y: canto[1] - 16 });
    await arrastar(p, B, -100, -100); assert.ok(await fechado());
    for (const type of ['keyDown', 'keyUp']) await p.cdp('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, ...(type === 'keyDown' && { text: '\r' }) });
    assert.ok(!(await fechado()), 'Enter abre');
  }));

  test('página recarregada: o botão continua onde foi deixado, e o painel abre dali', () => com({ dados: { ...base.dados, rnPos: { x: 590, y: 230 }, rnMin: true } }, async p => {
    const onde = s => p.na(q => { const r = teste.um(q).getBoundingClientRect(); return [r.left, r.top].map(Math.round); }, s);
    assert.ok(await p.na(() => !teste.um('.rn-reabrir').hidden)); assert.deepEqual(await onde('.rn-reabrir'), [590, 230]);
    await mouse(p, '.rn-reabrir'); assert.deepEqual(await onde('.rn-moldura'), [590, 230]);
  }));

  test('aberto, o painel é arrastado pelo topo; os botões do topo não arrastam', () => com({}, async p => {
    const onde = () => p.na(() => { const r = teste.um('.rn-moldura').getBoundingClientRect(); return [r.left, r.top].map(Math.round); });
    const antes = await onde(); await arrastar(p, '.pj-painel__topo h3', -250, 60);
    assert.deepEqual(await onde(), [antes[0] - 250, antes[1] + 60]); assert.deepEqual(await p.na(() => teste.dados.rnPos), { x: antes[0] - 250, y: antes[1] + 60 });
    await arrastar(p, '[data-acao=minimizar]', -100, 0); assert.deepEqual(await onde(), [antes[0] - 250, antes[1] + 60]);
  }));

  test('cliente, etapas e ação principal ficam à vista com a tela rolada; no painel baixo, rolam junto', () => com({}, async p => {
    await acordo(p);
    const medir = () => p.na(() => { const [corpo, cima, baixo] = ['.rn-corpo', '.rn-cabeca', '.rn-passos'].map(s => teste.um(s).getBoundingClientRect()); return { rola: teste.um('.rn-corpo').scrollTop, cima: Math.round(cima.top - corpo.top), baixo: Math.round(corpo.bottom - baixo.bottom) }; });
    for (const y of [0, 200, 9999]) { await rolar(p, y); const m = await medir(); assert.deepEqual([m.cima, m.baixo], [0, 0], 'rolagem ' + y); if (y) assert.ok(m.rola > 0); }
    assert.match(await p.na(() => teste.texto('.rn-cabeca')), /^Cliente Exemplo A Proposta 10101, contrato 70001/);
    assert.equal(await p.na(() => teste.texto('.rn-passos')), 'Ir para Simulador');
    await p.tamanho(1366, 400); await p.ate(() => getComputedStyle(teste.um('.rn-cabeca')).position === 'static');
    await rolar(p, 200); assert.ok((await medir()).cima < 0);
    await p.tamanho(1366, 650); await p.ate(() => getComputedStyle(teste.um('.rn-cabeca')).position === 'sticky');
  }));

  test('o campo em foco e o texto digitado não ficam atrás das barras', () => com({}, async p => {
    await liberado(p); await ir(p, 'pedido');
    const tab = async (modifiers = 0) => { for (const type of ['keyDown', 'keyUp']) await p.cdp('Input.dispatchKeyEvent', { type, key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, modifiers }); };
    await p.na(() => teste.um('#ac-res').focus());
    const vistos = [];
    for (const [modifiers, ultimo] of [[0, 'ac-observacoes'], [8, 'ac-res']]) for (let i = 0; i < 25; i++) {
      await tab(modifiers); const id = await p.na(() => teste.um('.rn-corpo').getRootNode().activeElement.id);
      assert.ok(await aVista(p), id + ' coberto'); vistos.push(id); if (id === ultimo) break;
    }
    for (const id of ['ac-observacoes', 'ac-res']) assert.ok(vistos.includes(id), id);
    // mensagem comprida: aparece inteira, sem rolagem própria, e a tela acompanha o cursor
    await ir(p, 'mensagens'); await clicar(p, '[data-seg="msg:pagamento"]');
    assert.equal(await p.na(() => { const t = teste.um('#rn-msg'); return t.scrollHeight - t.clientHeight; }), 0);
    await p.na(() => { const t = teste.um('#rn-msg'); t.focus({ preventScroll: true }); t.setSelectionRange(t.value.length, t.value.length); }); await rolar(p, 0);
    await p.cdp('Input.insertText', { text: ' Obrigado.' });
    // a última linha acaba antes da borda de baixo do campo: 1px de borda e 8px de espaço
    await p.ate(() => teste.um('#rn-msg').getBoundingClientRect().bottom - 9 <= teste.um('.rn-passos').getBoundingClientRect().top);
  }));

  test('etapas: no painel estreito só a atual diz o nome; no largo, todas', () => com({}, async p => {
    await acordo(p); await ir(p, 'mensagens');
    const nomes = () => p.na(() => [...teste.um('.rn-etapas').querySelectorAll('span')].filter(x => x.getBoundingClientRect().width > 1).map(x => x.textContent));
    assert.deepEqual(await nomes(), ['Mensagens']);
    assert.deepEqual(await p.na(() => [...teste.um('.rn-etapas').querySelectorAll('button')].map(b => b.getAttribute('aria-label'))), ['1. Pedido', '2. Simulador', '3. Liberado', '4. Mensagens', '5. Parcelas', '6. Planilha']);
    await p.na(() => { teste.um('[data-alca=e]').focus(); });   // a seta alarga o painel, 16px por vez
    for (let i = 0; i < 15; i++) await p.tecla('ArrowLeft');
    assert.deepEqual(await nomes(), ['Pedido', 'Simulador', 'Liberado', 'Mensagens', 'Parcelas', 'Planilha']);
  }));

  test('duplo clique no rodapé não aciona o botão que aparece no lugar', () => com({}, async p => {
    await acordo(p); await por(p, { abrangencia_tipo: 'inteiro', valor_parcela_acordo: '200,00', quantidade_parcelas: '12' });
    await mouse(p, '.rn-passos [data-acao="et:simulador"]', 2); assert.equal(await etapa(p), 'Simulador');   // "Usar no Liberado" está no mesmo lugar
    await mouse(p, '[data-acao=usar]'); assert.equal(await etapa(p), 'Liberado');                          // um clique normal vale
    await ir(p, 'parcelas'); await por(p, { paga_data: hoje(), paga_valor: '200,01' });
    await mouse(p, '.rn-passos [data-acao=montar]', 2); assert.equal(await etapa(p), 'Parcelas'); await p.vejo('12 linhas montadas');
    await mouse(p, '.rn-passos [data-acao="et:planilha"]'); assert.equal(await etapa(p), 'Planilha');
  }));

  test('duplo clique em "Descartar" tira só um acordo da lista: o de baixo sobe para o mesmo lugar', () => com({
    altura: 1000, clientes: [...de10(), cliente('10200', { cpf: CPF.b, nome: 'Cliente Exemplo B', contas: [{ conta: '9002', contratos: [contrato('70002', { valor: 20000, total: 10, pagas: 3 })] }] })],
    conversas: ['a', 'b', ''].map((x, i) => conversa('Contato ' + (i + 1), '551190000000' + (i + 1), [x ? 'É ' + CPF[x] : 'Oi']))
  }, async p => {
    const abrir = async i => { await p.na(n => teste.abrir(n), i); await p.ate(f => teste.valor('#rn-contato') === f, '(11) 90000000' + (i + 1)); };
    for (const [i, x] of ['a', 'b'].entries()) {
      await abrir(i); await p.na(v => { teste.digitar('#rn-valor', v); teste.clicar('#rn-buscar'); }, CPF[x]); await p.vejo('Fonte: ER');
      await clicar(p, '[data-acao=parcelas]'); await p.vejo('Parcelas consultadas às'); await clicar(p, '[data-acao=iniciar]'); await por(p, { valor_parcela_acordo: '200,00' });
      await clicar(p, '[data-acao=ver-negociacao]'); await clicar(p, '[data-acao=copiar-planilha]'); await p.vejo('Acordo copiado');
    }
    await abrir(2); await clicar(p, '[data-acao=guardados]'); await mouse(p, '[data-descartar]', 2);
    await p.dormir(200); await p.vejo('Acordos em andamento (1)'); await p.vejo('Cliente Exemplo A');
  }));

  test('o conteúdo cresce enquanto a pessoa digita: o painel não sai do lugar nem da janela', () => com({}, async p => {
    await liberado(p); await ir(p, 'parcelas');
    const caixa = () => p.na(() => { const r = teste.um('.rn-moldura').getBoundingClientRect(); return [r.top, innerHeight - r.bottom, teste.um('.rn-corpo').scrollHeight].map(Math.round); });
    const antes = await caixa(); await por(p, { paga_data: hoje(), paga_valor: '200,01' }); await p.vejo('Mudar para “Cliente fechou”');   // o aviso aparece
    const depois = await caixa(); assert.ok(depois[2] > antes[2] + 50); assert.equal(depois[0], antes[0]); assert.ok(depois[1] >= 8, 'fora da janela: ' + depois);
    await clicar(p, '[data-acao=montar]'); assert.ok((await caixa())[1] >= 8);
  }));

  test('ficha: o rodapé leva das parcelas ao acordo', () => com({}, async p => {
    const passos = () => p.na(() => teste.texto('.rn-passos'));
    await ficha(p); assert.equal(await passos(), 'Veja as parcelas para iniciar um acordo. A consulta abre um protocolo no ER. Ver parcelas');
    await p.na(() => { teste.clicar('[data-acao=parcelas]'); }); assert.match(await passos(), /Consultando parcelas…$/);
    await p.vejo('Parcelas consultadas às'); assert.equal(await passos(), 'Iniciar acordo');
    await clicar(p, '[data-acao=iniciar]'); await clicar(p, '[data-acao=ver-ficha]'); assert.equal(await passos(), 'Continuar acordo');
    await clicar(p, '[data-acao=continuar]'); assert.equal(await etapa(p), 'Pedido');
  }));

  test('plano: montado, vem para a vista; cada linha abre os campos, resume o que foi digitado e, com problema, reabre sozinha', () => com({}, async p => {
    await montado(p);
    const linha = i => p.na(n => { const li = teste.um('.rn-plano').children[n]; return [li.classList.contains('rn-aberta'), li.firstElementChild.getAttribute('aria-expanded'), li.firstElementChild.innerText.replace(/\s+/g, ' ').trim()]; }, i);
    assert.ok(await aVista(p, '[data-linha="0"]'));
    assert.match((await linha(0))[2], /^Linha 1 \d\d\/\d\d\/\d{4} R\$ 200,01 Efetivado \(Entrada\)$/);
    for (const i of [0, 11]) assert.deepEqual((await linha(i)).slice(0, 2), [false, 'false']);
    await clicar(p, '[data-linha="3"]'); assert.deepEqual((await linha(3)).slice(0, 2), [true, 'true']);
    await p.na(() => { teste.digitar('#pl-3-valor', '210,5'); teste.digitar('#pl-3-venc', '2030-01-15'); });
    assert.match((await linha(3))[2], /^Linha 4 15\/01\/2030 R\$ 210,50 Em Aberto$/);
    await p.na(() => teste.digitar('#pl-3-valor', 'abc')); assert.match((await linha(3))[2], /Inválido/); await p.vejo('Linha 4: valor inválido');
    await clicar(p, '[data-linha="3"]'); assert.equal((await linha(3))[0], false);   // fechar é da pessoa
    // só com o problema, sem a escolha da pessoa: aberta
    await clicar(p, '[data-acao=montar]'); await clicar(p, '[data-linha="5"]'); await p.na(() => teste.digitar('#pl-5-venc', ''));
    assert.match((await linha(5))[2], /^Linha 6 Sem data/); await p.vejo('Linha 6');
    await ir(p, 'planilha'); await ir(p, 'parcelas');
    assert.deepEqual((await linha(5)).slice(0, 2), [true, 'true']); assert.equal((await linha(3))[0], false);
  }));

  test('botão bloqueado: o clique mostra e anuncia o motivo', () => com({ clientes: de10({ parciais: [10000] }) }, async p => {
    const bloqueado = async (botao, motivo, texto) => {
      await rolar(p, 9999); await p.na(() => { teste.um('#rn-fala').textContent = ''; });
      assert.equal(await p.na(s => teste.um(s).getAttribute('aria-disabled'), botao), 'true');
      await clicar(p, botao); assert.ok(await aVista(p, `[data-vivo=${motivo}]`), motivo); await p.ate(t => teste.um('#rn-fala').textContent.includes(t), texto);
    };
    await acordo(p); await por(p, { abrangencia_tipo: 'inteiro', valor_parcela_acordo: '200,00', quantidade_parcelas: '12' }); await ir(p, 'simulador');
    await bloqueado('[data-acao=usar]', 'parciais', 'pagamento parcial'); assert.equal(await etapa(p), 'Simulador');
    await clicar(p, '[data-acao="parcial:4:descartar"]'); await clicar(p, '[data-acao=usar]'); assert.equal(await etapa(p), 'Liberado');
    await ir(p, 'mensagens'); await clicar(p, '[data-seg="msg:confirmacao"]'); await bloqueado('[data-acao=copiar-msg]', 'avisoMensagem', 'Tratamento');
    await ir(p, 'planilha'); await clicar(p, '[data-seg="aba:ren"]'); await bloqueado('[data-acao=copiar-planilha]', 'faltaPlanilha', 'Montar as parcelas');
    await ir(p, 'liberado'); await por(p, { aceita_quantidade_parcelas: '' }); await ir(p, 'parcelas'); await bloqueado('[data-acao=montar]', 'situacaoPlano', 'Quantidade de parcelas');
    assert.deepEqual(await p.na(() => teste.copiados), []);
  }));

  test('depois de copiar, "Novo atendimento" fica no rodapé; se o acordo mudar, volta para o fim da tela', () => com({}, async p => {
    await liberado(p); await ir(p, 'planilha');
    const onde = () => p.na(() => [...teste.um('.rn-corpo').querySelectorAll('[data-acao=novo]')].map(b => !!b.closest('.rn-passos')));
    assert.deepEqual(await onde(), [false]);
    await clicar(p, '[data-acao=copiar-planilha]'); await p.vejo('Acordo copiado'); assert.deepEqual(await onde(), [true]);
    await p.na(() => teste.digitar('#tx-pedido', 'Outro texto')); await p.vejo('Mudou depois de copiar'); assert.deepEqual(await onde(), [false]);
    await clicar(p, '[data-acao=copiar-planilha]'); await p.vejo('Acordo copiado'); await clicar(p, '[data-acao=novo]'); await p.vejo('Buscar por');
  }));
});
