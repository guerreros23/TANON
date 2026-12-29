# Lo que se mueve en los eventos y las cartas: la oveja que salta, la langosta y el espia que anda de puntillas, con saco y sin el, y la carreta de la caravana.
# Mismo mundo, misma luz y mismo angulo que las piezas del mapa. Uso: python bichos.py oveja langosta espia carreta   y luego python laminas.py bichos espia carreta
from tropa import *
def bicho(partes,inc=0,z=0,x=0): # un grupo que cabecea entero
    p,b=grupo(); partes(); cierra(p,b,x,0,z); p.rotation_euler=(0,rad(-inc),0); return p
# ---------- oveja: la de los prados, con patas y cabeza que se mueven. Mira hacia +X ----------
def salta(P,rumbo):
    ex,bx=grupo(); L=mat('#fffaf0',.95,noise_amt=.05,scale=30); D=mat('#3b2d2a',.7); O=mat('#ffffff',.4); q=P.get('ap',1) # ap: cuanto se aplasta
    def cuerpo():
        for i,(a,l) in enumerate(((1,1),(1,-1),(-1,1),(-1,-1))): # patas: delante y detras, a cada lado
            g=P['pd'] if a>0 else P['pt']; k=P.get('largo',1); pieza(lambda:(cone(0,0,-.078*k,.012,.014,.082*k,D,7)),a*.055,l*.032,.082,0,-g+l*P.get('dif',0),0)
        ball(0,0,.115,.078,L,3,sc=(1.28/q**.5,.92/q**.5,.92*q),smooth=True)
        for i in range(34):
            t=math.acos(1-2*(i+.5)/34); f=i*2.39996; X,Y,Z=math.cos(t),math.sin(t)*math.cos(f),math.sin(t)*math.sin(f)
            if Z<-.75: continue
            ball(X*.092/q**.5,Y*.066/q**.5,.117+Z*.062*q,.0295+.0035*math.sin(i*7.3),L,2,smooth=True)
        hx,hz=P.get('cab',(.125,.165)); ball(hx,0,hz,.036,D,3,sc=(1.25,.85,.95),smooth=True); ball(hx-.018,0,hz+.03,.03,L,2,sc=(1,1.05,.8),smooth=True); o=P.get('orej',0)
        for l in (-1,1): ball(hx-.012,l*.042,hz+.006+o,.016,D,2,sc=(.7,1.5,.6),smooth=True); ball(hx+.022,l*.022,hz+.011,.0085,O,2,smooth=True); ball(hx+.0275,l*.0245,hz+.012,.0045,mat('#120c0a',.3),1,smooth=True)
        ball(-.115/q**.5,0,.13,.022,L,2,smooth=True)
    bicho(cuerpo,P.get('inc',0),P.get('z',0)); cierra(ex,bx,0,0,0); gira(ex,0,0,rumbo); return ex
