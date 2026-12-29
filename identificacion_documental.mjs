const norm=s=>String(s??'').toUpperCase().replace(/[‐‑–—]/g,'-').replace(/\s/g,'');
export function identidadDocumental(p,h){const c=h?.cobranza??{}, e=c.evidencia??[], t=p.textoOriginal??'', refs=p.referencias??[], hr=[...new Set(e.map(x=>x.Referencia?.trim()).filter(Boolean))];let cliente=p.cliente??h?.cliente??null;const obs=[];
if((!cliente||/^DIRECCI[ÓO]N:/i.test(cliente))&&/QUICK INTERNATIONAL COURIERS(?: CLIENTE:)?\s*$/im.test(t))cliente='QUICK INTERNATIONAL COURIERS';
if(!cliente&&/^MARKEN LIMITED\s*$/im.test(t))cliente='MARKEN LIMITED';
let ref=refs.join(' | ')||null;
if(hr.length===1){const a=hr[0],n=norm(a);if(!ref||refs.every(x=>n===norm(x)||n.startsWith(norm(x)+'-'))||(/^GLS26-VZ-/i.test(a)&&refs.every(x=>/^L\d{4}-\d+$/i.test(x))))ref=a;else if(!refs.some(x=>norm(x)===n))obs.push(`Referencia histórica ${a} difiere del PDF; confirmar con cliente.`);}
if(c.estado==='liquidacion_parcial_reportada'){const parts=e.filter(x=>x['Fecha cobro']&&typeof x['Gastos terceros']==='number').map(x=>`${x['Fecha cobro']} $${(x['Gastos terceros']+(x['Importe factura']??0)).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}`);if(parts.length>1)obs.push(`Cobros reportados: ${parts.join('; ')}. Días hasta liquidación: ${c.dias}.`);}
const formato=/^MARKEN LIMITED\s*$/im.test(t)?'Marken':/IMPUESTOS\s*\/\s*HANDLING FEE|RECARGA HIELO SECO/i.test(t)?'Quick':/FACTURA CAT\s*:/i.test(t)?'Cargo Air':/FACTURA GLS\s*:|IMPUESTOS\s*:/i.test(t)?'GLS':null;
return {cliente,ref,formato,observaciones:obs.join(' | ')||null};}
