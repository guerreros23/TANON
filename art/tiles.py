# Casillas: losas finas con el centro libre para la ficha del numero. Todo lo alto va detras o a los lados.
from kit import *
import kit
TC=(0,.10); TR=.93   # centro de la ficha y radio de la losa
def clear(x,y,m=0):
    e=max(abs(x)*2/S3,abs(x)/S3+abs(y)); return e<TR-.09-m and math.hypot(x-TC[0],(y-TC[1])*1.02)>.375+m
def losa(top,side,seed=0,bump=.018,z1=.03,n=30,hf=None):
    # losa hexagonal de esquinas redondeadas y canto suave
    N=n//2; bm=bmesh.new(); vs={}
    for q in range(-N,N+1):
        for s in range(-N,N+1):
            if abs(q+s)>N: continue
            x=(q+s/2)/N; y=s*S3/2/N; X,Y=-y,x; e=max(abs(q),abs(s),abs(q+s))/N
            a=math.degrees(math.atan2(Y,X)); d=min(abs(((a-30-60*k)+180)%360-180) for k in range(6)); f=TR*(1-.05*math.exp(-(d/4.2)**2)*e**8)
            h=(hf(X*TR,Y*TR) if hf else 0)+bump*noise.noise(Vector((X*3,Y*3,seed*7.7)))*min(1,(1-e)*5)
            if e>.99: h-=.022
            elif e>1-1.5/N: h-=.004
            vs[(q,s)]=bm.verts.new((X*f,Y*f,z1+h))
    for (q,s),a in list(vs.items()):
        b=vs.get((q+1,s));c=vs.get((q,s+1));d=vs.get((q+1,s-1))
        if b and c: bm.faces.new((a,b,c))
        if b and d: bm.faces.new((a,d,b))
    bm.normal_update()
    if sum(fc.normal.z for fc in bm.faces)<0: bmesh.ops.reverse_faces(bm,faces=bm.faces)
    r1=bmesh.ops.extrude_edge_only(bm,edges=[e for e in bm.edges if e.is_boundary])['geom']
    for x in r1:
        if isinstance(x,bmesh.types.BMVert): x.co.z=-.03; x.co.x*=1.008; x.co.y*=1.008
    me=bpy.data.meshes.new('h'); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free(); me.materials.append(top); me.materials.append(side)
    for p in me.polygons: p.use_smooth=True; p.material_index=0 if abs(p.normal.z)>.35 else 1
    if sum(p.normal.z*p.area for p in me.polygons)<0: me.flip_normals()
    o=bpy.data.objects.new('h',me); bpy.context.collection.objects.link(o); return o
def suelo(a,b,side,seed,scale=9,bump=.5): return losa(mat(a,.92,noise_amt=.3,scale=scale,col2=b,bump=bump),mat(side,.95),seed)
def grass(x,y,z=.03,c='#6fb544',s=1):
    for i in range(4): a=random.random()*6; cone(x+math.cos(a)*.012*s,y+math.sin(a)*.012*s,z,.008*s,0,random.uniform(.03,.055)*s,mat(c,.8),3,tilt=(random.uniform(-.35,.35),random.uniform(-.35,.35)))
def flower(x,y,c,s=1): cone(x,y,.03,.003,.003,.03*s,mat('#4b8a33'),4); ball(x,y,.03+.034*s,.014*s,mat(c,.6),1)
def fill(n,md,fn,tries=2500,m=0,ok=None):
    P=[]
    for _ in range(tries):
        if len(P)>=n: break
        x,y=random.uniform(-.78,.78),random.uniform(-.86,.86)
        if not clear(x,y,m) or (ok and not ok(x,y)) or any((x-a)**2+(y-b)**2<md*md for a,b in P): continue
        P.append((x,y))
    P.sort(key=lambda p:-p[1])
    for p in P: fn(*p)
    return P
