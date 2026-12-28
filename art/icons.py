from pieces import *
from tiles import oveja
IE=math.radians(36)
def ic(name,fn,w=1,cz=.4,px=150,el=IE,shadow=False,cx=0):
    reset(); random.seed(7); world('#c4d6f0',.95); sun(38,-30,3.6); area((1.5,-2,2),(0,0,.3),2,30,'#ffe8c8')
    if shadow: catcher()
    fn(); ortho(w,0,cz,cx,el); render('i_'+name,px,px)
def log(p,q,r):
    a,b=Vector(p),Vector(q); sweep([a,(a+b)/2,b],[r]*3,mat('#8a5128',.85,noise_amt=.45,scale=12,bump=.6),12,sub=2); d=(b-a).normalized()
    for e,s in ((a,-1),(b,1)):
        for rr,c in ((r*.9,'#e6b878'),(r*.6,'#c98f4e'),(r*.3,'#e6b878')): o=cone(0,0,0,rr,rr,.012+(r-rr)*.05,mat(c,.8),14); o.location=e; o.rotation_euler=(d*s).to_track_quat('Z','Y').to_euler()
def madera():
    for x,z in ((-.17,.15),(.17,.15),(0,.43)): log((x-.12,-.42,z),(x+.12,.42,z),.16)
def piedra():
    m=mat('#a9b2c2',.8,noise_amt=.18,scale=6,bump=.5); box(-.21,.02,0,.4,.42,.3,m,.1,.04); box(.23,-.04,0,.38,.4,.27,m,-.15,.04); box(0,.02,.3,.42,.4,.29,m,.35,.04)
def trigo():
    e=mat('#ffc52e',.55); e2=mat('#f0a81c',.6); s=mat('#d99a2a',.7)
    for i in range(19):
        a=i*2.4; r=.028*i**.5; x,y=math.cos(a)*r,math.sin(a)*r; d=Vector((x*4.2,y*3,0)); top=Vector((x,y,.42))+d*.62+Vector((0,0,.22)); sweep([(x*1.8,y*1.8,0),(x,y,.27),top],[.011]*3,s,5,sub=3); u=(top-Vector((x,y,.27))).normalized()
        for k in range(5):
            for sd in (-1,1):
                q=top+u*(k*.045-.05)+Vector((sd*.024*(1-k*.12),0,0)); ball(q.x,q.y,q.z,.03,e if (k+i)%2 else e2,1,sc=(.75,.75,1.25),smooth=True)
    cone(0,0,.24,.085,.085,.055,mat('#b5322c',.7),14,bevel=.01)
def ovejai():
    # la misma oveja de los prados, mirando de medio lado
    oveja(0,0,0,3.05,-.55,False,3,3)
def canoni(): canon(-.02,.02,0,1.62,-.35,.5,0,True)
def mana():
    g=mat('#a45bff',.12,emit=.55,col2='#7a2cff',coat=.6); b=mat('#6f7dff',.12,emit=.45,col2='#3d4dff',coat=.6); crystal(0,0,0,.17,.85,g); crystal(-.2,-.05,0,.11,.52,b,(0,-.35)); crystal(.2,-.03,0,.12,.58,g,(0,.32)); crystal(.05,-.2,0,.08,.34,b,(.3,.1)); rock(0,.0,-.02,.24,'#5d5a78',(1.2,1,.35))
def sword(x,y,z,s,ang,M=None):
    par=bpy.data.objects.new('w',None); bpy.context.collection.objects.link(par); b=set(bpy.data.objects); M=M or mat('#dfe5ee',.22,1); obj([(-.035,0,0),(0,-.012,0),(.035,0,0),(0,.012,0),(-.032,0,.56),(0,-.012,.56),(.032,0,.56),(0,.012,.56),(0,0,.68)],[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,8),(5,6,8),(6,7,8),(7,4,8)],M); box(0,0,-.03,.24,.045,.035,GOLD(),bevel=.012); cone(0,0,-.17,.02,.02,.15,mat('#7a2b1d',.7),8); ball(0,0,-.19,.034,GOLD(),2,smooth=True)
    for o in set(bpy.data.objects)-b:
        if o.parent is None:o.parent=par
    par.location=(x,y,z); par.scale=(s,)*3; par.rotation_euler=(0,ang,0); return par
