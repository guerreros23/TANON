# El Gigante Palomo: cabeza esculpida a partir de dos fotos (de frente y de perfil), cuerpo articulado y maza. Mira hacia -Y.
# Uso: python gigante.py g   (los dibujos de la lamina)   python gigante.py carta   (el dibujo de su carta)   y luego python laminas.py gigante
from tropa import *
import numpy as np
G=lambda x,s: np.exp(-(x/s)**2)
def curva(z,pts): # curva suave por unos puntos (alto, valor)
    a=np.array(pts,float); X,Y=a[:,0],a[:,1]; m=np.gradient(Y,X); i=np.clip(np.searchsorted(X,z,side='right')-1,0,len(X)-2); h=X[i+1]-X[i]; t=np.clip((z-X[i])/h,0,1)
    return np.maximum(0,(2*t**3-3*t**2+1)*Y[i]+(t**3-2*t**2+t)*h*m[i]+(-2*t**3+3*t**2)*Y[i+1]+(t**3-t**2)*h*m[i+1])
# ---------- la cabeza, en alturas de cabeza: z 0 es la barbilla y 1 la coronilla ----------
ANCHO=[(0,.0),(.015,.100),(.05,.163),(.11,.212),(.19,.254),(.28,.284),(.40,.306),(.52,.318),(.64,.320),(.75,.302),(.84,.266),(.92,.200),(.975,.112),(1,.0)]
FRENTE=[(0,.18),(.015,.290),(.05,.340),(.11,.360),(.19,.352),(.28,.360),(.40,.368),(.52,.360),(.64,.372),(.75,.366),(.84,.326),(.92,.240),(.975,.12),(1,.0)]
NUCA=[(0,-.12),(.03,-.02),(.10,.08),(.19,.21),(.28,.31),(.40,.385),(.52,.43),(.66,.445),(.78,.415),(.88,.33),(.95,.20),(1,.0)]
NARIZ=[(.372,0),(.386,.034),(.402,.094),(.420,.134),(.442,.151),(.468,.150),(.50,.136),(.55,.108),(.60,.076),(.645,.040),(.70,.004)]
def nuca(z): return curva(z,[(a,b+.2) for a,b in NUCA])-.2
RIE=lambda x: .10*x*np.abs(x)+.16*x*x # las comisuras suben, una algo mas que la otra
def relieve(x,z,b): # lo que sobresale la cara, hacia quien mira. b: boca abierta
    a=np.abs(x); r=0; zl=z-RIE(x)
    nz=np.clip((.645-z)/.215,0,1); anc=.034+.026*nz; r=r+curva(z,NARIZ)*np.where((z>.375)&(z<.70),1,0)*np.exp(-np.abs(x/anc)**2.7)
    r=r+.058*np.exp(-np.abs((a-.066)/.030)**2.4)*G(z-.428,.031)-.030*G(a-.034,.014)*G(z-.396,.012) # aletas y agujeros
    r=r+.026*G(a-.12,.105)*G(z-.668,.034)+.012*G(x,.07)*G(z-.66,.04) # cejas
    r=r-.050*G(a-.124,.066)*G(z-.580,.042) # cuencas
    r=r+.026*G(a-.205,.075)*G(z-.485,.060) # pomulos
    r=r-.012*G(a-.20,.05)*G(z-.33,.07)
    r=r+.022*G(x,.115)*G(z-.33,.05)-.010*G(x,.014)*G(z-.345,.03) # labio de arriba y su surco
    r=r+(.034*G(x,.100)*G(zl-.289,.019)+.042*G(x,.092)*G(zl-.232,.024)-.024*G(x,.120)*G(zl-.262,.0075))*(1-b)
    r=r-.018*G(x,.10)*G(z-.195,.022)+.030*G(x,.10)*G(z-.10,.055) # hueco y barbilla
    r=r+.010*G(a-.17,.06)*G(z-.12,.06) # mandibula
    return r
N_SUP=2.25
def cara(x,z,b=0): # la y de la superficie de delante
    w=curva(z,ANCHO); f=curva(z,FRENTE); q=np.clip(np.abs(x)/np.maximum(w,1e-4),0,.999); return -(f*(1-q**N_SUP)**(1/N_SUP)+relieve(x,z,b))
def colores(m,col,rough=.6,sss=0):
    me=m.data; c=me.color_attributes.new('col','FLOAT_COLOR','POINT'); c.data.foreach_set('color',np.concatenate([col,np.ones((len(col),1))],1).astype(np.float32).ravel()); k=('vc',rough)
    if k not in kit_m(): 
        q=bpy.data.materials.new('vc'+str(rough)); q.use_nodes=True; nt=q.node_tree; b=nt.nodes['Principled BSDF']; a=nt.nodes.new('ShaderNodeVertexColor'); a.layer_name='col'; nt.links.new(a.outputs['Color'],b.inputs['Base Color']); b.inputs['Roughness'].default_value=rough; kit_m()[k]=q
    me.materials.clear(); me.materials.append(kit_m()[k]); return m
