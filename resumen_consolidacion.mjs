import {consolidar} from './consolidar.mjs';
export function finalizarConsolidacion(r){
 const c=consolidar(r.extracciones);const habilitadas=c.operaciones.filter(p=>p.estadoConsolidacion==='consolidado');
 r.consolidacion={...c,resumen:{operaciones:c.operaciones.length,duplicados:c.duplicados.length,continuaciones:c.continuacionesUnicas,conceptos:c.operaciones.reduce((s,p)=>s+(p.conceptosMonetarios?.length??0),0),alertas:c.alertas.length,bloqueadas:c.operaciones.length-habilitadas.length,habilitadas:habilitadas.length}};return r;
}
