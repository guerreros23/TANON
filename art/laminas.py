# Junta los dibujos animados en laminas ligeras (assets/h_*.webp) y apunta donde esta cada uno (src/laminas.js).
# El contorno no va dentro: lo pone el juego al cargarlas, y asi pesan un tercio menos. Uso: python laminas.py vuelo suelo posado torre humo
# Solo toca lo que se le pide; lo demas se queda como esta.
from borde import *
import re
K,H=np.sin(np.radians(55)),np.cos(np.radians(55)); JS=os.path.join(AQUI,'..','src','laminas.js')
PD=112; M=5 # puntos por unidad de modelo en las laminas del dragon; hueco alrededor de cada dibujo, para el contorno
def lee(p): return np.asarray(Image.open(O+p+'.png').convert('RGBA')).astype(np.float32)/255
def encoge(a,k): # reduce sin ensuciar los bordes
    a=a.copy(); a[...,:3]*=a[...,3:]; w,h=round(a.shape[1]*k),round(a.shape[0]*k); ch=[np.asarray(Image.fromarray(a[...,i]).resize((w,h),Image.LANCZOS)) for i in range(4)]; al=np.clip(ch[3],0,1); al=np.where(al<.02,0,al); return np.stack([np.clip(c/np.maximum(al,1e-4),0,1)*(al>0) for c in ch[:3]]+[al],-1)
