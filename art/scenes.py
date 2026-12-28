from icons import *
import bpy
def sky(top,bot,st=1):
    w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; nt=w.node_tree; b=nt.nodes['Background']; b.inputs[1].default_value=st
    g=nt.nodes.new('ShaderNodeTexCoord'); s=nt.nodes.new('ShaderNodeSeparateXYZ'); r=nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color=lin(bot); r.color_ramp.elements[1].color=lin(top); r.color_ramp.elements[0].position=.0; r.color_ramp.elements[1].position=.42
    nt.links.new(g.outputs['Generated'],s.inputs[0]); nt.links.new(s.outputs[2],r.inputs[0]); nt.links.new(r.outputs[0],b.inputs[0])
def stage(top='#4a90d9',bot='#ffe2b0',gc='#5a9e35',gc2='#44872f',hill='#6f9ec0',sc='#ffe6bd',ss=3.6,rx=48,ry=-35,sk=1,hills=True):
    reset(); random.seed(11); bpy.context.scene.render.film_transparent=False; sky(top,bot,sk); sun(rx,ry,ss,sc)
    N=60; V=[];F=[]
    for j in range(N+1):
        for i in range(N+1): x=(i/N-.5)*14; y=(j/N)*12-2.4; V.append((x,y,.25*max(0,(y-1.2)*.3)*(1+noise.noise(Vector((x*.4,y*.4,2))))+.05*noise.noise(Vector((x*1.5,y*1.5,1)))-.02))
    F=[(j*(N+1)+i,j*(N+1)+i+1,(j+1)*(N+1)+i+1,(j+1)*(N+1)+i) for j in range(N) for i in range(N)]; obj(V,F,mat(gc,.95,noise_amt=.3,scale=5,col2=gc2,bump=.6),smooth=True)
    if hills:
        m=mat(hill,1,noise_amt=.12,scale=1.5); 
        for x,h,r in [(-4.6,2.0,2.2),(-2.6,1.5,1.7),(-.6,1.25,1.6),(1.6,1.8,2.0),(3.7,1.45,1.8),(5.4,2.1,2.1)]: cone(x,8.8+random.uniform(-.5,.6),.4,r,0,h*1.5,m,9,random.random()*3,jit=.14)
def shot(n,w=400,h=300,p=(0,-3.1,1.05),to=(0,.2,.42),lens=46,sp=44): persp(p,to,lens); render(n,w,h,sp)
def forest(n,x0,x1,y0,y1,s0=1.8,s1=3,av=None,cs=None):
    for _ in range(n):
        x,y=random.uniform(x0,x1),random.uniform(y0,y1)
        if av and av(x,y): continue
        pine(x,y,.0+max(0,(y-1.2)*.075),random.uniform(s0,s1),random.choice(cs) if cs else None)
def bolt(P,w=.03,c='#cfe6ff',e=9):
    m=mat(c,.5,emit=e,col2='#9fd0ff'); sweep(P,[w]*(len(P)-1)+[w*.2],m,6,sub=1,smooth=False)
def zig(a,b,n=7,am=.14):
    A,B=Vector(a),Vector(b); return [A.lerp(B,i/n)+Vector((random.uniform(-am,am),0,random.uniform(-am,am)*.3))*(0 if i in(0,n) else 1) for i in range(n+1)]
def fire(x,y,z,s):
    for i in range(9):
        a=random.random()*6; r=random.uniform(0,.12)*s; h=random.uniform(.18,.42)*s; c,e=random.choice([('#ff7a00',.75),('#ffb400',.85),('#f24a00',.7)]); xx=x+math.cos(a)*r; yy=y+math.sin(a)*r; sweep([(xx,yy,z),(xx+random.uniform(-.03,.03)*s,yy,z+h*.35),(xx+random.uniform(-.05,.05)*s,yy,z+h)],[.05*s,.06*s,.002],mat(c,.6,emit=e,col2=c),7)
    point((x,y-.2,z+.3*s),12*s,'#ff8a30',.1)
