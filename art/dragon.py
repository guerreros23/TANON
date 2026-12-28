# Dragon articulado. Se monta entero para cada postura: columna, cuello, cola, alas, patas y mandibula se mueven de verdad.
# Local: +X hacia el morro, +Y su izquierda, +Z arriba. Angulos en grados. Una postura es un diccionario y se pueden mezclar.
from pieces import *
from mathutils import Quaternion
import json
rad=math.radians
def V3(*a): return Vector(a)
# ---------- pieles: la textura va pegada al cuerpo (atributo 'rep'), asi no resbala al moverse ----------
def piel(col,col2,rough=.45,escama=30,bump=.5,coat=.25,trans=0,emit=0):
    k=('piel',col,col2,rough,escama,bump,coat,trans,emit)
    if k in kit._m: return kit._m[k]
    m=bpy.data.materials.new('p'+str(len(kit._m))); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; L=nt.links.new
    b.inputs['Roughness'].default_value=rough; b.inputs['Coat Weight'].default_value=coat
    at=nt.nodes.new('ShaderNodeAttribute'); at.attribute_name='rep'
    n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=5.5; n.inputs['Detail'].default_value=4; L(at.outputs['Vector'],n.inputs['Vector'])
    r=nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.34; r.color_ramp.elements[1].position=.62; r.color_ramp.elements[0].color=lin(col2); r.color_ramp.elements[1].color=lin(col); L(n.outputs['Fac'],r.inputs['Fac']); L(r.outputs['Color'],b.inputs['Base Color'])
    if bump:
        v=nt.nodes.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=escama; L(at.outputs['Vector'],v.inputs['Vector']); bp=nt.nodes.new('ShaderNodeBump'); bp.invert=True; bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.02; L(v.outputs['Distance'],bp.inputs['Height']); L(bp.outputs['Normal'],b.inputs['Normal'])
    if trans: # la membrana deja pasar algo de sol
        t=nt.nodes.new('ShaderNodeBsdfTranslucent'); t.inputs['Color'].default_value=lin('#ff5a2a'); mx=nt.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value=trans; L(b.outputs[0],mx.inputs[1]); L(t.outputs[0],mx.inputs[2]); L(mx.outputs[0],nt.nodes['Material Output'].inputs['Surface'])
    if emit: b.inputs['Emission Color'].default_value=lin(col); b.inputs['Emission Strength'].default_value=emit
    kit._m[k]=m; return m
ROJO=lambda:piel('#cc2230','#9c1424',.42,30,.55,.3); PANZA=lambda:piel('#f4bb6a','#e09a48',.55,13,.35,.1); MEMB=lambda:piel('#a81a2c','#7c0f20',.6,9,.12,0,.22); HUESO=lambda:mat('#f6ead0',.45); CUERNO=lambda:mat('#fbf0d8',.4)
def malla(V,F,mats,fm=None,rep=None,smooth=True):
    o=obj(V,F,None,smooth=smooth,mats=mats,fm=fm)
    if rep:
        a=o.data.attributes.new('rep','FLOAT_VECTOR','POINT')
        if len(a.data)==len(rep): a.data.foreach_set('vector',[c for q in rep for c in q])
    return o
# ---------- tubo con marcos propios: (posicion, giro, ancho, alto, longitud en reposo) ----------
def cr(a,b,c,d,t): return .5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)
def densa(J,sub=5):
    o=[]; n=len(J)
    for i in range(n-1):
        a,b,c,d=J[max(0,i-1)],J[i],J[i+1],J[min(n-1,i+2)]
        for k in range(sub):
            t=k/sub; q=b[1].slerp(c[1],t); o.append((cr(a[0],b[0],c[0],d[0],t),q,max(.002,cr(a[2],b[2],c[2],d[2],t)),max(.002,cr(a[3],b[3],c[3],d[3],t)),b[4]+(c[4]-b[4])*t))
    o.append(J[-1]); return o
def marcos(D): # ejes de cada anillo: x sigue la curva, z lo mas parecido posible al lomo
    o=[]
    for i,q in enumerate(D):
        x=(D[min(i+1,len(D)-1)][0]-D[max(i-1,0)][0]).normalized(); z=q[1]@V3(0,0,1); z=(z-x*z.dot(x)).normalized(); o.append((x,z.cross(x),z))
    return o
