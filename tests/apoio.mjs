// Lê as funções puras do script sem dividir o arquivo: junta todos os blocos entre os marcadores rn:puro.
import fs from 'node:fs';

const script = fs.readFileSync(new URL('../paymobifin-assistente.user.js', import.meta.url), 'utf8');
const blocos = script.match(/\/\* rn:puro:inicio[\s\S]*?\/\* rn:puro:fim \*\//g) || [];

export const codigoPuro = blocos.join('\n');
export const funcoesDoScript = (...nomes) => new Function(codigoPuro + `\nreturn { ${nomes.join(', ')} };`)();
