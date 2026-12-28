import {detalle} from './detalle.mjs';
// Extracción por página: no consolida ni consulta históricos.
const M='(?:\\d{1,3}(?:,\\d{3})+|\\d+)\\.\\d{2}';
const norm=t=>t.normalize('NFKC').replace(/[‐‑‒–—−]/g,'-');
export function extraer(text){
 const t=norm(text), lines=t.split(/\n/).map(s=>s.trim()).filter(Boolean), head=t.slice(0,600);
 const issuer=head.match(/GRUPO CONSULTOR EMPRESARIAL|CARGO AIR TRANSPORT/i); const empresa=issuer?(/CARGO AIR/i.test(issuer[0])?'CARGO AIR':'GLS'):null;
 const campo=(label)=>{const m=t.match(new RegExp('(?:^|\\n)\\s*'+label+'\\s*:[ \\t]*([^\\n]*)','i'));if(!m)return null;let v=m[1].trim();if(!v)v=t.slice(m.index+m[0].length).split('\n').map(x=>x.trim()).find(Boolean)||'';return !v||/^[A-ZÁÉÍÓÚ /]+:$/.test(v)?null:v;};
 const importe=(label)=>{const m=t.match(new RegExp('(?:^|\\n)[ \\t]*(?:'+label+')[^\\n]*?(?:[ \\t]*\\$[ \\t]*|[ \\t]*\\n[ \\t]*)(?:\\$[ \\t\\n]*)?(-?[ \\t]*'+M+')(?:[ \\t]*\\n[ \\t]*(-\\$|\\$))?','i'));if(!m)return null;const n=Number(m[1].replace(/[ ,]/g,''));return m[2]==='-$'?-Math.abs(n):n;};
 const refs=[...new Set((t.match(/\b(?:(?:A\s*)?GLS(?:QS)?\d{2}(?:QS)?\s*-\s*(?:VZ-|P)?\d{3,4}|L\d{4}-\d{4})\b/gi)||[]).map(x=>x.replace(/\s+/g,'')))];
 const refHeader=campo("REFERENCIA"); if(refHeader&&/^(?:A?GLS(?:QS)?\d{2}(?:QS)?\s*-\s*\d{3,4})\s*(?:-\s*)?A$/i.test(refHeader))refs.unshift(refHeader);
 const fact=t.match(/FACTURA\s+(?:GLS|CAT)\s*:\s*(A\s*-?\s*\d+)/i)||t.match(/CARGO AIR\s+(A\s*-?\s*\d+)/i);
 const fecha=t.match(/FECHA\s*:\s*(\d{1,2}\/\d{1,2}\/\d{4})/i)?.[1]||null;
 let cliente=campo('CLIENTE'); if(!cliente&&/CLIENTE:\s*DIRECCI[ÓO]N:\s*QUICK INTERNATIONAL COURIERS/i.test(t))cliente='QUICK INTERNATIONAL COURIERS'; if(!cliente&&/CLIENTE:/i.test(t)){const tail=t.slice(t.lastIndexOf('SALDO:'));const q=tail.match(/^QUICK INTERNATIONAL COURIERS\s*$/im);if(q)cliente=q[0].trim();} if(cliente)cliente=cliente.split(/\s{2,}(?:DIRECCI|OPERACI)/i)[0].trim();
 const gastos=importe('SUMAN GASTOS A CARGO DEL CLIENTE'),saldo=importe('SALDO\\s*:'),deposito=importe('MENOS DEP[ÓO]SITO[^\\n]*'),total=importe('TOTAL GXS|SUMA\\s*:');
 const factura=fact?.[1].replace(/\s+/g,'')||null;
 const d=detalle(text); const hallazgos=[];for(const [k,v] of Object.entries({empresa,cliente,fecha,gastos,saldo}))if(v===null)hallazgos.push('No extraído: '+k);if(!refs.length)hallazgos.push('Referencia pendiente');if(gastos!==null&&saldo!==null&&deposito!==null&&Math.abs(gastos-deposito-saldo)>.05)hallazgos.push('Diferencia de saldo');
 for(const c of d.conceptos){const labels=(c.concepto||'').split('\n').filter(Boolean);c.controlSemantico={estado:labels.length>1?'revision':'extraido_no_verificado',motivo:labels.length>1?'Multiples etiquetas antes del importe':null,etiquetas:labels};} return {empresa,cliente,referencias:refs,factura,fecha,operacion:campo('OPERACI[ÓO]N'),totalGastos:d.totalServicios??total,impuestosAduaneros:d.impuestos,conceptos:d.conceptos,gastosCliente:gastos,deposito,saldo,hallazgos,textoOriginal:text};
}
// OCR sólo por selección explícita; sin red de datos documentales.
export async function ocrSeleccionado(page,recognize){const viewport=page.getViewport({scale:2});const canvas=new OffscreenCanvas(Math.ceil(viewport.width),Math.ceil(viewport.height));await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;return await recognize(await canvas.convertToBlob({type:'image/png'}));}
