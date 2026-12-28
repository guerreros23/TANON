# Piezas 3D propias de Valdebruma, hechas con Blender (bpy).
import bpy, bmesh, math, random, sys, os
from mathutils import Vector, Matrix, noise
S3=math.sqrt(3); EL=math.radians(55); K=math.sin(EL); H=math.cos(EL)
OUT=os.path.join(os.environ.get('TANON_OUT') or os.path.join(os.path.dirname(os.path.abspath(__file__)),'out'),'')
def lin(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in c)+(1,)
_m={}
def mat(col,rough=.75,metal=0,emit=0,noise_amt=0,scale=6,col2=None,bump=0,sss=0,coat=0):
    k=(col,rough,metal,emit,noise_amt,scale,col2,bump,coat)
    if k in _m: return _m[k]
    m=bpy.data.materials.new(str(len(_m))); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=lin(col); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if coat: b.inputs['Coat Weight'].default_value=coat
    if emit: b.inputs['Emission Color'].default_value=lin(col2 or col); b.inputs['Emission Strength'].default_value=emit
    if noise_amt or bump:
        tc=nt.nodes.new('ShaderNodeNewGeometry'); n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=5
        nt.links.new(tc.outputs['Position'],n.inputs['Vector'])
        if noise_amt:
            r=nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.36; r.color_ramp.elements[1].position=.64
            c=lin(col); d=lin(col2) if col2 else tuple(x*(1-noise_amt) for x in c[:3])+(1,)
            r.color_ramp.elements[0].color=d; r.color_ramp.elements[1].color=c
            nt.links.new(n.outputs['Fac'],r.inputs['Fac']); nt.links.new(r.outputs['Color'],b.inputs['Base Color'])
        if bump:
            bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.03
            nt.links.new(n.outputs['Fac'],bp.inputs['Height']); nt.links.new(bp.outputs['Normal'],b.inputs['Normal'])
    _m[k]=m; return m
def reset():
    global _m; _m={}
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=40; s.cycles.use_denoising=True; s.cycles.device='CPU'; s.cycles.max_bounces=5
    s.cycles.use_adaptive_sampling=True; s.cycles.adaptive_threshold=.03
    s.render.film_transparent=True; s.view_settings.view_transform='Khronos PBR Neutral'; s.view_settings.exposure=.12
    h=int(os.environ.get('HILOS') or 0) # para repartir varios renders entre los nucleos
    if h: s.render.threads_mode='FIXED'; s.render.threads=h
    s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'; s.render.resolution_percentage=100
    return s
def world(col='#9fc4e8',st=.75):
    w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; b=w.node_tree.nodes['Background']; b.inputs[0].default_value=lin(col); b.inputs[1].default_value=st; return w
def sun(rx=32,ry=-24,st=3.7,col='#ffe6bd',ang=3):
    l=bpy.data.lights.new('sun','SUN'); l.energy=st; l.color=lin(col)[:3]; l.angle=math.radians(ang); o=bpy.data.objects.new('sun',l); o.rotation_euler=(math.radians(rx),math.radians(ry),0); bpy.context.collection.objects.link(o); return o
def area(p,to,size,st,col='#ffffff'):
    l=bpy.data.lights.new('a','AREA'); l.energy=st; l.size=size; l.color=lin(col)[:3]; o=bpy.data.objects.new('a',l); o.location=p; look(o,to); bpy.context.collection.objects.link(o); return o
def point(p,st,col,r=.05):
    l=bpy.data.lights.new('p','POINT'); l.energy=st; l.color=lin(col)[:3]; l.shadow_soft_size=r; o=bpy.data.objects.new('p',l); o.location=p; bpy.context.collection.objects.link(o); return o
def look(o,to): o.rotation_euler=(Vector(to)-Vector(o.location)).to_track_quat('-Z','Y').to_euler()
def ortho(w,cy=0,cz=0,cx=0,el=EL):
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=w; o=bpy.data.objects.new('c',c); t=Vector((cx,cy,cz)); o.location=t+Vector((0,-math.cos(el),math.sin(el)))*30; look(o,t); c.clip_end=100
    bpy.context.collection.objects.link(o); bpy.context.scene.camera=o; return o
def persp(p,to,lens=50):
    c=bpy.data.cameras.new('c'); c.lens=lens; o=bpy.data.objects.new('c',c); o.location=p; look(o,to); c.clip_end=500; bpy.context.collection.objects.link(o); bpy.context.scene.camera=o; return o