def swords(): sword(.33,.02,.13,1.12,-.72); sword(-.33,-.04,.13,1.12,.72)
def crown(s=1,z=0):
    g=GOLD(); n=40; V=[];F=[]
    for i in range(n):
        a=2*math.pi*i/n; h=.2+.24*abs(math.cos(a*2.5))**1.4
        V+=[(math.cos(a)*.33,math.sin(a)*.33,0),(math.cos(a)*(.33+.13*h),math.sin(a)*(.33+.13*h),h)]
    F=[(2*i,2*((i+1)%n),2*((i+1)%n)+1,2*i+1) for i in range(n)]; o=obj(V,F,g,smooth=True,loc=(0,0,z),sc=(s,)*3); o.modifiers.new('s','SOLIDIFY').thickness=.03
    q=[(math.cos(2*math.pi*i/n)*.345*s,math.sin(2*math.pi*i/n)*.345*s,z+.05*s) for i in range(n+1)]; sweep(q,[.032*s]*(n+1),g,8,sub=1)
    for i in range(5):
        a=2*math.pi*i/5; ball(math.cos(a)*.392*s,math.sin(a)*.392*s,z+.475*s,.042*s,mat('#fff3e0',.2,coat=1),2,smooth=True)
        a+=math.pi/5; c=['#e0243a','#2f6bf0'][i%2]
        ball(math.cos(a)*.365*s,math.sin(a)*.365*s,z+.09*s,.05*s,mat(c,.1,coat=1,emit=0),2,smooth=True)
    a=-math.pi/2; ball(0,-.37*s,z+.12*s,.055*s,mat('#e0243a',.1,coat=1),2,smooth=True)
def star():
    V=[];n=5
    for i in range(10): a=math.pi/2+i*math.pi/5; r=.46 if i%2==0 else .21; V.append((math.cos(a)*r,0,math.sin(a)*r+.46))
    V+=[(0,-.14,.46),(0,.14,.46)]; obj(V,[(i,(i+1)%10,10) for i in range(10)]+[((i+1)%10,i,11) for i in range(10)],mat('#ffc53a',.25,.85),bevel=.012)
def cardicon():
    o=box(0,0,0,.6,.05,.84,mat('#4b2a7d',.5),0,.03); o.rotation_euler=(-.25,0,-.16); q=box(0,-.035,.06,.48,.03,.72,GOLD(),0,.02); q.rotation_euler=(-.25,0,-.16); q=box(0,-.05,.09,.42,.03,.66,mat('#6a3bb0',.5),0,.02); q.rotation_euler=(-.25,0,-.16); q=ball(.0,.045-.01,.44,.13,mat('#ffd45a',.2,emit=.4,col2='#ffb020'),1,sc=(1,.5,1.3))
def scales():
    g=GOLD(); cone(0,0,0,.2,.17,.06,g,24,bevel=.01); cone(0,0,.06,.03,.025,.72,g,12); ball(0,0,.82,.05,g,2,smooth=True); o=box(0,0,.7,.8,.04,.04,g,0,.01,0,-.12)
    for sd,z in ((-1,.655),(1,.75)):
        x=sd*.38; 
        for a in (0,2.1,4.2): sweep([(x,0,z),(x+math.cos(a)*.15,math.sin(a)*.15,z-.34)],[.006,.006],g,5,sub=1)
        cone(x,0,z-.4,.07,.18,.06,g,20,smooth=True)
    for i in range(5): cone(-.38+random.uniform(-.06,.06),random.uniform(-.06,.06),.32+i*.018,.06,.06,.018,GOLD(),14)
    crystal(.38,0,.4,.05,.2,mat('#a45bff',.1,emit=.6,col2='#7a2cff')); crystal(.44,-.03,.4,.035,.13,mat('#a45bff',.1,emit=.6,col2='#7a2cff'),(0,.3))