def tubo(J,mats,n=18,sub=5,panza=0,r0=0): # panza: medio angulo de barriga, en grados
    D=densa(J,sub); M=marcos(D); V=[];F=[];R=[];fm=[]
    for i,q in enumerate(D):
        x,y,z=M[i]
        for k in range(n):
            a=2*math.pi*k/n; c,s=math.cos(a),math.sin(a); V.append(q[0]+y*c*q[2]+z*s*q[3]); R.append((q[4]+r0,c*q[2],s*q[3]))
    for i in range(len(D)-1):
        for k in range(n):
            F.append((i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k)); a=360*(k+.5)/n; fm.append(1 if panza and abs(a-270)<panza else 0)
    F+=[tuple(reversed(range(n))),tuple(range((len(D)-1)*n,len(D)*n))]; fm+=[0,0]
    return malla(V,F,mats,fm,R),D,M
def hueso(P,R,m,n=9,sub=4,r0=0): # tramo suelto sin giro propio
    J=[]; s=0
    for i,p in enumerate(P):
        if i: s+=(P[i]-P[i-1]).length
        t=(P[min(i+1,len(P)-1)]-P[max(0,i-1)]).normalized(); J.append((p,t.to_track_quat('X','Z'),R[i],R[i],s))
    return tubo(J,[m],n,sub,0,r0)[0]
def pincho(p,d,r,h,m,n=6): o=cone(0,0,0,r,0,h,m,n); o.location=p; o.rotation_euler=Vector(d).to_track_quat('Z','Y').to_euler(); return o
# ---------- medidas ----------
CUE=[.10,.09,.085,.08,.075]; RCU=[(.132,.140),(.106,.112),(.090,.094),(.082,.085),(.080,.082)]
COL=[.15,.15,.13,.125,.12,.115,.11,.105,.10,.095,.085]; RCO=[(.158,.160),(.128,.136),(.099,.105),(.080,.084),(.066,.069),(.054,.056),(.043,.045),(.033,.035),(.024,.025),(.015,.016),(.005,.005)]
CAB=1.22; HUM,ANT,DED=.25,.35,(.72,.73,.69,.60)
# ---------- posturas ----------
def ala(h,a,f): return {'h':h,'a':a,'f':f} # (hacia atras, elevacion) de humero, antebrazo y cuatro dedos
def aleteo(f,k=1.0): # f: fase de 0 a 1, 0 con las alas arriba; k: fuerza
    p=2*math.pi*f; co=math.cos; si=math.sin; pl=max(0.0,-si(p-.2))**1.3; bw=10*co(p); tw=si(p-.2)
    e=lambda b,am,l:b+am*k*co(p-l)
    W=ala((18+bw+16*pl,e(9,40,0)),(-24+bw-14*pl,e(7,44,.32)),[(10+bw+30*pl,e(3,48,.85)-5*tw),(40+bw+26*pl,e(4,46,.80)-1*tw),(74+bw+18*pl,e(5,42,.70)+4*tw),(108+bw+8*pl,e(6,36,.55)+8*tw)])
    cu=[(0,16+4*si(p-.2)),(0,8+4*si(p-.7)),(0,-3+3*si(p-1.2)),(0,-9+3*si(p-1.7)),(0,-9+2*si(p-2.2))]
    co_=[(0,2+2*si(p+.4)),(0,0+3*si(p-.1))]+[(3.2*si(p-.5*i+1),-1.5+(4.2+.35*i)*si(p-.55*i-.5)) for i in range(9)]
    return {'cab':4+4*si(p-.5),'ala':4,'g':0,'cue':cu,'col':co_,'boca':3,'cabe':(0,-6-3*si(p-2.4)),'I':W,'D':W,'del':((.02,.10,-.20),(-.08,.10,-.18)),'tras':((-.30,.10,-.12),(-.34,.11,-.13)),'z':0,'pie':0,'mundo':0,'aire':.45*si(p-.2),'ladeo':0,'ga':0}
def mezcla(a,b,t):
    if isinstance(a,dict): return {k:mezcla(a[k],b[k],t) for k in a}
    if isinstance(a,(tuple,list)): return type(a)(mezcla(x,y,t) for x,y in zip(a,b))
    return a if isinstance(a,str) else a+(b-a)*t
# ---------- montaje ----------
def ik(A,F,l1,l2,polo): # rodilla
    d=F-A; L=min(d.length,(l1+l2)*.995); u=d.normalized(); a=(l1*l1-l2*l2+L*L)/(2*L); h=math.sqrt(max(1e-6,l1*l1-a*a)); p=(polo-u*polo.dot(u)).normalized(); return A+u*a+p*h,A+u*L
def dir_(sd,a,e): a,e=rad(a),rad(e); return V3(-math.sin(a)*math.cos(e),sd*math.cos(a)*math.cos(e),math.sin(e))
def membrana(G,m,gr=.010): # G: rejilla de puntos
    nu,nv=len(G),len(G[0]); V=[p for f in G for p in f]; F=[(i*nv+j,i*nv+j+1,(i+1)*nv+j+1,(i+1)*nv+j) for i in range(nu-1) for j in range(nv-1)]; R=[(i*.09,j*.07,0) for i in range(nu) for j in range(nv)]
    o=malla(V,F,[m],None,R); s=o.modifiers.new('s','SOLIDIFY'); s.thickness=gr; s.offset=0; return o