OVEJA=[dict(pd=0,pt=0),dict(pd=26,pt=-26,largo=.72,ap=.84,z=-.022,cab=(.13,.135),dif=4),dict(pd=52,pt=-46,inc=24,ap=1.05,cab=(.128,.178),orej=-.012),dict(pd=62,pt=-60,inc=4,ap=1,largo=.86,cab=(.13,.17),orej=.014,dif=6),dict(pd=40,pt=-66,inc=-20,ap=1.03,cab=(.13,.16),orej=.022),dict(pd=20,pt=-20,largo=.66,ap=.78,z=-.028,cab=(.135,.125),orej=.01),dict(pd=0,pt=0,cab=(.122,.182),inc=3)]
# ---------- langosta ----------
def langosta(f,rumbo):
    ex,bx=grupo(); V=mat('#8f9a2c',.55,noise_amt=.25,scale=40); O=mat('#6a4a18',.6); A=mat('#cdbb74',.35,emit=.12,col2='#d8c888'); ball(-.01,0,.12,.036,V,3,sc=(3.1,.85,.9),smooth=True); ball(.10,0,.13,.038,V,3,smooth=True); [ball(.108,l*.02,.14,.012,mat('#7a1d10',.4),2,smooth=True) for l in (-1,1)]
    for l in (-1,1):
        o=cone(0,0,0,.009,.005,.12,O,6); o.location=(-.02,l*.03,.115); o.rotation_euler=(l*rad(-38),rad(-52),0); o=cone(0,0,0,.005,.004,.12,O,6); o.location=(-.105,l*.075,.175); o.rotation_euler=(0,rad(200),0); o=cone(0,0,0,.004,.002,.07,O,5); o.location=(.115,l*.01,.145); o.rotation_euler=(l*rad(-25),rad(40),0)
        g=rad((58,14,-30,14)[f]); n=8; W=[(.045-.02*k/n-.15*(k/n)*.35,0,0) for k in range(2)]
        for x0,la,an in ((.035,.17,.040),(-.02,.12,.055)): v=[(x0,0,0)]+[(x0-.05+an*math.cos(t)*1.0-.03,la*(.55+.45*math.sin(t)),0) for t in [math.pi*k/6 for k in range(7)]]; o=obj([(a,l*b*math.cos(g),.14+b*math.sin(g)) for a,b,c in v],[tuple(range(8))],A); o.modifiers.new('s','SOLIDIFY').thickness=.004
    cierra(ex,bx,0,0,0); gira(ex,0,0,rumbo); return ex
# ---------- espia: capa, capucha, botas y panuelo del color del jugador; de puntillas y encorvado ----------
def espia(P,rumbo):
    ex,bx=grupo(); fu,bf=grupo(); m=mat('#343a66',.85,noise_amt=.25,scale=12); m2=mat('#252a4c',.9); B=mat('#2a1b12',.7); C=mat(CLAVE,.6); G=mat('#e3b98f',.6)
    for a,k in ((-1,0),(1,1)): pieza(lambda:(cone(0,0,-.115,.022,.03,.13,m2,8),ball(0,-.018,-.106,.03,B,2,sc=(.85,1.4,.75),smooth=True)),a*.036,0,.125+P.get('up',(0,0))[k],-P['pi'][k])
    def tronco():
        n=18; V=[]; F=[]; o=P.get('vuelo',0) # la capa: pliegues abajo y un poco de vuelo hacia atras
        for j,(z,r) in enumerate(((-.012,.106),(.022,.098),(.075,.080),(.13,.058),(.165,.040))):
            for i in range(n): t=2*math.pi*i/n; q=r*(1+(.10*math.cos(t*6) if j<2 else .04*math.cos(t*6) if j==2 else 0)); V.append((math.cos(t)*q,math.sin(t)*q+o*(.165-z)*max(0,math.sin(t))*1.4,z+(.012*math.cos(t*3) if j==0 else 0)))
        for j in range(4):
            for i in range(n): F.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
        F.append(tuple(range(4*n,5*n))); q=obj(V,F,m,smooth=True); q.modifiers.new('s','SOLIDIFY').thickness=.008
        cone(0,0,.135,.066,.052,.04,C,14,smooth=True); o=cone(0,0,0,.012,.028,.09,C,6); o.location=(.03,.05,.15); o.rotation_euler=(rad(-150+P.get('vuelo',0)*60),rad(12),0) # el panuelo, con el nudo detras
        def cabeza(): ball(0,0,.045,.062,m,3,sc=(1,1.05,1.12),smooth=True); o=cone(0,0,0,.04,.0,.075,m,10,smooth=True); o.location=(0,.03,.075); o.rotation_euler=(rad(-62),0,0); ball(0,-.022,.04,.047,mat('#07070f',1),3,smooth=True); [ball(a*.018,-.066,.045,.0085,mat('#ffd23a',.5,emit=3,col2='#ffd23a'),2) for a in (-1,1)]
        c,g=P.get('cab',(0,0)); pieza(cabeza,0,-.01,.155,c,0,g)
        def brazo(a,b): a,b=Vector(a),Vector(b); d=b-a; o=cone(0,0,0,.026,.019,max(.02,d.length),m,8,smooth=True); o.location=a; o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); ball(b.x,b.y,b.z,.019,G,2,smooth=True)
        for a,k in ((-1,0),(1,1)): brazo((a*.052,0,.115),P['ma'][k])
        if P.get('saco'):
            S=mat('#a9793f',.95,noise_amt=.25,scale=20,bump=.5); q=P['saco']; ball(q[0],q[1],q[2],.088,S,3,.12,(1,.95,1.02),smooth=True); o=cone(0,0,0,.032,.05,.045,S,10,smooth=True); d=Vector(P['ma'][1])-Vector(q); d.normalize(); o.location=Vector(q)+d*.078; o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
    pieza(tronco,0,0,.125,P.get('inc',0),P.get('rol',0),P.get('tor',0)); cierra(fu,bf,0,P.get('av',0),P.get('z',0)); cierra(ex,bx,0,0,0); gira(ex,0,0,rumbo); return ex
