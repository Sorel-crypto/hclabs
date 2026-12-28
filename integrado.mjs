import {extraerBrowser} from './browser_extract.mjs';
import {geometryDetail} from './geometry_detail.mjs';
export function integrarPaginas(pages){
 const out=[];
 for(let i=0;i<pages.length;i++){
 const x=pages[i];const y=extraerBrowser(x.textoOriginal,x.layout.filas.flatMap(r=>r.celdas));const group=[x];const marken=/MARKEN LIMITED/i.test(x.textoOriginal);
 const next=pages[i+1];if(marken&&next&&next.archivo===x.archivo&&next.pagina===x.pagina+1&&!x.layout.filas.some(r=>r.celdas.map(c=>c.text).join(' ').includes('SALDO:')))group.push(next);
 const g=geometryDetail(group.flatMap(p=>p.layout.filas.map(r=>({...r,pagina:p.pagina}))));
 if(marken){if(g.total!==null)y.totalGastos=g.total;for(const p of group.slice(1)){const z=extraerBrowser(p.textoOriginal,p.layout.filas.flatMap(r=>r.celdas));for(const k of ['gastosCliente','saldo'])if(y[k]==null)y[k]=z[k];}}
 out.push({...x,...y,conceptosMonetarios:g.conceptos,paginasEvidencia:group.map(p=>p.pagina)});
 }return out;
}
