// Recover monetary rows from PDF.js visual order, preserving source evidence.
export function geometryDetail(rows){
 const out=[];let active=false,marken=false,section='';let total=null;
 for(const r of rows){const cells=r.celdas.map(c=>c.text.trim()).filter(Boolean);const line=cells.join(' ');if(/MARKEN LIMITED/i.test(line))marken=true;
 if(/GASTOS EFECTUADOS POR CUENTA DEL CLIENTE|^CONCEPT\s*:|^PEDIMENTO\s+ADUANA\s+IMPUESTOS/i.test(line)){active=true;continue;}
 if(!active)continue;
 if(/^SUMAN GASTOS A CARGO|^FACTURA DE SERVICIOS/i.test(line))break;
 const monetaryLine=line.replace(/\$\s*-\s*(?=\$)/g,' IVA_CERO ');
 const matches=[...monetaryLine.matchAll(/(-?\s*\$\s*-?\s*[\d,]+\.\d{2}|-?[\d,]+\.\d{2}\s*\$)/g)];
 const amounts=matches.map(m=>Number(m[0].replace(/[$,\s]/g,'')));
 if(/^TOTAL GXS|^SUMA\s*:/i.test(line)){total=amounts[0]??null;break;}
 if(/^TOTAL IMP\./i.test(line)){section='servicios';continue;}
 if(!amounts.length)continue;
 const prefix=monetaryLine.slice(0,matches[0].index).trim();
 if(!prefix){if(marken&&amounts.length===3)total=amounts[2];continue;}
 if(marken&&section==='servicios'&&amounts.length!==3&&!(amounts.length===2&&/\$\s*-\s*\$/.test(line)))continue;
 out.push({importe:amounts.at(-1),concepto:prefix,proveedor:null,referencia:null,evidencia:line,pagina:r.pagina??null,y:r.y,estado:'candidato_geometrico_no_verificado'});
 }
 return {conceptos:out,total};
}
