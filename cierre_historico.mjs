import {readHistoryZip} from './native_history.mjs';
import {cruzar} from './historico.mjs';
import {quick} from './quick.mjs';
export async function actualizarHistorico(r,bytes,JSZip){if(!r?.consolidacion?.operaciones)throw Error('Procesa primero la documentación');const {history,quickRows}=bytes?await readHistoryZip(bytes,JSZip):{history:[],quickRows:[]};const ops=cruzar(r.consolidacion.operaciones,history),q=quick(quickRows,ops);return {...r,historico:{operaciones:ops,quick:q,resumen:{registros:history.length,fechas:ops.filter(p=>p.cobranza.fechaCobro).length,pendientes:ops.filter(p=>!p.cobranza.fechaCobro).length,evidencias:ops.reduce((s,p)=>s+p.cobranza.evidencia.length,0),movimientosQuick:q.movements.length,vinculosQuick:q.links.filter(l=>l.matches.length).length}}};}