def monta_ala(M,sd,W,aire=0,ga=0): # aire: cuanto se abomba la membrana (positivo, hacia arriba)
    RJ,ME=ROJO(),MEMB(); Rw=Matrix.Rotation(rad(ga),3,'Z')@M.to_3x3(); D=lambda q:(Rw@dir_(sd,*q)).normalized(); up=(M.to_3x3()@V3(0,0,1)).normalized()
    S=M@V3(.035,sd*.095,.095); E=S+D(W['h'])*HUM; X=E+D(W['a'])*ANT; T=[X+D(q)*l for q,l in zip(W['f'],DED)]; C=M@V3(-.46,sd*.066,.045); Cm=M@V3(-.20,sd*.132,.055)
    hueso([S-D(W['h'])*.05,S.lerp(E,.45),E],[.052,.041,.031],RJ,10); hueso([E,E.lerp(X,.4),X],[.031,.031,.022],RJ,10,4,.4); ball(*E,.033,RJ,2,smooth=True); ball(*X,.026,RJ,2,smooth=True)
    for i,t in enumerate(T): c=up*(.035 if i<3 else .02); hueso([X,X.lerp(t,.35)+c*.9,X.lerp(t,.7)+c*.7,t],[.0175,.0125,.0085,.0025],RJ,7,4,.8+i)
    f=D(W['f'][0]); g=(D(W['a'])-f*.2).normalized(); pincho(X-g*.01,(g-D(W['f'][3])*.9+up*.25),.017,.085,CUERNO(),7)
    nu,nv=9,7
    def dedo(i,u): c=up*(.035 if i<3 else .02); t=T[i]; return X.lerp(t,u)+c*math.sin(math.pi*min(1,u*1.05))*.8
    for i in range(3): # entre dedos, con el borde festoneado
        G=[]
        for a in range(nu):
            u=a/(nu-1); r_=[]
            for b in range(nv):
                v=b/(nv-1); s=math.sin(math.pi*v); w=u*(1-.24*s*u); p=dedo(i,w).lerp(dedo(i+1,w),v); r_.append(p+up*aire*.10*s*math.sin(math.pi*min(1,u*.9)))
            G.append(r_)
        membrana(G,ME)
    G=[]; top=lambda v:X.lerp(E,v/.55) if v<.55 else E.lerp(S,(v-.55)/.45) # del ultimo dedo al costado
    for a in range(nu):
        u=a/(nu-1); r_=[]
        for b in range(nv+2):
            v=b/(nv+1); s=math.sin(math.pi*v); w=u*(1-.20*s*u); fl=S.lerp(Cm,min(1,w*2)) if w<.5 else Cm.lerp(C,(w-.5)*2); lo=dedo(3,w).lerp(fl,v); tp=top(v); base=X.lerp(S,v); r_.append(lo+(tp-base)*(1-w)+up*aire*.08*s*math.sin(math.pi*min(1,u*.9)))
        G.append(r_)
    membrana(G,ME)
    G=[] # piel de delante del codo
    for a in range(5):
        v=a/4; o=S.lerp(X,v); q=top(1-v); s=math.sin(math.pi*v); o=o.lerp(q,.35*s); G.append([o.lerp(q,b/3) for b in range(4)])
    membrana(G,ME)
