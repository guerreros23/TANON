# Los barcos: el de cada jugador (vela y escudos de su color), el de los piratas, el cofre del tesoro del dragon y las dos escenas nuevas, la carta de Traicion y el evento de los piratas.
# Uso: python barco.py h c:0 ... c:7 i cofre traicion piratas ; luego, python laminas.py barco
from scenes import *
from tropa import CLAVE
EB=math.radians(40) # se ven mas de lado que las casas, que si no la vela se queda en nada
def malla(f,n,m): return [f(i/n,k/m) for i in range(n+1) for k in range(m+1)],[(i*(m+1)+k,i*(m+1)+k+1,(i+1)*(m+1)+k+1,(i+1)*(m+1)+k) for i in range(n) for k in range(m)]
def nave(tela='#e01f2d',otra='#fff3da',casco='#a5622c',tropa=None,pirata=False):
    # la proa mira hacia +x
    W=mat(casco,.65,noise_amt=.22,scale=16,bump=.35); D=mat('#4a2817' if not pirata else '#1d1416',.75,noise_amt=.2,scale=16); C=mat(tela,.65); O=mat(otra,.85,noise_amt=.05,scale=8); G=GOLD()
    L=1.12; an=lambda u:(.215*max(0,math.sin(math.pi*min(1,.16+u*.86)))**.62)*(1 if u<.62 else 1-((u-.62)/.38)**2.2*.985); quilla=lambda u:.27*max(0,(u-.70)/.30)**2.1+.07*max(0,(.2-u)/.2)**2; alto=lambda u:.17+.20*max(0,(u-.55)/.45)**2+.13*max(0,(.28-u)/.28)**1.5; x=lambda u:(u-.5)*L
    def cas(u,v): a=(v-.5)*math.pi; r=an(u); s=math.sin(a); q=quilla(u); return (x(u),r*(abs(s)**.75)*(1 if s>0 else -1),q+(alto(u)+.03*abs(u-.5)-q)*(1-math.cos(a))**.9)
    V,F=malla(cas,26,14); o=obj(V,F,W,smooth=True); q=o.modifiers.new('s','SOLIDIFY'); q.thickness=.022; q.offset=0
    for z0,z1,m,g in ((.98,1.0,D,.017),(.70,.72,D,.009)): # borda y cinta
        for s in (-1,1): sweep([(lambda p:(p[0],p[1]*1.03,p[2]*(1 if z0>.9 else .74)))(cas(i/22,.5+.5*s*(1 if z0>.9 else .80))) for i in range(23)],[g]*23,m,6,sub=1)
    V,F=malla(lambda u,v:(x(.06+u*.84),(v-.5)*1.86*an(.06+u*.84),.115+.02*u),16,4); obj(V,F,mat('#d49a5c' if not pirata else '#6a4a38',.8,noise_amt=.25,scale=22))
    box(x(.10),0,.13,.2,.31,.15,W,0,.012); box(x(.10),0,.28,.23,.34,.022,D,0,.006); [box(x(.10)+a*.1,b*.155,.3,.016,.016,.07,D,0,.002) for a in (-1,1) for b in (-1,1)]; [box(x(.10)+(0 if k else -.1),0 if not k else k*.155,.365,.215 if k else .016,.016 if k else .31,.016,D,0,.002) for k in (-1,0,1)]; ball(x(.0)-.0,0,.42,.036,mat('#ffcf5a',.3,emit=1.6,col2='#ffb52e'),2,smooth=True); cone(x(.0),0,.36,.012,.012,.05,D,6)
    sweep([(x(.90),0,.20),(x(.975),0,.29),(x(1.0)+.01,0,.40),(x(1.0)+.005,0,.50),(x(1.0)-.05,0,.545)],[.026,.034,.032,.026,.02],D if not pirata else W,10); ball(x(1.0)-.075,0,.545,.036,G if not pirata else mat('#efe6d2',.5),2,smooth=True) # mascaron
    if not pirata:
        for i in range(4):
            for s in (-1,1):
                u=.30+i*.13; a=s*math.pi/2; o=cone(0,0,0,.062,.05,.02,C if i%2==0 else O,20,bevel=.004); o.location=(x(u),s*(an(u)*1.0+.008),.165); o.rotation_euler=(-a,0,0); o=ball(x(u),s*(an(u)+.03),.165,.017,G,2,smooth=True)
    else:
        for i in range(3):
            for s in (-1,1): u=.34+i*.15; o=cone(0,0,0,.026,.03,.09,mat('#2a2d36',.4,.6),14); o.location=(x(u),s*(an(u)-.02),.15); o.rotation_euler=(-s*math.pi/2,0,0)
    mx=.03; cone(mx,0,.1,.024,.015,1.02,D,10); cone(mx,0,.90,.05,.062,.05,D,14,bevel=.004); ball(mx,0,1.125,.022,G,2,smooth=True)
    giro=-.62; R=Matrix.Rotation(giro,4,'Z') # la vela va algo cruzada: asi se ve de cara
    def tela_(a0,a1,z0,z1,ab,m0,m1,n=9): # vela hinchada, a rayas
        w=lambda b:a0+(a1-a0)*b; V,F=malla(lambda b,k:tuple(Vector((mx,0,0))+R@Vector((.03+ab*math.sin(math.pi*(b*.86+.07))*(.45+.55*math.sin(math.pi*k)),(k-.5)*w(b),z0+(z1-z0)*b-.03*math.sin(math.pi*k)*(1-b)))),12,14); o=obj(V,F,None,smooth=True,mats=[m0,m1],fm=[1 if k in (2,3,6,7,10,11) else 0 for i in range(12) for k in range(14)]); q=o.modifiers.new('s','SOLIDIFY'); q.thickness=.012
        for z,ww in ((z1,w(1)),(z0,w(0))): p=R@Vector((0,-ww/2-.03,0)); q=R@Vector((0,ww/2+.03,0)); sweep([(mx+p.x,p.y,z),(mx+q.x,q.y,z)],[.013,.013],D,8,sub=1)
    if pirata: tela_(.78,.66,.34,.86,.20,mat('#23202b',.85,noise_amt=.12,scale=10),mat('#23202b',.85,noise_amt=.12,scale=10))
    else: tela_(.78,.66,.34,.86,.20,C,O)
    if pirata: # la calavera
        q=Matrix.Translation((mx,0,0))@R; B=mat('#f4ecda',.6); c=Vector((.226,0,.65))
        def pon(o): o.matrix_world=q@Matrix.Translation(c)@o.matrix_basis; return o
        pon(ball(0,0,.035,.105,B,3,sc=(.22,1,.92),smooth=True)); pon(box(.0,0,-.10,.03,.10,.06,B,0,.01)); [pon(ball(.024,s*.04,.035,.03,mat('#16131c',1),2,sc=(.5,1,1.1),smooth=True)) for s in (-1,1)]; [pon(box(.0,0,-.125+.0,.018,.30,.026,B,0,.006,s*.55)) for s in (-1,1)]
    p=flag(mx,0,1.08,.12,mat('#23202b',.8) if pirata else C,1.5); p.rotation_euler=(0,0,giro+1.2)
    if tropa is not None: [soldado_en(tropa,x(u),y) for u,y in ((.34,-.045),(.63,-.04),(.76,.03))]
