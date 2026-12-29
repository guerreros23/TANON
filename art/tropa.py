# Soldado y orco articulados para las peleas: el mismo muneco que la pieza del mapa, con piernas, escudo y arma que se mueven.
# Miran hacia -Y (a quien los ve). La tela va en un verde que no sale en nada mas: el juego la cambia al color de cada jugador.
from pieces import *
import scenes
rad=math.radians
CLAVE='#0fd23c' # la tela: laminas.py mide como queda con esta luz y se lo apunta al juego en src/laminas.js
def gira(p,rx=0,ry=0,rz=0): p.rotation_euler=(rad(rx),rad(ry),rad(rz)); return p
def pieza(fn,x=0,y=0,z=0,rx=0,ry=0,rz=0): p,b=grupo(); fn(); cierra(p,b,x,y,z); return gira(p,rx,ry,rz)
# ---------- soldado ----------
def lanza(M):
    cone(0,0,-.16,.007,.007,.42,WOOD(),6); cone(0,0,.26,.018,0,.07,M,4); ball(-.005,0,0,.02,M,1)
def soldado(P,rumbo):
    ex,bx=grupo(); fu,bf=grupo(); M=mat('#c3c9d3',.35,.9); C=mat(CLAVE,.6); L=mat('#5b3a24',.8)
    def tronco():
        cone(0,0,-.01,.07,.055,.13,C,12,smooth=True); cone(0,0,.03,.073,.07,.018,L,12); cone(0,0,.1,.062,.04,.035,M,12,smooth=True)
        def cabeza():
            ball(0,0,.04,.047,mat('#f0c39a',.6),2,smooth=True); cone(0,0,.05,.053,.045,.03,M,12); ball(0,0,.077,.047,M,2,sc=(1,1,.75),smooth=True); box(0,-.05,.015,.012,.01,.05,M,bevel=.002); ball(0,.0,.13,.02,C,1,sc=(.6,1.4,1.3))
            for a in (-1,1): ball(a*.018,-.045,.042,.0065,DARK(),1)
        n,g=P.get('cab',(0,0)); pieza(cabeza,0,0,.135,n,0,g)
        x,y,z,rx,rz=P['esc']
        def escudo():
            o=cone(0,0,0,.072,.072,.018,mat('#7b4a28',.7),20); o.location=(0,.017,0); o.rotation_euler=(math.pi/2,0,0); o=cone(0,0,0,.062,.058,.012,C,20); o.rotation_euler=(math.pi/2,0,0); o=ball(0,-.014,0,.017,GOLD(),2,smooth=True)
        pieza(escudo,x,y,z,rx,0,rz)
        def brazo(a,b): # manga: del hombro a la mano
            a,b=Vector(a),Vector(b); d=b-a; o=cone(0,0,0,.024,.017,max(.02,d.length),C,8,smooth=True); o.location=a; o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
        brazo((-.05,0,.10),(x*.75,y*.6+.02,z)); q=P['lan']; brazo((.05,0,.10),q[:3]); pieza(lambda:lanza(M),q[0],q[1],q[2],q[3],q[4],0) if P.get('arma',1) else None
    for a,k in ((-1,0),(1,1)): pieza(lambda:cone(0,0,-.1,.024,.026,.1,mat('#4a4f5a',.5,.6),8),a*.035,P.get('dy',0),.1,-P['pi'][k])
    pieza(tronco,0,P.get('dy',0),.1,P.get('inc',0),P.get('rol',0),P.get('tor',0))
    if P.get('suelta'): x,y,z,rx,ry,rz=P['suelta']; pieza(lambda:lanza(M),x,y,z,rx,ry,rz) # la lanza por el suelo
    cierra(fu,bf,0,P.get('av',0),P.get('z',0)); gira(fu,-P.get('cae',0),P.get('lado',0),0)
    p,b=ex,bx; cierra(p,b,0,0,0); gira(p,0,0,rumbo); return p
