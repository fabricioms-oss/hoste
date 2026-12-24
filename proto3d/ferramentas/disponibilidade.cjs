// Verificação externa, inclusive quando a página não chega a executar JavaScript.
const {spawnSync}=require('node:child_process');
const base=new URL(process.argv[2]||'https://fabricioms-oss.github.io/hoste/proto3d/');
for(const rota of ['./','caixa-worker.js','quadro-worker.js','diagnostico.js','render.js']){
 const alvo=new URL(rota,base);
 const r=spawnSync('curl',['--max-time','15','-sSL','-o','/dev/null','-w','%{http_code}',alvo.href],{encoding:'utf8'});
 const status=r.status===0?Number(r.stdout):0;
 const classe=status===503?'Serviço indisponível':status===200?'OK':status?'Erro HTTP':'Falha de rede ou curl';
 console.log(alvo.href,status,classe);
 if(status!==200)process.exitCode=1;
}