def soldado_en(c,x,y): # soldado de cubierta, vestido de la tela del barco
    k=set(bpy.data.objects); i=RF.index(c) if c in RF else 0; ant=RF[i]; RF[i]=c; soldier(i,x,y,.11,1.15); RF[i]=ant
def monta(ang,fn): p,b=grupo(); fn(); cierra(p,b,rot=ang)
def luz(): reset(); random.seed(5); world('#bcd3f0',.95); sun(34,-26,3.5,'#fff0d2')
AN=(-14,-58,42) # de lado, viniendo hacia quien mira y alejandose
def hoja(mu=16): # 0-2 vacio, 3-5 con tropas, 6-8 pirata
    j=[(a,dict(tela=CLAVE)) for a in AN]+[(a,dict(tela=CLAVE,tropa=CLAVE)) for a in AN]+[(a,dict(pirata=True,casco='#5a3a2c')) for a in AN]; N=[int(k) for k in os.environ.get('N','').split()] or range(9)
    for i in N: a,o=j[i]; luz(); monta(math.radians(a),lambda:nave(**o)); ortho(1.6,0,.52,0,EB); bpy.context.scene.cycles.use_denoising=False; render(f'_o_bq_{i:02d}',480,480,mu)
def cofre(): # el tesoro del dragon, abierto y a rebosar
    W=mat('#8a4d24',.7,noise_amt=.3,scale=14,bump=.4); G=GOLD(); D=mat('#4a2817',.8); box(0,0,0,.74,.46,.34,W,0,.02); [box(a*.27,0,-.004,.07,.485,.355,G,0,.012) for a in (-1,1)]; box(0,0,.31,.77,.49,.04,G,0,.012); box(0,-.24,.17,.13,.04,.17,G,0,.015); ball(0,-.268,.27,.025,D,2)
    n=10; V=[];F=[]
    for i in range(2):
        for k in range(n+1): a=math.pi*k/n; V.append(((i-.5)*.74,math.cos(a)*.23,math.sin(a)*.2))
    F=[(k,k+1,n+2+k,n+1+k) for k in range(n)]+[tuple(range(n+1)),tuple(reversed(range(n+1,2*n+2)))]; p,b=grupo(); obj(V,F,W,bevel=.01)
    for a in (-1,1): sweep([(a*.27,math.cos(math.pi*k/n)*.24,math.sin(math.pi*k/n)*.21) for k in range(n+1)],[.03]*(n+1),G,8,sub=1,flat=.6)
    cierra(p,b,0,.29,.36,tilt=-.95)
    random.seed(3)
    for i in range(46): r=math.sqrt(random.random()); a=random.random()*6.28; o=cone(0,0,0,.062,.062,.02,G,18,bevel=.003); o.location=(math.cos(a)*r*.32,math.sin(a)*r*.18-.01,.33+.15*(1-r)+random.random()*.03); o.rotation_euler=(random.uniform(-.7,.7),random.uniform(-.6,.6),0)
    for x,y,z,c in ((-.16,-.08,.50,'#e0243a'),(.12,-.12,.47,'#2f6bf0'),(.22,.03,.49,'#1fae5a')): ball(x,y,z,.062,mat(c,.08,coat=1),2)
    crystal(-.02,.05,.42,.05,.2,mat('#a45bff',.1,emit=.7,col2='#7a2cff'),(0,.25)); cone(.1,.09,.46,.075,.09,.08,G,20)
    for x,y in ((-.42,-.24),(.36,-.32),(.08,-.36),(-.2,-.33),(.47,-.18)): cone(x,y,0,.062,.062,.02,G,18,bevel=.003)
