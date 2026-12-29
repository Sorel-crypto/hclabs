// Entrada: filas históricas normalizadas, con procedencia. No modifica los datos PDF.
const norm=x=>String(x??'').normalize('NFKD').replace(/\p{M}/gu,'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const cliente=x=>norm(x).replace(/(?:SADECV|SDERLDECV)$/,'');
const cents=x=>typeof x==='number'&&Number.isFinite(x)?Math.round(x*100):null;
const valid=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
function cruzarCobros(ops,rows=[]){return ops.map(p=>{
 const original=p;const text=p.textoOriginal??'';const marken=/RELACI[ÓO]N DE GASTOS POR TERCEROS\s+MARKEN LIMITED\b/i.test(text);const folio=text.match(/FACTURA GLS:\s*A\s*[-‐–]\s*(\d+(?: +\d+)*)(?= +[\d,]+\.\d{2} *\$)/i);if(folio)p={...p,factura:'A-'+folio[1].replace(/ /g,'')};if(marken&&!p.cliente)p={...p,cliente:'MARKEN LIMITED'};
 const base={...p,cobranza:{estado:'pendiente',evidencia:[]}}; if(p.estadoConsolidacion!=='consolidado'||!p.factura||!p.cliente||/QUICK/i.test(p.cliente))return base;
 const cand=rows.filter(h=>norm(h.Empresa)===norm(p.empresa)&&norm(h.Factura)===norm(p.factura)&&cliente(h.Cliente)===cliente(p.cliente));
 const t=cents(p.gastosCliente);let g=cents(p.totalGastos);if(marken){const own=(p.conceptosMonetarios??[]).filter(c=>/^CARGO AIR\s+A[- ]/i.test(c.concepto??'')&&norm(c.concepto).endsWith(norm(p.factura)));if(own.length===1)g=t-cents(own[0].importe);}if(g===null||t===null)return base;
 const ok=h=>valid(h['Fecha factura'])&&valid(h['Fecha cobro'])&&h['Fecha cobro']>=h['Fecha factura']&&cents(h['Gastos terceros'])!==null&&cents(h['Importe factura'])!==null;
 const sums=a=>a.reduce((s,h)=>[s[0]+cents(h['Gastos terceros']),s[1]+cents(h['Importe factura'])],[0,0]);
 const match=(a,tol)=>{let [x,y]=sums(a);return Math.abs(x-g)<=tol&&Math.abs(y-(t-g))<=tol&&Math.abs(x+y-t)<=tol;};
 let chosen=[];if(cand.length===1&&ok(cand[0])&&match(cand,5))chosen=cand;else if(cand.length>1&&cand.every(h=>ok(h)&&cents(h['Gastos terceros'])>=0&&cents(h['Importe factura'])>=0&&cents(h['Gastos terceros'])+cents(h['Importe factura'])>0&&(p.referencias??[]).some(r=>norm(r)===norm(h.Referencia)))&&new Set(cand.map(h=>h['Fecha factura'])).size===1&&new Set(cand.map(h=>h['Fecha cobro'])).size===cand.length&&match(cand,0))chosen=cand;
 if(!chosen.length&&cand.length===1){const h=cand[0];const ref=(p.referencias??[]).some(r=>norm(r)===norm(h.Referencia)||(/^GLS\d{2}-\d+$/i.test(r)&&String(h.Referencia??'').toUpperCase().startsWith(r.toUpperCase()+'-')&&/^(?:R\d+-)?\d+$/.test(String(h.Referencia).slice(r.length+1))));const partial=valid(h['Fecha factura'])&&valid(h['Fecha cobro'])&&h['Fecha cobro']>=h['Fecha factura']&&ref&&((h['Importe factura']==null&&cents(h['Gastos terceros'])===t-g)||(norm(h['Gastos terceros'])==='NOPAGOGTOS'&&cents(h['Importe factura'])===t-g));if(partial){base.cobranza={estado:'cobro_factura_reportado_gastos_no_acreditados',fechaFactura:h['Fecha factura'],fechaCobro:h['Fecha cobro'],dias:(Date.parse(h['Fecha cobro'])-Date.parse(h['Fecha factura']))/86400000,evidencia:[h],verificadoBanco:false};return base;}}
 if(!chosen.length&&cand.length===1){const h=cand[0];const d=String(p.fecha??'').match(/^(\d{2})\/(\d{2})\/(\d{4})$/);const fecha=d?`${d[3]}-${d[2]}-${d[1]}`:p.fecha;const ref=(p.referencias??[]).some(r=>norm(r)===norm(h.Referencia));if(ref&&fecha===h['Fecha factura']&&valid(fecha)&&valid(h['Fecha cobro'])&&h['Fecha cobro']>=fecha&&h['Importe factura']==null&&cents(h['Gastos terceros'])>0&&cents(h['Gastos terceros'])!==t-g){base.cobranza={estado:'fecha_documental_importe_discrepante',fechaFactura:fecha,fechaCobro:h['Fecha cobro'],dias:(Date.parse(h['Fecha cobro'])-Date.parse(fecha))/86400000,evidencia:[h],diferenciaFactura:(t-g-cents(h['Gastos terceros']))/100,verificadoBanco:false,importeAcreditado:false};return base;}}
 if(!chosen.length){base.cobranza={estado:cand.length?'revision':'pendiente',evidencia:[],candidatos:cand};return base;}
 chosen=[...chosen].sort((a,b)=>a['Fecha cobro'].localeCompare(b['Fecha cobro']));const start=chosen[0]['Fecha factura'],end=chosen.at(-1)['Fecha cobro'];base.cobranza={estado:chosen.length>1?'liquidacion_parcial_reportada':'cobro_reportado',fechaFactura:start,fechaCobro:end,dias:(Date.parse(end)-Date.parse(start))/86400000,evidencia:chosen,verificadoBanco:false};return base;
});}

export function cruzar(ops,rows=[]){
 const out=cruzarCobros(ops,rows.filter(h=>h['Fecha cobro']!=null));
 return out.map(p=>{
 const c=p.cobranza; if(c.fechaCobro){const d=String(p.fecha??'').match(/^(\d{2})\/(\d{2})\/(\d{4})$/);const fecha=d?`${d[3]}-${d[2]}-${d[1]}`:p.fecha;const refs=p.referencias??[];const alertas=[];for(const h of c.evidencia){if(refs.length&&h.Referencia&&!refs.some(r=>norm(r)===norm(h.Referencia)))alertas.push('referencia_no_identica');if(valid(fecha)&&fecha!==h['Fecha factura'])alertas.push('emision_no_identica');}if(alertas.length)p={...p,cobranza:{...c,estado:'fecha_reportada_revision_documental',estadoAnterior:c.estado,alertas:[...new Set(alertas)],importeAcreditado:false,verificadoBanco:false}};}
 if(p.estadoConsolidacion!=='consolidado'||!p.factura||!p.cliente||/QUICK/i.test(p.cliente))return p;
 const g=cents(p.totalGastos),t=cents(p.gastosCliente);if(g===null||t===null)return p;
 const d=String(p.fecha??'').match(/^(\d{2})\/(\d{2})\/(\d{4})$/);const fecha=p.cobranza.fechaFactura??(d?`${d[3]}-${d[2]}-${d[1]}`:p.fecha);
 const a=rows.filter(h=>h['Fecha cobro']==null&&valid(h['Fecha factura'])&&h['Fecha factura']===fecha&&norm(h.Empresa)===norm(p.empresa)&&norm(h.Factura)===norm(p.factura)&&cliente(h.Cliente)===cliente(p.cliente)&&(p.referencias??[]).some(r=>norm(r)===norm(h.Referencia))&&cents(h['Gastos terceros'])!==null&&cents(h['Importe factura'])===t-g);
 if(a.length!==1)return p;
 const h=a[0],dif=(g-cents(h['Gastos terceros']))/100;
 if(!p.cobranza.evidencia.length&&dif!==0)return p;
 const complementaria={...h,rolEvidencia:'facturacion_complementaria',computableCobranza:false,diferenciaGastosPDF:dif};
 return {...p,cobranza:{...p.cobranza,estado:p.cobranza.evidencia.length?p.cobranza.estado:'facturacion_sin_fecha_cobro',fechaFactura:fecha,evidencia:[...p.cobranza.evidencia,complementaria],verificadoBanco:false}};
 });
}
