# Lo comun a pack.py y laminas.py: carpetas, sombra, contorno de maqueta y guardado
from PIL import Image, ImageFilter
import numpy as np, glob, os, sys, json, io, base64, cv2
AQUI=os.path.dirname(os.path.abspath(__file__)); O=os.path.join(os.environ.get('TANON_OUT') or os.path.join(AQUI,'out'),''); D=os.path.join(AQUI,'..','assets',''); os.makedirs(D,exist_ok=True)
def clean(m): # quita el velo del plano de sombras
    a=np.asarray(m.convert('RGBA')).astype(float).copy(); al=a[...,3]; a[...,3]=np.clip((al-14)*255/241,0,255); return Image.fromarray(a.astype('uint8'),'RGBA')
def borde(n,oscuro,claro,px=None,sombra=True): # contorno oscuro y filo claro, para que las piezas destaquen sobre cualquier casilla
    a=np.asarray(Image.open(O+'_o_'+n+'.png').convert('RGBA')).astype(np.float32)/255; al=a[...,3]
    d=cv2.distanceTransform((al<.5).astype('uint8'),cv2.DIST_L2,5); linea=np.clip(oscuro-d+.5,0,1); filo=np.clip(oscuro+claro-d+.5,0,1)*.92 if claro else linea*0
    sh=np.zeros_like(al)
    if sombra and os.path.exists(O+'_s_'+n+'.png'): sh=np.clip((np.asarray(Image.open(O+'_s_'+n+'.png').convert('RGBA'))[...,3].astype(np.float32)-14)/241,0,1); sh=np.where(d>0,sh,0)*.9
    C=np.zeros(a.shape,np.float32); C[...,3]=sh
    for col,k in ((np.array([255,250,236])/255,filo),(np.array([38,19,8])/255,linea),(None,al)):
        c=a[...,:3] if col is None else np.broadcast_to(col,a[...,:3].shape); o=k+C[...,3]*(1-k); C[...,:3]=np.where(o[...,None]>0,(c*k[...,None]+C[...,:3]*(C[...,3]*(1-k))[...,None])/np.maximum(o,1e-6)[...,None],0); C[...,3]=o
    m=Image.fromarray((C*255).clip(0,255).astype('uint8'),'RGBA'); return m.resize((px,round(px*m.height/m.width)),Image.LANCZOS) if px else m
def save(m,n,q=84): m.save(D+n+'.webp',quality=q,method=6,alpha_quality=90)
