// node ferramentas/golpes.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
const passo=Function(src+'\nreturn avancaCorpo')();
function impulso(hz,d,peg='duas'){
 const m={x:0,z:0,vx:0,vz:0},sa={tipo:'espada',peg,k:1,t:0};
 for(let i=0;i<hz/2;i++){
  sa.t+=1/hz;passo(m,sa,{passo:1,reto:true},[0,1,d],1/hz);
 }
 return m.vz
}
for(const hz of [30,60,120]){
 assert.equal(impulso(hz,.45),0);
 assert(impulso(hz,1.15,'meia')>impulso(hz,1.15));
 assert(Math.abs(impulso(hz,2.5)-1.1)<1e-9);
}
(async()=>{
 const {ameaca}=await import('../duelo/ia.js');
 const zero=()=>({x:0,y:0,z:0}),alvo=y=>({translation:()=>({x:0,y,z:0}),linvel:zero});
 const h={b:{peito:alvo(1.3),cabeca:alvo(1.65)}};
 const b={translation:()=>({x:0,y:.65,z:1}),worldCom:()=>({x:0,y:.85,z:1}),
  rotation:()=>({...zero(),w:1}),linvel:()=>({...zero(),z:-7}),angvel:zero};
 const o={arma:{b,A:{ponta:1}}};
 assert(ameaca(h,o));
 b.linvel=()=>({...zero(),z:7});assert.equal(ameaca(h,o),null);
 b.linvel=()=>({...zero(),x:8});assert.equal(ameaca(h,o),null);
 b.linvel=zero;b.angvel=()=>({...zero(),x:-10});assert(ameaca(h,o));
 o.caido=1;assert.equal(ameaca(h,o),null);
 console.log('Passo por alcance e guarda por aproximação OK');
})();
