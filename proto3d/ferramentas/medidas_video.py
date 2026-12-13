import json, numpy as np
D=json.load(open('/tmp/mpw/poses.json'))
# mediapipe world: x right, y down, z toward camera; meters, origin hips
def ang(a,b,c):
    v1=np.array(a)-b; v2=np.array(c)-b; return np.degrees(np.arccos(np.clip(np.dot(v1,v2)/np.linalg.norm(v1)/np.linalg.norm(v2),-1,1)))
R=[]
for f in D:
    for p in f['p']:
        P=np.array(p)
        sh=(P[11]+P[12])/2; hp=(P[23]+P[24])/2; nose=P[0]
        hands=(P[15]+P[16])/2
        up=-(hands[1]-nose[1])            # >0 mãos acima do nariz
        handHi=-(min(P[15][1],P[16][1])-nose[1])
        handBack=None
        sl=P[12]-P[11]; hl=P[24]-P[23]
        tw=np.degrees(np.arctan2(sl[2],sl[0])-np.arctan2(hl[2],hl[0])); tw=(tw+180)%360-180
        trunk=sh-hp; lean=np.degrees(np.arctan2(np.hypot(trunk[0],trunk[2]),-trunk[1]))
        kn=[180-ang(P[23],P[25],P[27]),180-ang(P[24],P[26],P[28])]
        el=[180-ang(P[11],P[13],P[15]),180-ang(P[12],P[14],P[16])]
        shflex=[ang(P[23],P[11],P[13]),ang(P[24],P[12],P[14])]
        stance=np.linalg.norm((P[27]-P[28])[[0,2]])
        R.append(dict(t=f['t'],handHi=handHi,tw=abs(tw),lean=lean,kn=max(kn),el=max(el),shf=max(shflex),st=stance,hipH=-(P[27][1]+P[28][1])/2))
import statistics as S
def pct(k,q):return float(np.percentile([r[k] for r in R],q))
print('quadros-pessoa',len(R))
for k,n in [('handHi','mão mais alta acima do nariz (m)'),('tw','torção ombro-quadril (graus)'),('lean','inclinação do tronco (graus)'),('kn','flexão de joelho (graus)'),('el','flexão de cotovelo (graus)'),('shf','elevação do braço no ombro (graus)'),('st','abertura dos pés (m)')]:
    print(n, 'p10 %.2f  mediana %.2f  p90 %.2f  max %.2f'%(pct(k,10),pct(k,50),pct(k,90),pct(k,99)))