def render(name,w,h,samples=None):
    s=bpy.context.scene; s.render.resolution_x=w; s.render.resolution_y=h
    if samples: s.cycles.samples=samples
    s.render.filepath=OUT+name+'.png'; bpy.ops.render.render(write_still=True)
# ---------- mallas ----------
def obj(verts,faces,m,smooth=False,bevel=0,seg=2,loc=(0,0,0),rot=(0,0,0),sc=(1,1,1),mats=None,fm=None):
    me=bpy.data.meshes.new('m'); me.from_pydata([tuple(v) for v in verts],[],faces); me.validate(); me.update()
    o=bpy.data.objects.new('o',me); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=rot; o.scale=sc
    for x in (mats or [m]): me.materials.append(x)
    if fm:
        for p,i in zip(me.polygons,fm): p.material_index=i
    if smooth:
        for p in me.polygons: p.use_smooth=True
    if bevel:
        b=o.modifiers.new('b','BEVEL'); b.width=bevel; b.segments=seg; b.limit_method='ANGLE'; b.angle_limit=math.radians(35)
    return o
def box(x,y,z,w,d,h,m,rot=0,bevel=.01,rx=0,ry=0):
    a,b=w/2,d/2; v=[(-a,-b,0),(a,-b,0),(a,b,0),(-a,b,0),(-a,-b,h),(a,-b,h),(a,b,h),(-a,b,h)]
    return obj(v,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m,bevel=bevel,loc=(x,y,z),rot=(rx,ry,rot))
def cone(x,y,z,r1,r2,h,m,n=8,rot=0,smooth=False,bevel=0,tilt=(0,0),jit=0):
    v=[];f=[]
    for i in range(n):
        a=2*math.pi*i/n; j=1+random.uniform(-jit,jit); v.append((math.cos(a)*r1*j,math.sin(a)*r1*j,random.uniform(-jit,jit)*r1*.4 if jit else 0))
    if r2>0:
        for i in range(n): a=2*math.pi*i/n; v.append((math.cos(a)*r2,math.sin(a)*r2,h))
        f=[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]+[tuple(range(n,2*n)),tuple(reversed(range(n)))]
    else:
        v.append((0,0,h)); f=[(i,(i+1)%n,n) for i in range(n)]+[tuple(reversed(range(n)))]
    o=obj(v,f,m,bevel=bevel,loc=(x,y,z),rot=(tilt[0],tilt[1],rot))
    if smooth:
        for p in o.data.polygons: p.use_smooth=len(p.vertices)<n
    return o
def ball(x,y,z,r,m,sub=2,jit=0,sc=(1,1,1),smooth=False,rot=0,seed=0):
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=r)
    if jit:
        for v in bm.verts: v.co*=1+jit*noise.noise(v.co/r*1.6+Vector((seed*3.1,x*7,y*5)))*1.8
    me=bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); me.materials.append(m)
    if smooth:
        for p in me.polygons: p.use_smooth=True
    o=bpy.data.objects.new('b',me); o.location=(x,y,z); o.scale=sc; o.rotation_euler=(0,0,rot); bpy.context.collection.objects.link(o); return o
def sweep(pts,rad,m,n=12,flat=1,cap=True,smooth=True,sub=6):
    P=[Vector(p) for p in pts]
    def cr(a,b,c,d,t): return .5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)
    Q=[];R=[]
    for i in range(len(P)-1):
        a=P[max(0,i-1)];b=P[i];c=P[i+1];d=P[min(len(P)-1,i+2)]; ra=rad[max(0,i-1)];rb=rad[i];rc=rad[i+1];rd=rad[min(len(P)-1,i+2)]
        for k in range(sub): t=k/sub; Q.append(cr(a,b,c,d,t)); R.append(max(.002,cr(ra,rb,rc,rd,t)))
    Q.append(P[-1]);R.append(rad[-1]); V=[];F=[]; up=Vector((0,0,1)); prev=None
    for i,q in enumerate(Q):
        t=(Q[min(i+1,len(Q)-1)]-Q[max(i-1,0)]).normalized()
        s=t.cross(prev if prev else (up if abs(t.z)<.95 else Vector((0,1,0)))).normalized() if prev is None else (prev-t*prev.dot(t)).normalized()
        prev=s; u=s.cross(t)
        for k in range(n): a=2*math.pi*k/n; V.append(q+s*math.cos(a)*R[i]+u*math.sin(a)*R[i]*flat)
    for i in range(len(Q)-1):
        for k in range(n): F.append((i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k))
    if cap: F+=[tuple(reversed(range(n))),tuple(range((len(Q)-1)*n,len(Q)*n))]
    return obj(V,F,m,smooth=smooth)
