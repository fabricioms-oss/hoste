const fs=require('node:fs'),path=require('node:path'),
ler=n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8'),src=['corpo','caixa','movimento'].map(ler).join('\n');
const js=ler('exercitos')
Function(src+'\n'+js.slice(js.indexOf('stats={};'),js.indexOf('// Uma linha por pose'))+`
const base={stat:[0]},estados=[0],individuos=new Map(),ta=2*Math.PI,a=new Uint8Array(16);
a[6]=128;let tempo,prev,max=0;
for(let i=0;i<100;i++){
 tempo=i/60;
 const [m,M]=individual(0,0,0,0,0,a,0,i<30||i>55?-1:(i-30)/25);
 individuos.set(0,m);
 if(!M.flat().every(Number.isFinite))throw Error('NaN');
 if(prev)for(const b of [4,5,6,7]){
 const angle=Math.acos(clampR((M[b].reduce((s,x,j)=>s+(j<12?x*prev[b][j]:0),0)-1)/2,-1,1))*180/Math.PI;
 max=Math.max(max,angle);
 }
 prev=M
}
console.log('Maior giro entre quadros a 60 Hz:',max);
if(max>27)throw Error('Giro abrupto');
`)()