import kit
def kit_m(): return kit._m
C3=lambda h: np.array(lin(h)[:3])
def mezcla(a,b,k): k=np.asarray(k)[...,None]; return a*(1-k)+b*k
S01=lambda t: (lambda u:u*u*(3-2*u))(np.clip(t,0,1))
def pelos(P,D,L,R,col): # muchos pelos en una sola malla: raiz, direccion, largo y grueso
    n=len(P); D=D/np.linalg.norm(D,axis=1,keepdims=True); up=np.where(np.abs(D[:,2:3])<.9,np.array([[0,0,1.]]),np.array([[1.,0,0]])); s=np.cross(D,up); s/=np.linalg.norm(s,axis=1,keepdims=True); t=np.cross(D,s); V=np.zeros((n,4,3))
    for k in range(3): a=2*math.pi*k/3; V[:,k]=P+(s*math.cos(a)+t*math.sin(a))*R[:,None]
    V[:,3]=P+D*L[:,None]; F=(np.arange(n)[:,None,None]*4+np.array([[0,1,3],[1,2,3],[2,0,3]])[None]).reshape(-1,3); o=obj(V.reshape(-1,3),[tuple(map(int,f)) for f in F],None,smooth=True,mats=[]); colores(o,np.repeat(col,4,axis=0),.75); return o
PIEL='#dba380'; PELO='#22150f'
def barba(x,y,z,b=0): # cuanta barba hay en cada punto: cerrada en el bigote (menos en el centro), alrededor de la boca, en la barbilla y por la mandibula; floja en la mejilla
    a=np.abs(x); lado=S01((y+.34)/.24); linea=.150+.20*S01((a-.09)/.19)+.13*lado; m=S01((linea-z)/.09)*(.33+.42*S01((.15-z)/.10)+.10*lado)
    big=np.exp(-np.abs((a-.080)/.082)**3)*G(z-(.338-.42*np.maximum(0,a-.045)),.027)*1.05+.35*G(x,.05)*G(z-.335,.022); lat=G(a-.148,.026)*G(z-.262,.060)*.95; per=G(x,.115)*G(z-.075,.075)*1.1; mos=.55*G(x,.030)*G(z-.178,.020)
    m=np.clip(np.maximum.reduce([m,big,lat,per,mos]),0,1); la=G(x,.125)**2.2*G(z-RIE(x)-.262,.050); m=m*(1-S01((la-.30)/.25)); nar=S01((z-.362-.10*np.maximum(0,a-.085))/.016)*(a<.11); return m*(1-nar)*S01((.12-y)/.10)
def cuero(x,y,z): # donde hay pelo: linea de la frente recta con entradas, sienes y patilla que baja hasta la barba
    a=np.abs(x); an=np.arctan2(a,-y); frente=.892-.016*G(a,.10)+.004*G(a-.17,.04); lim=np.where(an<.74,frente,frente-(an-.74)*.66); t=S01((z-lim)/.018+.5); pat=S01((an-1.02-.26*S01((.74-z)/.24))/.12)*S01((z-.36)/.05); return np.clip(np.maximum(t*S01((1.45-an)/.05),pat),0,1)*np.where(an>1.75,S01((z-(.40-.24*S01((an-1.85)/.7)))/.07),1)
def oreja(l,piel):
    p,b=grupo(); n=18; P=[]; 
    for i in range(n+1): t=-1.05+5.0*i/n; e=.070*(1+.10*math.cos(t-2)); P.append((0,math.cos(t)*e+.012,math.sin(t)*.135-.0*math.cos(t)))
    sweep(P,[.019]*(n-2)+[.022,.026,.024],piel,8,sub=2); ball(0,.006,-.108,.036,piel,3,sc=(.60,1.55,.95),smooth=True)
    ball(-.012*l,.012,.01,.10,mat('#c98560',.7),3,sc=(.16,.62,1.15),smooth=True); sweep([(l*.006,-.030,-.055),(l*.010,.022,-.045),(l*.010,.035,.02),(l*.008,.018,.075)],[.012,.015,.014,.008],piel,8,sub=3); ball(l*.004,-.040,-.022,.020,piel,2,smooth=True)
    cierra(p,b,l*.312,.055,.452); p.rotation_euler=(rad(-10),0,l*rad(-32)); p.scale=(1.1,1.34,1.12); return p
