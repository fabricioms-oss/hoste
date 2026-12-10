import json,sys
for f in sys.argv[1:]:
    for l in open(f):
        if l.startswith('CAUSE '):
            c=json.loads(l[6:])
            W={-1:'-',1:'espada',2:'esp.curta',3:'lança',4:'machado',5:'acha',6:'maça',7:'malho',8:'lança mont.',9:'punhal',10:'flecha',11:'virote'}
            F={1:'morto',2:'sangrou',5:'prisioneiro',6:'no chão',7:'aperto'}
            T={0:'inf',1:'tiro',2:'cav'}
            print(f, ', '.join(f"{'EN' if k.split(':')[0]=='0' else 'FR'} {T[int(k.split(':')[1])]} {F.get(int(k.split(':')[2][1:]),k)} {W.get(int(k.split(':')[3][1:]))} {v}" for k,v in sorted([x for x in c.items() if not x[0].startswith("ATT")], key=lambda x:-x[1])[:14]))