R0=dict(pi=(0,0),esc=(-.078,-.072,.07,0,-14),lan=(.09,-.03,.08,0,0)) # de pie, igual que en el mapa
def P(**k): return dict(R0,**k)
def anda(f): # paso con botecito; f de 0 a 1
    t=2*math.pi*f; s=math.sin(t); c=math.cos(t); b=abs(math.cos(t)); return P(pi=(34*s,-34*s),z=.020*b,inc=9+2*b,rol=4*s,tor=7*s,cab=(-5,-5*s),esc=(-.074,-.074-.010*s,.072+.008*b,4,-10+6*s),lan=(.09,-.034+.014*s,.085+.006*b,12+5*s,0))
GUARDIA=P(pi=(22,-24),z=-.004,inc=10,tor=-10,cab=(-6,8),esc=(-.045,-.088,.085,6,-2),lan=(.085,.005,.080,62,0))
ATACA=[P(pi=(12,-34),z=-.004,inc=-4,tor=26,cab=(2,-24),esc=(-.060,-.082,.085,0,-14),lan=(.085,.070,.090,82,0)),
       P(pi=(38,-30),av=-.030,z=.004,inc=18,tor=-2,cab=(-8,0),esc=(-.070,-.060,.075,6,-24),lan=(.080,-.030,.095,58,0)),
       P(pi=(52,-44),av=-.075,z=-.014,inc=27,tor=-26,cab=(-18,22),esc=(-.082,-.030,.070,10,-40),lan=(.066,-.115,.115,49,0)),
       P(pi=(32,-30),av=-.035,z=-.004,inc=15,tor=-10,cab=(-8,8),esc=(-.060,-.075,.080,6,-12),lan=(.080,-.035,.092,60,0))]
TAJO=[P(pi=(10,-30),z=0,inc=-8,tor=22,cab=(4,-18),esc=(-.066,-.078,.085,0,-16),lan=(.095,.020,.165,-28,-8)),
      P(pi=(40,-34),av=-.045,z=-.004,inc=22,tor=-16,cab=(-12,12),esc=(-.080,-.050,.070,8,-30),lan=(.085,-.085,.120,52,10))]
RECIBE=[P(pi=(-14,20),av=.030,z=.012,inc=-20,rol=-6,tor=14,cab=(16,-10),esc=(-.040,-.092,.105,-18,4),lan=(.110,.020,.070,-18,14)),
        P(pi=(-24,30),av=.070,z=.030,inc=-32,rol=-10,tor=20,cab=(24,-14),esc=(-.070,-.080,.125,-30,-20),lan=(.125,.040,.060,-34,26))]
CAE=[P(pi=(-20,42),av=.09,z=.060,cae=26,inc=-24,rol=-8,tor=16,cab=(22,-10),esc=(-.098,-.060,.135,-34,-40),lan=(.130,.030,.075,-50,40)),
     P(pi=(10,58),av=.13,z=.052,cae=58,inc=-14,tor=10,cab=(14,-8),esc=(-.115,-.040,.120,-20,-60),arma=0,suelta=(.16,.10,.19,-60,50,0)),
     P(pi=(24,38),av=.16,z=.055,cae=86,inc=0,cab=(-6,10),esc=(-.120,-.030,.085,10,-70),arma=0,suelta=(.20,.14,.06,-84,20,30)),
     P(pi=(8,16),av=.16,z=.046,cae=90,inc=2,cab=(-4,14),esc=(-.118,-.020,.070,12,-74),arma=0,suelta=(.21,.15,.018,-90,10,34))]