def cabeza(P,fino=1): # P: ab (boca abierta), ce (cejas: + enfado), mi (hacia donde mira)
    ab=P.get('ab',0); ce=P.get('ce',.15); rg=np.random.default_rng(3); NA,NZ=260,230; zz=np.concatenate([np.linspace(.0008,.02,8)[:-1],np.linspace(.02,.98,NZ-14),np.linspace(.98,.9995,8)[1:]]); an=np.linspace(-math.pi,math.pi,NA,endpoint=False); an=an-.35*np.sin(an) # mas puntos en la cara
    z=np.repeat(zz[:,None],NA,1); t=np.repeat(an[None],len(zz),0); s,c=np.sin(t),np.cos(t); w=curva(z,ANCHO); x=np.sign(s)*w*np.abs(s)**(2/N_SUP); yf=-curva(z,FRENTE)*np.abs(c)**(2/N_SUP); yb=nuca(z)*np.abs(c)**(2/2.1); y=np.where(c>=0,yf-relieve(x,z,ab)*S01(c/.35),yb)
    V=np.stack([x,y,z],-1).reshape(-1,3); m=len(zz); F=[(j*NA+i,j*NA+(i+1)%NA,(j+1)*NA+(i+1)%NA,(j+1)*NA+i) for j in range(m-1) for i in range(NA)]+[tuple(range(NA))[::-1],tuple(range((m-1)*NA,m*NA))]
    o=obj(V,F,None,smooth=True,mats=[]); X,Y,Z=V.T; A=np.abs(X); fr=(Y<0)
    col=np.repeat(C3(PIEL)[None],len(V),0); col=mezcla(col,C3('#d07a5a'),.55*G(A-.205,.085)*G(Z-.47,.07)*fr); col=mezcla(col,C3('#cf7457'),.50*G(X,.062)*G(Z-.45,.055)*fr); col=mezcla(col,C3('#b67552'),.55*G(A-.124,.070)*G(Z-.555,.050)*fr) # pomulos y nariz colorados, ojeras
    Zl=Z-RIE(X); sup=.300+.006*G(A-.022,.016)-.006*G(X,.010); w_=np.clip(1-(A/.118)**2.2,0,1); arr=S01((sup-.262)*w_/.012+0*X)*S01((.262+(sup-.262)*w_-Zl)/.006)*S01((Zl-.258)/.006); aba=S01((Zl-(.262-.052*w_**.8))/.008)*S01((.266-Zl)/.006); col=mezcla(col,C3('#ad6656'),np.clip(arr*.85,0,1)*fr); col=mezcla(col,C3('#ba7362'),np.clip(aba*.85,0,1)*fr); col=mezcla(col,C3('#4a1d1b'),np.clip(1.3*w_**.5*G(Zl-.262,.0052),0,1)*fr)
    col=mezcla(col,C3('#a9684c'),.55*G(A-.098,.012)*G(Z-.425,.040)*fr); col=mezcla(col,C3('#2b110c'),np.clip(1.25*G(A-.034,.017)*G(Z-.394,.0105),0,1)*fr); col=mezcla(col,C3('#b87558'),.35*G(X,.05)*G(Z-.385,.018)*fr) # pliegue de las aletas y agujeros de la nariz
    B=barba(X,Y,Z,ab); H=cuero(X,Y,Z); col=mezcla(col,C3('#4d3527'),(.84 if fino<1 else .66)*B); col=mezcla(col,C3('#2a1c15'),(.90-.14*S01((.62-Z)/.2)*(fino==1))*H); [col.__setitem__(slice(None),mezcla(col,C3('#5b3524'),.9*G(np.hypot(X-q,Z-r),.0075)*fr)) for q,r in ((-.135,.438),(.112,.438),(-.012,.545))]; colores(o,col,.62)
    # --- pelo corto y barba de unos dias
    me=o.data; nr=np.zeros(len(me.vertices)*3); me.vertices.foreach_get('normal',nr); nr=nr.reshape(-1,3); area=np.repeat(np.gradient(zz),NA)*np.repeat(w.mean(1),NA)*(1-.35*np.cos(np.tile(an,m))); pr=H*area; k=rg.choice(len(V),int(30000*fino),p=pr/pr.sum()); p=V[k]; n=nr[k]; al=S01((p[:,2]-.70)/.2); del_=S01((-p[:,1]-.05)/.25)*al; j=rg.normal(0,.22,p.shape)
    d=n*(.55+.25*al)[:,None]+np.array([0,-.55,.10])*al[:,None]+np.array([0,.45,-.75])*(1-al)[:,None]+np.array([0,-.10,.55])*del_[:,None]+j; L=(.018+.030*al+.020*del_)*rg.uniform(.7,1.25,len(p)); me_=1+.55*np.sin(p[:,0]*46+1.3)*np.sin(p[:,1]*31)*al; tu=G(p[:,0]-.09,.05)*S01((-p[:,1]-.18)/.08)*al; L=L*me_*(1+.12*tu); d=d+np.stack([.40*np.sin(p[:,0]*38+p[:,1]*20)*al,0*al,.5*tu],1); q=C3(PELO)*rg.uniform(.6,1.9,(len(p),1)); q=mezcla(q,C3('#6b4c36'),.45*tu); pelos(p+rg.normal(0,.003,p.shape),d,L,np.full(len(p),.0052 if fino<1 else .0036),q)
    pr=B*area*(1-S01((H-.5)/.4)); k=rg.choice(len(V),int(9500*fino),p=pr/pr.sum()); p=V[k]; n=nr[k]; d=n*.55+np.array([0,.0,-.8])+np.stack([np.sign(p[:,0])*.35*np.minimum(1,np.abs(p[:,0])/.1),0*p[:,0],0*p[:,0]],1)+rg.normal(0,.28,p.shape); pelos(p,d,rg.uniform(.012,.024,len(p)),np.full(len(p),.0017),C3('#48301f')*rg.uniform(.6,1.8,(len(p),1)))
    # --- cejas: gruesas, oscuras, casi rectas y con el arco hacia fuera
    P0=[];D0=[]
    for l in (-1,1):
        for i in range(int(1500*max(.5,fino))):
            u=rg.random()**.9; gr=(.0225 if fino<1 else .0180)*min(1,u/.10+.45)*(1-.72*S01((u-.52)/.48)); v=rg.uniform(-1,1)*gr*(.75+.25*rg.random()); xx=.044+.205*u; zc=.649+.026*S01(u/.62)-.036*S01((u-.62)/.38)-ce*.030*(1-u)**1.4+ce*.008*u; P0.append((l*xx,float(cara(np.array(xx),np.array(zc+v)))-.002,zc+v)); D0.append((l*(.55+.6*u),-.20,(1.0-1.6*u)+rg.normal(0,.14)-v*14))
    P0=np.array(P0); pelos(P0,np.array(D0),rg.uniform(.020,.034,len(P0)),np.full(len(P0),.0042 if fino<1 else .0026),C3('#1d120c')*rg.uniform(.7,1.6,(len(P0),1)))
    # --- ojos verdosos, con el parpado de arriba algo caido
    sk=mat('#cc926f',.6); mi=P.get('mi',(0,0))
    for l in (-1,1):
        ex,ez,r=l*.124,.578,(.064 if fino<1 else .060); ey=float(cara(np.array(.124),np.array(.578)))+r*.66; ball(ex,ey,ez,r,mat('#e9e2d8',.22),4,smooth=True); g=Vector((mi[0]*.35,-1,mi[1]*.35)).normalized(); ir=1.22 if fino<1 else 1.0
        for R,h,c in ((.0262*ir,.0,'#33301a'),(.0228*ir,.0016,'#77733c'),(.0150*ir,.0022,'#8f7a3a'),(.0105*ir,.0034,'#0b0807')): q=cone(0,0,0,R,R*.96,.004,mat(c,.22),32); q.location=Vector((ex,ey,ez))+g*(math.sqrt(r*r-R*R)-.001+h); q.rotation_euler=g.to_track_quat('Z','Y').to_euler()
        q=Vector((ex,ey,ez))+g*(r+.004)+Vector((.008,0,.009)); ball(q.x,q.y,q.z,.0045,mat('#ffffff',.2,emit=1.5,col2='#ffffff'),2,smooth=True)
        for arr,cae in ((1,.0178-ce*.007+(.004 if fino<1 else 0)),(-1,.0175)): # parpados: un casquete algo mayor que el ojo, con el borde en curva
            V=[];n=36;h=12; R=r*1.10; borde_=[]
            for i in range(h+1):
                f=i/h
                for k in range(n+1): a=math.pi*k/n; u=-math.cos(a); zb=arr*cae*max(0,1-abs(u/.93)**2.3)**.75+.006*u*l*(1-0*f)-.0015; zc=zb+(arr*R-zb)*math.sin(f*math.pi/2)*1.0; rr=math.sqrt(max(1e-9,R*R-min(R*.9999,abs(zc))**2)); p=(ex+u*rr,ey-math.sin(a)*rr*(1.0),ez+zc); V.append(p); (borde_.append(p) if i==0 else None)
            q=obj(V,[(i*(n+1)+k,i*(n+1)+k+1,(i+1)*(n+1)+k+1,(i+1)*(n+1)+k) for i in range(h) for k in range(n)],sk,smooth=True); w=q.modifiers.new('s','SOLIDIFY'); w.thickness=.006; w.offset=1
            sweep([(p[0],p[1]-.004,p[2]) for p in borde_[3:-3:3]],[.0012]+[(.0046 if arr>0 else .0018)]*(len(borde_[3:-3:3])-2)+[.0012],mat('#24140e' if arr>0 else '#8a5a45',.8),6,sub=2) # la raya de las pestanas
    if ab: # rugido
        y0=float(cara(np.array(0.),np.array(.235),ab)); ball(0,y0+.030,.232,.10,mat('#3a0d0d',.8),4,sc=(1.02,.60,.72*ab+.18),smooth=True); [box(-.066+.0265*i,y0-.018+.010*abs(i-2.5),.232+.052*ab,.025,.016,.026,mat('#f6efe0',.35),bevel=.004) for i in range(6)]; [box(-.050+.025*i,y0-.012+.010*abs(i-2),.232-.075*ab,.023,.016,.020,mat('#efe6d4',.35),bevel=.004) for i in range(5)]; ball(0,y0-.004,.205-.02*ab,.052,mat('#b8504c',.5),3,sc=(1,.7,.42),smooth=True)
    [oreja(l,mat('#d98f72',.6)) for l in (-1,1)]