def scroll():
    p=mat('#f4e2b8',.85,noise_amt=.12,scale=5); o=box(0,0,.12,.56,.02,.66,p,0,.004); 
    for z in (.1,.8):
        o=cone(0,0,0,.065,.065,.62,p,16); o.location=(-.31,0,z); o.rotation_euler=(0,math.pi/2,0); o=cone(0,0,0,.028,.028,.8,WOOD(),10); o.location=(-.4,0,z); o.rotation_euler=(0,math.pi/2,0)
    for i in range(4): box(0,-.014,.62-i*.11,.4-.08*(i==3),.006,.022,mat('#7a5530',.9),bevel=0)
    ball(.17,-.03,.2,.075,mat('#c4232f',.35,coat=.6),2,sc=(1,.45,1),smooth=True)
def caminoi():
    # camino con bordillo, como los del mapa
    st=[mat('#e01f2d',.6,noise_amt=.1,scale=18),mat('#e01f2d',.6,noise_amt=.22,scale=30)]; cone(0,0,-.03,.43,.42,.05,mat('#7fbf45',.9,noise_amt=.25,scale=10),40,bevel=.015); cone(0,0,-.11,.41,.43,.08,mat('#7a5636',.9),40)
    P=[(math.sin((i/14)*4.6-.3)*.11,-.37+.74*i/14) for i in range(15)]; sweep([(x,y,.02) for x,y in P],[.135]*15,mat('#fff6de',.8),16,flat=.18,sub=2); sweep([(x,y,.004) for x,y in P],[.158]*15,mat('#3a2012',.9),16,flat=.18,sub=2)
    for i in range(14):
        (x0,y0),(x1,y1)=P[i],P[i+1]; a=math.atan2(y1-y0,x1-x0); 
        for k in (-1,1): x=(x0+x1)/2-math.sin(a)*k*.043; y=(y0+y1)/2+math.cos(a)*k*.043; box(x,y,.03,.047,.076,.03,st[(i+(k>0))%2],a,.009)
    pine(-.27,.13,.02,1.25); pine(.29,.12,.02,1.05); oak(-.27,-.13,.02,1.1); pine(.27,-.16,.02,.8)
def dieface(n):
    reset(); world('#e6eefc',1); sun(28,-26,3); random.seed(1); m=mat('#fbf0d6',.35,coat=.4); s=.42; o=box(0,0,-s,2*s,2*s,2*s,m,0,.13); o.modifiers[0].segments=5
    for p in o.data.polygons: p.use_smooth=True
    d=mat('#8c1522' if n in (1,) else '#2a1a16',.4); P={1:[(0,0)],2:[(-1,1),(1,-1)],3:[(-1,1),(0,0),(1,-1)],4:[(-1,1),(1,1),(-1,-1),(1,-1)],5:[(-1,1),(1,1),(0,0),(-1,-1),(1,-1)],6:[(-1,1),(1,1),(-1,0),(1,0),(-1,-1),(1,-1)]}
    for x,y in P[n]: ball(x*.21,y*.21,s-.0,.088 if n>1 else .13,d,3,sc=(1,1,.18),smooth=True)
    q=((n%6)+1); 
    for x,y in P[q][:6]: ball(x*.21,-s,y*.21,.085,d,2,sc=(1,.18,1),smooth=True)
    ortho(1.25,0,0,0,math.radians(62)); render(f'dado{n}',170,170)
