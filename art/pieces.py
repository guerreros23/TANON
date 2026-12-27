from tiles import *
RF=['#cf2430','#2a5fe0','#e9dcbc','#ee7a14','#12b0a0','#ea4f9f']
def rm(c): return mat(RF[c],.6,noise_amt=.18,scale=22)
def village(c,x=0,y=0,z=0,s=1):
    r=rm(c); house(x+.02,y+.09*s,z,.2*s,.24*s,.15*s,r,.35); house(x-.15*s,y-.05*s,z,.15*s,.18*s,.11*s,r,-.5); house(x+.17*s,y-.09*s,z,.14*s,.16*s,.1*s,r,.9,ch=False); flag(x+.0,y-.06*s,z,.42*s,mat(RF[c],.6),1.1*s)
    oak(x-.02*s,y-.17*s,z,.45*s); pine(x+.22*s,y+.1*s,z,.55*s)
def castle(c,x=0,y=0,z=0,s=1):
    r=rm(c); st=STONE(); 
    for a,b in [(-1,1),(1,1)]: tower(x+a*.21*s,y+b*.16*s,z,.066*s,.3*s,r)
    box(x,y+.16*s,z,.4*s,.05*s,.19*s,st); 
    for a in (-1,1): box(x+a*.21*s,y,z,.05*s,.3*s,.19*s,st)
    tower(x+.02*s,y+.05*s,z,.115*s,.42*s,r); 
    box(x,y-.16*s,z,.42*s,.05*s,.17*s,st)
    for i in range(-3,4): box(x+i*.055*s,y-.165*s,z+.17*s,.03*s,.045*s,.03*s,st,bevel=.003)
    for a in (-1,1): tower(x+a*.21*s,y-.16*s,z,.07*s,.26*s,r)
    box(x,y-.19*s,z,.11*s,.02*s,.125*s,DARK(),bevel=.004); box(x,y-.2*s,z+.125*s,.14*s,.02*s,.02*s,WOOD(),bevel=.003)
    for a in (-1,1): o=box(x+a*.1*s,y-.192*s,z+.06*s,.045*s,.006,.1*s,mat(RF[c],.7),bevel=.001)
    flag(x+.02*s,y+.05*s,z+.42*s+.32*s,.2*s,mat(RF[c],.6),1.2*s)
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
    if k=='templo':
        w=mat('#f3eee2',.6,noise_amt=.08,scale=10); 
        for i in range(3): box(x,y,z+i*.018*s,(.32-.03*i)*s,(.26-.03*i)*s,.02*s,w)
        for i in range(4):
            for b in (-1,1): cone(x+(-.105+.07*i)*s,y+b*.085*s,z+.05*s,.017*s,.014*s,.14*s,w,10,smooth=True)
        box(x,y,z+.05*s,.17*s,.1*s,.14*s,mat('#d9c9a4',.8)); box(x,y,z+.19*s,.27*s,.22*s,.03*s,w); ball(x,y,z+.22*s,.09*s,GOLD(),3,smooth=True,sc=(1,1,.85)); cone(x,y,z+.29*s,.008*s,.003,.07*s,GOLD(),6)
def road(c):
    st=mat(RF[c],.75,noise_amt=.25,scale=18,bump=.5); dk=mat('#3a2a22',.9); box(0,0,-.01,.74,.17,.035,dk,bevel=.02)
    for i in range(6): 
        for j in range(2): box(-.305+.122*i+random.uniform(-.004,.004),(-.038 if j else .038),.012,.108,.064,.034+random.uniform(0,.008),st,random.uniform(-.05,.05),.014)
def scene(el=EL): reset(); random.seed(5); world('#a9c8ee',.8); sun(); catcher()
def go(what):
    k,_,a=what.partition(':')
    if k=='v': scene(); c=int(a); village(c); ortho(1,0,.17); render(f'aldea{c}',260,260)
    if k=='c': scene(); c=int(a); castle(c); ortho(1.3,.0,.34); render(f'fort{c}',340,340)
    if k=='e': scene(); edif(a); ortho(.7,0,.16); render('e_'+a,210,210)
    if k=='s': scene(); c=int(a); soldier(c); ortho(.7,0,.2); render(f'sold{c}',210,210)
    if k=='r':
        for i,r in enumerate((0,60,120)):
            scene(); road(int(a)); 
            for o in list(bpy.data.objects):
                if o.type=='MESH' and not o.is_shadow_catcher: o.matrix_world=Matrix.Rotation(math.radians(r+90),4,'Z')@o.matrix_basis
            ortho(1,0,0); render(f'road{a}_{i}',200,200)
    if k=='d': scene(); dragon(0,0,0,1); ortho(2.3,0,.5); render('dragon',560,560,64)
    if k=='tok':
        scene(); cone(0,0,0,.31,.31,.05,mat('#6b4327',.6,noise_amt=.3,scale=18),40,bevel=.012); cone(0,0,.05,.262,.262,.012,mat('#fbf1d8',.7,noise_amt=.06,scale=8),40,bevel=.004)
        for i in range(8): a=i*math.pi/4+.39; ball(math.cos(a)*.287,math.sin(a)*.287,.05,.013,GOLD(),2,smooth=True)
        ortho(.8,0,.03); render('ficha',220,220)
if __name__=='__main__':
    for a in sys.argv[1:]: go(a)