def mar_(top,bot,c='#1f6f96',c2='#123f63',**k): # el escenario de siempre, pero con agua
    stage(top,bot,c,c2,**k); random.seed(8); f=mat('#e6f6ff',.6)
    for _ in range(90): x,y=random.uniform(-3.5,3.5),random.uniform(-1.6,6); w=random.uniform(.05,.22)*(1+y*.1); sweep([(x-w,y,.02),(x,y+.02,.045),(x+w,y,.02)],[.002,.012,.002],f,5,flat=.5)
def espuma(x,y,l,r=0):
    for i in range(16): a=random.uniform(-.5,.5)*l; s=random.choice((-1,1)); ball(x+a*math.cos(r)-s*.2*math.sin(r)*(.6+random.random()*.5),y+a*math.sin(r)+s*.2*math.cos(r)*(.6+random.random()*.5),.03,random.uniform(.03,.07),mat('#f2fbff',.8),2,.2,(1,1,.5),smooth=True)
def en(x,y,z,s,r,fn): p,b=grupo(); fn(); cierra(p,b,x,y,z,s,rot=r); return p
def traicion(): # de noche, un soldado cambia de bando: deja caer su estandarte y le dan la mano y una bolsa
    stage('#26327a','#c98ac0','#5f8a5c','#44694a','#4a4c8c','#ffe6d0',4.2,rx=42,ry=-28,sk=1); castle(0,-1.5,3.2,0,1.8); castle(1,1.6,3.4,0,1.7); random.seed(2)
    en(-.36,.05,0,2.35,.95,lambda:soldier(0)); en(.40,.02,0,2.35,-.95,lambda:soldier(1)); M=mat('#7a4a28',.9,noise_amt=.2,scale=9)
    ball(.02,-.16,.50,.10,M,3,.1,(1,1,.95),smooth=True); cone(.02,-.16,.575,.045,.07,.06,M,12,smooth=True); [cone(.02+a,-.27+b,.0,.05,.05,.016,GOLD(),16) for a,b in ((-.14,-.05),(.02,-.12),(.16,-.02),(.06,.02))]; [ball(.02+a,-.2,.62+b,.022,GOLD(),2,smooth=True) for a,b in ((-.03,0),(.04,.02))]
    V,F=malla(lambda u,v:(-.56+.42*u+.05*v,-.60-.28*v-.03*u,.045+.02*math.sin(u*9+v*4)),14,6); obj(V,F,mat('#e01f2d',.8),smooth=True); sweep([(-1.2,-.46,.04),(-.5,-.61,.05)],[.014,.012],WOOD(),6,sub=1)
    flag(.98,.35,0,1.35,mat('#1f5cf0',.7),2.8); disc(.1,8,2.75,.5,'#fff1c4',2.6); point((0,-1.3,1.0),26,'#ffd9a8',.3); point((-1.2,-.7,.7),6,'#ff8a4a',.1); shot('c_traicion',p=(0,-2.9,.85),to=(0,.1,.48))
