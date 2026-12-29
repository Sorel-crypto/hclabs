import {writeXlsx} from './escribir_xlsx.mjs';
import {hojaResumen} from './hoja_resumen.mjs';
import {hojaConciliacion} from './hoja_conciliacion.mjs';
import {hojaDetalle} from './hoja_detalle.mjs';
import {hojaQuick} from './hoja_quick.mjs';
import {hojaAclaraciones} from './hoja_aclaraciones.mjs';
export async function exportarOperativo(r,Z){if(!Z)throw Error('Biblioteca ZIP no disponible');if(!r?.consolidacion?.operaciones?.length)throw Error('No hay operaciones para exportar');if(r.pdfPendientes||r.errores?.length||r.consolidacion.resumen?.bloqueadas)throw Error('Hay errores de lectura u operaciones bloqueadas: resuelve antes de exportar');return writeXlsx([hojaResumen(r),hojaConciliacion(r),hojaDetalle(r),hojaQuick(r),hojaAclaraciones(r)],Z);}