def hexv(r,z,rot=0): return [(math.cos(math.radians(60*i-30)+rot)*r,math.sin(math.radians(60*i-30)+rot)*r,z) for i in range(6)]
def hexslab(top,side,r=.965,z0=-.3,z1=0,bump=.02,seed=0,n=26,hf=None,tint=None):
    # losa hexagonal con superficie ondulada
    v=[];f=[];idx={}
    bm=bmesh.new(); ring=[]
    N=n//2; vs={}
    for q in range(-N,N+1):
        for s in range(-N,N+1):
            if abs(q+s)>N: continue
            x=(q+s/2)*r/N; y=s*S3/2*r/N; X,Y=-y,x   # girar 30 grados: punta arriba
            e=max(abs(q),abs(s),abs(q+s))/N; h=(hf(X,Y) if hf else 0)+bump*noise.noise(Vector((X*3,Y*3,seed*7.7)))*min(1,(1-e)*5)
            if e>.99: h-=.035
            vs[(q,s)]=bm.verts.new((X,Y,z1+h))
    for (q,s),a in list(vs.items()):
        b=vs.get((q+1,s));c=vs.get((q,s+1));d=vs.get((q+1,s-1))
        if b and c: bm.faces.new((a,b,c))
        if b and d: bm.faces.new((a,d,b))
    bm.normal_update()
    if sum(fc.normal.z for fc in bm.faces)<0: bmesh.ops.reverse_faces(bm,faces=bm.faces)
    bnd=[e for e in bm.edges if e.is_boundary]; r1=bmesh.ops.extrude_edge_only(bm,edges=bnd)['geom']
    for x in r1:
        if isinstance(x,bmesh.types.BMVert): x.co.z=z0; x.co.x*=.99; x.co.y*=.99
    nt=len(vs); bm.faces.ensure_lookup_table(); me=bpy.data.meshes.new('h'); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    me.materials.append(top); me.materials.append(side)
    for p in me.polygons: p.use_smooth=True; p.material_index=0 if abs(p.normal.z)>.3 else 1
    if sum(p.normal.z*p.area for p in me.polygons)<0: me.flip_normals()
    o=bpy.data.objects.new('h',me); bpy.context.collection.objects.link(o); return o
def catcher(size=8,z=0):
    o=obj([(-size,-size,z),(size,-size,z),(size,size,z),(-size,size,z)],[(0,1,2,3)],mat('#ffffff')); o.is_shadow_catcher=True; return o
def off(): # punto al azar en la zona decorable
    return random.uniform(-.7,.7),random.uniform(-.7,.8)
def clear(x,y,m=0): # deja libre la ficha del numero y los bordes
    e=max(abs(x)*2/S3,abs(x)/S3+abs(y)); return e<.80-m and (x*x+((y+.36)*1.0)**2)**.5>.35+m
# ---------- objetos ----------
G1=['#2f7d3a','#3b8f41','#23692f','#4a9a43']
def pine(x,y,z,s,c=None,snow=0):
    c=c or random.choice(G1); m=mat(c,.85,noise_amt=.3,scale=14); cone(x,y,z,.022*s,.018*s,.12*s,mat('#6b4327'),6)
    for i,(r,h,b) in enumerate([(.15,.17,.07),(.12,.16,.16),(.082,.15,.25)]): cone(x,y,z+b*s,r*s,0,h*s*1.15,m,9,random.random()*3,jit=.09,smooth=False)
def oak(x,y,z,s,c=None):
    m=mat(c or random.choice(['#5fae3e','#4c9c3a','#7dbb48']),.85,noise_amt=.28,scale=10); cone(x,y,z,.025*s,.018*s,.13*s,mat('#6b4327'),6)
    ball(x,y,z+.19*s,.105*s,m,2,.25); ball(x+.055*s,y-.03*s,z+.16*s,.07*s,m,2,.25); ball(x-.05*s,y+.01*s,z+.24*s,.065*s,m,2,.25)