def pino(x,y,z,s,c):
    m=mat(c,.8,noise_amt=.22,scale=16); cone(x,y,z,.026*s,.02*s,.13*s,mat('#6b4327'),6)
    for r,h,b in [(.165,.17,.07),(.135,.16,.165),(.095,.17,.26)]: cone(x,y,z+b*s,r*s,0,h*s*1.2,m,10,random.random()*3,jit=.07)
def tronco(x,y,z,l,r,rot):
    o=cone(0,0,0,r,r,l,mat('#9a5f33',.8,noise_amt=.3,scale=16),12); o.location=(x-math.cos(rot)*l/2,y-math.sin(rot)*l/2,z+r); o.rotation_euler=(0,math.pi/2,rot)
    for e in (0,1):
        for rr,c,k in ((r*.92,'#f0c890',.002),(r*.5,'#d19a5c',.004)): q=cone(0,0,0,rr,rr,.004+k,mat(c,.8),12); q.location=(x+math.cos(rot)*(l/2 if e else -l/2-.005),y+math.sin(rot)*(l/2 if e else -l/2-.005),z+r); q.rotation_euler=(0,math.pi/2,rot)
def valla(P,h=.085):
    W=mat('#a8713f',.8,noise_amt=.25,scale=18)
    for (x0,y0),(x1,y1) in zip(P,P[1:]):
        L=math.hypot(x1-x0,y1-y0); a=math.atan2(y1-y0,x1-x0); n=max(1,round(L/.13))
        for i in range(n+1): t=i/n; box(x0+(x1-x0)*t,y0+(y1-y0)*t,.02,.024,.024,h+.02,W,a,.004)
        for z in (.045,.085): box((x0+x1)/2,(y0+y1)/2,z,L,.012,.018,W,a,.003)
def oveja(x,y,z=0,s=1,rot=0,come=False,det=2,seed=0):
    # lana a bolitas, cara y patas oscuras
    rs=random.getstate(); random.seed(seed*13+5); p=bpy.data.objects.new('ov',None); bpy.context.collection.objects.link(p); b=set(bpy.data.objects); L=mat('#fffaf0',.95,noise_amt=.05,scale=30); D=mat('#3b2d2a',.7); O=mat('#ffffff',.4)
    for a in (-1,1):
        for q in (-1,1): cone(a*.052,q*.03,0,.012,.014,.075,D,7)
    ball(0,0,.115,.078,L,det+1,sc=(1.28,.92,.92),smooth=True)
    for i in range(34):
        t=math.acos(1-2*(i+.5)/34); f=i*2.39996; X,Y,Z=math.cos(t),math.sin(t)*math.cos(f),math.sin(t)*math.sin(f)
        if Z<-.75: continue
        ball(X*.092,Y*.066,.117+Z*.062,random.uniform(.026,.033),L,det,smooth=True)
    hx,hz=(.128,.075) if come else (.125,.165); ball(hx,0,hz,.036,D,3,sc=(1.25,.85,.95),smooth=True); ball(hx-.018,0,hz+.03,.03,L,det,sc=(1,1.05,.8),smooth=True)
    for q in (-1,1): ball(hx-.012,q*.04,hz+.006,.016,D,2,sc=(.7,1.5,.6),smooth=True); ball(hx+.022,q*.022,hz+.011,.0085,O,2,smooth=True); ball(hx+.0275,q*.0245,hz+.012,.0045,mat('#120c0a',.3),1,smooth=True)
    ball(-.115,0,.13,.022,L,det,smooth=True)
    for o in set(bpy.data.objects)-b:
        if o.parent is None and o is not p: o.parent=p
    p.location=(x,y,z); p.scale=(s,)*3; p.rotation_euler=(0,0,rot); random.setstate(rs); return p
