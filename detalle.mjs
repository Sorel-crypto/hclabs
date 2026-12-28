const money='(?:[\\d,]+\\.\\d{2}|-)';
const val=s=>s==='-'?0:Number(s.replace(/,/g,''));
export function detalle(text){
 const t=text.normalize('NFKC').replace(/[‐‑‒–—−]/g,'-');const rows=[];let totalServicios=null,impuestos=null;
 const marken=/MARKEN LIMITED/i.test(t)&&/TOTAL IMP\./i.test(t);
 if(marken){
 const tax=t.match(/TOTAL IMP\.\s*\$\s*([\d,.]+)/i);impuestos=tax?val(tax[1]):null;
 const triple=new RegExp('^(.*?)\\s*\\$\\s*('+money+')\\s*\\$\\s*('+money+')\\s*\\$\\s*('+money+')\\s*$');
 for(const raw of t.split('\n')){const line=raw.trim();const m=line.match(/^(\d{4}-\d+(?:-\d+)?(?: R\d+)?)\s+([A-Z]+(?: [A-Z]+)*)\s+\$\s*([\d,.]+)$/);if(m){rows.push({concepto:'IMPUESTOS',referencia:m[1],aduana:m[2],importe:val(m[3]),evidencia:raw});continue;}const a=line.match(triple);if(!a)continue;const prefix=a[1].trim();if(!prefix){totalServicios=val(a[4]);continue;}const [proveedor,...ref]=prefix.split(/\s{2,}/);rows.push({concepto:'SERVICIO',proveedor,referencia:ref.join(' ')||null,subtotal:val(a[2]),iva:val(a[3]),importe:val(a[4]),evidencia:raw});}
 }else{
 const end=t.search(/^\s*(?:SUMA:|TOTAL GXS)\s*/im);const start=t.search(/^\s*CONCEPT:\s*/im);if(end>=0){let block=t.slice(start>=0?start:t.indexOf('FECHA:'),end);let last=0;for(const m of block.matchAll(/^[ \t]*(?:\$[ \t]*([\d,]+\.\d{2})|([\d,]+\.\d{2})[ \t]*\n[ \t]*\$)/gm)){const label=block.slice(last,m.index).trim().replace(/^CONCEPT:\s*/i,'').split('\n').map(v=>v.trim()).filter(Boolean).join('\n');const parts=label.split('\n');let concepto=label,proveedor=null,referencia=null;const refPattern=/^(?:(?:A\s*)?GLS(?:QS)?\d{2}(?:QS)?\s*-.*|L\d{4}-\d{4}|(?:[A-Z]{1,3}\s*-?\s*)?\d{4,}(?:[-/][\dA-Z]+)*)$/i; if(parts.length>=2&&refPattern.test(parts.at(-1))){referencia=parts.pop();if(parts.length>=2&&!/GLS|^L\d{4}/i.test(referencia)&&!/:$/.test(parts.at(-1))){proveedor=parts.pop();}concepto=parts.join('\n');}rows.push({concepto,proveedor,referencia,etiquetaOriginal:label,importe:val(m[1]??m[2]),evidencia:block.slice(last,m.index+m[0].length)});last=m.index+m[0].length;}}
 }
 return {formatoMarken:marken,totalServicios,impuestos,conceptos:rows};
}
