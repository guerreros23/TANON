from tiles import *
RF=['#e01f2d','#1f5cf0','#fff6df','#ff7a05','#08bfab','#f2489f']; RD=['#8d0f1c','#123a9e','#c9b88f','#a84a05','#047265','#9c1f66']
def rm(c): return mat(RF[c],.55,noise_amt=.10,scale=22)
def grupo(): p=bpy.data.objects.new('g',None); bpy.context.collection.objects.link(p); return p,set(bpy.data.objects)
def cierra(p,b,x=0,y=0,z=0,s=1,tilt=0,rot=0):
    for o in set(bpy.data.objects)-b:
        if o.parent is None and o is not p: o.parent=p
    p.location=(x,y,z); p.scale=(s,)*3; p.rotation_euler=(tilt,0,rot); return p
def casa(x,y,z,w,d,h,c,rot=0,ch=0,door=True,pitch=.78):
    # casa de tejado grande y limpio, con la puerta hacia quien mira
    p,b=grupo(); W=mat('#6a3d20',.8,noise_amt=.25,scale=20); PL=mat('#fff1d2',.85,noise_amt=.05,scale=9); g=mat('#ffbe3d',.4,emit=.35,col2='#ffa51e'); R=rm(c); Rd=mat(RD[c],.6); t=w*.085
    box(0,0,0,w*1.06,d*1.06,h*.16,mat('#a59c90',.9,noise_amt=.2,scale=14),bevel=.006); box(0,0,h*.14,w,d,h*.88,PL,bevel=.004); rh=w*pitch; ov=w*.16; a=w/2+ov; e=d/2+ov*.9; L=math.hypot(a,rh*(a/(w/2))); an=math.atan2(rh,w/2); H0=h-ov*math.tan(an)
    for sx in (-1,1):
        for sy in (-1,1): box(sx*(w/2-t*.2),sy*(d/2-t*.2),h*.14,t,t,h*.86,W,bevel=.002)
    for sy in (-1,1): box(0,sy*(d/2),h*.92,w*1.02,t*.8,t*.9,W,bevel=.002)
    v=[(-w/2,-d/2,0),(w/2,-d/2,0),(0,-d/2,rh),(-w/2,d/2,0),(w/2,d/2,0),(0,d/2,rh)]; obj(v,[(0,1,2),(5,4,3),(0,2,5,3),(1,4,5,2)],PL,loc=(0,0,h))
    n=4; th=w*.055
    for sx in (-1,1): # hileras de tejas anchas, solapadas
        for i in range(n):
            f0,f1=i/n,(i+1.12)/n; f1=min(f1,1.0); m0=(f0+f1)/2; cx=sx*a*(1-m0); cz=H0+(rh+ov*math.tan(an))*m0; o=box(0,0,0,L*(f1-f0),2*e,th,R if i%2==0 else mat(RF[c],.55,noise_amt=.10,scale=30),bevel=.0045); o.location=(cx,0,cz+th*.25); o.rotation_euler=(0,sx*(an-.09),0)
    o=box(0,0,h+rh-th*.1,w*.13,2*e*1.02,th*1.25,Rd,bevel=.008)
    for sy in (-1,): # remate claro del frente
        for sx in (-1,1):
            o=box(0,0,0,L*1.0,t*.55,th*1.5,mat('#fff6e2' if c!=2 else '#c98a3a',.7),bevel=.003); m0=.5; o.location=(sx*a*.5,sy*e*1.0,H0+(rh+ov*math.tan(an))*.5-th*.1); o.rotation_euler=(0,sx*an,0)
    if door: box(0,-d/2-.002,h*.1,w*.27,.014,h*.72,mat('#5a2f17'),bevel=.004); ball(w*.08,-d/2-.012,h*.42,w*.022,GOLD(),1)
    for sx in (-1,1): box(sx*w*.31,-d/2-.002,h*.42,w*.17,.012,h*.33,g,bevel=.003); box(sx*(w/2+.001),0,h*.40,.012,d*.3,h*.33,g,bevel=.003)
    box(0,-d/2-.002,h+rh*.2,w*.18,.012,w*.17,g,bevel=.004)
    if ch: box(w*.24,d*.16,h+rh*.3,w*.17,w*.17,rh*.85,mat('#b8aca0',.9,noise_amt=.2,scale=14),bevel=.005); box(w*.24,d*.16,h+rh*1.12,w*.21,w*.21,w*.05,mat('#8a7f76',.9),bevel=.004)
    return cierra(p,b,x,y,z,1,0,rot)
