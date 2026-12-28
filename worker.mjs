import {inventario} from './motor.mjs';
import './jszip.min.js';
self.onmessage=async({data})=>{try{let pdf=null;try{pdf=await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.mjs');pdf.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.mjs';}catch(e){postMessage({warning:'PDF.js no disponible: se contará el inventario, no las páginas.'})}const result=await inventario(data.files,self.JSZip,pdf,r=>postMessage({progress:r}));postMessage({result})}catch(e){postMessage({fatal:String(e.message||e)})}};