def wheat(x0,x1,y0,y1,d,c=('#f7bf2c','#eaa51e','#ffd24d'),av=None,h0=.2):
    ear=[mat(k,.7) for k in c]; st=mat('#b98a2a' if c[0]=='#f7bf2c' else '#6f5a35',.8); y=y0
    while y<y1:
        x=x0
        while x<x1:
            a,b=x+random.uniform(-d,d)*.35,y+random.uniform(-d,d)*.35
            if not (av and av(a,b)):
                h=h0*random.uniform(.8,1.2); t=(random.uniform(-.15,.15),random.uniform(-.1,.25)); cone(a,b,0,.007,.006,h,st,3,tilt=t); ball(a+t[1]*h,b-t[0]*h,h,.026,random.choice(ear),1,sc=(.8,.8,2.1))
            x+=d
        y+=d
def orc(x,y,s,r=0):
    b=set(bpy.data.objects); p=bpy.data.objects.new('o',None); bpy.context.collection.objects.link(p); g=mat('#6f9a3a',.7,noise_amt=.2,scale=14); L=mat('#4a3322',.8); bn=mat('#f3e7cc',.5)
    for a in (-1,1): cone(a*.05,0,0,.04,.035,.12,L,8); ball(a*.115,0,.26,.045,mat('#5a5f66',.4,.8),1); cone(a*.14,-.02,.1,.03,.035,.16,g,8); cone(a*.03,-.085,.335,.011,0,.05,bn,5); ball(a*.03,-.077,.395,.011,mat('#ffd23a',.4,emit=2,col2='#ffd23a'),1); cone(a*.07,0,.38,.02,0,.08,g,5,tilt=(0,a*1.2))
    cone(0,0,.11,.09,.1,.17,L,10,smooth=True); ball(0,-.01,.37,.083,g,2,sc=(1,.95,.9),smooth=True); cone(.16,-.04,.02,.011,.011,.46,WOOD(),6); 
    for a in (-1,1): o=box(.16+a*.045,-.04,.38,.07,.015,.11,mat('#9aa0a8',.35,.9),0,.01)
    for o in set(bpy.data.objects)-b:
        if o is not p and o.parent is None:o.parent=p
    p.location=(x,y,0); p.scale=(s,)*3; p.rotation_euler=(0,0,r)
def circle(moon=False,cy=.7):
    ST=mat('#8e90b8',.9,noise_amt=.3,scale=7,bump=.5)
    for i in range(9): a=i*2*math.pi/9+.35; box(math.cos(a)*1.0,cy+math.sin(a)*.8,-.02,.2,.13,random.uniform(.55,.85),ST,a+1.57,.025,random.uniform(-.06,.06),0)
    for r,h,x in [(.1,.55,0),(.07,.36,.16),(.06,.3,-.15)]: crystal(x,cy,0,r,h,mat('#a45bff',.1,emit=.9,col2='#7a2cff'),(0,x*1.6))
    point((0,cy-.35,.4),14,'#8a5cff',.1)
def disc(x,y,z,r,c,e): 
    o=cone(0,0,0,r,r,.02,mat(c,1,emit=e,col2=c),48); o.location=(x,y,z); o.rotation_euler=(math.pi/2,0,0); return o