def rock(x,y,z,s,c='#8d95a3',f=(1,1,.8)): return ball(x,y,z,s,mat(c,.9,noise_amt=.25,scale=9,bump=.4),2,.42,f,rot=random.random()*6,seed=random.random()*9)
def crystal(x,y,z,r,h,m,tilt=(0,0),n=6):
    v=[];
    for i in range(n): a=2*math.pi*i/n; v.append((math.cos(a)*r*.72,math.sin(a)*r*.72,0))
    for i in range(n): a=2*math.pi*i/n; v.append((math.cos(a)*r,math.sin(a)*r,h*.62))
    v.append((r*.15,0,h)); f=[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]+[(n+i,n+(i+1)%n,2*n) for i in range(n)]+[tuple(reversed(range(n)))]
    return obj(v,f,m,bevel=r*.06,seg=1,loc=(x,y,z),rot=(tilt[0],tilt[1],random.random()*3))
WOOD=lambda:mat('#7b4a28',.8,noise_amt=.35,scale=20); STONE=lambda:mat('#b9b6ad',.9,noise_amt=.18,scale=14,bump=.35); PLAS=lambda:mat('#f1e4c6',.9,noise_amt=.08,scale=9)
GOLD=lambda:mat('#f0b440',.28,1); DARK=lambda:mat('#241a16',.9)
def house(x,y,z,w,d,h,roof,rot=0,ch=True,win=True):
    M=Matrix.Translation((x,y,z))@Matrix.Rotation(rot,4,'Z'); par=bpy.data.objects.new('e',None); bpy.context.collection.objects.link(par); par.matrix_world=M; os_=[]
    os_.append(box(0,0,0,w*1.04,d*1.04,h*.18,STONE(),bevel=.006)); os_.append(box(0,0,h*.18,w,d,h*.82,PLAS(),bevel=.004)); W=WOOD(); t=w*.075
    for sx in (-1,1):
        for sy in (-1,1): os_.append(box(sx*w/2,sy*d/2,h*.18,t,t,h*.82,W,bevel=.002))
        os_.append(box(sx*w/2,0,h*.62,t*.8,d,t*.8,W,bevel=.002))
    for sy in (-1,1): os_.append(box(0,sy*d/2,h*.62,w,t*.8,t*.8,W,bevel=.002)); 
    rh=w*.72; e=w*.17; a=w/2+e; b=d/2+e*.8; th=.028*w/.2
    v=[(-a,-b,-e*.9),(0,-b,rh),(a,-b,-e*.9),(-a,b,-e*.9),(0,b,rh),(a,b,-e*.9)]; v+=[(p[0],p[1],p[2]+th*1.5) for p in v]
    os_.append(obj(v,[(0,3,4,1),(1,4,5,2),(6,7,10,9),(7,8,11,10),(0,1,7,6),(1,2,8,7),(3,9,10,4),(4,10,11,5),(0,6,9,3),(2,5,11,8)],roof,bevel=.005,loc=(0,0,h)))
    # hileras de tejas
    for i in range(1,4):
        f_=i/4; 
        for sx in (-1,1):
            p=Vector((sx*a*(1-f_),0,h-e*.9+(rh+e*.9)*f_+th*1.6)); q=box(p.x,p.y,p.z,th*.7,2*b*.99,th*.55,roof,bevel=.002); q.rotation_euler=(0,sx*math.atan2(rh+e*.9,a),0); os_.append(q)
    v=[(-w/2,-d/2,0),(w/2,-d/2,0),(0,-d/2,rh*.98),(-w/2,d/2,0),(w/2,d/2,0),(0,d/2,rh*.98)]; os_.append(obj(v,[(0,1,2),(5,4,3)],PLAS(),loc=(0,0,h)))
    os_.append(box(0,-d/2-.002,0,w*.24,.012,h*.62,mat('#4a2a17'),bevel=.003))
    if win:
        g=mat('#ffd98a',.5,emit=1.6,col2='#ffb84d')
        for sx in (-1,1): os_.append(box(sx*w*.3,-d/2-.002,h*.42,w*.13,.01,h*.26,g,bevel=.002)); os_.append(box(w/2+.001,sx*d*.22,h*.40,.01,d*.14,h*.26,g,bevel=.002))
        os_.append(box(0,-d/2-.002,h+rh*.22,w*.12,.01,w*.13,g,bevel=.002))
    if ch: os_.append(box(w*.2,d*.2,h+rh*.35,w*.13,w*.13,rh*.75,STONE(),bevel=.004))
    for o in os_: o.parent=par
    return par