def cabeza(M,boca,fuego=0):
    RJ,HU,PA=ROJO(),CUERNO(),PANZA(); R3=M.to_3x3(); q=R3.to_quaternion(); at=lambda *p:M@V3(*p); dr=lambda *p:R3@V3(*p)
    J=[(at(x,0,z),q,w,h,x) for x,z,w,h in ((-.05,0,.058,.060),(.0,.008,.074,.070),(.055,.014,.078,.068),(.11,.012,.060,.050),(.17,.006,.047,.037),(.225,.004,.043,.034),(.262,-.002,.026,.020))]; tubo(J,[RJ],16,4,0,3)
    b=M@Matrix.Translation((.015,0,-.040))@Matrix.Rotation(rad(boca),4,'Y'); qb=b.to_3x3().to_quaternion(); jt=[(b@V3(x,0,z),qb,w,h,x) for x,z,w,h in ((-.02,.0,.050,.026),(.05,-.004,.056,.024),(.12,-.004,.042,.018),(.18,-.002,.033,.015),(.222,.002,.018,.009))]; tubo(jt,[RJ,PA],14,4,62,4)
    if boca>8: # garganta, lengua y dientes
        ga=mat('#ff7a1a',.6,emit=2+9*fuego,col2='#ffae2a') if fuego else mat('#5a0a14',.7); o=ball(*(b@V3(.045,0,.022)),.045,ga,2,sc=(1.5,.85,.42),smooth=True); o.rotation_euler=qb.to_euler()
        hueso([b@V3(.02,0,.018),b@V3(.10,0,.026),b@V3(.17,0,.020+.0006*boca)],[.018,.016,.006],mat('#e2566a',.5),8,3)
    for sd in (-1,1):
        for i,x in enumerate((.115,.15,.185,.218,.244)): pincho(at(x,sd*(.052-.09*(x-.115)),-.018),dr(0,sd*.12,-1),.0085,.030 if i in (1,4) else .020,HU,5)
        for x in (.13,.165,.198): pincho(b@V3(x,sd*(.036-.10*(x-.13)),.010),b.to_3x3()@V3(0,sd*.1,1),.007,.018,HU,5)
        hueso([at(-.005,sd*.045,.052),at(-.07,sd*.066,.098),at(-.16,sd*.082,.128),at(-.25,sd*.074,.170)],[.029,.024,.015,.002],HU,9,4)
        hueso([at(-.03,sd*.062,.012),at(-.085,sd*.095,.020),at(-.145,sd*.108,.042)],[.017,.012,.002],HU,7,3)
        pincho(at(.02,sd*.068,-.030),dr(-.7,sd*.7,-.25),.013,.055,HU,6)
        hueso([at(.10,sd*.040,.052),at(.055,sd*.066,.066),at(.0,sd*.066,.066)],[.011,.018,.010],RJ,8,3,5) # ceja
        e=at(.066,sd*.064,.036); ball(*e,.0215,mat('#ffd92e',.3,emit=2.6,col2='#ffc21a'),2,smooth=True); p=at(.077,sd*.080,.038); o=ball(*p,.0095,DARK(),2,sc=(.6,1,1.7),smooth=True); o.rotation_euler=q.to_euler()
        n=at(.243,sd*.021,.020); ball(*n,.0085,DARK(),1,smooth=True)
def pata(A,F,l1,l2,polo,ade,up,sd,tras,planta): # ade: hacia donde mira el pie; planta 1: apoyado, 0: recogido
    RJ,HU=ROJO(),CUERNO(); K_,T=ik(A,F,l1,l2,polo); g=1.18 if tras else 1
    hueso([A,A.lerp(K_,.45),K_],[.078*g,.070*g,.040*g],RJ,12,4,6); hueso([K_,K_.lerp(T,.5),T],[.040*g,.034*g,.027*g],RJ,10,4,7); ball(*T,.030*g,RJ,2,smooth=True)
    lat=up.cross(ade).normalized()
    for k in (-1,0,1):
        d=(ade+lat*k*.42).normalized(); q=T-up*.012+d*.055*g; e=q+d*.026-up*.006
        hueso([T-up*.004,T+d*.034*g+up*.006,q],[.021*g,.018*g,.013*g],RJ,8,3,8); pincho(q-d*.004,(d-up*.45),.0125*g,.048*g,HU,6)