S={}
def sc(f): S[f.__name__]=f; return f
# ----- cartas -----
@sc
def c_mercenarios(): stage('#3f4f9a','#ff9a5a','#8a7a45','#6d6036','#6a5a90','#ffc890',3.6); [soldier(c,x,y,0,2.0,r) for c,x,y,r in [(3,-.62,.15,.15),(0,0,-.2,0),(1,.62,.15,-.15)]]; flag(-1.05,.8,0,1.5,mat('#c4232f',.7),3); flag(1.0,.8,0,1.5,mat('#c4232f',.7),3); shot('c_mercenarios',p=(0,-3,.8),to=(0,.1,.5))
@sc
def c_rayo(): stage('#1c2348','#5a6aa8','#3a5f45','#2b4a38','#39466f','#a9b8ff',1.6,sk=.7); castle(1,0,.5,0,2.0); random.seed(4); P=zig((.5,.45,2.6),(.04,.5,1.55)); bolt(P,.035); bolt(zig(P[3],(1.0,.4,1.5),5,.09),.016); bolt(zig(P[4],(-.6,.4,1.2),5,.09),.014); point((0,.1,1.7),40,'#a8ccff',.1); shot('c_rayo',p=(0,-3.4,1.1),to=(0,.4,.95))
@sc
def c_incendio(): stage('#2a2346','#d8622a','#5a4a30','#40331f','#4a3350','#ffa060',2,sk=.7); W=mat('#3d2a20',.9,noise_amt=.4,scale=14); [box(random.uniform(-.1,.1),-1+i*.26,0,.9,.18,.06,W,random.uniform(-.15,.15),.01) for i in range(11)]; [fire(x,y,.05,s) for x,y,s in [(-.3,.1,1.5),(.35,.35,1.8),(0,.85,1.6),(-.35,1.2,1.7)]]; shot('c_incendio',to=(0,.3,.4))
@sc
def c_espia():
    stage('#0e1638','#33508a','#2c4a48','#213a3c','#22305a','#b8caff',2.8,rx=40,ry=35,sk=.6); disc(1.5,7,3.0,.55,'#fff1c4',2.4); house(-1.0,.9,0,.8,.8,.6,mat('#5a3550',.8),.4); m=mat('#2b2d4a',.85,noise_amt=.3,scale=6); cone(.25,0,0,.36,.12,.8,m,16,smooth=True); ball(.25,0,.9,.2,m,3,sc=(1,1,1.15),smooth=True); ball(.25,-.085,.87,.14,mat('#07070f',1),3,smooth=True); [ball(.25+a*.05,-.215,.89,.022,mat('#ffd23a',.5,emit=4,col2='#ffd23a'),2) for a in (-1,1)]; sword(.6,-.18,.42,.6,.5); cone(-.35,-.15,0,.17,.17,.38,WOOD(),14,bevel=.02); point((-.55,-.2,.6),6,'#ffb45a'); shot('c_espia',to=(0,.1,.55))
@sc
def c_cosecha():
    stage('#58a8e0','#ffe9b0','#c99a3a','#a87a2a'); trigo(); [setattr(o,'scale',tuple(q*1.7 for q in o.scale)) or setattr(o,'location',Vector(o.location)*1.7) for o in list(bpy.data.objects) if o.type=='MESH' and o.data.materials and max(o.dimensions)<1 and abs(o.location.x)<.6 and abs(o.location.y)<.6]; wheat(-2.5,2.5,.9,2.6,.16,h0=.35); [ball(random.uniform(-1.3,1.3),random.uniform(-.5,.3),random.uniform(.2,1.4),random.uniform(.012,.03),mat('#ffe27a',.3,emit=4,col2='#ffd24a'),1) for _ in range(34)]; shot('c_cosecha',p=(0,-2.7,.9),to=(0,.1,.6))
@sc
def c_silbato():
    stage('#2c3f7c','#f2a06a','#6a5a50','#4d413b','#5a5080','#ffcf9a',3.2); rock(0,.1,-.05,.62,'#7d7f8c',(1.3,1,.6)); b=mat('#f5ead0',.45,noise_amt=.12,scale=8,bump=.3); sweep([(-.62,-.15,.5),(-.2,-.2,.62),(.25,-.2,.62),(.62,-.15,.52)],[.1,.085,.09,.12],b,16); [ball(-.25+i*.17,-.29,.655,.03,DARK(),2,sc=(1,.5,1)) for i in range(4)]; [sweep([(x-.02,-.31,.58),(x,-.2,.735),(x+.02,-.05,.6)],[.014]*3,mat('#b5322c',.7),6) for x in (-.42,-.38,.44)]; flag(.52,-.2,.3,.3,mat('#b5322c',.7),1.6); dragon(-.55,3.2,1.35,.75,fly=True,rot=-.5); shot('c_silbato',p=(0,-2.7,1.0),to=(0,.1,.72))
