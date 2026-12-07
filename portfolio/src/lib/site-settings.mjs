export const legacyHost='jandersoncampelo.github.io';
export const customHost='jandersoncampelo.dev';
export function siteHost(value=legacyHost){
 if(![legacyHost,customHost].includes(value))throw new Error('Unsupported portfolio hostname');
 return value;
}
export function indexingAllowed({host,requested,fixture}){
 return siteHost(host)===customHost&&requested==='true'&&fixture===false;
}
