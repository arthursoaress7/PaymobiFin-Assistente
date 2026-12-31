// Página simulada do RD para testar o painel Parcela Já no Chrome (ou Edge) instalado, sem pacotes.
// Com { er: true }, simula a página do ER, onde roda o painel atual: serve para provar que ele continua igual.
// Nada sai do computador: o navegador roda sem DNS (host-resolver-rules), a página do RD é a daqui e o ER e o Gemini são falsos.
// Só dados fictícios. As respostas do ER são montadas a partir do que o script já lê, não de uma captura real.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const RD = 'https://app.tallos.com.br/', ER = 'https://paymobi-app.ercard.com.br/ErCardWeb/';
export const scriptAtual = fs.readFileSync(new URL('../paymobifin-assistente.user.js', import.meta.url), 'utf8');
export const navegador = [process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium'].find(c => c && fs.existsSync(c)) || '';
const dormir = ms => new Promise(r => setTimeout(r, ms));

/* ---- o que roda dentro da página: armazenamento, requisições e tela do RD falsos ---- */
function dentroDaPagina() {
  const t = window.teste = { dados: { erBase: 'https://er.invalid/ErCardWeb' }, gravou: [], apagou: [], pedidos: [], copiados: [], erros: [], logs: [], cenario: {}, conversas: [] };
  ['log', 'info', 'warn', 'error', 'debug'].forEach(k => { const antes = console[k]; console[k] = (...x) => { t.logs.push(x.map(String).join(' ')); antes.apply(console, x); }; });
  addEventListener('error', ev => t.erros.push(ev.message));
  addEventListener('unhandledrejection', ev => t.erros.push(String(ev.reason)));
  window.GM_getValue = (k, p) => { if (k === t.dados.quebrar) throw new Error('falha de propósito'); return k in t.dados ? structuredClone(t.dados[k]) : p; };
  window.GM_setValue = (k, v) => { t.dados[k] = structuredClone(v); t.gravou.push(k); };
  window.GM_deleteValue = k => { delete t.dados[k]; t.apagou.push(k); };
  window.GM_setClipboard = texto => { if (t.cenario.semCopia) throw new Error('sem acesso'); t.copiados.push(texto); };
  window.GM_info = { script: { version: 'teste' } };
  window.GM_xmlhttpRequest = o => {
    const u = new URL(o.url), rota = u.pathname.split('/').pop(), p = Object.fromEntries(u.searchParams), ia = u.hostname === 'generativelanguage.googleapis.com';
    t.pedidos.push({ metodo: o.method, rota, p, corpo: o.data || null, ...(ia && { chave: o.headers['x-goog-api-key'] }) });
    const r = (ia ? t.gemini(rota, o.data) : t.responder(rota, p)) || { status: 404, texto: '' };
    setTimeout(() => {
      if (r.semRede) return o.onerror({});
      if (r.semTempo) return o.ontimeout({});
      o.onload({ status: r.status || 200, responseText: r.texto || '', finalUrl: r.urlFinal || o.url });
    }, r.atraso ?? 20);
  };

  // o painel do ER consulta pela própria página
  window.fetch = async (url, o = {}) => {
    const u = new URL(url, location.href), rota = u.pathname.split('/').pop(), metodo = o.method || 'GET', p = Object.fromEntries(metodo === 'GET' ? u.searchParams : new URLSearchParams(o.body));
    t.pedidos.push({ metodo, rota, p, corpo: o.body || null });
    const r = t.responder(rota, p) || { status: 404, texto: '' };
    await new Promise((ok, erro) => { setTimeout(ok, r.atraso ?? 20); if (o.signal) o.signal.addEventListener('abort', () => erro(new DOMException('cancelado', 'AbortError'))); });
    return new Response(r.texto || '', { status: r.status || 200 });
  };

  /* ER falso */
  const LOGIN = '<html><body><form id="frmLogin"><input id="txtSenha"></form></body></html>';
  const tabela = (id, cab, linhas) => `<table id="${id}"><thead><tr>${cab.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${linhas.join('')}</tbody></table>`;
  t.responder = (rota, p) => {
    const c = t.cenario, forcado = c.rotas && c.rotas[rota];
    const r = (forcado && (typeof forcado === 'function' ? forcado(p) : forcado)) || t.er(rota, p);
    if (r === 'login') return { texto: LOGIN };
    return typeof r === 'string' ? { texto: r, atraso: (c.atrasos || {})[rota] } : r;
  };
  t.er = (rota, p) => {
    const base = t.clientes || [], por = n => base.find(x => x.proposta === n);
    if (rota === 'MesaCreditoLista') {
      const termo = JSON.parse(p.strDados).strNomePesquisa, n = termo.replace(/\D/g, '');
      const achou = base.filter(x => x.cpf.replace(/\D/g, '') === n || x.proposta === termo || (!n && x.nome.toLowerCase().includes(termo.toLowerCase())));
      if (!achou.length) return '<div>N&#227;o foi localizada nenhuma proposta</div>';
      return tabela('tabMesaCreditoLista', ['Proposta', 'Situação', 'Data/Hora', 'Cliente', 'Pto Atendimento'],
        achou.map(x => `<tr><td onclick="objMesaCredito.DetalheProposta('${x.proposta}')">${x.proposta}</td><td>${x.situacao}</td><td>${x.data} 10:30</td><td>${x.nome}</td><td>${x.filial}</td></tr>`));
    }
    const x = por(p.lngProposta);
    if (rota === 'MesaAnaliseCliente') return x ? `<div id="divDetalhePropostaCadastro"><table><tr><td><small> Nome do Cliente</small><br><b>${x.nome}</b></td><td><small> CPF</small><br><b>${x.cpfCadastro ?? x.cpf}</b></td></tr>
      <tr><td><small> Telefone 1</small><br><b>(11) 900000000</b></td></tr></table></div>` : '<div></div>';
    if (rota === 'DetalheProposta' || rota === 'MesaAnaliseProposta') return x ? `<dl><dt>Digitador</dt><dd>${x.vendedor ? '000 ' + x.vendedor + ' - LOJA' : ' '}</dd><dt>IMEI</dt><dd>${x.imei || ' '}</dd></dl>` : '<div></div>';
    if (rota === 'CentralPesquisaCliente') {
      const contas = [...new Map(base.filter(y => y.cpf.replace(/\D/g, '') === p.strCliente).flatMap(y => (y.contas || []).map(k => [k.conta, { ...k, y }]))).values()];
      if (!contas.length) return '<div>Nenhum registro selecionado</div>';
      return tabela('tabCentralClientes', ['CPF', 'Nome', 'Produto', 'Cartão', 'Situação', 'Motivo'],
        contas.map(k => `<tr onclick="Atendimento('01','${k.conta}')"><td>${k.y.cpf}</td><td>${k.y.nome}</td><td>CDC</td><td>${k.conta}</td><td>Ativo</td><td></td></tr>`));
    }
    if (rota === 'BuscaCartao') return JSON.stringify([{ strResultado: '', strValidarDadosCliente: 'N', lngProtocoloAtendimento: 1 }]);
    const conta = base.flatMap(y => (y.contas || []).map(k => ({ ...k, y })));
    if (rota === 'CentralCompras') return ((conta.find(k => k.conta === p.strCartao) || {}).contratos || []).map(k => `<a onclick="CentralDetalheCompra('${k.id}')">${k.id}</a>`).join('') || '<div></div>';
    if (rota === 'DetalheCompra') {
      const k = conta.flatMap(z => z.contratos.map(q => ({ ...q, y: z.y }))).find(q => q.id === p.strAutorizacao);
      if (!k) return '<div></div>';
      const cab = `<dl><dt>Nome do Cliente</dt><dd>${k.y.nome}</dd><dt>CPF</dt><dd>${k.cpf || k.y.cpf}</dd><dt>Data Contrato</dt><dd>${k.data}</dd><dt>Prazo</dt><dd>${k.prazo || k.parcelas.length} meses</dd></dl>`;
      return cab + (k.semTabela ? '' : tabela('tabParcelas', ['Parcela', 'Vencimento', 'Valor', 'Saldo', 'Dias Atraso', 'Data Pagto', 'Vlr Pg', 'Situação'],
        k.parcelas.map(q => `<tr><td>${q.num}</td><td>${q.venc}</td><td>${q.valor}</td><td>${q.saldo}</td><td>${q.dias}</td><td>${q.dataPg}</td><td>${q.valorPg}</td><td>${q.situacao}</td></tr>`)));
    }
    return null;
  };

  /* Gemini falso. cenario.ia: o que a IA "achou", em [campo, valor, frase] (o número da mensagem sai da conversa enviada), ou uma função que
     recebe o pedido e devolve a resposta HTTP. */
  t.gemini = (rota, corpo) => {
    if (rota === 'models') return { texto: JSON.stringify({ models: ['gemini-2.5-flash-lite', 'gemini-2.5-flash'].map(n => ({ name: 'models/' + n, supportedGenerationMethods: ['generateContent'] })) }) };
    const pedido = JSON.parse(corpo), ia = t.cenario.ia || [], responde = j => ({ texto: JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(j) }] } }] }), atraso: t.cenario.atrasoIa });
    if (typeof ia === 'function') return ia(pedido, responde, rota);
    const linhas = pedido.contents[0].parts[0].text.split('\n').filter(x => x[0] === '{').map(x => JSON.parse(x));
    return responde({ campos: ia.map(([campo, valor, frase]) => ({ campo, valor, frase, mensagem: (linhas.findLast(m => m.texto.includes(frase)) || {}).n || 0 })) });
  };

  /* RD falso: ao trocar de conversa, o nome muda antes do telefone e das mensagens, como no RD */
  t.abrir = i => document.querySelectorAll('[data-testid=calls-list] > div')[i].click();
  t.montarRD = () => {
    document.body.innerHTML = `<div id="fundo" style="font:15px Arial"><div data-testid="calls-list" style="width:220px;float:left">${t.conversas.map(c => `<div><div><p>${c.nome}</p><span>Ontem</span></div></div>`).join('')}</div>
      <div style="margin-left:240px"><div id="topo" style="height:60px"></div>
      <div id="chat-show-messages" style="height:300px;overflow-y:auto"></div><textarea id="escrever" placeholder="Digite uma mensagem" style="width:500px;height:48px"></textarea></div></div>`;
    // no começo da conversa, o RD busca as mais antigas: "antigas" da conversa, em páginas (a primeira é a mais recente)
    const caixa = document.querySelector('#chat-show-messages');
    caixa.addEventListener('scroll', () => {
      if (caixa.scrollTop > 0 || t.trazendo || !(t.antigas || []).length) return;
      t.trazendo = true; const antes = caixa.scrollHeight;
      setTimeout(() => { t.antigas.shift().slice().reverse().forEach(m => t.chegou(m, true)); if (t.cenario.mantemRolagem) caixa.scrollTop += caixa.scrollHeight - antes; t.trazendo = false; }, 120);
    });
    let timers = [];
    document.querySelectorAll('[data-testid=calls-list] > div').forEach((el, i) => el.addEventListener('click', () => {
      timers.forEach(clearTimeout);
      const topo = document.querySelector('#topo');   // sem conversa aberta, não há topo
      if (!topo.firstChild) topo.innerHTML = '<div data-front-hub="call-header"><p class="nome"></p><p class="fone"></p><button aria-label="Encerrar">Encerrar</button></div>';
      const c = t.conversas[i], [tNome, tFone, tMsg] = c.tempos || [50, 400, 300];
      timers = [setTimeout(() => { document.querySelector('.nome').textContent = c.nome; }, tNome),
        setTimeout(() => { document.querySelector('.fone').textContent = c.fone; }, tFone), setTimeout(() => { t.antigas = [...(c.antigas || [])]; t.mensagens(c.msgs); caixa.scrollTop = caixa.scrollHeight; }, tMsg)];
    }));
  };
  t.mensagens = msgs => {
    const caixa = document.querySelector('#chat-show-messages'); caixa.innerHTML = '';
    msgs.forEach(m => t.chegou(m));
  };
  // m: o texto ou { texto, quando }. ">" no começo é da equipe; "#", aviso do RD; vazio, áudio ou foto
  t.chegou = (m, emCima) => {
    const { texto, quando = '1 dezembro, 2026 10:33' } = typeof m === 'string' ? { texto: m } : m, de = { '>': 'bg-message-from-employee', '#': 'aviso' }[texto[0]], el = document.createElement('div'); el.className = 'flex-column';
    el.innerHTML = `<div class="card"><div class="${de || 'bg-message-from-customer'}"></div></div><span>${quando}</span>`;
    el.querySelector('.card > div').textContent = de ? texto.slice(1) : texto;
    document.querySelector('#chat-show-messages')[emCima ? 'prepend' : 'append'](el);
  };
  // atalhos para o painel (Shadow DOM)
  const raiz = () => document.getElementById('parcela-ja').shadowRoot;
  t.um = s => raiz().querySelector(s);
  t.texto = (s = '.rn-corpo') => { const el = t.um(s); return el ? el.innerText.replace(/[\s\u00a0]+/g, ' ').trim() : null; };
  t.valor = s => (t.um(s) ? t.um(s).value : null);
  t.clicar = s => { const el = t.um(s); if (!el) throw new Error('não achei ' + s); el.click(); };
  t.digitar = (s, v) => {
    const el = t.um(s); if (!el) throw new Error('não achei ' + s);
    el.focus({ preventScroll: true }); el.value = v;
    if (el.tagName !== 'SELECT') el.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  };
}