def terrain(t,v):
    random.seed(sum(map(ord,t))*31+v*977)
    if t=='bosque':
        suelo('#4c9a3a','#3a7f30','#6b4a2c',v); G=['#1c6b3b','#227a43','#175c34','#2b8a4c','#1f7040']
        def arbol(x,y):
            k=1.12 if y>.3 else 1.02 if y>-.05 else .8
            if random.random()<.1: oak(x,y,.02,1.0*k,random.choice(['#86b83c','#a2c645']))
            else: pino(x,y,.02,random.uniform(.88,1.08)*k,random.choice(G))
        fill(40,.112,arbol,m=.02,ok=lambda x,y: y<.66 and abs(x)<.7 and not(y<-.3 and abs(x-(-.28,.3,-.2)[v])<.24))
        lx=(-.28,.3,-.2)[v]; r=(.25,-.3,.1)[v]
        for dx,z in ((-.036,.03),(.036,.03),(0,.088)): tronco(lx+dx*math.sin(-r),-.52+dx*math.cos(r),z,.26,.034,r)
        cone(lx+(.2 if lx<0 else -.2),-.43,.03,.04,.034,.05,mat('#8a5a34',.8),9); cone(lx+(.2 if lx<0 else -.2),-.43,.08,.031,.031,.004,mat('#f0c890',.8),9)
        fill(34,.07,lambda x,y:grass(x,y,.03,random.choice(['#7cc244','#69b63c'])),m=-.05)
    if t=='cantera':
        suelo('#a9aeb6','#8e949f','#6f7079',v,bump=.9); C=['#b9c1cf','#a3adbe','#cbd2dc','#98a2b5']
        B=[[(-.36,.48,.22,1.2),(.03,.6,.25,1.3),(.4,.45,.22,1.15),(-.6,.13,.14,1.1),(.61,.08,.14,1.05)],[(-.1,.6,.27,1.25),(.34,.5,.23,1.3),(-.45,.4,.19,1.2),(.6,.12,.14,1.1),(-.61,-.02,.13,1.0)],[(-.3,.53,.26,1.3),(.2,.6,.22,1.15),(.48,.36,.2,1.2),(-.6,.08,.14,1.0),(.6,-.08,.12,1.1)]][v]
        for x,y,s,h in B: rock(x,y,.02,s,random.choice(C),(1,.85,h))
        fill(11,.15,lambda x,y:rock(x,y,.03,random.uniform(.03,.06),random.choice(C)),ok=lambda x,y:y<.2)
        S=mat('#f2f1ec',.75,noise_amt=.07,scale=12); bx=(-.3,.28,-.26)[v]
        for i,(dx,dz) in enumerate([(-.075,0),(.075,0),(0,.085),(.22,0)]): box(bx+dx,-.5+(.02 if i==3 else 0),.03+dz,.135,.1,.082,S,random.uniform(-.08,.08) if i<3 else .5,.01)
        if v!=1: # vagoneta con piedra
            W=mat('#8a5128',.8,noise_amt=.3,scale=18); x=.32 if v==0 else .34; box(x,-.47,.065,.2,.13,.085,W,-.2,.008); [ball(x+random.uniform(-.06,.06),-.47+random.uniform(-.035,.035),.165,.036,mat(random.choice(C),.9),1,.3,seed=i) for i in range(7)]
            for sx in (-1,1): o=cone(0,0,0,.036,.036,.014,mat('#4a3526',.8),14); o.location=(x+sx*.062,-.54+sx*-.012,.062); o.rotation_euler=(math.pi/2,0,-.2)
        else: # grua
            W=mat('#a8683a',.8,noise_amt=.3,scale=18); box(-.36,-.4,.02,.034,.034,.36,W); q=box(-.25,-.4,.37,.34,.028,.028,W,0,.004,0,-.25); box(-.1,-.4,.2,.005,.005,.2,DARK(),bevel=0); box(-.1,-.4,.13,.09,.08,.07,S,.3,.006)
        fill(22,.1,lambda x,y:grass(x,y,.03,random.choice(['#93b955','#7da64a'])),m=-.05)
    if t=='campo':
        suelo('#d09a3c','#b27c2a','#8a5f2a',v); ear=[mat('#ffcf3a',.65),mat('#f5b526',.65),mat('#ffdf66',.65)]; stem=mat('#d39a2e',.8); ang=[.35,-.3,.1][v]; oc=[]
        if v==0: # molino
            x,y=-.36,.5; torre=mat('#fff1d2',.85,noise_amt=.05,scale=9); cone(x,y,.02,.135,.095,.4,torre,16,smooth=True); cone(x,y,.42,.125,0,.2,mat('#7d5233',.7,noise_amt=.2,scale=20),16); box(x,y-.128,.03,.06,.02,.12,mat('#5a2f17'),bevel=.004); oc=[(x,y,.2)]
            hb=(x,y-.13,.4); cone(*hb,.026,.026,.05,WOOD(),8,tilt=(1.57,0))
            for i in range(4):
                a=.5+i*math.pi/2; dx,dz=math.cos(a),math.sin(a); o=box(0,0,0,.018,.014,.31,WOOD(),bevel=.002); o.location=(hb[0],hb[1]-.05,hb[2]); o.rotation_euler=(0,math.pi/2-a,0)
                o=box(0,0,0,.1,.008,.23,mat('#fffaf0',.8),bevel=.002); o.location=(hb[0]+dx*.07-dz*.05,hb[1]-.045,hb[2]+dz*.07+dx*.05); o.rotation_euler=(0,math.pi/2-a,0)
        if v==1: house(.37,.46,.02,.27,.3,.16,mat('#8a5c38',.8,noise_amt=.25,scale=20),-.4); oc=[(.37,.46,.27)]
        if v==2:
            for x,y,r in [(-.5,.3,.3),(.4,.5,1.2),(.56,-.02,.4),(-.3,-.5,1.0)]:
                o=cone(0,0,0,.075,.075,.13,mat('#ffcf62',.85,noise_amt=.22,scale=30),16,bevel=.006); o.location=(x,y,.095); o.rotation_euler=(math.pi/2,0,r); oc.append((x,y,.13))
        ca,sa=math.cos(ang),math.sin(ang)
        for i in range(-19,20):
            for j in range(-21,22):
                u=i*.064+random.uniform(-.006,.006); w=j*.046+random.uniform(-.012,.012); x=u*ca-w*sa; y=u*sa+w*ca
                if not clear(x,y,-.055) or any((x-a)**2+(y-b)**2<r*r for a,b,r in oc): continue
                h=random.uniform(.085,.12); tl=(random.uniform(-.18,.18),random.uniform(-.05,.25)); cone(x,y,.02,.005,.004,h,stem,3,tilt=tl); ball(x+tl[1]*h,y-tl[0]*h,.02+h,.022,random.choice(ear),1,sc=(.85,.85,1.9))
        for i in range(5): a=random.random()*6.28; flower(math.cos(a)*.36,.1+math.sin(a)*.34,'#e5383b',1.2)
    if t=='prado':
        suelo('#9ad254','#83bf45','#6f8a35',v,scale=6,bump=.35); FL=['#ffffff','#ffd23a','#ff8fc0','#ffffff']
        if v==0:
            valla([(-.66,.36),(-.36,.62),(0,.74),(.36,.62),(.66,.36)]); E=[(-.52,.12,1.25,.3,0),(.53,.14,1.25,2.9,1),(-.36,-.36,1.3,.15,1),(.12,-.52,1.3,2.85,0),(.5,-.3,1.2,.5,0),(-.08,.56,1.2,3.0,0)]; oak(-.2,.66,.02,1.5,'#58b43c')
        if v==1: # cabana del pastor
            house(-.38,.5,.02,.24,.26,.15,mat('#8a5a34',.8,noise_amt=.25,scale=20),.4); valla([(-.12,.72),(.3,.63),(.62,.4),(.7,.12)]); E=[(.2,.5,1.25,3.0,0),(.54,.08,1.25,2.6,1),(-.55,-.06,1.25,.2,0),(-.2,-.5,1.3,.2,1),(.3,-.45,1.3,2.8,0)]
        if v==2: # charca
            o=obj([(.36+math.cos(a*math.pi/14)*.21*(1+.08*math.sin(a)),.46+math.sin(a*math.pi/14)*.14,.036) for a in range(28)]+[(.36,.46,.036)],[(i,(i+1)%28,28) for i in range(28)],mat('#4cc4ee',.12,coat=.5)); [rock(.36+math.cos(a*.7)*.22,.46+math.sin(a*.7)*.15,.03,.028,random.choice(['#c9ccd2','#b2b6bf'])) for a in range(9)]
            oak(-.42,.52,.02,1.9,'#4fae3a'); oak(-.2,.68,.02,1.4,'#6cc040'); E=[(.03,.66,1.1,-.3,0),(.58,.08,1.25,2.9,0),(-.56,.08,1.25,.3,1),(-.3,-.44,1.3,.1,0),(.22,-.5,1.3,3.0,1),(.54,-.3,1.2,2.6,0)]; valla([(-.62,-.32),(-.36,-.6),(-.1,-.72)])
        for i,(x,y,s,r,c) in enumerate(E): oveja(x,y,.028,s,r,c,2,i+v*7)
        libre=lambda x,y: all((x-e[0])**2+(y-e[1])**2>.03 for e in E)
        fill(46,.075,lambda x,y:grass(x,y,.03,random.choice(['#c4f06e','#7cc63a','#b4e860']),1.1),m=-.06,ok=libre); fill(26,.09,lambda x,y:flower(x,y,random.choice(FL),1.15),m=-.06,ok=libre)
    if t=='circulo':
        suelo('#8a63d8','#7350c2','#43306f',v); ST=mat('#a9a6d6',.85,noise_amt=.25,scale=12,bump=.5); gl=mat('#a94dff',.12,emit=.55,col2='#8a2cff',coat=.5); gl2=mat('#35d3ff',.12,emit=.5,col2='#10a8ff',coat=.5); cx,cy=TC
        for r0,r1,e in ((.395,.418,1.1),(.455,.464,.9)): obj([(cx+math.cos(a*math.pi/30)*r,cy+math.sin(a*math.pi/30)*r,.038) for r in (r0,r1) for a in range(60)],[(i,(i+1)%60,60+(i+1)%60,60+i) for i in range(60)],mat('#0a3a4a',.4,emit=e,col2='#3fd8ff'))
        for i in range(12): a=i*math.pi/6+.26; box(cx+math.cos(a)*.437,cy+math.sin(a)*.437,.03,.03,.012,.009,mat('#0a3a4a',.4,emit=1.1,col2='#8ff0ff'),a+math.pi/2+(i%2)*.7,bevel=0)
        for i in range(11):
            a=i*2*math.pi/11+.2+v*.3; x,y=cx+math.cos(a)*.6,cy+math.sin(a)*.58
            if not clear(x,y,-.05) or (y>.45 and abs(x)<.26): continue
            h=random.uniform(.2,.3) if y>.1 else random.uniform(.1,.15); box(x,y,.0,.1,.065,h,ST,a+math.pi/2,.014,random.uniform(-.08,.08),random.uniform(-.08,.08))
        if v==1:
            for sx in (-1,1): box(sx*.17,.66,0,.1,.09,.36,ST,0,.012)
            box(0,.66,.35,.5,.11,.08,ST,0,.014); crystal(0,.62,.02,.06,.27,gl,(0,.05))
        else:
            for r,h,x,y,m in [(.085,.46,0,.66,gl),(.058,.3,.13,.6,gl2),(.055,.27,-.13,.61,gl2),(.05,.24,.03,.53,gl)]: crystal(x,y,.02,r,h,m,(random.uniform(-.1,.12),x*1.6))
        point((0,.5,.3),1.2,'#a06bff',.08)
        for x,y in [(-.5,-.3),(.5,-.32),(0,-.64),(-.64,.3),(.64,.28)]:
            for k in range(3): crystal(x+random.uniform(-.06,.06),y+random.uniform(-.05,.05),.02,random.uniform(.022,.032),random.uniform(.1,.17),random.choice([gl,gl2]),(random.uniform(-.35,.35),random.uniform(-.35,.35)))
        fill(40,.075,lambda x,y:grass(x,y,.03,random.choice(['#b093f0','#9a78e0','#cfa6ff'])),m=-.05)
    if t=='guarida':
        suelo('#75636a','#574850','#2c2126',9,bump=1.0); cy=.06; PR=[(.70,.0),(.56,.07),(.43,.17),(.31,.31),(.215,.44),(.165,.475),(.12,.40),(.0,.385)]
        def alt(r):
            for (r0,z0),(r1,z1) in zip(PR,PR[1:]):
                if r1<=r<=r0: k=(r0-r)/(r0-r1); return z0+(z1-z0)*k
            return 0
        n=17; V=[];F=[]
        for i,(q,z) in enumerate(PR[:-1]):
            for k in range(n): a=2*math.pi*(k+(i%2)*.5)/n; j=1+random.uniform(-.07,.07)*(1 if i<4 else .35); V.append((math.cos(a)*q*j,math.sin(a)*q*j*.97+cy,.02+z*(1+random.uniform(-.1,.1)*(i in(1,2,3)))))
        for i in range(len(PR)-2):
            for k in range(n):
                k2=(k+1)%n; A,B,C,D=i*n+k,i*n+k2,(i+1)*n+k,(i+1)*n+k2
                F+= [(A,B,C),(B,D,C)] if i%2==0 else [(A,B,D),(A,D,C)]
        obj(V,F,None,mats=[mat('#6d5a62',.95,noise_amt=.3,scale=9,bump=.5),mat('#5a4951',.95,noise_amt=.3,scale=9,bump=.5),mat('#80696f',.95,noise_amt=.3,scale=9,bump=.5)],fm=[random.randrange(3) for _ in F])
        L=mat('#1a0400',.6,emit=.95,col2='#ff4c00'); L2=mat('#1a0400',.6,emit=1.0,col2='#ffa800'); cone(0,cy,.415,.15,.15,.012,L,24); cone(.0,cy-.01,.43,.095,.09,.008,L2,20); point((0,cy-.1,.7),2.5,'#ff6a20',.1)
        for a,fin,w in ((-1.75,.80,1.25),(-.75,.66,1.0),(-2.75,.6,.9)):
            Q=[]
            for i in range(9): q=.15+(fin-.15)*i/8; b=a+.12*math.sin(i*1.25+a*3); Q.append((math.cos(b)*q,math.sin(b)*q*.97+cy,.02+alt(q)+.022))
            sweep(Q,[w*x for x in (.03,.034,.034,.038,.044,.05,.056,.062,.02)],L,10,flat=.42,sub=4); sweep([(x,y,z+.012) for x,y,z in Q[:-1]],[w*x for x in (.012,.015,.015,.018,.021,.024,.026,.008)],L2,8,flat=.42,sub=4)
        for i in range(17): a=random.random()*6.3; q=random.uniform(.68,.78); x,y=math.cos(a)*q,math.sin(a)*q; (abs(a-4.5)>.35) and rock(x,y,.02,random.uniform(.03,.07),random.choice(['#8b757c','#6e5a62']))
        H=mat('#f4ead2',.7)
        for x,y,q in [(-.5,-.44,.3),(.5,-.42,-.5)]: sweep([(x-.07*math.cos(q),y-.07*math.sin(q),.05),(x,y,.06),(x+.07*math.cos(q),y+.07*math.sin(q),.05)],[.013,.009,.013],H,6); [ball(x+k*.075*math.cos(q),y+k*.075*math.sin(q)+m_*.011,.052,.014,H,1) for k in (-1,1) for m_ in (-1,1)]
def tile(t,v,px=220,sp=None,name=None):
    reset(); world('#bcd3f0',.92 if t!='guarida' else .75); sun(36,-26,3.5,'#fff0d2'); terrain(t,v); catcher(3,0); ortho(2.5,0,.13); render(name or f't_{t}{v}',int(px*2),int(px*2.5),sp)
if __name__=='__main__':
    for a in sys.argv[1:]: t,v=a.split(':')[:2]; tile(t,int(v),*( (150,20,'_q_'+t+v) if a.endswith(':q') else ()))