# ---------- el cuerpo, en alturas de gigante: 0 es el suelo y 1 la coronilla ----------
CAB=.365; TELA='#ddd4c0'; CUERO='#5e3a22'
def anillos(Z,m,n=40,e=2.4,rough=.8,pinta=None): # un volumen a partir de sus cortes: alto, medio ancho, medio fondo y hacia donde se va
    V=[];F=[]
    for z,w,d,y in Z:
        for i in range(n): a=2*math.pi*i/n; c,q=math.cos(a),math.sin(a); V.append((math.copysign(abs(c)**(2/e),c)*w,math.copysign(abs(q)**(2/e),q)*d+y,z))
    k=len(Z); F=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(k-1) for i in range(n)]+[tuple(range(n))[::-1],tuple(range((k-1)*n,k*n))]; return obj(V,F,m,smooth=True)
def fino_(Z,n=5): # mas cortes entre los que se dan
    a=np.array(Z,float); z=np.linspace(0,len(a)-1,(len(a)-1)*n+1); return [tuple(float(np.interp(q,np.arange(len(a)),a[:,k])) for k in range(4)) for q in z]
def tubo(a,b,r0,r1,m,n=14,panza=0): 
    a,b=Vector(a),Vector(b); c=a.lerp(b,.45); o=sweep([a,c,b],[r0,(r0+r1)/2+panza,r1],m,n,sub=5)
    for p in o.data.polygons: p.use_smooth=len(p.vertices)<5
    return o
