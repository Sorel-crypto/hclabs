// Consolidación por igualdad exacta del texto, sin aproximaciones ni base histórica.
export function consolidar(pages){
 const key=p=>JSON.stringify([p.archivo,p.pagina]);
 const byLocation=new Map(pages.map(p=>[key(p),p]));
 const groups=new Map(), duplicates=[], consumed=new Set(), alerts=[];
 for(const p of pages){if(!p.textoOriginal?.trim()){alerts.push({tipo:'sin_texto',archivo:p.archivo,pagina:p.pagina});continue;}const k=p.textoOriginal; if(!groups.has(k))groups.set(k,[]);groups.get(k).push(p);}
 for(const copies of groups.values())for(const p of copies.slice(1))duplicates.push({original:{archivo:copies[0].archivo,pagina:copies[0].pagina},copia:{archivo:p.archivo,pagina:p.pagina},criterio:'texto exacto'});
 const operations=[], accepted=new Map(), blocked=new Set();
 for(const copies of groups.values())for(const p of copies){for(const n of p.paginasEvidencia??[]){if(n===p.pagina)continue;const q=byLocation.get(JSON.stringify([p.archivo,n]));if(q){const nrm=x=>String(x??'').toUpperCase().replace(/[^A-Z0-9]/g,'');const conflict=['empresa','factura','cliente','referencia'].some(k=>p[k]&&q[k]&&nrm(p[k])!==nrm(q[k]));if(n!==p.pagina+1||conflict){blocked.add(key(p));alerts.push({tipo:'continuacion_conflictiva',archivo:p.archivo,pagina:n});continue;}consumed.add(q.textoOriginal);if(!accepted.has(key(p)))accepted.set(key(p),[]);accepted.get(key(p)).push(q);}else {blocked.add(key(p));alerts.push({tipo:'continuacion_ausente',archivo:p.archivo,pagina:n});}}}
 for(const [k,copies] of groups){if(consumed.has(k))continue;const p=copies[0];const evidence=copies.map(x=>({archivo:x.archivo,paginas:[x.pagina,...(accepted.get(key(x))??[]).map(q=>q.pagina)]}));const continuations=accepted.get(key(p))??[];const invoices=[...new Set([p,...continuations].map(x=>x.factura).filter(Boolean))];if(invoices.length>1)alerts.push({tipo:'facturas_en_conflicto',archivo:p.archivo,facturas:invoices});operations.push({...p,estadoConsolidacion:copies.some(x=>blocked.has(key(x)))?'revision_no_contabilizar':'consolidado',factura:invoices.length===1?invoices[0]:p.factura,evidenciaDocumental:evidence,continuaciones:continuations.map(x=>({archivo:x.archivo,pagina:x.pagina,textoOriginal:x.textoOriginal})),copias:copies.length-1});}
 // Las coincidencias parciales son alertas, nunca fusiones.
 const norm=x=>String(x??'').normalize('NFKC').toUpperCase().replace(/[^\p{L}\p{N}]/gu,'');
 const fields=p=>[norm(p.empresa),norm(p.factura),norm(p.referencia),norm(p.cliente)];
 const indexes=new Map();
 for(const p of operations){const [e,f,r,c]=fields(p);for(const [type,value] of [['factura',f],['referencia',r]]){if(!e||!value)continue;const k=JSON.stringify([e,type,value]);if(!indexes.has(k))indexes.set(k,[]);indexes.get(k).push(p);}}
 for(const [k,items] of indexes)if(items.length>1)alerts.push({tipo:'identidad_compartida_no_fusionada',clave:JSON.parse(k),documentos:items.map(p=>({archivo:p.archivo,pagina:p.pagina,cliente:p.cliente,factura:p.factura,referencia:p.referencia,totalGastos:p.totalGastos,saldo:p.saldo}))});
 return {operaciones:operations,duplicados:duplicates,alertas:alerts,paginasUnicas:groups.size,continuacionesUnicas:consumed.size};
}
