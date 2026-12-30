# Junta los dibujos animados en laminas ligeras (assets/h_*.webp) y apunta donde esta cada uno (src/laminas.js).
# El contorno no va dentro: lo pone el juego al cargarlas, y asi pesan un tercio menos.
# Uso: python laminas.py gigante vuelo suelo fuego reposo posado tropa llama humo torre muralla mercado cuartel templo canon bichos espia carreta caras barco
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
def atlas(L,c,ancho): # cada dibujo recortado a su medida: devuelve [x, y, ancho, alto, ancla x, ancla y] de cada uno
    B=[caja([a],q) for a,q in zip(L,c)]; S=[recorta(a,*b[:4]) for a,b in zip(L,B)]; o=sorted(range(len(L)),key=lambda i:-B[i][3]); x=y=alto=0; q=[None]*len(L)
    for i in o:
        w,h=B[i][2:4]
        if x+w>ancho: x=0; y+=alto; alto=0
        q[i]=[x,y,w,h,B[i][4],B[i][5]]; x+=w; alto=max(alto,h)
    R=np.zeros((y+alto,ancho,4),np.float32)
    for s,(X,Y,w,h,_,_) in zip(S,q): R[Y:Y+h,X:X+w]=s
    return R,q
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
def fuego(): # chorro (10), zarpazo (6) y caida (6), con su sombra; la ultima sombra es la del reposo. En bocas, donde queda la boca en cada dibujo y hacia donde sopla
    N=[f'ds_{i:02d}' for i in range(10)]+[f'dz_{i:02d}' for i in range(6)]+[f'dh_{i:02d}' for i in range(6)]; L=[encoge(lee('_o_'+n),PD/224) for n in N]; w=L[0].shape[0]; c=(w/2,w/2+.45*H*PD); S,R=rejilla(L,c,5); guarda(S,'h_fuego',66,70)
    Z=[]
    for n in N+['dr_00']: s=cv2.resize(sombra(n),(w//2,w//2),interpolation=cv2.INTER_AREA); Z.append(np.stack([s]*3+[s],-1))
    S,Q=rejilla(Z,(w/4,w/4+.45*H*PD/2),6); g=Image.fromarray((np.clip(S[...,0],0,1)*255).astype('uint8')); g.save(D+'h_sombra2.webp',quality=55,method=6); print('h_sombra2',g.size,os.path.getsize(D+'h_sombra2.webp')//1024,'KB')
    b=json.load(open(O+'_bocas.json')); return {'fuego':R,'sombra2':Q,'bocas':b}
def reposo(): L=[encoge(lee(f'_o_dr_{i:02d}'),PD/224) for i in range(12)]; w=L[0].shape[0]; S,R=rejilla(L,(w/2,w/2+.45*H*PD),4); guarda(S,'h_reposo',72,76); return {'reposo':R}
PT=200 # puntos por unidad de modelo en las laminas de la tropa
def tropa(): # soldado de cara (24), de espaldas (12), orco (14), bandera (8) y teja (8); y como se ve la tela de cada color
    o={}
    for k,W in (('sold',[('ts',24),('te',12),('tb',8),('tj',8)]),('orco',[('to',14)])): L=[encoge(lee(f'_o_{p}_{i:02d}'),PT/400) for p,n in W for i in range(n)]; C=[(a.shape[0]/2,a.shape[0]/2+(0 if p=='tj' else .18*H*PT)) for a,p in zip(L,[p for p,n in W for i in range(n)])]; S,o[k]=atlas(L,C,760); guarda(S,'h_'+k,80,82)
    M=[lee(f'_o_tc_{i}') for i in range(9)]; k=M[8]; m=k[...,3]>.99; g=k[...,1][m]; r,b=np.median(k[...,0][m]/g),np.median(k[...,2][m]/g); v=(g-np.maximum(k[...,0][m],k[...,2][m]))/(1-max(r,b)); T=[] # v: cuanto verde de la tela hay en cada punto
    for i in range(8):
        c=[M[i][...,j][m] for j in range(3)]; X=np.linspace(0,1,9); t=[]
        for x in X: q=np.exp(-((v-x)/.05)**2)+1e-9; f=q.sum()>30; t.append([float((c[j]*q).sum()/q.sum()) if f else None for j in range(3)])
        ok=[j for j in range(9) if t[j][0] is not None]; T.append([[int(round(255*np.interp(x,[0]+[X[j] for j in ok if X[j]>0],[0]+[t[j][h] for j in ok if X[j]>0]))) for h in range(3)] for x in X])
    o['tela']={'r':round(float(r),3),'b':round(float(b),3),'t':T}; print('tela',o['tela']['r'],o['tela']['b'],T[0]); return o
def ruido(h,w,ph,pw,s): # se repite por los cuatro lados
    g=np.random.default_rng(s).random((ph,pw)); Y=np.arange(h)/h*ph; X=np.arange(w)/w*pw; y0=np.floor(Y).astype(int); x0=np.floor(X).astype(int); f=lambda t:t*t*(3-2*t); fy=f(Y-y0)[:,None]; fx=f(X-x0)[None]; a=lambda i,j:g[np.ix_((y0+i)%ph,(x0+j)%pw)]; return a(0,0)*(1-fy)*(1-fx)+a(0,1)*(1-fy)*fx+a(1,0)*fy*(1-fx)+a(1,1)*fy*fx
def llama(N=16,W=80,H_=120): # una llama que no para: gris oscuro lo frio y blanco lo mas caliente. El juego le pone los colores
    w,h=W*3,H_*3; T=2*h; A=ruido(T,w,7,4,1); B=ruido(T,w,16,7,2); C=ruido(T,w,5,3,3); u=np.linspace(-1,1,w)[None]; v=(1-np.arange(h)/(h-1))[:,None]; o=[]
    for i in range(N):
        d=lambda n,k:np.roll(n,-int(round(T*k*i/N)),0)[:h]; a,b,c=d(A,1),d(B,2),d(C,1); x=u+(c-.5)*1.5*v**.8+(a-.5)*.55*v; r=.64*np.sqrt(np.clip(v*6,0,1))*np.clip(1-v,0,1)**.62*(1+.35*(a-.5)); f=1-np.abs(x)/np.maximum(r,.02)
        t=np.clip(f*1.25,-1,1.1)*(1-.55*v)+(b-.5)*.75*(.25+v)+(a-.5)*.35-.10; t*=np.clip((1-np.abs(u))*6,0,1)*np.clip((1-v)*8,0,1)*np.clip(v*24,0,1); o.append(cv2.resize(np.clip(t,0,1).astype(np.float32),(W,H_),interpolation=cv2.INTER_AREA))
    g=Image.fromarray((np.concatenate([np.concatenate(o[i*8:i*8+8],1) for i in range(N//8)],0)*255).astype('uint8')); g.save(D+'h_llama.webp',quality=60,method=6); print('h_llama',g.size,os.path.getsize(D+'h_llama.webp'),'bytes'); return {'llama':[W,H_,W/2,H_-4,8,N]}
ESC=.74/.56; TIPO={'p':0,'c':1,'m':2,'t':3,'w':4,'f':5}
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
    z=.86/.74 if k=='canon' else 1; E=ESC*z # el cañon del mapa se pinta algo mas grande que los demas edificios
    for i,(s,hw,hh,t) in enumerate(T): c=t['c']; e=t['s']; L.append([round(c[0]*E,3),round(-c[1]*E,3),round(c[2]*E,3),round(t['r']*E,3),TIPO[t['t']],int(pos[i][0]),int(pos[i][1]),int(hw),int(hh),round(((-c[1]*H+c[2]*K) if t.get('l') else (-e[1]*H+e[2]*K))*E,3)]+([t['l']] if t.get('l') else [])) # lo decimo dice cual va delante; lo ultimo, de que parte es
    n=len(T[0][3]['g']); guarda(S,'h_'+k,76,80)
    if not any(l[4]==0 for l in L): return {k:{'pu':round(pu/z,1),'n':n,'t':L}} # lo que no es de piedra no se agrieta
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
def bichos(): # la oveja que salta (7) y la langosta (4). En 'oveja' y 'langosta', donde cae cada dibujo
    L=[encoge(lee(f'_o_bo_{i:02d}'),230/400) for i in range(7)]+[encoge(lee(f'_o_bl_{i:02d}'),150/400) for i in range(4)]; C=[(a.shape[0]/2,a.shape[0]/2+.18*H*p) for a,p in zip(L,[230]*7+[150]*4)]; S,q=atlas(L,C,330); guarda(S,'h_bichos',78,80); return {'bichos':q}
def espia(): # de cara: anda (8), anda con el saco (8), mira a los lados (2) y lo coge (2); de espaldas: anda (8) y con el saco (8)
    L=[encoge(lee('_o_'+n),PT/400) for n in [f'be_{i:02d}' for i in range(20)]+[f'bd_{i:02d}' for i in range(16)]]; C=[(a.shape[0]/2,a.shape[0]/2+.18*H*PT) for a in L]; S,q=atlas(L,C,640); guarda(S,'h_espia',76,78); return {'espia':q}
def carreta(): # seis dibujos: las ruedas giran y la mula anda
    L=[encoge(lee(f'_o_bc_{i:02d}'),110/170) for i in range(6)]; w=L[0].shape[0]; S,R=rejilla(L,(w/2,w/2+.18*H*110),3); guarda(S,'h_carreta',76,80); return {'carreta':R}
def gigante(): # anda de cara (8) y de espaldas (8), quieto (1), coge impulso (2), baja la maza (1), golpea (2), ruge (2) y lo celebra (2); y el dibujo de su carta
    P=250; L=[encoge(lee(f'_o_gp_{i:02d}'),P/400) for i in range(26)]; C=[(a.shape[0]/2,a.shape[0]/2+.52*H*P) for a in L]; S,q=atlas(L,C,1300); guarda(S,'h_gigante',70,76); m=Image.open(O+'c_gigante.png').convert('RGB').resize((400,300),Image.LANCZOS); save(m,'c_gigante',84); return {'gigante':q}
def barco(): # los barcos de mapa (vacio, con tropas y pirata, cada uno de lado, viniendo y alejandose), los fijos de cada color, el cofre y los dibujos de la carta y del evento
    P=190; L=[encoge(lee(f'_o_bq_{i:02d}'),P/300) for i in range(9)]; C=[(a.shape[0]/2,a.shape[0]/2+.52*np.cos(np.radians(40))*P) for a in L]; S,q=atlas(L,C,760); guarda(S,'h_barco',76,80)
    for c in range(8): save(borde(f'barco{c}',4.2,2.6,sombra=False),f'barco{c}',84)
    save(borde('cofre',4.6,2.8,sombra=False),'cofre',86); [save(Image.open(O+n+'.png'),n,88) for n in ('i_barco','i_cofre')]; [save(Image.open(O+n+'.png').convert('RGB'),n,82) for n in ('c_traicion','e_piratas')]; print(sum(os.path.getsize(D+n+'.webp') for n in ['i_barco','i_cofre','cofre','c_traicion','e_piratas']+[f'barco{c}' for c in range(8)])//1024,'KB sueltos'); return {'barco':q}
def caras(): # las reacciones, con su contorno, recortadas y centradas
    for n in ('risa','aplauso','enfado','susto','brindis','llanto'):
        m=borde('c_'+n,8,5,sombra=False); b=m.getchannel('A').point(lambda v:255 if v>24 else 0).getbbox(); m=m.crop(b); l=round(max(m.size)*1.04); M=Image.new('RGBA',(l,l)); M.paste(m,((l-m.width)//2,(l-m.height)//2)); save(M.resize((160,160),Image.LANCZOS),'r_'+n,84); print('r_'+n,os.path.getsize(D+f'r_{n}.webp'),'bytes')
    return {}
if __name__=='__main__':
    R=json.loads(re.search(r'LAM = (.*);',open(JS,encoding='utf8').read()).group(1)) if os.path.exists(JS) else {}
    for a in sys.argv[1:]: R.update({'vuelo':vuelo,'suelo':suelo,'fuego':fuego,'reposo':reposo,'posado':posado,'tropa':tropa,'llama':llama,'humo':humo,'bichos':bichos,'espia':espia,'carreta':carreta,'caras':caras,'gigante':gigante,'barco':barco}.get(a,lambda:roto(a))())
    t='// Lo escribe art/laminas.py: no se cambia a mano. Dónde está cada dibujo en las láminas h_*.webp\nexport const LAM = '+json.dumps(R,separators=(',',':'))+';\n'
    open(JS,'w',encoding='utf8').write(t); print(len(t),'bytes de datos;',sum(os.path.getsize(f) for f in glob.glob(D+'h_*'))//1024,'KB en láminas')