def piratas():
    mar_('#33479a','#ffb98a','#2f93bb','#1c6690',ss=4.6,rx=44,ry=-34,sc='#ffe9cf',hill='#6a5f9a',sk=1.05); en(-.62,.3,-.03,1.75,-.25,lambda:nave(pirata=True,casco='#5a3a2c')); en(1.25,1.9,-.02,1.35,math.pi+.35,lambda:nave(tela='#1f5cf0')); en(2.9,3.4,0,1.3,.2,lambda:nave(pirata=True,casco='#5a3a2c')); random.seed(6); espuma(-.62,.3,1.9,-.25); espuma(1.25,1.9,1.4,.35)
    for i in range(9): a=i*.12; ball(.52+a*.9,.05+a*.55,.36+.05*math.sin(i),.05+.035*i*.6,mat('#e8ddd2',1),3,.2,seed=i,smooth=True)
    [sweep([(.40,-.02,.33),(.62,.06,.36),(.80+k*.03,.14,.38+k*.05)],[.05,.045,.004],mat('#2a0800',.6,emit=1.4,col2=c),8) for k,c in ((0,'#ffb300'),(1,'#ff7a00'),(-1,'#ff5a00'))]; ball(1.0,1.0,.62,.05,mat('#2c3038',.3,.7),3,smooth=True); point((.5,-.3,.6),14,'#ff9a40',.1); disc(-2.2,8.2,2.3,.62,'#ffd9a0',2.6); shot('e_piratas',560,300,p=(0,-3.9,1.45),to=(.22,.6,.82),lens=38)
if __name__=='__main__':
    for a in sys.argv[1:]:
        k,_,c=a.partition(':')
        if k=='h': hoja()
        if k=='c': c=int(c); luz(); monta(math.radians(AN[0]),lambda:nave(tela=RF[c],otra='#fff3da' if c!=2 else '#c9b88f')); ortho(1.6,0,.52,0,EB); render(f'_o_barco{c}',300,300,32)
        if k=='i': ic('barco',lambda:monta(math.radians(-20),lambda:nave()),1.36,.55)
        if k=='cofre': luz(); cofre(); ortho(1.12,0,.30); render('_o_cofre',300,300,40); ic('cofre',cofre,1.1,.36)
        if k=='traicion': traicion()
        if k=='piratas': piratas()