TILT=math.radians(-13) # se echan un poco hacia atras para ver mejor la fachada
def peana(c,r,x=0,y=0,z=0): # plaza redonda con el borde del color de su dueno
    cone(x,y,z-.02,r*1.03,r,.055,rm(c),40,bevel=.012); cone(x,y,z+.03,r*.86,r*.85,.012,mat('#e9d6a8',.9,noise_amt=.12,scale=16,bump=.4),40,bevel=.004)
def village(c,x=0,y=0,z=0,s=1,base=False):
    if base: peana(c,.33*s,x,y-.02*s,z); s*=1.22
    p,b=grupo(); casa(-.075,.075,.02,.265,.27,.155,c,.26,ch=1); casa(.185,-.06,.02,.185,.19,.115,c,-.42); oak(-.255,-.075,.03,.62,'#4fa83a'); oak(.22,.15,.03,.55,'#5fb545')
    for i in range(3): box(-.17+.075*i,-.2-.012*i,.02,.012,.012,.055,mat('#8a5a34',.8),bevel=.002)
    box(-.095,-.212,.05,.17,.009,.012,mat('#8a5a34',.8),-.16,bevel=.002)
    return cierra(p,b,x,y,z,s,TILT if base else 0)
def torreon(x,y,z,r,h,c,n=16,rh=None,win=True):
    st=mat('#d9d3c6',.88,noise_amt=.12,scale=14,bump=.25); cone(x,y,z,r*1.14,r,h*.14,st,n,bevel=.005); cone(x,y,z+h*.13,r,r*.97,h*.73,st,n); cone(x,y,z+h*.84,r*.97,r*1.22,h*.07,st,n); cone(x,y,z+h*.91,r*1.22,r*1.22,h*.09,st,n,bevel=.003)
    R=rh or r*2.5; cone(x,y,z+h*.985,r*1.46,r*1.40,R*.05,mat(RD[c],.6),n); cone(x,y,z+h*.985+R*.045,r*1.44,0,R,rm(c),n); ball(x,y,z+h*.985+R*1.03,r*.13,GOLD(),2,smooth=True)
    if win:
        for a in (-2.05,-1.1): box(x+math.cos(a)*r*.98,y+math.sin(a)*r*.98,z+h*.5,r*.26,.012,h*.17,mat('#5b3b2a',.6),a+math.pi/2,.002)
def castle(c,x=0,y=0,z=0,s=1,base=False):
    if base: peana(c,.37*s,x,y-.02*s,z); s*=1.06
    p,b=grupo(); st=mat('#d9d3c6',.88,noise_amt=.12,scale=14,bump=.25); B=mat(RF[c],.6)
    for a in (-1,1): torreon(a*.235,.17,0,.072,.33,c)
    box(0,.17,0,.44,.06,.2,st)
    for a in (-1,1): box(a*.235,0,0,.06,.32,.2,st)
    torreon(.0,.06,0,.135,.43,c,20,.32)
    box(0,-.17,0,.46,.06,.2,st,bevel=.004)
    for i in range(-3,4): box(i*.062,-.176,.2,.036,.05,.038,st,bevel=.004)
    for a in (-1,1): torreon(a*.235,-.17,0,.085,.29,c)
    box(0,-.203,0,.13,.022,.15,DARK(),bevel=.006); o=cone(0,0,0,.065,.065,.022,DARK(),20); o.location=(0,-.192,.148); o.rotation_euler=(math.pi/2,0,0); box(0,-.21,.0,.012,.008,.19,mat('#8b8f98',.5,.6)); box(-.035,-.21,.0,.01,.008,.17,mat('#8b8f98',.5,.6)); box(.035,-.21,.0,.01,.008,.17,mat('#8b8f98',.5,.6)); box(0,-.211,.07,.13,.008,.01,mat('#8b8f98',.5,.6))
    for a in (-1,1): box(a*.115,-.206,.045,.062,.008,.135,B,bevel=.002); box(a*.115,-.211,.1,.03,.008,.03,GOLD(),.78,bevel=.002)
    flag(0,.06,.43+.30,.15,B,1.15)
    return cierra(p,b,x,y,z,s,TILT if base else 0)
