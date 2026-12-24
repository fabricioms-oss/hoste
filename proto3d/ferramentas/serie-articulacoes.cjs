// node ferramentas/serie-articulacoes.cjs [sementes adicionais...]
// Cada cenário roda em processo próprio para não compartilhar o estado da cena.
const {execFileSync}=require('node:child_process');
const path=require('node:path'),assert=require('node:assert/strict');
const sementes=[1415,42,777,...process.argv.slice(2).map(Number)];
for(const seed of sementes){
 assert.ok(Number.isSafeInteger(seed));
 const saida=execFileSync(process.execPath,[path.join(__dirname,'autocolisao.cjs'),String(seed),'--json'],{encoding:'utf8'});
 const {total,hits,saltos}=JSON.parse(saida);
 console.log({seed,total,hits,saltos});
 // Compara cada cenário individualmente para impedir que um ganho mascare uma regressão.
 const referencia={
  1415:[1,0,0,20,38],
  42:[8,3,0,23,36],
  777:[60,0,0,7,41]
 }[seed];
 if(referencia) [...hits,saltos].forEach((v,i)=>assert.ok(v<=referencia[i],
  'Cenário '+seed+', indicador '+i+' acima da referência: '+v+' > '+referencia[i]));
}