def monta(P,rumbo=0,esc=1): # rumbo: grados, 0 a la derecha, -90 hacia quien mira
    par,antes=grupo(); RJ,PA,HU=ROJO(),PANZA(),CUERNO()
    M=Matrix.Translation((0,0,P['z']))@Matrix.Rotation(rad(P['g']),4,'Z')@Matrix.Rotation(rad(-P['cab']),4,'Y')@Matrix.Rotation(rad(P.get('ladeo',0)),4,'X')
    Q=lambda m:m.to_3x3().to_quaternion()
    ade=[];m=M;s=0
    for (y,p),l,r in zip(P['cue'],CUE,RCU): m=m@Matrix.Rotation(rad(y),4,'Z')@Matrix.Rotation(rad(-p),4,'Y')@Matrix.Translation((l,0,0)); s+=l; ade.append((m.translation.copy(),Q(m),r[0],r[1],s))
    H=m@Matrix.Rotation(rad(P['cabe'][0]),4,'Z')@Matrix.Rotation(rad(-P['cabe'][1]),4,'Y')@Matrix.Scale(CAB,4)
    atr=[];m=M;s=0;pel=None
    for i,((y,p),l,r) in enumerate(zip(P['col'],COL,RCO)):
        m=m@Matrix.Rotation(rad(y),4,'Z')@Matrix.Rotation(rad(p),4,'Y')@Matrix.Translation((-l,0,0)); s-=l; atr.append((m.translation.copy(),Q(m),r[0],r[1],s))
        if i==1: pel=m.copy()
    if P['mundo']: atr=[(V3(q[0].x,q[0].y,max(q[0].z,q[3]*.92)),)+q[1:] for q in atr]
    J=list(reversed(atr))+[(M.translation.copy(),Q(M),.168,.178,0)]+ade
    _,Dn,Mc=tubo(J,[RJ,PA],20,5,44)
    # cresta de pinchos, de la cola a la nuca
    paso=2.2; u=.0; ult=None
    for i in range(3,len(Dn)-3):
        p=Dn[i]; x,y,z=Mc[i]; r=p[3]; sep=.060+r*.42
        if ult is None or (p[0]-ult).length>sep: ult=p[0].copy(); pincho(p[0]+z*r*.86,z-x*.55,.014+r*.19,.036+r*.50,HU,5)
    cabeza(H,P['boca'],P.get('fuego',0))
    for sd,k in ((1,'I'),(-1,'D')): monta_ala(M,sd,P[k],P['aire'],P['ga'])
    R3=M.to_3x3(); Rp=pel.to_3x3()
    for i,sd in enumerate((1,-1)):
        pie,mu=P['pie'],P['mundo']; f=V3(*P['del'][i]); t=V3(*P['tras'][i])
        for base,rr,q,l1,l2,tr,off in ((M,R3,f,.18,.18,0,V3(.03,sd*.105,-.06)),(pel,Rp,t,.19,.19,1,V3(.01,sd*.078,-.02))):
            A=base@off; q=V3(q.x,q.y*sd,q.z); F=q if mu else M@q
            polo=(rr@V3(-1,sd*.25,.1)) if not tr else (rr@V3(1,sd*.45,.15)); a=(rr@V3(-.75,sd*.05,-.55)).lerp(Matrix.Rotation(rad(P['g']),3,'Z')@V3(1,sd*.12,0),pie); up=(rr@V3(.5,0,-.8)).lerp(V3(0,0,1),pie)
            pata(A,F,l1,l2,polo,a.normalized(),up.normalized(),sd,tr,pie)
    return cierra(par,antes,0,0,0,esc,0,rad(rumbo))
# ---------- posturas en tierra: los pies se quedan clavados y las rodillas se doblan solas ----------
# cuello y cola se dan con su inclinacion respecto al horizonte, que es mas facil de imaginar
def P_(z,cab,cue,yc,col,yt,cabe,boca,W,ga=0,dl=((.12,.12,.035),(.15,.11,.035)),tr=((-.22,.18,.035),(-.31,.17,.035)),pie=1,D=None,aire=0,ladeo=0):
    c=[];a=cab
    for y,e in zip(yc,cue): c.append((y,e-a)); a=e
    t=[];a=-cab
    for y,e in zip(yt,col): t.append((y,e-a)); a=e
    return {'cab':cab,'ala':0,'g':0,'cue':c,'col':t,'boca':boca,'cabe':(cabe[0],cabe[1]-cue[-1]),'I':W,'D':D or W,'del':dl,'tras':tr,'z':z,'pie':pie,'mundo':pie,'aire':aire,'ladeo':ladeo,'ga':ga}
