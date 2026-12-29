import {resolverOCR} from './cache_ocr.mjs';
import {sha256,registrarIdentidad} from './identidad.mjs';
import {finalizarConsolidacion} from './resumen_consolidacion.mjs';
import {integrarPaginas} from './integrado.mjs';
import {extraerBrowser} from './browser_extract.mjs';
import {selector,evaluarOCR} from './ocr.mjs';
import {fusionar} from './fusion.mjs';
import {evidenciaLayout,itemsPDFjs} from './layout.mjs';
import {extraer} from './extractor.mjs';
import {clasificar} from './clasificador.mjs';
export async function inventario(files,JSZip,pdfjs,emit=()=>{}, opciones={}){
 const r={clasificacion:{},pdfRelevantes:0,control:[],extracciones:[],tipos:{},paginas:0,pdfLeidos:0,pdfPendientes:0,errores:[],archivos:0,bytesDeclarados:0,contenedoresRaiz:0};let last=0; const seleccionar=opciones.autoOCR?((a,p,k)=>["sin_texto","revision"].includes(k)):selector(opciones.seleccionOCR); const cacheOCR=new Map(), identidades=new Map(); r.ocr=[];
 const error=(archivo,e)=>r.errores.push({archivo,error:String(e.message||e)});
 async function visit(name,ext,size,load,depth){
  if(opciones.cancelled?.())throw Error("Cancelado");r.archivos++;r.tipos[ext]=(r.tipos[ext]||0)+1;r.bytesDeclarados+=size;
  if(r.archivos>100000||r.bytesDeclarados>8*1024**3)throw Error('Límite global excedido');
  if(Date.now()-last>150){emit({...r,control:[],extracciones:[],ocr:[]});last=Date.now()}
  if(!['zip','pdf'].includes(ext))return;
  if(ext==='pdf'&&!pdfjs){r.pdfPendientes++;return;}
  try{if(size>512*1024**2)throw Error('Entrada mayor a 512 MiB');if(ext==='zip'&&depth>=8)throw Error('Profundidad máxima ZIP');const bytes=await load();if(bytes.length>512*1024**2)throw Error('Entrada demasiado grande');if(ext==='zip')await walk(bytes,name+'!/',depth+1);else{const hash=await sha256(bytes);registrarIdentidad(identidades,hash,name,bytes.byteLength);let task=pdfjs.getDocument({data:bytes,isEvalSupported:false,stopAtErrors:true});try{const doc=await task.promise;r.paginas+=doc.numPages;let relevant=false;for(let i=1;i<=doc.numPages;i++){let k;try{const page=await doc.getPage(i);const tc=await page.getTextContent();k=clasificar(tc.items.map(x=>x.str||'').join(' '));if(k==='relevante'){const text=tc.items.map(x=>(x.str||'')+(x.hasEOL?'\n':' ')).join('');r.extracciones.push({archivo:name,pagina:i,...extraerBrowser(text,itemsPDFjs(tc,page.getViewport({scale:1})))});}if(seleccionar(name,i,k)){const evidencia=opciones.recognize?await resolverOCR({hash,pagina:i,memoria:cacheOCR,persistente:opciones.cachePersistente,ejecutar:()=>evaluarOCR(page,opciones.recognize,clasificar),advertir:e=>{r.alertasCacheOCR??=[];if(r.alertasCacheOCR.length<10)r.alertasCacheOCR.push(String(e.message||e));}}):{estado:"ocr_no_disponible"};r.ocr.push({archivo:name,pagina:i,clasificacionOriginal:k,...evidencia});emit({...r,control:[],extracciones:[],ocr:[],ocrProcesadas:r.ocr.length});}page.cleanup();}catch(e){k='error_pagina';error(name+' p.'+i,e)}r.clasificacion[k]=(r.clasificacion[k]||0)+1;r.control.push({archivo:name,pagina:i,clasificacion:k});if(k==='relevante')relevant=true;}if(relevant)r.pdfRelevantes++;r.pdfLeidos++;}finally{await task.destroy();}}}catch(e){if(String(e.message).includes('Límite global')||e.message==="Cancelado")throw e;error(name,e);if(ext==='pdf')r.pdfPendientes++;}
 }
 const extension=n=>n.split('/').pop().match(/\.([^./]+)$/)?.[1].toLowerCase()||'sin extensión';
 async function walk(bytes,prefix,depth){const zip=await JSZip.loadAsync(bytes);for(const entry of Object.values(zip.files)){if(entry.dir)continue;await visit(prefix+(entry.unsafeOriginalName||entry.name),extension(entry.name),entry._data.uncompressedSize??0,()=>entry.async('uint8array'),depth);}}
 for(const f of files){if(extension(f.name)==='zip'){r.contenedoresRaiz++;try{if(f.size>1024**3)throw Error('ZIP mayor a 1 GiB');await walk(await f.arrayBuffer(),f.name+'!/',0)}catch(e){if(String(e.message).includes('Límite global')||e.message==="Cancelado")throw e;error(f.name,e)}}else await visit(f.name,extension(f.name),f.size,async()=>new Uint8Array(await f.arrayBuffer()),0)}r.identidadesPDF=[...identidades.values()];r.extraccionesBrutas=structuredClone(r.extracciones);r.extracciones=integrarPaginas(r.extracciones);finalizarConsolidacion(r);emit(r);return r;
}
