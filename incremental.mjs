import {integrarPaginas} from './integrado.mjs';
import {finalizarConsolidacion} from './resumen_consolidacion.mjs';
export function acumular(base,nuevo){
 for(const r of [base,nuevo])if(!Array.isArray(r?.extraccionesBrutas)||r.pdfPendientes||r.errores?.length)throw Error('Se requieren resultados completos V0.7.4');
 const rutas=new Map();for(const a of base.identidadesPDF||[])for(const p of a.rutas)rutas.set(p,a.sha256);
 for(const a of nuevo.identidadesPDF||[])for(const p of a.rutas)if(rutas.has(p))throw Error('Ruta ya registrada: '+p+'; utiliza un nombre de lote distinto');
 const ids=new Map();for(const a of [...base.identidadesPDF,...nuevo.identidadesPDF]){const b=ids.get(a.sha256);ids.set(a.sha256,{...a,rutas:[...new Set([...(b?.rutas||[]),...a.rutas])]});}
 const r={...base};delete r.historico;for(const k of ['archivos','bytesDeclarados','contenedoresRaiz','paginas','pdfLeidos','pdfRelevantes','pdfPendientes'])r[k]=(base[k]||0)+(nuevo[k]||0);
 for(const k of ['tipos','clasificacion']){r[k]={...base[k]};for(const [n,v] of Object.entries(nuevo[k]))r[k][n]=(r[k][n]||0)+v;}
 for(const k of ['control','ocr','extraccionesBrutas','errores'])r[k]=[...(base[k]||[]),...(nuevo[k]||[])];r.identidadesPDF=[...ids.values()];r.extracciones=integrarPaginas(structuredClone(r.extraccionesBrutas));r.historicoPendiente=!!base.historico||!!base.historicoPendiente;return finalizarConsolidacion(r);
}