CURVA=lambda a:[a*k for k in (.7,1.25,1.6,1.5,1.2,1,.85,.7,.65,.5,.5)]
RUMBO=-50 # hacia donde mira en tierra
PD=((.15,.13,.035),(.20,.17,.035)); PT=((-.16,.20,.035),(-.20,.25,.035)) # donde pisa
SUELO=[-34,-44,-40,-24,-10,-2,0,1,3,6,12]
W_POS=ala((16,62),(-4,50),[(6,-10),(10,-42),(16,-72),(30,-100)]); D_POS=ala((44,66),(22,56),[(34,2),(40,-30),(46,-62),(60,-92)])
W_RUGE=ala((14,62),(-6,48),[(4,18),(8,-14),(14,-46),(30,-80)]); D_RUGE=ala((44,66),(20,54),[(32,26),(38,-4),(46,-36),(62,-70)])
W_ALTO=ala((14,64),(-16,62),[(8,58),(34,50),(62,38),(96,24)]); D_ALTO=ala((30,52),(4,50),[(24,46),(48,36),(74,24),(104,10)])
W_MED=ala((8,20),(-24,18),[(4,24),(34,28),(66,28),(100,24)]); D_MED=ala((14,14),(-12,10),[(14,16),(44,18),(74,18),(106,14)])
W_BAJO=ala((-2,-26),(-28,-34),[(-4,-30),(28,-24),(62,-18),(98,-10)]); D_BAJO=ala((4,-22),(-22,-28),[(2,-24),(34,-20),(66,-14),(100,-8)])
W_FRENO=ala((2,58),(-22,60),[(0,64),(26,58),(54,46),(88,30)]); D_FRENO=ala((26,48),(2,48),[(20,48),(46,40),(72,28),(102,14)])
W_FREB=ala((-8,24),(-32,22),[(-16,30),(16,36),(50,38),(88,30)]); D_FREB=ala((8,4),(-16,-2),[(2,4),(34,10),(66,14),(100,14)])
W_SOPLA=ala((4,40),(-22,34),[(2,40),(30,38),(60,32),(94,22)]); D_SOPLA=ala((24,36),(0,30),[(20,34),(48,30),(76,22),(106,12)])
W_CAE=ala((4,4),(-20,-10),[(2,-9),(32,-8),(64,-7),(98,-6)]); D_CAE=ala((16,6),(-8,-6),[(12,-7),(42,-7),(72,-6),(104,-5)])
A1=(((.02,.10,-.33),(-.02,.10,-.32)),((-.22,.12,-.29),(-.26,.12,-.28))); A2=(((.18,.12,-.27),(.16,.12,-.28)),((.04,.14,-.31),(.00,.14,-.31)))
POS={
 'posado':P_(.54,42,[60,72,68,44,14],[0,3,6,9,9],SUELO,CURVA(12),(6,-10),3,W_POS,-24,PD,PT,D=D_POS),
 'agacha':P_(.31,10,[20,30,24,2,-16],[1,2,3,4,4],[-12,-22,-22,-12,-4,0,0,2,6,10,16],CURVA(11),(4,-14),14,W_ALTO,-16,PD,PT,D=D_ALTO),
 'empuja':P_(.60,48,[56,54,44,30,16],[1,1,2,2,2],[-50,-54,-46,-34,-20,-8,0,4,8,12,16],CURVA(7),(2,6),10,W_MED,-8,PD,PT,D=D_MED),
 'salta':P_(.72,38,[42,36,26,16,6],[0,0,0,0,0],[-34,-32,-30,-28,-26,-22,-18,-12,-6,0,6],CURVA(3),(0,-2),4,W_BAJO,0,A1[0],A1[1],0,D=D_BAJO),
 'freno':P_(.86,52,[52,44,32,16,2],[0,0,0,0,0],[-50,-50,-44,-34,-22,-10,0,8,16,22,26],CURVA(5),(0,-12),8,W_FRENO,-10,A2[0],A2[1],0,D=D_FRENO,aire=.5),
 'frenb':P_(.74,56,[54,44,30,14,0],[0,0,0,0,0],[-54,-54,-48,-40,-30,-20,-10,0,6,12,16],CURVA(5),(0,-14),12,W_FREB,-6,A2[0],A2[1],0,D=D_FREB,aire=-.4),
 'toca':P_(.52,38,[36,30,18,4,-8],[0,0,1,1,1],[-42,-46,-40,-24,-8,0,4,8,12,16,20],CURVA(8),(1,-20),10,W_MED,-10,PD,PT,D=D_MED),
 'aplasta':P_(.27,4,[8,10,4,-8,-16],[0,1,1,2,2],[-8,-16,-14,-8,-2,2,8,14,20,26,30],CURVA(12),(2,-18),4,W_ALTO,-14,PD,PT,D=D_ALTO),
 'ruge':P_(.57,46,[66,84,88,68,40],[0,2,4,5,5],SUELO,CURVA(13),(3,24),38,W_RUGE,-24,PD,PT,D=D_RUGE),
 'aspira':P_(.60,54,[88,116,122,88,30],[0,1,2,2,2],[-40,-50,-44,-26,-10,-2,0,1,3,6,12],CURVA(13),(2,-4),20,W_ALTO,-18,PD,PT,D=D_ALTO,aire=.3),
 'zarpa0':P_(.70,60,[82,92,84,54,18],[0,1,1,2,2],[-56,-60,-48,-30,-12,-2,0,2,6,10,14],CURVA(9),(3,-6),30,W_ALTO,-14,((.44,.16,.62),(.40,.18,.50)),PT,D=D_ALTO,aire=.3),
 'zarpa1':P_(.47,20,[42,34,16,-2,-12],[-2,-4,-5,-5,-4],[-26,-30,-20,-6,4,8,10,12,14,18,22],CURVA(8),(-6,-20),40,W_MED,-10,((.18,.17,.035),(.70,.02,.16)),PT,D=D_MED),
 'zarpa2':P_(.41,14,[36,30,18,4,-6],[3,6,8,8,7],[-22,-26,-18,-6,2,6,8,10,12,16,20],CURVA(5),(9,-16),26,W_MED,-12,((.18,.17,.035),(.56,-.34,.06)),PT,D=D_MED),
 'herido0':P_(.60,50,[92,122,136,128,112],[2,5,7,8,8],[-46,-50,-40,-20,-2,8,12,16,20,24,28],CURVA(7),(10,62),46,W_BAJO,-10,((.30,.18,.30),(.24,.20,.24)),PT,D=D_ALTO,ladeo=-8),
 'herido1':P_(.33,8,[34,30,14,-4,-14],[4,7,8,8,7],[-14,-20,-16,-8,-2,0,2,4,6,10,14],CURVA(9),(8,-4),34,W_BAJO,-8,PD,PT,D=D_MED,ladeo=10),
 'caido':P_(.205,-3,[4,-10,-18,-10,-2],[6,9,10,9,8],[-2,-8,-8,-3,0,0,0,1,2,4,6],CURVA(10),(8,2),10,W_CAE,0,((.24,.24,.035),(.12,.26,.035)),((-.16,.26,.035),(-.26,.28,.035)),D=D_CAE,ladeo=7),
}
def sopla(y): return P_(.47,24,[44,38,20,0,-14],[y*k for k in (.5,.9,1.1,1.1,1)],[-30,-34,-26,-10,0,4,6,8,10,14,18],[a-y*.5 for a in CURVA(9)],(y*.8,-27),46,W_SOPLA,-14,PD,PT,D=D_SOPLA) # y: hacia donde barre el chorro
def arde(P,f): return dict(P,fuego=f) # la garganta al rojo
def boca(P,r): # donde cae la boca en el dibujo, en unidades desde el suelo bajo el pecho, y hacia donde sopla
    m=Matrix.Rotation(rad(r),4,'Z')@Matrix.Translation((0,0,P['z']))@Matrix.Rotation(rad(P['g']),4,'Z')@Matrix.Rotation(rad(-P['cab']),4,'Y')@Matrix.Rotation(rad(P.get('ladeo',0)),4,'X')
    for (y,p),l in zip(P['cue'],CUE): m=m@Matrix.Rotation(rad(y),4,'Z')@Matrix.Rotation(rad(-p),4,'Y')@Matrix.Translation((l,0,0))
    m=m@Matrix.Rotation(rad(P['cabe'][0]),4,'Z')@Matrix.Rotation(rad(-P['cabe'][1]),4,'Y')@Matrix.Scale(CAB,4); a=m@V3(.235,0,-.03); d=(m.to_3x3()@V3(1,0,-.18)).normalized(); s,c=math.sin(rad(55)),math.cos(rad(55))
    return [round(v,3) for v in (a.x,-a.y*s-a.z*c,a.z,d.x,-d.y*s-d.z*c,d.z)]