@sc
def c_escudo():
    stage('#2a2f78','#a98ae0','#5a8a50','#426c40','#5a55a0','#e0d0ff',2.4); village(2,0,.4,0,2.0); g=bpy.data.materials.new('d'); g.use_nodes=True; nt=g.node_tree; nt.nodes.clear(); o=nt.nodes.new('ShaderNodeOutputMaterial'); mx=nt.nodes.new('ShaderNodeMixShader'); t=nt.nodes.new('ShaderNodeBsdfTransparent'); e=nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value=lin('#8fb4ff'); e.inputs[1].default_value=2.4; f=nt.nodes.new('ShaderNodeLayerWeight'); f.inputs[0].default_value=.28; nt.links.new(f.outputs['Facing'],mx.inputs[0]); nt.links.new(t.outputs[0],mx.inputs[1]); nt.links.new(e.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],o.inputs[0]); ball(0,.4,0,1.0,g,4,smooth=True)
    for i in range(8): a=i*.785; box(math.cos(a)*1.05,.4+math.sin(a)*1.05,0,.1,.1,.2,mat('#c9c7ff',.2,emit=2,col2='#a99bff'),a)
    shot('c_escudo',p=(0,-3.4,1.2),to=(0,.3,.5))
@sc
def c_ingenieros():
    stage('#4a90d9','#ffe9c0','#6f9a45','#557c38'); st=mat('#cfc3a4',.85,noise_amt=.25,scale=9,bump=.5)
    for j in range(11):
        for i in range(4): 
            if j<8 or i<2: box(-.36+i*.24+(j%2)*.05,-1.3+j*.27,-.01,.22,.24,.07,st,random.uniform(-.05,.05),.02)
    W=WOOD(); box(.95,.8,0,.12,.12,1.5,W); box(.55,.8,1.42,1.3,.1,.1,W,0,.01,0,-.12); box(.0,.8,.86,.012,.012,.62,DARK(),bevel=0); box(0,.8,.6,.3,.3,.26,st,.4,.03); [box(-.95+.02*i,.45+.0*i,.0+i*.17,.42,.3,.16,st,i*.25,.02) for i in range(3)]; soldier(3,.62,-.15,0,1.7,-.5); shot('c_ingenieros',p=(0,-3.2,1.35),to=(0,.2,.55))
@sc
def c_reliquia():
    stage('#1a1440','#4a3a80','#4a4468','#38334f','#2a2550','#fff0c0',1,sk=.45,hills=False); st=mat('#8d8aa8',.85,noise_amt=.25,scale=6,bump=.5); [cone(0,.3,i*.1,.72-.13*i,.7-.13*i,.1,st,8,bevel=.015) for i in range(3)]; cone(0,.3,.3,.26,.22,.28,st,8,bevel=.02); g=GOLD(); cone(0,.3,.58,.15,.045,.09,g,28,smooth=True); cone(0,.3,.66,.035,.03,.13,g,16,smooth=True); ball(0,.3,.73,.055,mat('#e0243a',.1,coat=1),3,smooth=True); cone(0,.3,.78,.06,.2,.13,g,32,smooth=True); cone(0,.3,.91,.2,.215,.15,g,32,smooth=True); [ball(math.cos(a)*.212,.3+math.sin(a)*.212,.97,.028,mat(['#2f6bf0','#e0243a'][k%2],.1,coat=1),2,smooth=True) for k,a in enumerate([i*.7-2.6 for i in range(5)])]; ball(0,.3,1.06,.1,mat('#fff2b0',.3,emit=5,col2='#ffe28a'),3); point((0,.0,1.4),30,'#ffe0a0',.1); point((0,-.9,1.3),16,'#ffe8c0',.3)
    for x in (-1.15,1.15): cone(x,1.0,0,.17,.15,2.2,st,12,smooth=True); cone(x,.95,0,.04,.04,0.001,g,6)
    [ball(random.uniform(-.8,.8),random.uniform(-.2,.6),random.uniform(.7,1.6),random.uniform(.008,.02),mat('#ffe27a',.3,emit=5,col2='#ffd24a'),1) for _ in range(26)]; shot('c_reliquia',p=(0,-2.7,1.15),to=(0,.3,.75))