def img(a): return Image.fromarray((a*255).round().clip(0,255).astype('uint8'),'RGBA')
def guarda(a,n,q=70,aq=75): img(a).save(D+n+'.webp',quality=q,method=6,alpha_quality=aq); print(n,a.shape[1],'x',a.shape[0],os.path.getsize(D+n+'.webp')//1024,'KB')
def caja(L,c): # recuadro comun a todos los dibujos, y donde cae en el el punto c
    m=np.max([a[...,3] for a in L],0)>.03; y=np.where(m.any(1))[0]; x=np.where(m.any(0))[0]; x0,x1,y0,y1=x[0]-M,x[-1]+1+M,y[0]-M,y[-1]+1+M; x0,x1,y0,y1=map(int,(x0,x1,y0,y1)); return x0,y0,x1-x0,y1-y0,round(c[0]-x0,1),round(c[1]-y0,1)
def recorta(a,x0,y0,w,h): b=np.zeros((h,w)+a.shape[2:],np.float32); X0,Y0=max(0,x0),max(0,y0); X1,Y1=min(a.shape[1],x0+w),min(a.shape[0],y0+h); b[Y0-y0:Y1-y0,X0-x0:X1-x0]=a[Y0:Y1,X0:X1]; return b
def rejilla(L,c,cols): # lamina con todos del mismo tamano: devuelve [ancho, alto, ancla x, ancla y, columnas, cuantos]
    x0,y0,w,h,ax,ay=caja(L,c); f=-(-len(L)//cols); S=np.zeros((f*h,cols*w,4),np.float32)
    for i,a in enumerate(L): S[i//cols*h:(i//cols+1)*h,i%cols*w:(i%cols+1)*w]=recorta(a,x0,y0,w,h)
    return S,[w,h,ax,ay,cols,len(L)]
def sombra(n): # solo la sombra del suelo, rellenando lo que tapa el cuerpo para que no queden escalones
    s=np.clip((lee('_s_'+n)[...,3]*255-14)/241,0,1); d=(lee('_o_'+n)[...,3]<.02).astype(np.float32); d=cv2.erode(d,np.ones((5,5))); s=s*d
    r=np.zeros_like(s); t=np.zeros_like(s)
    for g in (4,12,36,90): A=cv2.GaussianBlur(s,(0,0),g); B=cv2.GaussianBlur(d,(0,0),g); k=np.clip(1-t,0,1)*np.clip(B*4,0,1); r+=k*A/np.maximum(B,1e-4); t+=k
    return np.where(d>0,s,r/np.maximum(t,1e-4))
def vuelo():
    R={}
    for v in (-90,-60,-30,0,30,60,90):
        L=[encoge(lee(f'_o_dv{v}_{i:02d}'),PD/224) for i in range(12)]; c=L[0].shape[0]/2; S,R[f'v{v}']=rejilla(L,(c,c),4); guarda(S,f'h_v{v}',68)
    L=[encoge(lee('_o_'+n),PD/224) for n in ['da_00','da_01','da_02','df_00','df_01','df_02','df_03']]; c=L[0].shape[0]/2; S,R['aire']=rejilla(L,(c,c),4); guarda(S,'h_aire',70)
    return R
def suelo():
    N=[f'dt_{i:02d}' for i in range(5)]+[f'dl_{i:02d}' for i in range(9)]; L=[encoge(lee('_o_'+n),PD/224) for n in N]; w=L[0].shape[0]; c=(w/2,w/2+.45*H*PD); S,R=rejilla(L,c,5); guarda(S,'h_suelo',70)
    Z=[]
    for n in N: s=cv2.resize(sombra(n),(w//2,w//2),interpolation=cv2.INTER_AREA); Z.append(np.stack([s]*3+[s],-1))
    S,Q=rejilla(Z,(w/4,w/4+.45*H*PD/2),5); g=Image.fromarray((np.clip(S[...,0],0,1)*255).astype('uint8')); g.save(D+'h_sombra.webp',quality=60,method=6); print('h_sombra',g.size,os.path.getsize(D+'h_sombra.webp')//1024,'KB'); return {'suelo':R,'sombra':Q}
def posado(): save(borde('dragon',4*220/243,2.4*220/243),'dragon',84); print('dragon',os.path.getsize(D+'dragon.webp')//1024,'KB'); return {}
ESC=.74/.56; TIPO={'p':0,'c':1,'m':2}
def roto(k): # cada trozo, una tira con sus vueltas; delante va su sitio en el edificio, en unidades del mapa
    j=json.load(open(O+f'_rz_{k}.json')); a=lee('_rz_'+k); T=[]; pu=240; ss=2
    for t in j['t']:
        r=int(t['r']*j['pu']*1.12)+4; C=[recorta(a,int(round(u))-r,int(round(v))-r,2*r,2*r) for u,v in t['g']]; C=[encoge(c,1/ss) for c in C]; m=np.max([c[...,3] for c in C],0)>.03; n=m.shape[0]; y=np.where(m.any(1))[0]; x=np.where(m.any(0))[0]; q=n/2; hw=int(np.ceil(max(q-x[0],x[-1]+1-q)))+6; hh=int(np.ceil(max(q-y[0],y[-1]+1-q)))+6
        T.append((np.concatenate([recorta(c,int(q)-hw,int(q)-hh,2*hw,2*hh) for c in C],1),hw,hh,t))
    ancho=max(max(t[0].shape[1] for t in T),620); o=sorted(range(len(T)),key=lambda i:-T[i][2]); x=y=alto=0; pos={}
    for i in o:
        s=T[i][0]
        if x+s.shape[1]>ancho: x=0; y+=alto; alto=0
        pos[i]=(x,y); x+=s.shape[1]; alto=max(alto,s.shape[0])
    S=np.zeros((y+alto,ancho,4),np.float32)
    for i,(X,Y) in pos.items(): s=T[i][0]; S[Y:Y+s.shape[0],X:X+s.shape[1]]=s
    L=[]
    for i,(s,hw,hh,t) in enumerate(T): c=t['c']; e=t['s']; L.append([round(c[0]*ESC,3),round(-c[1]*ESC,3),round(c[2]*ESC,3),round(t['r']*ESC,3),TIPO[t['t']],int(pos[i][0]),int(pos[i][1]),int(hw),int(hh),round((-e[1]*H+e[2]*K)*ESC,3)]) # el ultimo dice cual va delante
    n=len(T[0][3]['g']); guarda(S,'h_'+k,76,80)
    # grietas: las rayas por donde se va a partir, sacadas de los propios trozos en su sitio; finas, torcidas, de grueso desigual y con ramas
    w=int(1.0*pu); I=np.full((w,w),-1); cx,cy=w/2,w*.82
    for i in sorted(range(len(T)),key=lambda i:L[i][9]):
        s,hw,hh,t=T[i]; m=s[:,:2*hw,3]>.5; X=int(round(cx+L[i][0]*pu))-hw; Y=int(round(cy+(L[i][1]*K-L[i][2]*H)*pu))-hh; z=I[Y:Y+2*hh,X:X+2*hw]; z[m]=i
    g=np.zeros((w,w),np.float32); t=np.array([l[4] for l in L]+[9])[I]
    for dy,dx in ((0,1),(1,0)): J=np.roll(I,(-dy,-dx),(0,1)); u=np.roll(t,(-dy,-dx),(0,1)); g=np.maximum(g,((I!=J)&(I>=0)&(J>=0)&(t<2)&(u<2)).astype(np.float32))
    z=np.random.default_rng(7); W=w*2; ru=lambda s,f:(lambda a:a/np.abs(a).max())(cv2.GaussianBlur(z.standard_normal((W,W)).astype(np.float32),(0,0),s))*f; e=cv2.resize(g,(W,W),interpolation=cv2.INTER_NEAREST)
    dentro=cv2.erode(cv2.resize((I>=0).astype(np.uint8),(W,W),interpolation=cv2.INTER_NEAREST),np.ones((5,5)))*(cv2.resize(np.where(I>=0,t,9).astype(np.uint8),(W,W),interpolation=cv2.INTER_NEAREST)==0); P=np.argwhere(e>0)
    for _ in range(26): # ramas: salen de una raya y se apagan
        q=P[z.integers(len(P))].astype(float); a=z.uniform(0,6.28)
        for s in range(z.integers(5,13)): b=q+3*np.array([np.sin(a),np.cos(a)]); cv2.line(e,(int(q[1]),int(q[0])),(int(b[1]),int(b[0])),.6 if s>5 else .85,1); q=b; a+=z.uniform(-.8,.8)
    X,Y=np.meshgrid(np.arange(W,dtype=np.float32),np.arange(W,dtype=np.float32)); d=cv2.distanceTransform((e<.5).astype(np.uint8),cv2.DIST_L2,5); d=cv2.remap(d,X+ru(3,3.2)+ru(9,3),Y+ru(3,3.2)+ru(9,3),cv2.INTER_LINEAR); g=cv2.GaussianBlur(np.clip(1.5+ru(7,1.5)-d*.8,0,1)*dentro,(0,0),.7)
    y=np.where(g.any(1))[0]; x=np.where(g.any(0))[0]; x0,x1,y0,y1=x[0]-4,x[-1]+5,y[0]-4,y[-1]+5; g=g[y0:y1,x0:x1]; Image.fromarray((g*255).astype('uint8')).save(D+f'h_{k}_g.webp',quality=70,method=6); print('grietas',g.shape,os.path.getsize(D+f'h_{k}_g.webp'),'bytes')
    return {k:{'pu':pu,'n':n,'g':[round(float(cx*2-x0)/2,2),round(float(cy*2-y0)/2,2)],'t':L}} # las grietas van al doble de puntos por unidad
def humo(): # bocanadas en fila, en gris: el juego las tine
    a=encoge(lee('_humo'),.5); a[...,:3]=np.clip(a[...,:3].mean(-1,keepdims=True),0,1); guarda(a,'h_humo',55,60); return {'humo':a.shape[1]//a.shape[0]}
if __name__=='__main__':
    R=json.loads(re.search(r'LAM = (.*);',open(JS,encoding='utf8').read()).group(1)) if os.path.exists(JS) else {}
    for a in sys.argv[1:]: R.update({'vuelo':vuelo,'suelo':suelo,'posado':posado,'humo':humo}.get(a,lambda:roto(a))())
    t='// Lo escribe art/laminas.py: no se cambia a mano. Dónde está cada dibujo en las láminas h_*.webp\nexport const LAM = '+json.dumps(R,separators=(',',':'))+';\n'
    open(JS,'w',encoding='utf8').write(t); print(len(t),'bytes de datos;',sum(os.path.getsize(f) for f in glob.glob(D+'h_*'))//1024,'KB en láminas')