def soldier(c,x=0,y=0,z=0,s=1,rot=0):
    par=bpy.data.objects.new('s',None); bpy.context.collection.objects.link(par); b=set(bpy.data.objects)
    M=mat('#c3c9d3',.35,.9); C=mat(RF[c],.6); L=mat('#5b3a24',.8)
    for a in (-1,1): cone(a*.035,0,0,.026,.024,.1,mat('#4a4f5a',.5,.6),8)
    cone(0,0,.09,.07,.055,.13,C,12,smooth=True); cone(0,0,.13,.073,.07,.018,L,12); cone(0,0,.2,.062,.04,.035,M,12,smooth=True)
    ball(0,0,.275,.047,mat('#f0c39a',.6),2,smooth=True); cone(0,0,.285,.053,.045,.03,M,12); ball(0,0,.312,.047,M,2,sc=(1,1,.75),smooth=True); box(0,-.05,.25,.012,.01,.05,M,bevel=.002); ball(0,.0,.365,.02,C,1,sc=(.6,1.4,1.3))
    o=cone(0,0,0,.072,.072,.018,mat('#7b4a28',.7),20); o.location=(-.075,-.055,.17); o.rotation_euler=(math.pi/2,0,-.25); o=cone(0,0,0,.062,.058,.012,C,20); o.location=(-.078,-.072,.17); o.rotation_euler=(math.pi/2,0,-.25); o=ball(-.082,-.086,.17,.017,GOLD(),2,smooth=True)
    cone(.095,-.03,.02,.007,.007,.42,WOOD(),6); cone(.095,-.03,.44,.018,0,.07,M,4); ball(.09,-.03,.18,.02,M,1)
    for o in set(bpy.data.objects)-b:
        if o.parent is None: o.parent=par
    par.location=(x,y,z); par.scale=(s,)*3; par.rotation_euler=(0,0,rot); return par
def rueda(x,y,z,r,g=.03):
    for rr,d,m in ((r,g,mat('#4a4f5b',.45,.6)),(r*.8,g*1.12,mat('#b87a42',.75,noise_amt=.2,scale=18)),(r*.26,g*1.7,GOLD())): o=cone(0,0,0,rr,rr,d,m,24); o.location=(x,y+d/2,z); o.rotation_euler=(math.pi/2,0,0)
    for i in range(4): o=box(0,0,0,r*1.5,g*1.2,r*.13,mat('#7a4a26',.8),bevel=.002); o.location=(x,y,z); o.rotation_euler=(0,i*math.pi/4+.2,0)
def canon(x=0,y=0,z=0,s=1,rot=0,elev=.46,tilt=0,balas=False):
    # boca hacia +x cuando rot=0
    p,b=grupo(); I=mat('#4b5261',.34,.8); W=mat('#a4602f',.75,noise_amt=.25,scale=18); G=GOLD(); e=bpy.data.objects.new('tubo',None); bpy.context.collection.objects.link(e); q=set(bpy.data.objects)
    sweep([(-.17,0,0),(-.13,0,0),(-.05,0,0),(.06,0,0),(.17,0,0),(.235,0,0),(.27,0,0)],[.055,.074,.074,.062,.054,.056,.070],I,22,sub=5); ball(-.185,0,0,.05,I,3,smooth=True); ball(-.245,0,0,.026,G,2,smooth=True)
    for X,R,l in ((-.115,.081,.026),(.0,.073,.02),(.13,.063,.018),(.262,.075,.022)): o=cone(0,0,0,R,R,l,G,26,bevel=.004); o.location=(X,0,0); o.rotation_euler=(0,math.pi/2,0)
    o=cone(0,0,0,.047,.047,.02,mat('#0b0908',1),20); o.location=(.272,0,0); o.rotation_euler=(0,math.pi/2,0); cone(-.1,0,.07,.007,.007,.045,mat('#e8d9b0',.9),6)
    for o in set(bpy.data.objects)-q:
        if o.parent is None: o.parent=e
    e.location=(0,0,.165); e.rotation_euler=(0,-elev,0)
    for sy in (-1,1): o=box(0,0,0,.36,.03,.066,W,bevel=.006); o.location=(-.09,sy*.077,.085); o.rotation_euler=(0,-.24,0); rueda(.025,sy*.118,.1,.1)
    box(-.21,0,.035,.05,.17,.04,W,bevel=.005); o=cone(0,0,0,.014,.014,.3,mat('#4a4f5b',.45,.6),10); o.location=(.025,.15,.1); o.rotation_euler=(math.pi/2,0,0)
    if balas:
        for X,Y,Z in ((-.02,-.25,.036),(.056,-.25,.036),(.018,-.25,.098)): ball(X,Y,Z,.038,mat('#3a3f4a',.3,.7),3,smooth=True)
    return cierra(p,b,x,y,z,s,tilt,rot)