@sc
def c_canon():
    # el cañonazo: primer plano del cañón, fogonazo y un castillo a lo lejos
    stage('#33408f','#ff9e5a','#6d8a45','#556f36','#6a5a90','#ffc890',3.0,rx=52,ry=-42); castle(1,1.25,4.4,.25,1.75); X,Y=-.42,-.15; canon(X,Y,0,2.05,.30,.40,0,False)
    for x,y,z in ((.2,-.72,.085),(.38,-.7,.085),(.29,-.7,.235)): ball(x,y,z,.088,mat('#3a3f4a',.3,.7),4,smooth=True)
    d=Vector((math.cos(.30)*math.cos(.40),math.sin(.30)*math.cos(.40),math.sin(.40))); o=Vector((X,Y,.165*2.05))+d*.56; random.seed(4); R=lambda k:Vector((random.uniform(-1,1),random.uniform(-1,1),random.uniform(-1,1)))*k
    for i in range(15): # humo, por detras del fuego
        t=random.uniform(.05,.8); q=o+d*t*.62+Vector((0,.22,.05))+R(.2*(t+.35)); ball(q.x,q.y,q.z,random.uniform(.06,.13),mat(random.choice(['#e8ddd2','#cfc4c0','#f6ece0']),1),3,.18,seed=i,smooth=True)
    for i in range(9): # llamaradas en abanico
        a=(i-4)*.17; e=(d+Vector((-d.z*math.sin(a),-.12,d.x*math.sin(a)))).normalized(); L=(.62 if i%2==0 else .42)*(1-abs(i-4)*.09); c=['#ff5a00','#ff8a00','#ffb300'][i%3]; sweep([o,o+e*L*.45,o+e*L],[.05,.062,.004],mat('#2a0800',.6,emit=1.25,col2=c),9)
    for L,r_,c in ((.36,.075,'#ffc21a'),(.22,.06,'#fff0a0')): sweep([o-d*.02+Vector((0,-.05,0)),o+d*L*.45+Vector((0,-.07,0)),o+d*L+Vector((0,-.05,0))],[r_*.7,r_,.005],mat('#2a0800',.6,emit=1.5,col2=c),10)
    q=o+d*1.02; ball(q.x,q.y,q.z+.03,.075,mat('#2c3038',.3,.7),4,smooth=True); point((o.x+d.x*.25,o.y-.4,o.z+.15),16,'#ff9a40',.1); soldier(0,-1.02,.5,0,1.6,.5); shot('c_canon',p=(0,-3.0,1.05),to=(.05,.2,.56))
# ----- eventos -----
E=dict(w=560,h=300)
@sc
def e_tormenta(): stage('#20264a','#5e6f9c','#2f5a38','#23462c','#3a4668','#b0c0ff',1.5,sk=.7); forest(90,-3.2,3.2,-.2,3.4,2.4,4,cs=['#23603a','#2c7044','#1b4d30']); bolt(zig((1.2,3,3.4),(.8,3,.9),8,.2),.035); bolt(zig((-1.6,4,3.4),(-1.9,4,1.2),7,.2),.025); r=mat('#c8d8f5',.4,emit=.5,col2='#c8d8f5'); [box(random.uniform(-2.6,2.6),random.uniform(-1.4,1),random.uniform(.1,2.2),.006,.006,random.uniform(.15,.3),r,0,0,0,.25) for _ in range(190)]; point((.8,2,1.6),60,'#a8ccff',.2); shot('e_tormenta',**E,p=(0,-3.4,1.2),to=(0,.8,.8),lens=38)
@sc
def e_sequia(): stage('#8a9a5a','#e8c878','#7a6035','#5c4627','#8a7f58','#ffe0a0',2.8); wheat(-3,3,-1.1,2.6,.17,('#8a6a34','#6f5228','#a08040'),h0=.4); k=mat('#2a2030',.7); [ (sweep([(x-.13,y,z+.06),(x-.05,y,z+.07),(x,y,z),(x+.05,y,z+.07),(x+.13,y,z+.06)],[.003,.016,.022,.016,.003],k,6,flat=.5)) for x,y,z in [(random.uniform(-2.4,2.4),random.uniform(-.5,2),random.uniform(.8,2.1)) for _ in range(34)]]; W=WOOD(); box(0,.2,0,.06,.06,1.15,W); box(0,.2,.8,.9,.05,.05,W); cone(0,.2,.45,.24,.14,.42,mat('#8a4a3a',.9),10); ball(0,.17,1.05,.16,mat('#d8b070',.9),2,smooth=True); cone(0,.2,1.13,.3,.28,.03,mat('#6a4a28',.9),16); cone(0,.2,1.15,.15,.05,.22,mat('#6a4a28',.9),12); [ball(a*.06,.02,1.07,.022,DARK(),1) for a in (-1,1)]; shot('e_sequia',**E,p=(0,-3.2,1.1),to=(0,.5,.75),lens=38)
@sc
def e_eclipse(): stage('#120c30','#5a2f78','#3d3560','#2c2648','#2a1f4a','#d0b8ff',2.4,sk=.8); circle(); disc(0,8,2.55,.98,'#ffd9a0',3); disc(0,7.8,2.52,.86,'#0a0614',0); shot('e_eclipse',**E,p=(0,-3.6,1.0),to=(0,1,.95),lens=36)
@sc
def e_corderos():
    stage('#58aeea','#fff3cf','#8fd04c','#76b83e',hill='#8fc07a'); random.seed(6)
    for i in range(17):
        y=random.uniform(-.75,2.1); x=random.uniform(-1.0,1.0)*(1.25+y*.55); oveja(x,y,max(0,(y-1.2)*.075)+.0,random.uniform(2.0,2.5)*(.62 if i%4==0 else 1),random.choice([0,math.pi])+random.uniform(-.6,.6),i%3==0,2,i)
    W=mat('#a8713f',.8,noise_amt=.25,scale=8)
    for i in range(13): box(-3.0+i*.5,2.45,0.05,.09,.09,.5,W)
    for z in (.27,.47): box(0,2.45,z,6.4,.05,.07,W)
    house(-1.75,3.0,.1,1.0,1.0,.62,mat('#8a5c38',.8,noise_amt=.25,scale=8),.35); [oak(x,y,.1,s,c) for x,y,s,c in [(1.9,3.0,5.4,'#58b43c'),(2.7,3.4,6.0,'#4a9c36'),(.6,3.6,5.0,'#6cc040')]]
    [flower(random.uniform(-2.2,2.2),random.uniform(-1.1,1.4),random.choice(['#ffffff','#ffd23a','#ff8fc0'])) for _ in range(150)]; shot('e_corderos',**E,p=(0,-3.4,1.35),to=(0,.55,.5),lens=38)
