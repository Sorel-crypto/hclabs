import {leer,guardar} from './persistencia.mjs';
export const OCR_VERSION='tesseract5.1.1-spa-eng-render2-v1';
export function crearCacheOCR(db,proyecto,{read=leer,write=guardar}={}){
 if(!proyecto?.trim())throw Error('Expediente requerido');
 const key=(hash,pagina)=>[proyecto,hash,pagina,OCR_VERSION];
 return {async get(hash,pagina){const r=await read(db,'ocr',key(hash,pagina));return valida(r?.evidencia)?r.evidencia:null;},async put(hash,pagina,evidencia){if(!valida(evidencia))return false;await write(db,'ocr',{proyecto,sha256:hash,pagina,version:OCR_VERSION,evidencia,fecha:new Date().toISOString()});return true;}};
}
function valida(e){return e?.estado==='pendiente_verificacion'&&typeof e.texto==='string'&&e.texto.trim().length>0;}
export async function resolverOCR({hash,pagina,memoria,persistente,ejecutar,advertir=()=>{}}){const k=hash+':'+pagina;let e=memoria.get(k);if(e)return {...e,reutilizado:true,origenCache:'sesion'};try{e=await persistente?.get(hash,pagina);}catch(err){advertir(err);}if(valida(e)){memoria.set(k,e);return {...e,reutilizado:true,origenCache:'persistente'};}e=await ejecutar();if(valida(e)){memoria.set(k,e);try{await persistente?.put(hash,pagina,e);}catch(err){advertir(err);}}return {...e,reutilizado:false,origenCache:'nueva_lectura'};}
