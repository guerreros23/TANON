from kit import *
DIRT=lambda c='#7a5636':mat(c,.95,noise_amt=.35,scale=7,bump=.5)
def grass(x,y,z=0,c='#6fb544'):
    for i in range(4): a=random.random()*6; cone(x+math.cos(a)*.012,y+math.sin(a)*.012,z,.007,0,random.uniform(.03,.055),mat(c,.8),3,tilt=(random.uniform(-.35,.35),random.uniform(-.35,.35)))
def flower(x,y,c): cone(x,y,0,.003,.003,.03,mat('#4b8a33'),4); ball(x,y,.034,.011,mat(c,.6),1)
def fill(n,md,fn,tries=2500,m=0):
    P=[]
    for _ in range(tries):
        if len(P)>=n: break
        x,y=off()
        if not clear(x,y,m) or any((x-a)**2+(y-b)**2<md*md for a,b in P): continue
        P.append((x,y))
    P.sort(key=lambda p:-p[1])
    for p in P: fn(*p)
def terrain(t,v):
    random.seed(hash((t,v))%9999 if 0 else sum(map(ord,t))*31+v*977)
    if t=='bosque':
        hexslab(mat('#5a9e35',.9,noise_amt=.3,scale=13,col2='#44872f',bump=.6),DIRT(),seed=v)
        fill(30 if v else 26,.118,lambda x,y:(pine if random.random()<.78 else oak)(x,y,-.01,random.uniform(.85,1.4)*(1.15 if y>.2 else .9)))
        fill(40,.06,lambda x,y:grass(x,y,0,random.choice(['#7cc244','#5fae35'])),m=-.05); fill(3,.4,lambda x,y:rock(x,y,0,.035))
    if t=='cantera':
        hexslab(mat('#8f9a86',.95,noise_amt=.3,scale=11,col2='#747f74',bump=1),DIRT('#6f706f'),seed=v)
        C=['#aab1bd','#959daa','#bcc1c8']
        for x,y,s,h in [(-.34,.42,.27,1.5),(.1,.52,.33,1.75),(.45,.28,.23,1.25),(-.52,.12,.16,1),(.56,-.05,.13,.8)]: rock(x+random.uniform(-.05,.05),y,.02,s*random.uniform(.9,1.1),random.choice(C),(1,.85,h*random.uniform(.85,1.1)))
        fill(12,.14,lambda x,y:rock(x,y,.01,random.uniform(.03,.075),random.choice(C)))
        for i in range(5): box(-.42+.12*(i%3)+(i>2)*.06,-.02-(i>2)*.0,(i>2)*.075,.11,.09,.075,mat('#d3d6da',.8,noise_amt=.12,scale=12),random.uniform(-.1,.1),.008)
        if v!=1: # grua
            W=WOOD(); box(.3,-.02,0,.035,.035,.42,W); q=box(.3,-.02,.4,.42,.028,.028,W,0,.004,0,-.35); box(.12,-.02,.18,.004,.004,.17,DARK(),bevel=0); box(.12,-.02,.12,.08,.08,.06,mat('#d3d6da',.8),.3,.006)
        fill(30,.08,lambda x,y:grass(x,y,0,random.choice(['#86b04c','#6d9a45'])),m=-.05)
    if t=='campo':
        hexslab(mat('#b98a35',.95,noise_amt=.25,scale=14,col2='#9c6c26',bump=.6),DIRT(),seed=v)
        ear=[mat('#f7bf2c',.7),mat('#eaa51e',.7),mat('#ffd24d',.7)]; stem=mat('#c98f2a',.8); ang=[.35,-.3,.1][v]
        occupied=[]
        if v==0: # molino
            tower(-.33,.34,0,.115,.36,mat('#b5482f',.8,noise_amt=.2,scale=18),st=PLAS(),rh=.2); occupied=[(-.33,.34,.21)]
            hb=(-.33,.21,.36); cone(*hb,.022,.022,.03,WOOD(),8,tilt=(1.57,0))
            for i in range(4):
                a=.5+i*math.pi/2; dx,dz=math.cos(a),math.sin(a); o=box(0,0,0,.014,.012,.27,WOOD(),bevel=.002); o.location=(hb[0],hb[1]-.03,hb[2]); o.rotation_euler=(0,math.pi/2-a,0)
                o=box(0,0,0,.085,.006,.2,mat('#f7efdc',.9),bevel=.002); o.location=(hb[0]+dx*.065-dz*.045,hb[1]-.028,hb[2]+dz*.065+dx*.045); o.rotation_euler=(0,math.pi/2-a,0)
        if v==1: house(.33,.36,0,.2,.26,.13,mat('#9a5a2c',.85,noise_amt=.3,scale=20),.5); occupied=[(.33,.36,.24)]
        if v==2:
            for x,y,r in [(-.42,.2,.3),(.36,.42,1.2),(.47,.05,.4)]:
                o=cone(x,y,.065,.065,.065,.11,mat('#eec05a',.9,noise_amt=.3,scale=30),14,tilt=(math.pi/2,0)); o.rotation_euler=(math.pi/2,0,r); occupied.append((x,y,.12))
        ca,sa=math.cos(ang),math.sin(ang)
        for i in range(-17,18):
            for j in range(-17,18):
                u=i*.062+random.uniform(-.008,.008); w=j*.05+random.uniform(-.014,.014); x=u*ca-w*sa; y=u*sa+w*ca
                if not clear(x,y,-.03) or any((x-a)**2+(y-b)**2<r*r for a,b,r in occupied): continue
                h=random.uniform(.08,.115); tl=(random.uniform(-.2,.2),random.uniform(-.1,.25)); cone(x,y,0,.005,.004,h,stem,3,tilt=tl); ball(x+tl[1]*h,y-tl[0]*h,h,.021,random.choice(ear),1,sc=(.8,.8,1.9))
        for i in range(3): flower(random.uniform(-.7,.7),random.choice([-.62,-.6]),'#d8362f')
    if t=='mina':
        hexslab(mat('#a85a38',.95,noise_amt=.35,scale=11,col2='#8a4329',bump=1),DIRT('#6d3a28'),seed=v)
        C=['#b35c3d','#a04c33','#c06b48']
        for x,y,s,h in [(0,.45,.4,1.45),(-.4,.32,.25,1.15),(.42,.34,.27,1.2),(.6,.06,.12,.9),(-.6,.06,.13,.9)]: rock(x,y,.0,s,random.choice(C),(1,.8,h*random.uniform(.9,1.1)))
        if v<2:
            ex=[-.05,.16][v]; box(ex,.09,0,.21,.1,.23,DARK(),bevel=.004); W=WOOD()
            for sx in (-1,1): box(ex+sx*.115,.045,0,.035,.04,.25,W)
            box(ex,.045,.24,.31,.045,.04,W); point((ex,.0,.13),.6,'#ffb050',.03)
            for sx in (-1,1): box(ex+sx*.035,-.03,0,.012,.24,.014,mat('#8f8f96',.4,1),bevel=0)
            for i in range(5): box(ex,.06-i*.05,0,.12,.018,.008,W,bevel=0)
            cx=ex+(.27 if v==0 else -.3); box(cx,-.02,.035,.15,.1,.075,mat('#6a6e78',.5,.8),.25,.012); 
            for i in range(6): ball(cx+random.uniform(-.045,.045),-.02+random.uniform(-.03,.03),.115,.028,mat('#f08a4a',.35,.6),1,.3)
        fill(9,.2,lambda x,y:rock(x,y,.01,random.uniform(.03,.07),random.choice(C)))
        for i in range(5): x,y=random.choice([(-.5,.05),(.5,.12),(-.3,.12),(.35,.1),(.62,-.12)]); crystal(x+random.uniform(-.08,.08),y+random.uniform(-.08,.03),0,.026,random.uniform(.08,.15),mat('#ffa45c',.25,.7,emit=.25,col2='#ff7a2a'),(random.uniform(-.4,.4),random.uniform(-.4,.4)))
    if t=='circulo':
        hexslab(mat('#7a66b0',.9,noise_amt=.35,scale=12,col2='#5f4d96',bump=.6),DIRT('#4a3f63'),seed=v)
        ST=mat('#8e90b8',.9,noise_amt=.3,scale=12,bump=.5); gl=mat('#b07bff',.15,emit=.9,col2='#8a3cff'); gl2=mat('#5fdcff',.15,emit=.8,col2='#20b8ff'); cy=.22
        o=obj([(math.cos(a*math.pi/18)*r,math.sin(a*math.pi/18)*r+cy,.022) for r in (.21,.235) for a in range(36)],[(i,(i+1)%36,36+(i+1)%36,36+i) for i in range(36)],mat('#9be8ff',.3,emit=1.6,col2='#58d0ff'))
        for i in range(9):
            a=i*2*math.pi/9+.2+v*.35; x,y=math.cos(a)*.42,cy+math.sin(a)*.36
            if not clear(x,y,-.06): continue
            h=random.uniform(.2,.36); box(x,y,-.01,.085,.055,h,ST,a+math.pi/2,.012,random.uniform(-.1,.1),random.uniform(-.1,.1))
        if v==1:
            for a in (1.2,1.95): x,y=math.cos(a)*.42,cy+math.sin(a)*.36; box(x,y,0,.08,.07,.34,ST,a+1.57,.01)
            box(0,cy+.36,.33,.44,.09,.07,ST,0,.012)
        for r,h,x,y in [(.06,.34,0,cy),(.036,.2,.075,cy-.03),(.032,.17,-.07,cy-.02),(.028,.13,.02,cy-.08)]: crystal(x,y,0,r,h,gl if r>.034 else gl2,(random.uniform(-.2,.2),random.uniform(-.25,.25)))
        point((0,cy-.12,.25),2,'#a06bff',.08)
        fill(9,.22,lambda x,y:crystal(x,y,0,.016,random.uniform(.05,.1),gl2,(random.uniform(-.3,.3),random.uniform(-.3,.3))) if (x*x+(y-cy)**2)>.2 else None); fill(40,.07,lambda x,y:grass(x,y,0,random.choice(['#9a78e0','#7f5fd0','#c08af0'])))
    if t=='guarida':
        def vol(x,y): r=math.hypot(x,(y-.02)*1.05); return min(.44,max(0,.74*(1-r/.8)**1.3 if r<.8 else 0))-(max(0,.19-r)*2.6 if r<.19 else 0)
        hexslab(mat('#4d3a3c',.95,noise_amt=.45,scale=12,col2='#33262a',bump=1.2),DIRT('#33262a'),seed=9,n=60,hf=vol,bump=.05)
        L=mat('#ff9a1a',.4,emit=1.5,col2='#ff8a10'); ball(0,.02,.33,.17,L,3,sc=(1,1,.2)); point((0,0,.55),4,'#ff6a20',.1)
        for a in (-1.2,-2.1,-.3,.9): 
            P=[(math.cos(a+k*.07*math.sin(k))*r,math.sin(a+k*.07*math.sin(k))*r+.02) for k,r in enumerate([.16,.26,.38,.52,.66])]; sweep([(x,y,vol(x,y)+.0) for x,y in P],[.018,.017,.021,.015,.008],L,6)
        for i in range(16): a=random.random()*6.3; r=random.uniform(.55,.78); rock(math.cos(a)*r,math.sin(a)*r,.01,random.uniform(.03,.08),'#4a3c42')
def tile(t,v,px=440):
    reset(); world('#a9c8ee',.8 if t!='guarida' else .6); sun(); terrain(t,v); W=2.0; cz=.13; hh=2.5
    ortho(W if W>hh else hh,0,cz); render(f't_{t}{v}',int(px*W/2),int(px*hh/2))
if __name__=='__main__':
    for a in sys.argv[1:]: t,v=a.split(':'); tile(t,int(v))
