import {extraer} from './extractor.mjs';
import {evidenciaLayout} from './layout.mjs';
import {fusionar} from './fusion.mjs';
export function extraerBrowser(text,items){
 const layout=evidenciaLayout(items);const lines=layout.filas.map(r=>r.celdas.map(c=>c.text.trim()).join('  '));
 const x=extraer(text);const evidence={};
 const patterns={totalGastos:/^(?:TOTAL GXS|SUMA\s*:)/i,gastosCliente:/^SUMAN GASTOS A CARGO DEL CLIENTE/i,deposito:/^MENOS DEP[ÓO]SITO/i,saldo:/^SALDO\s*:/i};
 const amount=s=>{const m=s.match(/(?:^|\s)(-?\s*\$\s*-?\s*[\d,]+\.\d{2}|-?[\d,]+\.\d{2}\s*\$)(?=\s|$)/g);return m?.map(v=>Number(v.replace(/[$,\s]/g,'')))??[]};
 for(const [key,re] of Object.entries(patterns)){const candidates=lines.map((s,i)=>({s,i})).filter(r=>re.test(r.s)).flatMap(r=>amount(r.s).map(v=>({valor:v,y:layout.filas[r.i].y,texto:r.s})));if(candidates.length){evidence[key]=candidates;const vals=[...new Set(candidates.map(c=>c.valor))];if(vals.length===1||key==='deposito'&&candidates.length>1){x[key]=key==='deposito'?candidates.reduce((a,b)=>a+b.valor,0):vals[0];}else{x.hallazgos.push('Importes geométricos ambiguos: '+key);}}}
 const geometric=layout.columnas;const fused=fusionar(x.conceptos,geometric);if(!x.conceptos.length&&geometric.length){fused.conceptos=geometric.map(c=>({...c,evidencia:'Fila geométrica',estado:'candidato_geometrico_no_verificado'}));}
 x.hallazgos=x.hallazgos.filter(h=>!['gastos','saldo'].some(k=>h==='No extraído: '+k&&x[k==='gastos'?'gastosCliente':k]!==null));
 return {...x,layout,...fused,evidenciaMonetaria:evidence};
}