def tent(x,y,z,s,c1,c2):
    n=12; V=[(math.cos(2*math.pi*i/n)*.13*s,math.sin(2*math.pi*i/n)*.13*s,.13*s) for i in range(n)]+[(0,0,.25*s)]; obj(V,[(i,(i+1)%n,n) for i in range(n)],None,mats=[c1,c2],fm=[i%2 for i in range(n)],loc=(x,y,z))
    V=[(math.cos(2*math.pi*i/n)*.105*s,math.sin(2*math.pi*i/n)*.105*s,h) for h in (0,.135*s) for i in range(n)]; obj(V,[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n) if i not in(8,9)],None,mats=[c1,c2],fm=[i%2 for i in range(n) if i not in(8,9)],loc=(x,y,z)); flag(x,y,z+.23*s,.09*s,c1,.5*s)
def edif(k,x=0,y=0,z=0,s=1):
    st=STONE()
    if k=='muralla':
        for i,a in enumerate((-1,1)): tower(x+a*.13*s,y,z,.05*s,.19*s,None,12)
        box(x,y,z,.24*s,.055*s,.13*s,st)
        for i in range(-2,3): box(x+i*.045*s,y-.012*s,z+.13*s,.026*s,.03*s,.028*s,st,bevel=.003)
        o=cone(0,0,0,.05*s,.05*s,.014,WOOD(),16); o.location=(x,y-.03*s,z+.07*s); o.rotation_euler=(math.pi/2,0,0); o=cone(0,0,0,.018*s,.012*s,.02,GOLD(),12); o.location=(x,y-.042*s,z+.07*s); o.rotation_euler=(math.pi/2,0,0)
    if k=='mercado':
        a,b=mat('#e23b3b',.8),mat('#fff3d9',.8); tent(x-.05*s,y+.03*s,z,1.05*s,a,b)
        for i in range(3): box(x+(.07+.05*i)*s,y-(.05+.03*(i%2))*s,z,.05*s,.05*s,.045*s,WOOD(),i*.4)
        for i in range(7): ball(x+(.07+.05*(i%3))*s+random.uniform(-.012,.012),y-(.05+.03*(i%3%2))*s+random.uniform(-.012,.012),z+.055*s,.016*s,mat(['#f28a1c','#d92f2f','#7cc244'][i%3],.5),1,smooth=True)
        cone(x-.06*s,y-.13*s,z,.035*s,.035*s,.06*s,WOOD(),10)
    if k=='torre':
        tower(x,y,z,.058*s,.28*s,None,12); ball(x,y,z+.4*s,.055*s,mat('#b07bff',.1,emit=1.3,col2='#8a3cff'),3,smooth=True); point((x,y-.08*s,z+.42*s),.5,'#a06bff')
        for i in range(3): a=i*2.1+.5; sweep([(x+math.cos(a)*.055*s,y+math.sin(a)*.055*s,z+.28*s),(x+math.cos(a)*.085*s,y+math.sin(a)*.085*s,z+.36*s),(x+math.cos(a)*.045*s,y+math.sin(a)*.045*s,z+.46*s)],[.012*s,.01*s,.003],GOLD(),6)
    if k=='cuartel':
        W=WOOD(); a=mat('#8d6b45',.9,noise_amt=.2,scale=12); obj([(-.13*s,-.11*s,0),(.13*s,-.11*s,0),(0,-.11*s,.2*s),(-.13*s,.11*s,0),(.13*s,.11*s,0),(0,.11*s,.2*s)],[(0,3,5,2),(1,2,5,4),(3,4,5)],a,loc=(x-.04*s,y+.03*s,z)); box(x-.04*s,y+.0,z,.1*s,.01,.1*s,DARK(),bevel=0)
        box(x+.13*s,y-.07*s,z+.09*s,.14*s,.014*s,.014*s,W)
        for i in range(2): box(x+(.07+.12*i)*s,y-.07*s,z,.014*s,.014*s,.1*s,W)
        for i in range(3): cone(x+(.095+.035*i)*s,y-.085*s,z,.006*s,.006*s,.19*s,W,6,tilt=(-.12,0)); cone(x+(.095+.035*i)*s,y-.063*s,z+.19*s,.014*s,0,.05*s,mat('#d5dae2',.3,1),4,tilt=(-.12,0))
        o=cone(0,0,0,.045*s,.045*s,.012,mat('#c42b32',.6),16); o.location=(x-.15*s,y-.1*s,z+.05*s); o.rotation_euler=(1.3,0,.2)
    if k=='canon': canon(x+.03*s,y,z,.62*s,math.pi+.35,.5,TILT); return
    if k=='templo':
        w=mat('#f3eee2',.6,noise_amt=.08,scale=10); 
        for i in range(3): box(x,y,z+i*.018*s,(.32-.03*i)*s,(.26-.03*i)*s,.02*s,w)
        for i in range(4):
            for b in (-1,1): cone(x+(-.105+.07*i)*s,y+b*.085*s,z+.05*s,.017*s,.014*s,.14*s,w,10,smooth=True)
        box(x,y,z+.05*s,.17*s,.1*s,.14*s,mat('#d9c9a4',.8)); box(x,y,z+.19*s,.27*s,.22*s,.03*s,w); ball(x,y,z+.22*s,.09*s,GOLD(),3,smooth=True,sc=(1,1,.85)); cone(x,y,z+.29*s,.008*s,.003,.07*s,GOLD(),6)
