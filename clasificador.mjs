export function clasificar(text){
 const n=text.normalize('NFKD').replace(/\p{M}/gu,'').toUpperCase().replace(/\s+/g,' ').trim();
 if(!n)return 'sin_texto';
 if(/TIPO DE COMPROBANTE/.test(n)&&/REGIMEN FISCAL|USO CFDI|METODO DE PAGO/.test(n))return 'cfdi';
 const issuer=/GRUPO CONSULTOR EMPRESARIAL|CARGO AIR TRANSPORT/.test(n.slice(0,600));
 if(issuer&&/SUMAN GASTOS|GASTOS A CARGO DEL CLIENTE/.test(n)&&/SALDO|TOTAL GXS|SUMA\s*:/.test(n))return 'relevante';
 if(issuer&&/OPERACI[O0]N\s*:/.test(n)&&/PEDIMENTO/.test(n)&&/TOTAL IMP\.?/.test(n)&&/IMPUESTOS/.test(n))return 'relevante';
 if(/RELACI[O0]N\s+DE\s+GASTOS/.test(n)||issuer&&/OPERACI[O0]N\s*:/.test(n))return 'revision';
 return 'excluido';
}