def maza(): # mango de roble y cabeza de hierro con pinchos; se agarra por el origen y apunta hacia +Z
    W=mat('#7a4a26',.8,noise_amt=.35,scale=26,bump=.4); I=mat('#6b7280',.38,.85,noise_amt=.15,scale=18); D=mat('#3d434e',.45,.8); cone(0,0,-.13,.017,.021,.60,W,12,smooth=True); ball(0,0,-.14,.026,D,2,smooth=True); [cone(0,0,-.09+.022*i,.0225,.0225,.013,mat(CUERO,.85),12) for i in range(9)]
    ball(0,0,.50,.098,I,4,smooth=True); cone(0,0,.392,.036,.052,.035,D,16); cone(0,0,.575,.050,.030,.03,D,16); o=cone(0,0,.488,.1015,.1015,.024,GOLD(),28,bevel=.004)
    for f,q in ((0,8),(.62,6),(-.62,6)):
        for i in range(q): a=2*math.pi*(i+.5*(f!=0))/q; v=Vector((math.cos(a)*math.cos(f),math.sin(a)*math.cos(f),math.sin(f))); o=cone(0,0,0,.021,0,.060,mat('#cfd5de',.3,.95),8); o.location=Vector((0,0,.50))+v*.090; o.rotation_euler=v.to_track_quat('Z','Y').to_euler()
    o=cone(0,0,0,.021,0,.060,mat('#cfd5de',.3,.95),8); o.location=(0,0,.592)
def puno(H,c,l,P,m): # la mano cerrada: palma, cuatro dedos que rodean el mango y el pulgar
    d=(H-c).normalized(); e=Vector(P['mz']).normalized() if l<0 or P.get('dos') else Vector((l*.35,-.2,1)).normalized(); e=e-d*e.dot(d); e=e.normalized() if e.length>.05 else Vector((1,0,0)); v=e.cross(d)*l; q=H-d*.012; ball(*q,.050,m,3,smooth=True)
    for k in range(4): r=.0185-.0012*abs(k-1); sweep([H+e*(1.5-k)*.031+(d*math.cos(a)+v*math.sin(a))*.040 for a in (2.0,1.3,.5,-.4,-1.2,-1.8)],[r*1.02,r*1.08,r*1.05,r,r*.95,r*.8],m,9,sub=3)
    sweep([H-d*.030+e*.040-v*.020,H+e*.062-v*.036+d*.010,H+e*.040-v*.052+d*.034],[.022,.021,.016],m,9,sub=3)