def road(c):
    m=[mat(RF[c],.6,noise_amt=.10,scale=18),mat(RF[c],.6,noise_amt=.22,scale=30)]; o=box(0,0,-.02,1.0,.17,.03,mat(RD[c],.8),bevel=0)
    n=9
    for i in range(n+1):
        for j in range(2):
            x=-.5+i/n+(.028 if j else -.028); 
            if abs(x)>.47: continue
            box(x,(-.041 if j else .041),.004,1/n-.012,.074,.026+random.uniform(0,.007),m[(i+j)%2],random.uniform(-.03,.03),.012)
def scene(cat=True): reset(); random.seed(5); world('#bcd3f0',.95); sun(34,-26,3.5,'#fff0d2'); (cat and catcher())
def doble(n,fn,w,cz,px,cx=0,cy=0): # _s_ lleva la sombra; el otro, solo la pieza
    for pre,cat in (('_s_',True),('_o_',False)): scene(cat); fn(); ortho(w,cy,cz,cx); render(pre+n,px,px)
def bala(): reset(); random.seed(5); world('#b9c8e0',.55); sun(38,-38,5.5,'#fff4e0',22); ball(0,0,0,.4,mat('#3a3f4b',.42,0),5,smooth=True); ortho(1,0,0); render('_o_a_bala',110,110)
def go(what):
    k,_,a=what.partition(':')
    if k=='v': c=int(a); doble(f'aldea{c}',lambda:village(c,base=True),1.06,.15,340)
    if k=='c': c=int(a); doble(f'fort{c}',lambda:castle(c,base=True),1.26,.30,420)
    if k=='e': # se inclinan como las casas, para verles la cara
        def ed(): p,b=grupo(); edif(a); cierra(p,b,tilt=0 if a=='canon' else math.radians(-24 if a=='templo' else -16))
        doble('e_'+a,ed,.56,{'canon':.10,'torre':.20,'mercado':.13,'templo':.12,'cuartel':.10,'muralla':.11}[a],220)
    if k=='s': c=int(a); doble(f'sold{c}',lambda:cierra(*(lambda g:(g[0],g[1]))((lambda pb:(soldier(c),pb)[1])(grupo())),tilt=TILT),.62,.19,200)
    if k=='r':
        for i,r in enumerate((0,60,120)):
            scene(False); road(int(a))
            for o in list(bpy.data.objects):
                if o.type=='MESH': o.matrix_world=Matrix.Rotation(math.radians(r+90),4,'Z')@o.matrix_basis
            ortho(1.25,0,0); render(f'road{a}_{i}',250,250)
    if k=='d': doble('dragon',lambda:dragon(0,0,0,1),2.3,.5,560)
    if k=='tok':
        def tok():
            cone(0,0,0,.31,.31,.05,mat('#8a5a30',.55,noise_amt=.25,scale=18),44,bevel=.014); cone(0,0,.05,.268,.268,.012,mat('#fff5da',.7,noise_amt=.04,scale=8),44,bevel=.004)
            for i in range(12): a=i*math.pi/6+.26; ball(math.cos(a)*.29,math.sin(a)*.29,.05,.0105,GOLD(),2,smooth=True)
        doble('ficha',tok,.8,.03,240)
    if k=='a': # canon apuntando a siete rumbos (el resto se consigue en espejo) y la bala
        for i in range(7): doble(f'a_can{i}',lambda:canon(0,0,0,1,math.radians(-90+30*i),.42,TILT),.86,.14,230)
        bala()
if __name__=='__main__' and 'bala' in sys.argv: bala(); sys.argv.remove('bala')
if __name__=='__main__':
    for a in sys.argv[1:]: go(a)