def sigilo(f,saco=0): # paso largo y de puntillas, con las manos por delante; con el saco, mas deprisa y mas doblado
    t=2*math.pi*f; s=math.sin(t); c=math.cos(t); b=abs(c); sube=lambda x:max(0,x)*.022
    P=dict(pi=(40*s,-40*s),up=(sube(-c),sube(c)),z=.012+.020*b,inc=(19 if saco else 12)+3*b,rol=5*s,tor=6*s,cab=(-(14 if saco else 7),-6*s-10),vuelo=.10+.05*c)
    if saco: P.update(ma=((-.075,-.05+.03*s,.045),(.035,-.045,.135)),saco=(.050,.085,.135+.010*b))
    else: P.update(ma=((-.060,-.085-.012*s,.085+.02*s),(.060,-.085+.012*s,.085-.02*s)))
    return P
ANDA=[sigilo(i/8) for i in range(8)]; CARGA=[sigilo(i/8,1) for i in range(8)]
MIRA=[dict(pi=(10,-12),z=0,inc=14,cab=(-8,42),ma=((-.05,-.085,.10),(.05,-.09,.09)),vuelo=.05),dict(pi=(10,-12),z=0,inc=14,cab=(-8,-42),ma=((-.05,-.09,.09),(.05,-.085,.10)),vuelo=.05)]
COGE=[dict(pi=(26,-28),z=-.018,inc=46,cab=(-24,0),ma=((-.05,-.10,.03),(.05,-.10,.03)),vuelo=.02),dict(pi=(20,-22),z=-.006,inc=8,cab=(-14,0),ma=((-.04,-.075,.10),(.035,-.045,.135)),saco=(.050,.085,.15),vuelo=.02)]
# ---------- carreta de la caravana, con su mula. Va hacia +X ----------
def carreta(f,rumbo):
    ex,bx=grupo(); W=WOOD(); t=2*math.pi*f; T=mat('#f6ead0',.9,noise_amt=.08,scale=6); T2=mat('#c4232f',.85); m=mat('#8a6a4c',.85,noise_amt=.15,scale=9); O=mat('#3b2a20',.8); L=mat('#7a2b1d',.7)
    def caja():
        box(0,0,.30,1.3,.62,.13,W,0,.02); n=10; V=[]; k=9
        for i in range(k):
            for j in range(n+1): a=math.pi*j/n; q=1+.05*(i%2==0); V.append((-.62+i*.155,math.cos(a)*.36*q,.43+math.sin(a)*.58*q))
        obj(V,[(i*(n+1)+j,(i+1)*(n+1)+j,(i+1)*(n+1)+j+1,i*(n+1)+j+1) for i in range(k-1) for j in range(n)],None,smooth=True,mats=[T,T2],fm=[i%2 for i in range(k-1) for j in range(n)]).modifiers.new('s','SOLIDIFY').thickness=.02
        for i in range(4): ball(-.42+.2*i,-.34,.50,.085,mat('#a9793f',.95,noise_amt=.25,scale=12),2,.1,smooth=True)
    pieza(caja,0,0,.012*math.sin(2*t),0,1.2*math.sin(t),0)
    for x in (-.42,.42):
        for y in (-.36,.36):
            def rueda():
                for r0,mm,d in ((.05,GOLD(),.10),): o=cone(0,0,0,r0,r0,d,mm,16); o.location=(0,.05,0); o.rotation_euler=(math.pi/2,0,0)
                sweep([(math.cos(2*math.pi*i/16)*.215,0,math.sin(2*math.pi*i/16)*.215) for i in range(17)],[.034]*17,W,8,sub=2)
                for i in range(3): a=math.pi*i/3; o=box(0,0,-.21,.045,.035,.42,mat('#d8b070',.9),0,.006); o.rotation_euler=(0,a,0); o.location=(-math.sin(a)*.21,0,-math.cos(a)*.21)
            pieza(rueda,x,y,.245,0,math.degrees(t)/3,0) # con seis radios, un tercio de vuelta y vuelve a empezar
    for y in (-.13,.13): sweep([(.6,y,.33),(1.0,y,.36),(1.28,y,.36)],[.02]*3,W,8)
    def mula():
        for i,(a,l) in enumerate(((.20,1),(.20,-1),(-.20,-1),(-.20,1))): g=30*math.sin(t+(math.pi if i%2 else 0)); pieza(lambda:(cone(0,0,-.27,.03,.045,.27,m,8,smooth=True),cone(0,0,-.285,.036,.034,.04,O,8)),a,l*.075,.29,0,-g,0)
        ball(0,0,.38,.135,m,3,sc=(1.75,.92,.95),smooth=True); sweep([(.18,0,.42),(.30,0,.54),(.37,0,.62)],[.095,.075,.065],m,12); o=ball(.45,0,.62,.075,m,3,sc=(1.65,.85,.9),smooth=True); o.rotation_euler=(0,rad(24),0); ball(.545,0,.575,.048,mat('#e8d6bf',.8),2,sc=(1,.95,.85),smooth=True)
        for l in (-1,1): o=ball(.36,l*.055,.755,.03,m,2,sc=(.6,.8,3),smooth=True); o.rotation_euler=(l*rad(-14),rad(-10),0); ball(.47,l*.058,.655,.014,O,2,smooth=True)
        sweep([(-.23,0,.42),(-.31,0,.36),(-.33+.03*math.sin(t),0,.22)],[.022,.016,.026],O,8); box(.10,0,.33,.06,.27,.19,L,0,.02); sweep([(.12,0,.50),(.24,0,.62),(.33,0,.72)],[.02,.026,.02],O,6)
    pieza(mula,.98,0,.012+.018*abs(math.sin(t)),0,1.5*math.sin(2*t),0); cierra(ex,bx,-.22,0,0); q,b=grupo(); ex.parent=q; gira(q,0,0,rumbo); return q
def tareas(k,mu,pu):
    if k=='carreta': [foto(f'bc_{i:02d}',lambda ru,i=i:carreta(i/6,ru),-14,2.6,170 if pu>300 else 90,mu+8) for i in range(6)]
    if k=='oveja': [foto(f'bo_{i:02d}',lambda ru,i=i:salta(OVEJA[i],ru),-32,.62,pu,mu) for i in range(len(OVEJA))]
    if k=='langosta': [foto(f'bl_{i:02d}',lambda ru,i=i:langosta(i,ru),-24,.52,pu,mu) for i in range(4)]
    if k=='espia':
        for i,p in enumerate(ANDA+CARGA+MIRA+COGE): foto(f'be_{i:02d}',lambda ru,p=p:espia(p,ru),DELANTE,.8,pu,mu)
        for i,p in enumerate(ANDA+CARGA): foto(f'bd_{i:02d}',lambda ru,p=p:espia(p,ru),DETRAS,.8,pu,mu)
if __name__=='__main__':
    for a in sys.argv[1:]: a[0]!='-' and tareas(a,*((5,220) if '-r' in sys.argv else (16,400)))