A0=dict(pi=((0,0),(0,0)),z=0,av=0,inc=0,rol=0,tor=0,cab=(0,0),md=(-.26,-.10,.40),mi=(.27,-.06,.36),mz=(.05,-.25,1),cara={})
def pose(**k): return dict(A0,**k)
def gigante(P,rumbo,fino=.55):
    ex,bx=grupo(); T=mat(TELA,.9,noise_amt=.07,scale=9,bump=.25); C=mat(P.get('faja',CLAVE),.65); L=mat(CUERO,.75,noise_amt=.2,scale=20); N=mat('#4a3a2e',.9,noise_amt=.2,scale=12); S=mat('#d8976f',.6); B=mat('#38241a',.8); PL=mat('#cdbb9c',1,noise_amt=.25,scale=30)
    hz=.335+P['z']; M=Matrix.Translation((0,P['av'],hz))@Matrix.Rotation(rad(P['tor']),4,'Z')@Matrix.Rotation(rad(P['rol']),4,'Y')@Matrix.Rotation(rad(P['inc']),4,'X')
    for l,(mu,ro) in zip((-1,1),P['pi']): # piernas con rodilla
        h=Vector((l*.098,P['av'],hz+.005)); a=rad(-mu); k=h+Vector((0,math.sin(a),-math.cos(a)))*.160; b=rad(-mu+ro); f=k+Vector((0,math.sin(b),-math.cos(b)))*.135; tubo(h,k,.096,.074,N,panza=.004); ball(*k,.074,N,3,smooth=True); tubo(k,f,.070,.064,B)
        p,q=grupo(); cone(0,0,.072,.080,.077,.038,PL,16,bevel=.010); ball(0,-.032,-.004,.068,B,3,sc=(.98,1.5,.72),smooth=True); ball(0,-.032,-.028,.069,mat('#1f130d',.9),3,sc=(.98,1.5,.34),smooth=True); cierra(p,q,*f); p.rotation_euler=(rad(-.30*(mu-ro)+P.get('pie',0)),0,rad(-l*-9))
    p,q=grupo(); o=anillos(fino_([(-.095,.202,.160,0),(-.03,.192,.152,-.006),(.03,.186,.150,-.010),(.09,.192,.150,-.014),(.17,.214,.152,-.014),(.25,.238,.152,-.008),(.305,.240,.138,.004),(.345,.196,.114,.014),(.375,.112,.090,.018)]),None,56)
    V=np.array([v.co for v in o.data.vertices]); X,Y,Z=V.T; an=.30+.95*np.abs(X); pecho=S01((Z-(.232+1.02*np.abs(X)))/.006)*(Y<0); c=np.repeat(C3(TELA)[None],len(V),0)*(1-.10*np.random.default_rng(1).random((len(V),1))); c=mezcla(c,C3('#d08f68'),pecho); colores(o,c,.85) # el escote en pico
    y=lambda x,z:-float(np.interp(z,[.17,.25,.305,.345],[.166,.160,.134,.100]))*(1-(abs(x)/.240)**2.4)**(1/2.4)-.004; E=[(l*x,y(x,.232+1.02*x),.232+1.02*x) for l,R in ((-1,(.105,.085,.055,.028)),(1,(0,.028,.055,.085,.105))) for x in R]; sweep(E,[.0125]*len(E),mat('#e4dcc9',.95),8,sub=4) # el cuello roto de la sudadera
    rg=np.random.default_rng(4); e=np.array(E); u=rg.random(150)*(len(E)-1); i=u.astype(int); R=e[i]+(e[i+1]-e[i])*(u-i)[:,None]; pelos(R+np.array([0,-.006,0]),np.stack([-np.sign(R[:,0])*.6,-.9+0*u,.5+0*u],1)+rg.normal(0,.5,R.shape),rg.uniform(.010,.022,150),np.full(150,.0028),np.repeat(C3('#fbf6ea')[None],150,0))
    pl=rg.normal(0,1,(140,2)); pelos(np.array([(a*.028,y(a*.028,.285+b*.016)-.002,.285+b*.016) for a,b in pl]),np.stack([pl[:,0]*.3,-.6+0*pl[:,0],-.7+0*pl[:,0]],1),np.full(140,.016),np.full(140,.0018),np.repeat(C3('#3a261b')[None],140,0)) # pelo en el pecho
    o=anillos([(-.024,.196,.156,-.006),(-.012,.204,.164,-.007),(.032,.200,.162,-.009),(.042,.191,.154,-.010)],C,48); box(0,-.173,-.018,.066,.016,.056,GOLD(),bevel=.006); box(0,-.180,-.005,.032,.008,.028,L,bevel=.003)
    r,w=grupo(); [obj([(x0,0,0),(x0+.045,0,0),(x0+.056,-.012,-.15-dz),(x0+.022,-.006,-.135-dz),(x0-.008,-.012,-.155-dz)],[(0,1,2,3,4)],C).modifiers.new('s','SOLIDIFY').__setattr__('thickness',.010) for x0,dz in ((0,0),(-.035,.03))]; cierra(r,w,.118,-.150,-.012); r.rotation_euler=(rad(-8-P['inc']*.7),rad(-6),rad(22)) # las puntas de la faja
    cone(0,.016,.335,.090,.082,.125,S,28,smooth=True)
    h,w=grupo(); cabeza(P['cara'],fino); cierra(h,w,0,-.004,.385,CAB); h.rotation_euler=(rad(-P['cab'][0]),rad(P['cab'][2]) if len(P['cab'])>2 else 0,rad(P['cab'][1]))
    cierra(p,q); p.matrix_world=M
    for l,H in ((-1,P['md']),(1,P['mi'])): # brazos: del hombro a la mano, doblando el codo hacia fuera
        s=M@Vector((l*.232,.004,.296)); H=Vector(H); d=H-s; a,b=.160,.160; D=min(d.length,a+b-.004); d.normalize(); H=s+d*D if (H-s).length>a+b else H; x=(a*a-b*b+D*D)/(2*D); po=Vector(P.get('codo',(l*1.0,.45,-.55)) if not P.get('codo') else (l*P['codo'][0],P['codo'][1],P['codo'][2])); po=(po-d*po.dot(d)).normalized(); c=s+d*x+po*math.sqrt(max(0,a*a-x*x))
        ball(*s,.090,T,3,smooth=True); tubo(s,c,.088,.068,T,panza=.008); ball(*c,.067,T,3,smooth=True); q=c.lerp(H,.16); tubo(c,q,.070,.069,T); o=cone(0,0,0,.073,.073,.024,mat('#e4dcc9',.95),16,bevel=.006); o.location=q; o.rotation_euler=(H-c).to_track_quat('Z','Y').to_euler()
        tubo(q,H,.061,.046,S,panza=.010); q=c.lerp(H,.48); w=c.lerp(H,.86); tubo(q,w,.066,.058,L); [tubo(q.lerp(w,z-.05),q.lerp(w,z+.05),.0675-.006*z,.0675-.006*z,GOLD()) for z in (.1,.9)]; puno(H,c,l,P,S)
        if l<0: mano=H
    v=Vector(P['mz']).normalized(); p,q=grupo(); maza(); cierra(p,q,*(mano-v*P.get('ag',0))); p.rotation_euler=v.to_track_quat('Z','Y').to_euler()
    cierra(ex,bx,0,0,0); gira(ex,0,0,rumbo); return ex