def tower(x,y,z,r,h,roof=None,n=14,st=None,win=True,rh=None):
    st=st or STONE(); cone(x,y,z,r*1.12,r,h*.12,st,n,bevel=.004); cone(x,y,z+h*.12,r,r*.94,h*.76,st,n,bevel=.002); cone(x,y,z+h*.86,r*.94,r*1.2,h*.06,st,n); cone(x,y,z+h*.92,r*1.2,r*1.2,h*.06,st,n)
    if roof: cone(x,y,z+h*.98,r*1.36,0,(rh or r*2.9),roof,n,bevel=.003); cone(x,y,z+h*.98+(rh or r*2.9)*.96,r*.06,r*.06,r*.5,GOLD(),6)
    else:
        for i in range(n//2): a=2*math.pi*i/(n//2); box(x+math.cos(a)*r*1.08,y+math.sin(a)*r*1.08,z+h*.97,r*.38,r*.25,r*.4,st,a+math.pi/2,.004)
    if win:
        for a in (-1.9,-1.1): box(x+math.cos(a)*r*.97,y+math.sin(a)*r*.97,z+h*.55,r*.22,.012,h*.13,mat('#ffd98a',.5,emit=1.6,col2='#ffb84d'),a+math.pi/2,.002)
def flag(x,y,z,h,c,s=1,d=1):
    cone(x,y,z,.008*s,.006*s,h,mat('#5a3a20'),6); ball(x,y,z+h,.014*s,GOLD(),1,smooth=True); V=[];F=[];n=8
    for i in range(n+1):
        t=i/n
        for k in (0,1): V.append((d*t*.17*s,math.sin(t*6)*.018*s,-k*.1*s+(.03*s*t if k else -.02*s*t)))
    for i in range(n): F.append((2*i,2*i+2,2*i+3,2*i+1))
    o=obj(V,F,c,smooth=True,loc=(x,y,z+h-.012*s)); m=o.modifiers.new('s','SOLIDIFY'); m.thickness=.006*s; return o
FLAP=[((.38),(.5),(.18),(.06)),((.14),(.1),(-.04),(-.02)),((-.08),(-.42),(-.4),(-.14))]
def dragon(x=0,y=0,z=0,s=1,body='#c3202f',fly=False,rot=0,flap=0):
    par=bpy.data.objects.new('dr',None); bpy.context.collection.objects.link(par); before=set(bpy.data.objects)
    B=mat(body,.42,noise_amt=.35,scale=26,bump=.5,coat=.3); BL=mat('#f2b563',.6,noise_amt=.2,scale=20); MB=mat('#8d1226',.55,noise_amt=.3,scale=8); BN=mat('#f4e8cd',.5)
    if fly: spine=[(-.95,.25,.12),(-.7,.12,.0),(-.4,.02,.0),(-.1,0,.05),(.18,0,.1),(.4,-.02,.22),(.58,-.05,.3),(.72,-.08,.26)]; rr=[.008,.03,.07,.145,.155,.085,.062,.07]
    else: spine=[(-.52,-.42,.03),(-.68,-.12,.04),(-.52,.16,.08),(-.24,.16,.2),(0,.06,.32),(.16,-.02,.52),(.12,-.1,.74),(.17,-.26,.84)]; rr=[.008,.035,.07,.15,.185,.11,.075,.08]
    sweep(spine,rr,B,14)
    hd=Vector(spine[-1]); dirv=Vector((.85,-.2,-.12)) if fly else Vector((.35,-.85,-.32)); dirv.normalize(); side=dirv.cross(Vector((0,0,1))).normalized(); up=side.cross(dirv)
    sweep([hd-dirv*.05,hd+dirv*.06,hd+dirv*.16,hd+dirv*.25],[.07,.092,.062,.036],B,12)
    sweep([hd-dirv*.02-up*.05,hd+dirv*.1-up*.075,hd+dirv*.2-up*.075],[.05,.045,.024],BL,10)
    for sd in (-1,1):
        p=hd+side*sd*.05+up*.055; sweep([p,p-dirv*.1+up*.06+side*sd*.03,p-dirv*.2+up*.15+side*sd*.04],[.026,.018,.003],BN,8)
        e=hd+dirv*.07+side*sd*.068+up*.04; ball(e.x,e.y,e.z,.021,mat('#ffe04a',.3,emit=3,col2='#ffcf30'),2,smooth=True); q=e+dirv*.008+side*sd*.013; ball(q.x,q.y,q.z,.010,DARK(),1,smooth=True)
        q=hd+dirv*.24+side*sd*.018+up*.02; ball(q.x,q.y,q.z,.008,DARK(),1)
    for i in range(1,len(spine)-1):
        for t in (0,.5):
            a=Vector(spine[i]).lerp(Vector(spine[i+1]),t); r=rr[i]*(1-t)+rr[i+1]*t; tn=(Vector(spine[i+1])-Vector(spine[i])).normalized(); u=(Vector((0,.5 if not fly and i>3 else 0,1))-tn*tn.dot(Vector((0,.5 if not fly and i>3 else 0,1)))).normalized(); q=a+u*r*.9; o=cone(0,0,0,.03+r*.12,0,.06+r*.35,BN,5); o.location=q; o.rotation_euler=u.to_track_quat('Z','Y').to_euler()
    sh=Vector((.06,.05,.1)) if fly else Vector((-.04,.12,.44))
    for sd in (-1,1):
        if fly: fz=FLAP[flap]; J=[sh+Vector((0,sd*.1,.08)),sh+Vector((.12,sd*.45,fz[0])),sh+Vector((.02,sd*1.02,fz[1])),sh+Vector((-.32,sd*.86,fz[2])),sh+Vector((-.46,sd*.52,fz[3])),sh+Vector((-.42,sd*.12,.02))]
        else: J=[sh+Vector((sd*.1,0,.02)),sh+Vector((sd*.36,.1,.42)),sh+Vector((sd*.84,.12,.5)),sh+Vector((sd*.82,.05,.08)),sh+Vector((sd*.58,.02,-.1)),sh+Vector((sd*.24,.05,-.16))]
        sweep([J[0],J[1]],[.045,.03],B,8,sub=3); sweep([J[1],J[2]],[.03,.008],B,8,sub=3)
        for t in (3,4): sweep([J[1],(J[1]+J[t])/2+Vector((0,0,.05)),J[t]],[.022,.015,.005],B,6,sub=3)
        V=[];F=[]; n=7
        edge=[J[2],J[3],J[4],J[5]]; tip=[]
        for i in range(3):
            for k in range(n):
                t=k/n; q=edge[i].lerp(edge[i+1],t); q=q.lerp(J[1],.24*math.sin(math.pi*t)); tip.append(q)
        tip.append(edge[3]); V=[J[1]]+[ (J[1]+q)/2+Vector((0,.02,-.02)) for q in tip]+tip; m_=len(tip)
        for i in range(m_-1): F+= [(0,1+i,2+i),(1+i,1+m_+i,2+m_+i,2+i)]
        V.append(J[0]); F.append((0,m_,2*m_,len(V)-1)); w=obj(V,F,MB,smooth=True); md=w.modifiers.new('s','SOLIDIFY'); md.thickness=.012
        c=cone(0,0,0,.016,0,.07,BN,6); c.location=J[1]; 
        if fly: sweep([sh+Vector((-.1,sd*.1,-.08)),sh+Vector((-.24,sd*.15,-.2)),sh+Vector((-.4,sd*.12,-.22))],[.06,.04,.025],B,8)
        else:
            sweep([(-.2+sd*.02,.12+sd*.14 if sd<0 else .2,.2),(-.16+sd*.2,-.04,.16),(-.12+sd*.22,-.02,.04),(-.1+sd*.24,-.14,.025)],[.1,.085,.05,.04],B,10)
            sweep([(.08+sd*.12,-.02,.42),(.1+sd*.17,-.14,.26),(.1+sd*.16,-.1,.08),(.11+sd*.17,-.2,.03)],[.07,.05,.038,.034],B,10)
            for k in (-1,0,1): c=cone(.11+sd*.17+k*.026,-.225,.02,.012,0,.05,BN,5); c.rotation_euler=(math.radians(100),0,0)
    if not fly: sweep([(.03,-.1,.25),(.17,-.13,.5),(.14,-.175,.7),(.17,-.31,.79)],[.09,.075,.052,.03],BL,10)
    for o in set(bpy.data.objects)-before:
        if o is not par and o.parent is None: o.parent=par
    par.location=(x,y,z); par.scale=(s,s,s); par.rotation_euler=(0,0,rot); return par
PC=['#d8262f','#2c63e0','#efe6d0','#f0801a','#17b8a8','#ee5aa8']