# ---------- secuencias ----------
def cuerpo(P): return Matrix.Translation((0,0,P['z']))@Matrix.Rotation(rad(P['g']),4,'Z')@Matrix.Rotation(rad(-P['cab']),4,'Y')@Matrix.Rotation(rad(P['ladeo']),4,'X')
def suelta(P): # la misma postura con los pies contados desde el cuerpo, para poder mezclarla con una de vuelo
    if not P['mundo']: return P
    I=cuerpo(P).inverted(); Q=dict(P); Q['mundo']=0
    for k in ('del','tras'): Q[k]=tuple((lambda q:(q.x,q.y*sd,q.z))(I@V3(a[0],a[1]*sd,a[2])) for a,sd in zip(P[k],(1,-1)))
    return Q
suave=lambda t:t*t*(3-2*t)
def entre(a,b,t,f=suave):
    A,B=(a,b) if a['mundo']==b['mundo'] else (suelta(a),suelta(b)); return mezcla(A,B,f(t))
def alza(P,z): Q=dict(P); Q['z']=z; return Q
def giro(P,r): Q=dict(P); Q['g']=r; return Q
VISTAS=(-90,-60,-30,0,30,60,90); NV=12
def despega(): # en tierra: se encoge y empuja; en el aire: patas atras y alas abajo
    p,a,e,l=(POS[k] for k in ('posado','agacha','empuja','salta')); b=dict(a); b['z']=a['z']-.03; b['cab']=a['cab']-4
    return [entre(p,a,.4),entre(p,a,.85),b,entre(b,e,.35),entre(b,e,.8)],[entre(e,l,.4),entre(e,l,1),entre(l,alza(aleteo(.52),.72),.5)]
def aterriza():
    f,g,t,a,r,p=(POS[k] for k in ('freno','frenb','toca','aplasta','ruge','posado')); v=alza(aleteo(.98),.86)
    return [entre(v,f,.5),f,entre(f,g,.5),g],[entre(g,t,1),entre(t,a,.6),a,entre(a,r,.25),entre(a,r,.55),entre(a,r,.85),r,entre(r,p,.35),entre(r,p,.7)]