VIVA=[P(pi=(4,-6),z=0,inc=-4,cab=(8,0),esc=(-.088,-.050,.085,0,-26),lan=(.095,-.030,.125,0,8)),P(pi=(-14,16),z=.055,inc=-8,cab=(16,0),esc=(-.108,-.030,.135,-20,-40),lan=(.100,-.025,.200,-6,12))]
SOLDADO=[R0]+[anda(i/8) for i in range(8)]+[GUARDIA]+ATACA+TAJO+RECIBE+CAE+VIVA # 1+8+1+4+2+2+4+2 = 24
ESPALDA=[anda(i/8) for i in range(8)]+[GUARDIA]+ATACA[:3] # 12: alejandose
# ---------- orco ----------
def orco(P,rumbo):
    ex,bx=grupo(); fu,bf=grupo(); g=mat('#6f9a3a',.7,noise_amt=.2,scale=14); L=mat('#4a3322',.8); bn=mat('#f3e7cc',.5); F=mat('#5a5f66',.4,.8)
    def hacha():
        cone(0,0,-.22,.011,.011,.46,WOOD(),6)
        for a in (-1,1): box(a*.045,0,.14,.07,.015,.11,mat('#9aa0a8',.35,.9),0,.01)
    def tronco():
        cone(0,0,-.01,.09,.1,.17,L,10,smooth=True)
        for a in (-1,1): ball(a*.115,0,.14,.045,F,1)
        def cab():
            ball(0,-.01,.03,.083,g,2,sc=(1,.95,.9),smooth=True)
            for a in (-1,1): cone(a*.03,-.085,-.005,.011,0,.05,bn,5); ball(a*.03,-.077,.055,.011,mat('#ffd23a',.4,emit=2,col2='#ffd23a'),1); cone(a*.07,0,.04,.02,0,.08,g,5,tilt=(0,a*1.2))
        pieza(cab,0,0,.22,P.get('cab',(0,0))[0],0,P.get('cab',(0,0))[1])
        def brazo(a,b): a,b=Vector(a),Vector(b); d=b-a; o=cone(0,0,0,.034,.030,max(.03,d.length),g,8,smooth=True); o.location=a; o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); ball(*b,.032,g,1,smooth=True)
        m=P['mano']; brazo((-.115,0,.13),m); q=P['hac']; brazo((.115,0,.13),q[:3])
        if P.get('arma',1): pieza(hacha,q[0],q[1],q[2],q[3],q[4],0)
    for a,k in ((-1,0),(1,1)): pieza(lambda:cone(0,0,-.12,.035,.04,.12,L,8),a*.05,0,.12,-P['pi'][k])
    pieza(tronco,0,0,.12,P.get('inc',0),P.get('rol',0),P.get('tor',0))
    if P.get('suelta'): x,y,z,rx,ry,rz=P['suelta']; pieza(hacha,x,y,z,rx,ry,rz)
    cierra(fu,bf,0,P.get('av',0),P.get('z',0)); gira(fu,-P.get('cae',0),P.get('lado',0),0); cierra(ex,bx,0,0,0); gira(ex,0,0,rumbo); return ex
O0=dict(pi=(0,0),mano=(-.14,-.02,-.01),hac=(.16,-.04,.12,0,0))
def Q(**k): return dict(O0,**k)
def corre(f): t=2*math.pi*f; s=math.sin(t); b=abs(math.cos(t)); return Q(pi=(40*s,-40*s),z=.034*b,inc=16+3*b,rol=6*s,tor=12*s,cab=(-10,-10*s),mano=(-.150,-.030-.075*s,.015),hac=(.150,-.040+.050*s,.105+.02*b,24+10*s,8))
OGOLPE=[Q(pi=(12,-30),inc=-10,tor=26,cab=(6,-20),mano=(-.12,-.08,.03),hac=(.13,.03,.25,-46,-10)),Q(pi=(42,-36),av=-.05,z=-.004,inc=30,tor=-24,cab=(-14,16),mano=(-.15,.02,.02),hac=(.09,-.14,.10,74,14)),Q(pi=(34,-30),av=-.04,inc=22,tor=-14,cab=(-10,10),mano=(-.15,.0,.0),hac=(.11,-.11,.04,96,10))]
OCAE=[Q(pi=(-16,26),av=.05,z=.03,inc=-28,rol=-8,tor=14,cab=(22,-10),mano=(-.19,-.03,.13),hac=(.19,.02,.13,-30,30)),Q(pi=(12,56),av=.12,z=.055,cae=54,inc=-14,cab=(12,0),mano=(-.21,-.02,.14),hac=(.20,0,.10,0,0),arma=0,suelta=(.24,.12,.16,-60,50,0)),Q(pi=(12,22),av=.16,z=.062,cae=90,cab=(-6,12),mano=(-.20,.0,.06),hac=(.19,0,.03,0,0),arma=0,suelta=(.28,.16,.02,-90,0,30))]
ORCO=[corre(i/8) for i in range(8)]+OGOLPE+OCAE # 8+3+3 = 14
# ---------- bandera de conquista: el pano ondea y termina en dos puntas ----------
def bandera(f):
    p,b=grupo(); cone(0,0,0,.013,.010,.50,mat('#5a3a20',.7),8); ball(0,0,.505,.022,GOLD(),2,smooth=True); n,m=16,5; V=[];F=[]; w=lambda t:math.sin(2*math.pi*(t*1.15-f))*.030*min(1,t*2.2); z=lambda t:-.018*t+.012*math.sin(2*math.pi*(t*1.15-f)+1.1)*t
    for i in range(n+1):
        for j in range(m+1): t=i/n; k=j/m; e=t*.27*(1-.20*(1-abs(2*k-1))*max(0,(t-.6)/.4)); V.append((.008+e,w(t),.475-k*.175*(1-.12*t)+z(t)))
    for i in range(n):
        for j in range(m): a=i*(m+1)+j; F.append((a,a+m+1,a+m+2,a+1))
    o=obj(V,F,mat(CLAVE,.65),smooth=True); q=o.modifiers.new('s','SOLIDIFY'); q.thickness=.008; q.offset=0; cierra(p,b,0,0,0); return p