@sc
def e_luna(): stage('#1a1a58','#7a5fd0','#4a4488','#37336a','#3a3580','#d8d0ff',3,sk=.9); circle(); disc(1.3,8,2.75,1.1,'#e6dcff',2.6); [ball(random.uniform(-2.4,2.4),random.uniform(-.8,1.6),random.uniform(.1,1.8),random.uniform(.01,.026),mat('#d8c8ff',.3,emit=4,col2='#b9a0ff'),1) for _ in range(50)]; shot('e_luna',**E,p=(0,-3.6,1.0),to=(0,1,.9),lens=36)
@sc
def e_granero(): stage('#4aa0e6','#fff0c8','#c99a3a','#a87a2a'); av=lambda x,y:(abs(x+1.1)<.55 and abs(y-1.2)<.6) or (abs(x-1.2)<.7 and abs(y-1.1)<.7) or abs(x)<.17; wheat(-3,3,-1.2,2.6,.15,av=av,h0=.34); house(1.2,1.1,0,.85,1.0,.6,mat('#b5322c',.8,noise_amt=.2,scale=8),.3); tower(-1.1,1.2,0,.34,1.05,mat('#b5482f',.8),st=PLAS(),rh=.55); hb=(-1.1,.8,1.05); W=WOOD(); [ (setattr(o,'location',hb),setattr(o,'rotation_euler',(0,a,0))) for a in (.4,1.97,3.54,5.11) for o in (box(0,0,0,.04,.03,.8,W),obj([(-.02,0,.2),(.2,0,.2),(.2,0,.78),(-.02,0,.78)],[(0,1,2,3)],mat('#f7efdc',.9)))]; shot('e_granero',**E,p=(0,-3.4,1.25),to=(0,.6,.6),lens=38)
@sc
def e_feria(): stage('#3f8fe0','#ffe6b8','#6f9a45','#557c38'); [tent(x,y,0,s,mat(a,.8),mat('#fff3d9',.8)) for x,y,s,a in [(-1.15,.7,4.4,'#d8262f'),(.2,1.3,4.8,'#2a5fe0'),(1.35,.6,4.2,'#f0a01a')]]; W=WOOD(); [box(random.uniform(-1.5,1.5),random.uniform(-.7,-.1),0,.17,.17,.15,W,random.random(),.01) for _ in range(9)]; [ball(random.uniform(-1.4,1.4),random.uniform(-.75,-.2),.05,.05,mat(random.choice(['#f28a1c','#d92f2f','#7cc244']),.5),1,smooth=True) for _ in range(26)]; [soldier(c,x,-.15,0,1.25,r) for c,x,r in [(4,-.35,.5),(5,.45,-.5)]]; shot('e_feria',**E,p=(0,-3.3,1.0),to=(0,.4,.65),lens=38)
@sc
def e_tregua(): stage('#6aa8e0','#fff0da','#6f9a45','#557c38',sc='#fff4e0'); [sword(x,.1,.72,1.0,math.pi+a) for x,a in [(-.55,.12),(.55,-.12)]]; flag(0,.5,0,1.65,mat('#fbf7ee',.8),4.6); rock(0,.5,-.05,.3); [soldier(c,x,.6,0,1.9,r) for c,x,r in [(0,-1.25,.9),(1,1.25,-.9)]]; [flower(random.uniform(-2,2),random.uniform(-1,.4),random.choice(['#ffffff','#ffd23a','#f28ab0'])) for _ in range(90)]; shot('e_tregua',**E,p=(0,-3.2,.95),to=(0,.3,.7),lens=38)
@sc
def e_horda(): stage('#5a2840','#f0906a','#7a6a45','#5c4c34','#7a4458','#ffe8d0',3.6,rx=52,ry=-20,sk=.9); random.seed(3); [orc(-1.9+i*.76+(j%2)*.35,j*.8+.1,1.55,random.uniform(-.25,.25)) for j in range(4,-1,-1) for i in range(6)]; [flag(x,1.6,0,2.0,mat('#1d1418',.8),3) for x in (-1.4,.9)]; shot('e_horda',**E,p=(0,-3.0,1.35),to=(0,.5,.6),lens=38)
@sc
def e_levas(): stage('#3a70c0','#ffd9a0','#6f9a45','#557c38'); castle(0,0,1.6,0,3.0); [soldier(0,-1.5+i*.6,-.15-(i%2)*.0,0,1.45,0) for i in range(6)]; [soldier(0,-1.2+i*.6,.4,0,1.45,0) for i in range(5)]; shot('e_levas',**E,p=(0,-3.7,1.2),to=(0,.5,.85),lens=36)
@sc
def e_caravana():
    stage('#5a90d0','#ffe0a8','#c9a868','#a88850','#a88a78'); W=WOOD(); box(0,.2,.32,1.5,.7,.14,W); n=10; V=[];F=[]
    for i in range(9):
        for k in range(n+1): a=math.pi*k/n; q=1+.05*(i%2==0); V.append((-.72+i*.18,.2+math.cos(a)*.4*q,.46+math.sin(a)*.66*q))
    F=[(i*(n+1)+k,(i+1)*(n+1)+k,(i+1)*(n+1)+k+1,i*(n+1)+k+1) for i in range(8) for k in range(n)]; obj(V,F,mat('#f3e6c8',.9,noise_amt=.08,scale=6),smooth=True)
    for x in (-.5,.5):
        for y in (-.2,.6):
            o=cone(0,0,0,.27,.27,.06,W,20,bevel=.01); o.location=(x,y,.27); o.rotation_euler=(math.pi/2,0,0); o=cone(0,0,0,.2,.2,.07,mat('#d8b070',.9),20); o.location=(x,y,.27); o.rotation_euler=(math.pi/2,0,0); o=cone(0,0,0,.06,.05,.11,GOLD(),12); o.location=(x,y,.27); o.rotation_euler=(math.pi/2,0,0)
    [box(-1.25+.22*i,-.3+.1*(i%2),0,.26,.26,.22,W,i*.4,.012) for i in range(3)]; [ball(-1.2+.1*i,-.3+random.uniform(-.1,.1),.26,.05,GOLD(),1,smooth=True) for i in range(6)]; [rock(x,y,0,s,'#b89a70') for x,y,s in [(1.5,.9,.35),(1.9,.4,.2),(-1.9,1.3,.5)]]; [crystal(1.15+.12*i,-.35,0,.05,.2+.06*i,mat('#a45bff',.1,emit=.5,col2='#7a2cff'),(0,.2*i-.2)) for i in range(3)]; soldier(3,.95,.0,0,1.5,.3); shot('e_caravana',**E,p=(.2,-3.2,1.1),to=(0,.2,.55),lens=38)