def paso(f): # anda pesado, con la maza al hombro y el otro brazo suelto
    t=2*math.pi*f; s=math.sin(t); c=math.cos(t); ro=lambda x,v:8+46*max(0,v)*(1 if x<.6 else .6)
    return pose(pi=((32*s,ro(s,c)),(-32*s,ro(-s,-c))),z=-.012+.020*abs(c),inc=7,rol=4.5*s,tor=9*s,cab=(9,-9*s,-3*s),md=(-.255,-.215-.012*s,.555+.012*abs(c)),mz=(-.10,.84,.46),ag=0,mi=(.325,-.06-.15*s,.375+.02*abs(s)),cara=dict(ce=.35,mi=(0,.1)))
GRITA=dict(ab=1,ce=.55)
CARGA=[pose(pi=((-16,14),(24,20)),z=-.016,inc=-6,tor=-16,cab=(4,14),md=(-.12,-.10,.86),mi=(.02,-.16,.80),mz=(-.10,.55,.62),ag=.02,dos=1,codo=(1,-.2,-.3),cara=dict(ce=.5)),pose(pi=((-22,10),(20,16)),av=.02,z=.004,inc=-16,tor=-8,cab=(-2,8),md=(-.07,.01,.965),mi=(.05,-.03,.915),mz=(-.02,.93,.10),ag=.02,dos=1,codo=(1,-.35,0),cara=GRITA)]
BAJA=pose(pi=((-20,16),(34,24)),av=-.02,z=-.010,inc=16,cab=(12,0),md=(-.045,-.26,.80),mi=(.045,-.30,.74),mz=(0,-.62,.80),ag=.02,dos=1,codo=(1,0,-.5),cara=GRITA)
DA=[pose(pi=((-26,22),(52,58)),av=-.05,z=-.070,inc=46,cab=(34,0),md=(-.045,-.40,.27),mi=(.045,-.36,.33),mz=(0,-.93,-.30),ag=.02,dos=1,codo=(1,.1,.1),cara=GRITA),pose(pi=((-24,20),(48,54)),av=-.045,z=-.060,inc=40,cab=(32,0),md=(-.045,-.39,.31),mi=(.045,-.35,.36),mz=(0,-.97,-.16),ag=.02,dos=1,codo=(1,.1,.1),cara=dict(ce=.5))]
RUGE=[pose(pi=((-12,6),(12,6)),z=0,inc=-8,cab=(8,0),md=(-.42,-.12,.62),mi=(.44,-.14,.67),mz=(-.34,-.10,.94),codo=(.5,.3,-1),cara=GRITA),pose(pi=((-14,10),(14,10)),z=-.012,inc=-13,cab=(12,0,4),md=(-.435,-.14,.655),mi=(.45,-.16,.71),mz=(-.42,-.05,.90),codo=(.5,.3,-1),cara=GRITA)]
VIVA_G=[pose(pi=((-10,4),(12,6)),z=0,inc=-5,cab=(6,-6),md=(-.33,-.12,.89),mi=(.05,-.235,.60),mz=(-.18,-.05,1),codo=(.8,.1,-.4),cara=dict(ab=.0,ce=.1)),pose(pi=((-12,10),(14,12)),z=-.014,inc=-8,cab=(10,-6,-4),md=(-.335,-.12,.84),mi=(.05,-.235,.585),mz=(-.24,-.03,1),codo=(.8,.1,-.4),cara=GRITA)]
QUIETO=pose(pi=((-8,6),(10,8)),inc=4,cab=(9,-6),md=(-.255,-.215,.56),mz=(-.10,.84,.46),ag=0,cara=dict(ce=.3))
DELANTE_G,DETRAS_G=58,124
HOJA=[(paso(i/8),DELANTE_G) for i in range(8)]+[(paso(i/8),DETRAS_G) for i in range(8)]+[(QUIETO,DELANTE_G)]+[(p,DELANTE_G+8) for p in CARGA+[BAJA]+DA]+[(p,20) for p in RUGE]+[(p,16) for p in VIVA_G] # 8+8+1+5+2+2 = 26
INCL=rad(-27) # mas echado hacia atras que las demas piezas: es muy alto y desde arriba no se le veria la cara
def figura(i,px=760,mu=20,fino=.55):
    scene(False); a,b=grupo(); gigante(*HOJA[i],fino); cierra(a,b,0,0,0,1,INCL); ortho(1.9,0,.52); bpy.context.scene.cycles.use_denoising=True; render(f'_o_gp_{i:02d}',px,px,mu)