# ---------- salida ----------
DELANTE,DETRAS=62,122 # hacia la derecha: de cara y de espaldas; a la izquierda se da la vuelta al dibujo
def foto(n,fn,rumbo,w=1.0,pu=400,mu=14):
    scene(False); a,b=grupo(); fn(rumbo); cierra(a,b,0,0,0,1,TILT); ortho(w,0,.18); bpy.context.scene.cycles.use_denoising=False; render('_o_'+n,int(w*pu),int(w*pu),mu)
def tarea(k,mu=14,pu=400):
    q,_,a=k.partition(':')
    if q=='c': # muestras de tela, para saber como queda cada color con esta luz: la ultima es la clave
        for i,c in enumerate(RF+[CLAVE]): foto(f'tc_{i}',lambda ru,c=c:(cone(0,0,0,.24,.12,.22,mat(c,.6),24,smooth=True),ball(0,0,.30,.11,mat(c,.6),3,smooth=True),cone(.0,-.2,.0,.09,.06,.10,mat(c,.6),16)),0,1.0,120,48)
        return
    if q=='j': # una teja dando vueltas
        for i in range(8):
            def teja(ru,i=i): p,b=grupo(); n=8; R=.052; V=[(math.cos(math.pi*k/n)*r,y,math.sin(math.pi*k/n)*r*.75) for y in (-.075,.075) for r in (R,R*.78) for k in range(n+1)]; m=n+1; F=[(k,k+1,2*m+k+1,2*m+k) for k in range(n)]+[(m+k+1,m+k,3*m+k,3*m+k+1) for k in range(n)]+[(k+1,k,m+k,m+k+1) for k in range(n)]+[(2*m+k,2*m+k+1,3*m+k+1,3*m+k) for k in range(n)]; obj(V,F,mat(CLAVE,.75),smooth=True); cierra(p,b,0,0,.18/1); p.rotation_euler=(2*math.pi*i/8,.5,.35)
            foto(f'tj_{i:02d}',teja,0,.3,pu,mu)
        return
    if q=='b': [foto(f'tb_{i:02d}',lambda ru,i=i:bandera(i/8),0,1.0,pu,mu) for i in range(8)]; return
    T={'s':(SOLDADO,soldado,DELANTE,'ts'),'e':(ESPALDA,soldado,DETRAS,'te'),'o':(ORCO,orco,DELANTE,'to')}[q]; r=range(len(T[0])) if not a else range(*[int(x) for x in a.split('-')])
    for i in r: foto(f'{T[3]}_{i:02d}',lambda ru,i=i:T[1](T[0][i],ru),T[2],1.1 if q=='o' else 1.0,pu,mu)
if __name__=='__main__':
    m=[a for a in sys.argv[1:] if a[0]!='-']
    for a in m: tarea(a,*((6,220) if '-r' in sys.argv else ()))
