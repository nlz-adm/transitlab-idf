import {readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {endianness} from 'node:os';

export const read=(dir,file)=>JSON.parse(readFileSync(join(dir,file),'utf8'));
export function write(dir,file,data){
  writeFileSync(join(dir,file),JSON.stringify(data,(_,v)=>{
    if(typeof v==='number'&&!Number.isFinite(v))throw Error('Nombre non fini');
    return v;
  })+'\n');
}
export function binary(dir,file){
  const data=readFileSync(join(dir,file));
  if(endianness()!=='LE'||data.byteLength%4)throw Error('Format binaire attendu · uint32 little endian');
  return new Uint32Array(data.buffer,data.byteOffset,data.byteLength/4);
}
export function inputs(){
  const [dir,profile]=process.argv.slice(2);
  if(!dir)throw Error('Dossier de calcul manquant');
  return {dir:resolve(dir),cfg:JSON.parse(readFileSync(profile||fileURLToPath(new URL('./idf.json',import.meta.url))))};
}