/* ---- navegador, pelo protocolo de depuração do Chrome ---- */
export async function abrirNavegador() {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'painel-rd-'));
  const proc = spawn(navegador, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + pasta, '--no-first-run', '--no-default-browser-check',
    '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding',   // páginas em paralelo: as que não estão na frente não ficam lentas
    '--disable-extensions', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--host-resolver-rules=MAP * ~NOTFOUND', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const endereco = await new Promise((ok, erro) => {
    let t = ''; const limite = setTimeout(() => erro(new Error('o navegador não abriu')), 20000);
    proc.stderr.on('data', d => { t += d; const m = t.match(/DevTools listening on (ws:\S+)/); if (m) { clearTimeout(limite); ok(m[1]); } });
    proc.on('exit', () => erro(new Error('o navegador fechou')));
  });
  const ws = new WebSocket(endereco); await new Promise((ok, erro) => { ws.onopen = ok; ws.onerror = erro; });
  let n = 0; const espera = new Map(), ouvintes = new Set();
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (!m.id) return ouvintes.forEach(f => f(m));
    const p = espera.get(m.id); espera.delete(m.id); if (m.error) p.erro(new Error(m.error.message)); else p.ok(m.result);
  };
  const mandar = (method, params = {}, sessionId) => new Promise((ok, erro) => { espera.set(++n, { ok, erro }); ws.send(JSON.stringify({ id: n, method, params, sessionId })); });

  // cada página nova começa do zero. `ajuste` roda antes do script: cenário, conversas e clientes.
  async function pagina({ conversas = [], clientes = [], cenario = {}, dados = {}, largura = 1366, altura = 768, er = false, script = scriptAtual, endereco = er ? ER : RD, antes = null } = {}) {
    const { targetId } = await mandar('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await mandar('Target.attachToTarget', { targetId, flatten: true });
    const cdp = (m, p) => mandar(m, p, sessionId), rede = [];
    const carregou = new Promise(ok => ouvintes.add(function f(m) {
      if (m.sessionId !== sessionId) return;
      if (m.method === 'Page.loadEventFired') ok();
      if (m.method !== 'Fetch.requestPaused') return;
      const { requestId, request } = m.params;
      if (request.url === endereco) return cdp('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [{ name: 'content-type', value: 'text/html; charset=utf-8' }], body: Buffer.from('<!DOCTYPE html><link rel="icon" href="data:,"><title>Página simulada</title><body></body>').toString('base64') });
      rede.push(request.url); cdp('Fetch.failRequest', { requestId, errorReason: 'BlockedByClient' }).catch(() => {});   // o iframe pode ter sido fechado antes da resposta
    }));
    await cdp('Page.enable'); await cdp('Runtime.enable');
    await cdp('Fetch.enable', { patterns: [{ urlPattern: 'http*' }] });
    await cdp('Emulation.setDeviceMetricsOverride', { width: largura, height: altura, deviceScaleFactor: 1, mobile: false });
    await cdp('Page.navigate', { url: endereco }); await carregou;
    const rodar = async expressao => {
      const r = await cdp('Runtime.evaluate', { expression: expressao, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception || {}).description || r.exceptionDetails.text);
      return r.result.value;
    };
    // dá para passar uma função com argumentos simples
    const na = (f, ...args) => rodar(`(${f})(${args.map(x => JSON.stringify(x)).join(',')})`);
    await na(dentroDaPagina);
    await na((c, k, d, rd) => { Object.assign(teste, { conversas: c, clientes: k }); Object.assign(teste.dados, d); if (rd) teste.montarRD(); }, conversas, clientes, dados, endereco === RD);
    if (antes) await na(antes);   // monta a página (motor do MobFacil, site da Paymobi, tabela da Mesa) antes de o script começar
    await rodar(`teste.cenario = ${texto(cenario)}`);
    await rodar(script + '\n;0');
    const ate = async (f, ...args) => { // espera a condição ficar verdadeira
      const fim = Date.now() + 9000; let v;
      while (Date.now() < fim) { v = await na(f, ...args); if (v) return v; await dormir(40); }
      throw new Error('não aconteceu: ' + f + ' ' + JSON.stringify(args) + '\nna tela: ' + await na(() => teste.texto()));
    };
    return { cdp, na, rodar, ate, rede, dormir,
      mudarCenario: c => rodar(`teste.cenario = ${texto(c)}`),
      vejo: t => ate(x => (teste.texto() || '').includes(x), t),
      foto: async arquivo => fs.writeFileSync(arquivo, Buffer.from((await cdp('Page.captureScreenshot', { format: 'png' })).data, 'base64')),
      tamanho: (w, h) => cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false }),
      tecla: async key => { await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key, code: key }); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key }); },
      fechar: () => mandar('Target.closeTarget', { targetId }) };
  }
  // cenário com funções vira código, para rodar dentro da página
  const texto = v => typeof v === 'function' ? v.toString() : v && typeof v === 'object' ? (Array.isArray(v) ? '[' + v.map(texto) + ']' : '{' + Object.entries(v).map(([k, x]) => JSON.stringify(k) + ':' + texto(x)) + '}') : JSON.stringify(v) ?? 'undefined';
  async function fechar() {
    const saiu = new Promise(ok => proc.on('exit', ok));
    try { await Promise.race([mandar('Browser.close'), dormir(5000)]); } catch (_) { /* já fechou */ }
    await Promise.race([saiu, dormir(5000)]); proc.kill(); ws.close();   // com o computador cheio, o navegador às vezes não responde ao pedido de fechar
    try { fs.rmSync(pasta, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch (_) { /* o Windows pode segurar a pasta por instantes */ }
  }
  return { pagina, fechar };
}

/* ---- dados fictícios ---- */
export const br = d => String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear();
const moeda = c => (c / 100).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
// Contrato com `mesesAtras` + 1 parcelas vencidas, a última há 5 dias (não depende do dia em que o teste roda): `pagas` quitadas e, depois delas, um pagamento parcial por valor em `parciais`.
export function contrato(id, { valor = 10000, total = 12, pagas = 0, parciais = [], mesesAtras = 3, ...resto } = {}) {
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const parcelas = Array.from({ length: total }, (_, i) => {
    const venc = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - 5 - (mesesAtras - i) * 30), paga = i < pagas, parte = parciais[i - pagas] || 0;
    const saldo = paga ? 0 : valor - parte, dias = saldo && venc < hoje ? Math.round((hoje - venc) / 864e5) : 0;
    return { num: i + 1, venc: br(venc), valor: moeda(valor), saldo: moeda(saldo), dias, dataPg: paga || parte ? br(venc) : '', valorPg: paga ? moeda(valor) : parte ? moeda(parte) : '', situacao: paga ? 'Liquidada' : 'Aberta' };
  });
  return { id, data: '10/08/2026', parcelas, ...resto };
}
export const CPF = { a: '123.456.789-09', b: '111.444.777-35', c: '000.000.006-04' };
export const cliente = (proposta, extra = {}) => ({ proposta, nome: 'Cliente Exemplo A', cpf: CPF.a, situacao: '10 - Efetivada', data: '10/08/2026', filial: 'Loja Exemplo', vendedor: 'VENDEDOR EXEMPLO', imei: '000000000000000', contas: [{ conta: '9001', contratos: [contrato('70001', { pagas: 1 })] }], ...extra });
export const conversa = (nome, fone, msgs = [], extra = {}) => ({ nome, fone, msgs, ...extra });