def sopla_(): # tras posarse: coge aire, echa el chorro de un lado a otro y se queda en su sitio
    a,i,p=(POS[k] for k in ('aplasta','aspira','posado')); q=dict(i); q['cab']=i['cab']+3; q['z']=i['z']+.015
    return [entre(a,i,.45),arde(entre(a,i,.85),.3),arde(q,.7),arde(entre(i,sopla(-13),.6),1)]+[arde(sopla(y),1) for y in (-13,-4.5,4.5,13)]+[arde(entre(sopla(13),p,.35),.35),entre(sopla(13),p,.75)]
def zarpazo(): p,a,b,c=(POS[k] for k in ('posado','zarpa0','zarpa1','zarpa2')); return [entre(p,a,.55),a,entre(a,b,.5),b,c,entre(c,p,.55)]
def cae(): p,a,b,c=(POS[k] for k in ('posado','herido0','herido1','caido')); return [entre(p,a,.5),a,entre(a,b,.45),b,entre(b,c,.6),c]
NR=12
def reposo(f): # en su casilla: respira hondo y la cola va y viene. f de 0 a 1, y vuelve al principio
    P=POS['posado']; t=2*math.pi*f; s=math.sin; r=.5-.5*math.cos(t); Q=dict(P); Q['z']=P['z']+.016*r; Q['cab']=P['cab']+2.2*r
    Q['cue']=[(y+1.2*s(t-.5*i),e+(1.6,1.2,-.4,-1.2,-1.6)[i]*r) for i,(y,e) in enumerate(P['cue'])]; Q['cabe']=(P['cabe'][0]+2.5*s(t-1.2),P['cabe'][1]-1.5*r)
    Q['col']=[(y+(0,.4,.9,1.6,2.4,3.2,4.0,4.7,5.3,5.8,6.2)[i]*s(t-.42*i),e+(0,0,.2,.5,.8,1.0,1.2,1.3,1.4,1.5,1.5)[i]*s(t-.42*i-1.2)) for i,(y,e) in enumerate(P['col'])]
    w=lambda W,k:{'h':(W['h'][0],W['h'][1]+k*1.6*r),'a':(W['a'][0],W['a'][1]+k*2.2*r),'f':[(a,b+k*(1.5+i)*r) for i,(a,b) in enumerate(W['f'])]}; Q['I'],Q['D']=w(P['I'],1),w(P['D'],1); return Q
def foto(n,P,r,sombra=False,mu=16,w=3.5,pu=224): # 224 puntos por unidad; al empaquetar se reduce a la mitad, y eso ya quita el ruido
    for pre,cat in ((('_s_',True),) if sombra else ())+(('_o_',False),): scene(cat); monta(P,r); ortho(w,0,.45); bpy.context.scene.cycles.use_denoising=cat or mu>30; render(pre+n,int(w*pu),int(w*pu),mu)
def tarea(k):
    q,_,a=k.partition(':')
    if q=='v': r=int(a); [foto(f'dv{r}_{i:02d}',alza(aleteo(i/NV),.45),r) for i in range(NV)] # en vuelo el pecho queda en el centro
    if q=='t': S,A=despega(); [foto(f'dt_{i:02d}',P,RUMBO,True) for i,P in enumerate(S)]; [foto(f'da_{i:02d}',alza(P,.45),RUMBO) for i,P in enumerate(A)]
    if q=='l': A,S=aterriza(); [foto(f'df_{i:02d}',alza(P,.45),RUMBO) for i,P in enumerate(A)]; [foto(f'dl_{i:02d}',P,RUMBO,True) for i,P in enumerate(S)]
    def tira(n,L,cuales): # en tierra, con su sombra
        for i,P in enumerate(L):
            if not cuales or str(i) in cuales.split(','): foto(f'{n}_{i:02d}',P,RUMBO,True)
    if q=='s': tira('ds',sopla_(),a)
    if q=='z': tira('dz',zarpazo(),a)
    if q=='h': tira('dh',cae(),a)
    if q=='r':
        for i in range(NR):
            if not a or str(i) in a.split(','): foto(f'dr_{i:02d}',reposo(i/NR),RUMBO,i==0)
    if q=='b': json.dump({n:[boca(P,RUMBO) for P in L] for n,L in (('ds',sopla_()),('dl',aterriza()[1]),('dr',[reposo(i/NR) for i in range(NR)]))},open(kit.OUT+'_bocas.json','w'))
    if q=='p': foto('dragon',POS['posado'],RUMBO,True,40,2.7,220)
if __name__=='__main__':
    for a in sys.argv[1:]: tarea(a)
