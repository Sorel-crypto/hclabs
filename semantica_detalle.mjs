// Recover labels from the actual visual row; never change amounts.
export function semanticaDetalle(rows, concepts){
 let header=null, tax=false, marken=false;const result=[];
 for(const r of rows){const cells=r.celdas.map(c=>({...c,text:c.text.trim()})).filter(c=>c.text);const line=cells.map(c=>c.text).join(' ');
 if(/MARKEN LIMITED/i.test(line))marken=true;
 if(/^PEDIMENTO\s+ADUANA\s+IMPUESTOS/i.test(line))tax=true;
 if(/^TOTAL IMP\./i.test(line))tax=false;
 const s=cells.find(c=>/^SERVICIO$/i.test(c.text)),p=cells.find(c=>/^PROVEEDOR$/i.test(c.text)),f=cells.find(c=>/^N[ÚU]MERO(?:\s+FACT\.?)?$/i.test(c.text));
 if(s&&p&&f&&s.x<p.x&&p.x<f.x)header=[(s.x+p.x)/2,(p.x+f.x)/2];
 const d=concepts.find(c=>c.pagina===r.pagina&&c.y===r.y);if(!d)continue;
 const first=cells.findIndex(c=>/^\$|^-?\d[\d,]*\.\d{2}$/.test(c.text));if(first<0)continue;const prefix=cells.slice(0,first);
 let fields=null;
 if(marken&&tax&&prefix.length>=2&&/^\d{4}[-‐‑–]\d+/.test(prefix[0].text))fields={concepto:'IMPUESTOS',referencia:prefix[0].text};
 else if(marken&&!tax&&prefix.length===2)fields={concepto:'SERVICIO',proveedor:prefix[0].text,referencia:prefix[1].text};
 else if(header){const groups=[[],[],[]];for(const c of prefix)groups[c.x<header[0]?0:c.x<header[1]?1:2].push(c.text);if(groups[0].length&&groups[1].length&&groups[2].length)fields={concepto:groups[0].join(' '),proveedor:groups[1].join(' '),referencia:groups[2].join(' ')};}
 else if(/^REFERENCIA\s+/i.test(d.concepto))fields={concepto:'IMPUESTOS',referencia:d.concepto.replace(/^REFERENCIA\s+/i,'')};
 if(!fields){
 const t=prefix.map(c=>c.text).join(' ');
 let m;
 if((m=t.match(/^(ALMACENAMIENTO \/ CUSTOMS STORAGE|SERVICIO DE FLEJADO|SERVICIO MANIOBRA) (AAACESA|SAASA) (.+)$/i)))fields={concepto:m[1],proveedor:m[2],referencia:m[3]};
 else if((m=t.match(/^(IMPUESTOS(?: \/ HANDLING FEE|:))\s+((?:A\s+)?GLS\S+.*)$/i)))fields={concepto:m[1],referencia:m[2]};
 else if((m=t.match(/^(MANIOBRA:)\s+(TME)\s+(.+)$/i)))fields={concepto:m[1],proveedor:m[2],referencia:m[3]};
 else if((m=t.match(/^(LLAVE DE\s*PAGO)\s+([A-Z0-9]+)(?:\s+.*)?$/i)))fields={concepto:m[1],referencia:m[2]};
 }
 if(fields)result.push({...fields,pagina:r.pagina,y:r.y,importe:d.importe,evidencia:line});
 }return result;
}
