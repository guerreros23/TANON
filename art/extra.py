from scenes import *
def ready(): reset(); random.seed(9); world('#a9c8ee',.85); sun()
def sack(x=0,y=0,z=0,s=1):
    m=mat('#a9793f',.95,noise_amt=.25,scale=9,bump=.7); ball(x,y,z+.24*s,.27*s,m,3,.12,(1,1,.92),smooth=True); cone(x,y,z+.42*s,.13*s,.07*s,.1*s,m,14,smooth=True); cone(x,y,z+.51*s,.06*s,.13*s,.1*s,m,14,smooth=True); cone(x,y,z+.49*s,.078*s,.078*s,.03*s,mat('#7a2b1d',.7),14)
    for i in range(7): a=-2.6+i*.32; o=cone(0,0,0,.06*s,.06*s,.02*s,GOLD(),16); o.location=(x+math.cos(a)*.33*s,y+math.sin(a)*.3*s,z+.012+random.random()*.05*s); o.rotation_euler=(random.uniform(-.5,.5),random.uniform(-.5,.5),0)
def wagon():
    W=WOOD(); box(0,0,.32,1.5,.7,.14,W); n=10; V=[]
    for i in range(9):
        for k in range(n+1): a=math.pi*k/n; q=1+.05*(i%2==0); V.append((-.72+i*.18,math.cos(a)*.4*q,.46+math.sin(a)*.66*q))
    F=[(i*(n+1)+k,(i+1)*(n+1)+k,(i+1)*(n+1)+k+1,i*(n+1)+k+1) for i in range(8) for k in range(n)]; obj(V,F,mat('#f3e6c8',.9,noise_amt=.08,scale=6),smooth=True)
    for x in (-.5,.5):
        for y in (-.4,.4):
            for r_,m,d in ((.27,W,.06),(.2,mat('#d8b070',.9),.075),(.06,GOLD(),.11)): o=cone(0,0,0,r_,r_,d,m,20); o.location=(x,y+.03,.27); o.rotation_euler=(math.pi/2,0,0)
    box(.95,0,.3,.5,.06,.05,W); [ball(-.2+.12*i,-.42,.5,.07,GOLD(),2,smooth=True) for i in range(3)]
def spy():
    m=mat('#34375c',.85,noise_amt=.3,scale=9); cone(0,0,0,.17,.06,.36,m,16,smooth=True); ball(0,0,.41,.095,m,3,sc=(1,1,1.15),smooth=True); ball(0,-.04,.4,.066,mat('#07070f',1),3,smooth=True); [ball(a*.025,-.102,.405,.012,mat('#ffd23a',.5,emit=3,col2='#ffd23a'),2) for a in (-1,1)]; sword(.17,-.06,.2,.32,.6)
def ship():
    W=mat('#8a5128',.7,noise_amt=.3,scale=12,bump=.4); D=mat('#5b3218',.8,noise_amt=.3,scale=12)
    sweep([(-.5,0,.24),(-.36,0,.1),(-.1,0,.06),(.2,0,.07),(.42,0,.17),(.55,0,.32)],[.03,.13,.19,.17,.09,.015],W,16,flat=.62); box(-.02,0,.13,.7,.26,.03,D,0,.01); box(-.4,0,.16,.2,.24,.12,W,0,.015); box(-.4,0,.28,.23,.27,.025,D,0,.01)
    cone(.04,0,.14,.02,.014,.92,D,8); V=[];F=[]; n=8
    for i in range(n+1):
        for k in range(n+1): a=k/n; b=i/n; V.append((.06+.17*math.sin(math.pi*b)*(.6+.4*math.sin(math.pi*a)),(a-.5)*(.62-.1*b),.34+b*.56))
    F=[(i*(n+1)+k,i*(n+1)+k+1,(i+1)*(n+1)+k+1,(i+1)*(n+1)+k) for i in range(n) for k in range(n)]; o=obj(V,F,None,smooth=True,mats=[mat('#fbf1dc',.85,noise_amt=.06,scale=6),mat('#c4232f',.8)],fm=[1 if k in (1,2,5,6) else 0 for i in range(n) for k in range(n)]); o.modifiers.new('s','SOLIDIFY').thickness=.012; par=o; o.rotation_euler=(0,0,-.75)
    box(.04,0,.9,.03,.66,.025,D,-.75,.005); flag(.04,0,.9,.22,mat('#c4232f',.7),.9)
    for i in range(3): ball(-.12+i*.14,-.08,.19,.05,mat(['#a9793f','#7a5636','#a9793f'][i],.9),2,.15)
J={'barco':lambda:(ship(),ortho(1.5,0,.5,0,math.radians(42)),render('a_barco',240,240)),'flap0':lambda:(dragon(fly=True,flap=0),ortho(2.5,0,.05),render('a_drag0',420,420)),'flap1':lambda:(dragon(fly=True,flap=1),ortho(2.5,0,.05),render('a_drag1',420,420)),'flap2':lambda:(dragon(fly=True,flap=2),ortho(2.5,0,.05),render('a_drag2',420,420)),
 'orc':lambda:(orc(0,0,1),ortho(.72,0,.25,0,IE),render('a_orco',190,190)),'saco':lambda:(sack(),ortho(.95,0,.24,0,IE),render('i_saco',150,150)),'carro':lambda:(wagon(),ortho(2.1,0,.5,0,IE),render('a_carro',340,340)),'espia':lambda:(spy(),ortho(.66,0,.25,0,IE),render('a_espia',180,180))}
for k in (sys.argv[1:] or J): ready(); J[k]()