def nine(name,fn,w,h,pxu=100):
    reset(); world('#dfe8f8',.9); sun(38,-34,3.2); fn(w,h); ortho(max(w,h),0,0,0,math.radians(89.9)); render('u_'+name,int(w*pxu),int(h*pxu),48)
def frame(w,h):
    g=mat('#e2a63c',.3,1,noise_amt=.18,scale=7); t=.1; a,b=w/2-.09,h/2-.09
    def bar(o,wd,z,m,sm): 
        aa,bb=a-o,b-o; c=.16; P=[(-aa+c,-bb),(aa-c,-bb),(aa,-bb+c),(aa,bb-c),(aa-c,bb),(-aa+c,bb),(-aa,bb-c),(-aa,-bb+c)]; n=len(P)
        for i in range(n): p,q=P[i],P[(i+1)%n]; sweep([(p[0],p[1],z),(q[0],q[1],z)],[wd,wd],m,sm,sub=1); ball(p[0],p[1],z,wd*1.0,m,2,smooth=True)
    bar(0,.062,.02,g,14); bar(.12,.022,.0,g,8); bar(.058,.05,-.03,mat('#3a2016',.6),8)
    for sx in (-1,1):
        for sy in (-1,1): x,y=sx*(a-.07),sy*(b-.07); cone(x,y,-.02,.13,.11,.08,g,18,bevel=.015); ball(x,y,.06,.066,mat('#c81f34',.08,coat=1),3,smooth=True)
def btn(face,edge,mt=0):
    def f(w,h):
        a,b=w/2-.05,h/2-.05; m=mat(face,.42,mt,noise_amt=.12,scale=5); e=mat(edge,.3,1,noise_amt=.15,scale=8); o=box(0,0,-.1,2*a,2*b,.16,e,0,.09); o.modifiers[0].segments=4; o=box(0,0,.0,2*a-.12,2*b-.12,.1,m,0,.075); o.modifiers[0].segments=5
    return f
if __name__=='__main__':
    A=set(sys.argv[1:]); al=not A
    def w(k): return al or k in A
    L=[('madera',madera,1.05,.32),('piedra',piedra,1.0,.3),('trigo',trigo,1.02,.44),('oveja',ovejai,1.0,.36),('canon',canoni,1.02,.27),('mana',mana,1.02,.4),('cuartel',swords,1.05,.42),('corona',crown,1.0,.24),('punto',star,1.0,.45),('carta',cardicon,1.0,.42),('trato',scales,1.02,.42),('rollo',scroll,1.0,.45)]
    for n,f,ww,cz in L:
        if w(n): ic(n,f,ww,cz)
    if w('tropa'): ic('tropa',lambda:soldier(0,s=1),.54,.23)
    for c in range(8):
        if 'soldados' in A or f'sold{c}' in A: ic(f'sold{c}',lambda c=c:soldier(c),.5,.225,190)
    if w('aldea'): ic('aldea',lambda:village(0,s=1.1),.76,.2)
    if w('fort'): ic('fortaleza',lambda:castle(1),1.02,.42)
    if w('camino'): ic('camino',lambda:caminoi(),.86,.06)
    if w('dragon'): ic('dragon',lambda:dragon(),2.1,.62)
    for k in ('muralla','mercado','torre','templo'):
        if w(k): ic(k,lambda k=k:edif(k),.52 if k!='mercado' else .46,.2 if k!='muralla' else .1)
    if w('campamento'): ic('campamento',lambda:edif('cuartel'),.46,.13)
    if w('dados'):
        for i in range(1,7): dieface(i)
    if w('ui'):
        nine('marco',frame,2.4,2.4); nine('oro',btn('#f6b52e','#a8641a'),2.4,.96); nine('piedra',btn('#2f5a63','#c39a4a'),2.4,.96); nine('rojo',btn('#c4252f','#e0a640'),2.4,.96); nine('perga',btn('#f6e6c2','#b98436'),2.4,.96)
    if w('gema'): ic('coronaxl',crown,1.0,.24,420)
