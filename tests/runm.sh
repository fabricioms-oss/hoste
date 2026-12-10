#!/bin/bash
# uso: runm.sh tag total "seco:1 seco:2 chuva:1 ..."
mkdir -p "$(dirname "$0")/out"; tag=$1; tot=$2; shift 2
cd "$(dirname "$0")" && node -e "require('./load.js')"
for cs in $@; do cl=${cs%%:*}; sd=${cs##*:}; cp _simbundle.js _q${tag}_${cl}$sd.js; (timeout 1200 node nodetest2.js 0 $tot $cl $sd ${STEPS:-12000} ./_q${tag}_${cl}$sd.js > out/r_${tag}_${cl}_$sd.txt; rm -f _q${tag}_${cl}$sd.js) & done; wait
for cs in $@; do cl=${cs%%:*}; sd=${cs##*:}; python3 - out/r_${tag}_${cl}_$sd.txt <<'PY'
import json,sys
L=open(sys.argv[1]).read().splitlines(); h=json.loads(L[0]); g=json.loads(L[1])
lg=[json.loads(l) for l in L if l.startswith('{"t":')]
first=next((x['t'] for x in lg if sum(x['fi'])>20),None)
us=[json.loads(l) for l in L if l.startswith('{"team"')]
win='EN' if all(u['routed'] for u in us if u['team']==1) else ('FR' if all(u['routed'] for u in us if u['team']==0) else '?')
print(sys.argv[1].split('/')[-1][2:], 'ms',h['ms'],'t',h['time'],'over',h['over'],'win',win,'contact',first,'dead%',h['deadPct'],'lost',h['lost'],'pris',h['pris'],'trip',g['trip'],'push',g['push'],'pin',g['pinned'],'crush',g['crush'],'maxdz',max(x['dz'] for x in lg),'maxP>.8',max(x['pp'][1] for x in lg))
PY
done
