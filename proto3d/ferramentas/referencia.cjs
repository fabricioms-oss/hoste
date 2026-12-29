// node proto3d/ferramentas/referencia.cjs
const {spawnSync}=require('node:child_process');
const path=require('node:path');
const testes=`mecanica rigidez anatomia duelo cadeia rapier articulacoes autocolisao cotovelo limites esforco encaixe equilibrio apoios obstaculos
locomocao marcha lateral passadas movimento quedas transicao aparo reacao respiracao animo rastro volume reuniao
zoom visibilidade quadros reproduzir uniao fileiras composicao distancia espaco-coletivo alcance golpes decisoes combate lacos manobras anatomia-batalha passo-batalha andar`.split(/\s+/);
const falhas=[];
for(const nome of testes){
 const r=spawnSync(process.execPath,[path.join(__dirname,nome+'.cjs')],{stdio:'inherit',timeout:180000});
 console.log(r.status===0?'OK':'FALHA',nome);
 if(r.status!==0){falhas.push(nome);if(r.error)console.error(r.error.message)}
}
console.log(testes.length-falhas.length,'de',testes.length,'testes passaram');
if(falhas.length){console.error(falhas.join(', '));process.exitCode=1}
