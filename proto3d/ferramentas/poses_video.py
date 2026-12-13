import sys, json, cv2, numpy as np, mediapipe as mp
from mediapipe.tasks import python as mpt
from mediapipe.tasks.python import vision
V=sys.argv[1]
opt=vision.PoseLandmarkerOptions(base_options=mpt.BaseOptions(model_asset_path='/tmp/mp/pose_full.task'),running_mode=vision.RunningMode.VIDEO,num_poses=2)
lm=vision.PoseLandmarker.create_from_options(opt)
cap=cv2.VideoCapture(V);fps=cap.get(cv2.CAP_PROP_FPS);out=[];i=0
while True:
    ok,fr=cap.read()
    if not ok:break
    if i%3==0:
        img=mp.Image(image_format=mp.ImageFormat.SRGB,data=cv2.cvtColor(fr,cv2.COLOR_BGR2RGB))
        r=lm.detect_for_video(img,int(i*1000/fps))
        out.append({'t':round(i/fps,2),'p':[[[round(l.x,3),round(l.y,3),round(l.z,3)] for l in w] for w in r.pose_world_landmarks],'s':[[[round(l.x,3),round(l.y,3)] for l in n] for n in r.pose_landmarks]})
    i+=1
json.dump(out,open('/tmp/mpw/poses.json','w'))
print(len(out),'quadros',sum(1 for o in out if o['p']),'com pessoa',sum(1 for o in out if len(o['p'])==2),'com duas')