def carta():
    global TELA; TELA='#f4f3ee' # asoma por detras de una fortaleza, con la maza en alto
    scenes.stage('#3a3f86','#ff9a5a','#7a8a45','#5d6c36','#6a5a90','#ffe6cc',3.0,rx=46,ry=-34); scenes.castle(1,.50,-.66,.30,1.0,False); random.seed(8)
    a,b=grupo(); gigante(pose(pi=((-10,4),(12,6)),inc=6,cab=(2,-4,2),md=(-.31,-.34,.58),mi=(.27,-.40,.60),mz=(-.13,.06,1),codo=(.9,.2,-.6),faja='#c4232f',cara=dict(ab=.0,ce=.28,mi=(-.05,-.02))),10,1); cierra(a,b,-.22,.25,-.32,1.95); area((.4,-3.2,2.6),(0,.2,1),2.2,70,'#cfe0ff')
    [rock(x,y,z,s_,'#cfc9bc') for x,y,z,s_ in ((.80,-.75,1.14,.035),(.20,-.8,.98,.028))]; scenes.shot('c_gigante',p=(.0,-3.6,1.12),to=(-.06,.2,1.30),lens=74,sp=72,w=800,h=600)
if __name__=='__main__' and 'carta' in sys.argv: carta()
if __name__=='__main__' and 'g' in sys.argv: [figura(int(i)) for i in (os.environ.get('N') or ' '.join(map(str,range(len(HOJA))))).split()]
if __name__=='__main__' and 'prueba' in sys.argv:
    # para compararla con las fotos: misma distancia y mismo angulo de camara (f: de frente y algo desde abajo; p: de perfil)
    s=reset(); world('#c9d3e6',1.0); area((1.6,-2.6,1.9),(0,0,.5),1.2,95,'#fff1dc'); area((-2.6,-1.4,1.0),(0,0,.5),1.6,45,'#ffe9d2'); cabeza({'ab':float(os.environ.get('AB','0')),'ce':float(os.environ.get('CE','.0'))}); cone(0,.115,-.45,.275,.250,.62,mat(PIEL,.6),40,smooth=True)
    v=os.environ.get('V','f'); persp(*{'f':((.0,-2.35,.30),(0,0,.475),62),'p':((-2.5,-.02,.42),(0,-.0,.47),62),'q':((1.5,-2.0,.95),(0,.03,.48),62)}[v]); render('zz_cab_'+v,640,860,32)
