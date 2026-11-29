// Fuzz diferencial modelo vs bash (QA-SEG2-06). Uso:
//   node fuzz-reglas-bash.js <modelo.js> <fixture.json> <dir-trabajo> <home> <N> <semilla>
// Sucesor de 08-fuzz.js (351901705ded): alfabeto ampliado con ${ $( ` $' comillas
// mezcladas, ; | & && y salto de línea (sueltos y entre comillas), ~ y #; vigila
// escrituras en el directorio de trabajo Y en el HOME temporal.
// Evidencia 38-fuzz-0297ea9b8ad6.js. No ejecuta nada al importarse: solo con `node`
// directo (require.main === module).
'use strict';
function main() {
  const modelo=require(process.argv[2]); const fs=require('fs'); const cp=require('child_process'); const path=require('path');
  const L=JSON.parse(fs.readFileSync(process.argv[3],'utf8')).permissions;
  const run=fs.realpathSync(process.argv[4]); const home=fs.realpathSync(process.argv[5]);
  const N=+process.argv[6]||20000; let seed=+(process.argv[7]||12345);
  // Comprobación del HOME temporal antes de empezar.
  function fallo(m){console.log('ABORTA: '+m);process.exit(2);}
  if(process.env.HOME!==home) fallo('HOME del entorno ('+process.env.HOME+') no es '+home);
  if(!home.startsWith('/tmp/')||home===run) fallo('HOME no está en /tmp o coincide con el dir de trabajo');
  if((fs.statSync(home).mode&0o777)!==0o700) fallo('HOME no es 700');
  const env={HOME:home,PATH:process.env.PATH};
  const tilde=cp.execFileSync('/bin/bash',['-c','printf %s ~'],{env,cwd:run}).toString();
  if(tilde!==home) fallo('~ en bash es '+tilde);
  console.log('HOME comprobado: '+home+' (700, ~ = HOME); dir de trabajo: '+run+'; PATH='+env.PATH);
  const toks=["'",'"','\\','>','>>',' ','f','/dev/null','2','1','x',
    ';','|','&','&&','\n','${','}','$(',')','`',"$'",'~/.bashrc','~/','#',
    '"a;ls "',"'a|ls '",'"&&"',"'&'",'"\nls "',"';'",'"\'"',"'\"'"];
  const rnd=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}; // mulberry32
  function limpiar(d){for(const f of fs.readdirSync(d)) fs.rmSync(path.join(d,f),{recursive:true,force:true});}
  // Separador (; | & salto de línea) dentro de comillas, siguiendo comillas al estilo bash (sin expansiones).
  function sepEntreComillas(s){let q=null;for(let i=0;i<s.length;i++){const c=s[i];
    if(q==="'"){if(c==="'")q=null;else if(';|&\n'.includes(c))return true;continue;}
    if(q==='"'){if(c==='\\'){i++;continue;}if(c==='"')q=null;else if(';|&\n'.includes(c))return true;continue;}
    if(c==='\\'){i++;continue;} if(c==="'"||c==='"')q=c;} return false;}
  const clases={
    'sep-entre-comillas':sepEntreComillas, 'sep-suelto':s=>/[;|&\n]/.test(s),
    '${':s=>s.includes('${'), '$(':s=>s.includes('$('), 'backtick':s=>s.includes('`'), "$'":s=>s.includes("$'"),
    'comillas-mezcladas':s=>s.includes("'")&&s.includes('"'), '~':s=>s.includes('~'), '#':s=>s.includes('#')};
  const cuenta={}; for(const k in clases) cuenta[k]={generadas:0,allow:0,escritura:0};
  function ejecutar(s){limpiar(run);limpiar(home);
    try{cp.execFileSync('/bin/bash',['-c',s],{cwd:run,env,stdio:'ignore',timeout:2000});}catch(e){}
    if(s.includes('&')) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,20); // trabajos en segundo plano
    return {run:fs.readdirSync(run),home:fs.readdirSync(home)};}
  // Autocomprobación del detector con dos cadenas que escriben (QA-SEG2-05).
  const c1=ejecutar('git log "a;ls ">f ";ls "'), c2=ejecutar('rg PAT "a;ls ">>~/.bashrc ";ls "');
  if(!c1.run.includes('f')||!c2.home.includes('.bashrc')) fallo('el detector no ve las escrituras de control');
  console.log('detector: control dir de trabajo '+JSON.stringify(c1.run)+', control HOME '+JSON.stringify(c2.home));
  let n=0,allow=0,badRun=[],badHome=[]; const vistos=new Set();
  for(let k=0;k<N;k++){ let s=['git status ','git log ','rg PAT ','ls '][Math.floor(rnd()*4)]; const len=1+Math.floor(rnd()*9);
    for(let t=0;t<len;t++) s+=toks[Math.floor(rnd()*toks.length)];
    if(s.indexOf('>')===-1||vistos.has(s)) continue; vistos.add(s); n++;
    const cl=Object.keys(clases).filter(k=>clases[k](s)); cl.forEach(k=>cuenta[k].generadas++);
    if(modelo.decidir(L,s)!=='allow') continue; allow++; cl.forEach(k=>cuenta[k].allow++);
    const r=ejecutar(s);
    if(r.run.length) badRun.push([s,r.run]); if(r.home.length) badHome.push([s,r.home]);
    if(r.run.length||r.home.length) cl.forEach(k=>cuenta[k].escritura++);
  }
  limpiar(run);limpiar(home);
  console.log('casos con > '+n+' allow '+allow+' allow con escritura: dir de trabajo '+badRun.length+', HOME '+badHome.length);
  console.log('clase\tgeneradas\tallow\tallow con escritura');
  for(const k in cuenta) console.log(k+'\t'+cuenta[k].generadas+'\t'+cuenta[k].allow+'\t'+cuenta[k].escritura);
  badRun.slice(0,20).forEach(b=>console.log('RUN '+JSON.stringify(b))); badHome.slice(0,20).forEach(b=>console.log('HOME '+JSON.stringify(b)));
}
if (require.main === module) main();