@sc
def e_vuelo(): stage('#2a3f90','#ffa060','#5a7a45','#446036','#6a5a90','#ffc890',3.4); forest(60,-3.4,3.4,1,3.6,2,3); village(2,-1.3,.7,0,1.6); dragon(.3,1.3,1.42,.95,fly=True,rot=-.45); shot('e_vuelo',**E,p=(0,-3.4,.9),to=(.1,.6,1.05),lens=38)
@sc
def e_humildes(): stage('#141c50','#6a70c0','#3d6a50','#2d5040','#3a4480','#b8c8ff',1.6,sk=.7); [house(x,y,0,s,s*1.1,s*.7,mat(c,.8,noise_amt=.2,scale=8),r) for x,y,s,c,r in [(-1.1,.8,.75,'#7a4a3a',.4),(0,1.2,.9,'#8a5a3a',-.1),(1.15,.7,.7,'#6a4a50',-.4)]]; [point((x,y,.5),9,'#ffb45a') for x,y in [(-.95,.1),(.0,.35),(1.0,.1)]]; disc(-1.6,8,2.75,.3,'#fff4c8',4); [ball(random.uniform(-4.4,4.4),7.9,random.uniform(2.3,4.6),random.uniform(.012,.03),mat('#ffffff',.3,emit=4),1) for _ in range(60)]; forest(26,-3.2,3.2,1.9,3.2,2.4,3.4,cs=['#23603a','#1b4d30']); shot('e_humildes',**E,p=(0,-3.4,1.1),to=(0,.6,.8),lens=38)
# ----- portada -----
def hero(name,w,h,p,to,lens,sp=70):
    stage('#3a63b8','#ffb574','#5f9a3c','#477c33','#6a72a8','#ffd2a0',3.9,rx=56,ry=-48)
    rock(0,1.7,-.25,1.25,'#8a8894',(1.25,1,.72)); castle(0,0,1.65,.5,2.6); village(0,-1.35,.2,0,1.25); village(0,1.55,.0,0,1.15)
    st=mat('#cfc3a4',.85,noise_amt=.25,scale=9); [box(math.sin(t*1.7)*.28,-1.9+t*.62,.0,.36,.11,.03,st,random.uniform(-.08,.08),.02) for t in [i*.21 for i in range(18)]]
    av=lambda x,y: abs(x-math.sin((y+1.9)/.62*1.7)*.28)<.33 or math.hypot(x+1.35,y-.2)<.62 or math.hypot(x-1.55,y)<.58 or math.hypot(x,(y-1.7))<1.25
    forest(230,-5,5,.3,5.5,2.0,3.6,av); forest(26,-3.3,-1.9,-1.4,.4,1.6,2.4,av); forest(16,2.3,3.6,-1.3,.4,1.6,2.4,av); wheat(.45,1.9,-1.75,-.7,.105,av=av,h0=.2); [flower(random.uniform(-1.6,1.6),random.uniform(-1.9,-.5),random.choice(['#ffffff','#ffd23a','#f28ab0'])) for _ in range(80)]
    for a in range(5): box(-1.5+.32*a,-1.25+(a%2)*.1,-.02,.1,.07,.3+.08*(a%3),mat('#8e90b8',.9,noise_amt=.3,scale=7),a,.015) if a<3 else None
    dragon(1.9 if w>h else .75,1.6,2.3 if w>h else 3.05,1.15,fly=True,rot=-2.7); shot(name,w,h,p,to,lens,sp)
if __name__=='__main__':
    for a in sys.argv[1:]:
        if a=='heroH': hero('hero_h',1600,900,(0,-5.6,1.5),(0,1,1.25),36)
        elif a=='heroV': hero('hero_v',900,1250,(0,-6.6,1.6),(0,1,1.45),40)
        elif a=='A': [S[k]() for i,k in enumerate(S) if i%2==0]
        elif a=='B': [S[k]() for i,k in enumerate(S) if i%2==1]
        else: S[a]()
