from kit import *
import numpy as np
import tiles
from PIL import Image, ImageFilter
R=int(sys.argv[1]); reset(); world('#a9c8ee',.8); sun()
C=[(S3*(q+r/2),-1.5*r) for r in range(-R,R+1) for q in range(-R,R+1) if abs(q+r)<=R]; CX=np.array(C)
def metric(x,y): # 1 en el borde de la isla
    dx=np.abs(x[...,None]-CX[:,0]); dy=np.abs(y[...,None]-CX[:,1]); return np.minimum.reduce(np.maximum(dx*2/S3,dx/S3+dy),axis=-1)
W=S3*(2*R+1)+3.2; D=3*R+2+3.4; st=.035; xs=np.arange(-W/2,W/2+st,st); ys=np.arange(-D/2,D/2+st,st); X,Y=np.meshgrid(xs,ys); M=metric(X,Y)
N=np.vectorize(lambda a,b: noise.noise(Vector((a*1.3,b*1.3,3)))*.6+noise.noise(Vector((a*4,b*4,9)))*.25)(X,Y)
m=M+N*.24; t=np.clip((m-1.03)/.42,0,1); Z=-.13-.42*t*t*(3-2*t)+np.where(m>1.0,N*.05,0)
nx,ny=len(xs),len(ys); V=np.stack([X,Y,Z],-1).reshape(-1,3); F=[(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(ny-1) for i in range(nx-1) if Z[j,i]>-.56 or Z[j+1,i+1]>-.56]
sm=mat('#e4cd9d',.95,noise_amt=.22,scale=9,col2='#cdb07c',bump=.8); nt=sm.node_tree; ge=nt.nodes.new('ShaderNodeNewGeometry'); se=nt.nodes.new('ShaderNodeSeparateXYZ'); mr=nt.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value=-.50; mr.inputs[2].default_value=-.41; nt.links.new(ge.outputs['Position'],se.inputs[0]); nt.links.new(se.outputs[2],mr.inputs[0]); nt.links.new(mr.outputs[0],nt.nodes['Principled BSDF'].inputs['Alpha'])
obj(V.tolist(),F,sm,smooth=True)
# meseta de arena: el suelo por donde van los caminos, con el canto de roca
TOP=mat('#f0dcae',.95,noise_amt=.16,scale=8,col2='#dfc58e',bump=.7); CAN=mat('#a88a5e',.95,noise_amt=.35,scale=6,col2='#7f6340',bump=1.2); random.seed(R+40)
vs={}; key=lambda x,y:(round(x*40),round(y*40))
for cx_,cy_ in C:
    pts=[(cx_+math.cos(math.radians(60*i-30))*1.0,cy_+math.sin(math.radians(60*i-30))*1.0) for i in range(6)]
    for i in range(6): e=(key(*pts[i]),key(*pts[(i+1)%6])); vs.setdefault(tuple(sorted(e)),[]).append((pts[i],pts[(i+1)%6],cx_,cy_))
    obj([(x,y,0) for x,y in pts]+[(cx_,cy_,0)],[(i,(i+1)%6,6) for i in range(6)],TOP)
for e,l in vs.items():
    if len(l)>1: continue
    (x0,y0),(x1,y1),cx_,cy_=l[0]; V=[];F=[]; n=9; f=1.03
    for j,(k,z) in enumerate(((1.0,0),(1.022,-.012),(1.04,-.05),(1.05,-.14),(1.075,-.3))):
        for i in range(n+1):
            t=i/n; x=x0+(x1-x0)*t; y=y0+(y1-y0)*t; q=0 if j<2 or i in(0,n) else .018*noise.noise(Vector((x*5,y*5,j*2.1)))
            # se abre desde el centro de la casilla, pero en las esquinas compartidas todas las losas coinciden
            mx,my=x-cx_,y-cy_; V.append((cx_+mx*(k+q),cy_+my*(k+q),z))
    for j in range(4):
        for i in range(n): a=j*(n+1)+i; F.append((a,a+1,a+n+2,a+n+1))
    obj(V,F,None,smooth=True,mats=[TOP,CAN],fm=[0 if q//n<1 else 1 for q in range(len(F))])
for cx_,cy_ in C: # piedrecitas y matas por los bordes de los caminos
    for _ in range(26):
        a=random.random()*6.283; q=random.uniform(.80,.985); x,y=cx_+math.cos(a)*q*1.1,cy_+math.sin(a)*q*1.1
        e=max(abs(x-cx_)*2/S3,abs(x-cx_)/S3+abs(y-cy_))
        if not .945<e<.995: continue
        if random.random()<.6: ball(x,y,.004,random.uniform(.008,.018),mat(random.choice(['#b9a98c','#cfc0a0','#a49a8a']),.9),1,.2,(1,1,.6))
        else: g=mat(random.choice(['#8fb54c','#a3c25a']),.85); [cone(x+random.uniform(-.012,.012),y+random.uniform(-.012,.012),0,.007,0,random.uniform(.03,.05),g,3,tilt=(random.uniform(-.4,.4),random.uniform(-.4,.4))) for _ in range(4)]
random.seed(R)
for _ in range(900*R):
    x=random.uniform(-W/2,W/2); y=random.uniform(-D/2,D/2); q=float(metric(np.array(x),np.array(y)))
    if 1.08<q<1.33: 
        z=-.15-.3*max(0,min(1,(q-1.03)/.42))**1.5
        if random.random()<.16: ball(x,y,z,random.uniform(.05,.13),mat(random.choice(['#8f8b84','#a49a8c','#7d7f86']),.9,noise_amt=.25,scale=9,bump=.4),2,.42,(1,1,.8),seed=random.random()*9)
        elif q<1.2 and random.random()<.3: 
            g=mat(random.choice(['#6d9f3c','#88b04a']),.85,noise_amt=.3,scale=12); ball(x,y,z+.03,random.uniform(.05,.09),g,1,.3)
        elif q<1.2 and random.random()<.16:
            h=random.uniform(.3,.42); a=random.uniform(-.1,.1); sweep([(x,y,z),(x+a*.5,y,z+h*.5),(x+a,y-.02,z+h)],[.022,.016,.013],mat('#8a5f3a',.8),6,sub=3)
            for k in range(7): b=k*.9; sweep([(x+a,y-.02,z+h),(x+a+math.cos(b)*.08,y-.02+math.sin(b)*.08,z+h+.035),(x+a+math.cos(b)*.17,y-.02+math.sin(b)*.17,z+h-.05)],[.012,.026,.004],mat('#4d9a3a',.8),4,flat=.35,sub=3)
def boat(x,y,r,s=1):
    par=bpy.data.objects.new('b',None); bpy.context.collection.objects.link(par); b=set(bpy.data.objects); W_=mat('#8a5128',.7,noise_amt=.3,scale=16); sweep([(-.26,0,.05),(-.16,0,.0),(0,0,-.01),(.16,0,.0),(.27,0,.07)],[.015,.08,.1,.08,.01],W_,12,flat=.6); box(0,0,.045,.26,.13,.02,mat('#3a2416',.9),bevel=.01); box(-.05,0,.05,.03,.17,.02,W_); box(.08,0,.05,.03,.16,.02,W_)
    for o in set(bpy.data.objects)-b:
        if o.parent is None:o.parent=par
    par.location=(x,y,-.44); par.scale=(s,)*3; par.rotation_euler=(0,0,r)
ex=S3*R+.86
for k in range(9): box(ex+.32+k*.09,-.55,-.24,.08,.24,.025,WOOD(),random.uniform(-.04,.04),.004)
for k in range(3):
    for a in (-1,1): cone(ex+.45+k*.27,-.55+a*.12,-.6,.022,.02,.42,WOOD(),8)
boat(ex+.85,-.95,1.2); boat(-ex-.75,.9,-.9,.9)
PX=128; PW=int(W*PX); PH=int((D*K+.6)*PX)//2*2; ortho(max(W,PH/PX),0,0); render(f'_isla{R}',PW,PH,int(sys.argv[2]) if len(sys.argv)>2 else 32)
im=Image.open(OUT+f'_isla{R}.png').convert('RGBA'); im0=np.asarray(im).copy()
# agua poco profunda y espuma, a nivel del mar z=-.42
yy,xx=np.mgrid[0:PH,0:PW]; wx=(xx-PW/2)/PX; wy=((PH/2-yy)/PX+.42*H)/K
q=np.zeros((PH,PW)); 
for j in range(0,PH,64): q[j:j+64]=metric(wx[j:j+64],wy[j:j+64])
rng=np.random.default_rng(R); 
def fbm(sc): 
    a=rng.random((PH//sc+3,PW//sc+3)); return np.asarray(Image.fromarray((a*255).astype('uint8')).resize((PW+2*sc,PH+2*sc),Image.BICUBIC))[sc:sc+PH,sc:sc+PW]/255.
n=fbm(70)*.6+fbm(26)*.4; q2=q+(n-.5)*.22; g=np.clip(1-(q2-1.25)/.6,0,1)**1.7*.75
foam=np.exp(-((q2-1.40)/.022)**2)*.9+np.exp(-((q2-1.52)/.014)**2)*.5*(fbm(18)>.42)+np.exp(-((q2-1.62)/.01)**2)*.3*(fbm(14)>.5)
a=np.clip(g+foam,0,1); col=np.zeros((PH,PW,4)); base=np.array([92,226,214]); f=np.clip(foam/np.maximum(a,1e-3),0,1)[...,None]; col[...,:3]=base*(1-f)+255*f; col[...,3]=a*255
u=Image.fromarray(col.astype('uint8'),'RGBA'); im0[...,3]=np.where(np.abs(im0[...,0].astype(int)-im0[...,2])>-999, im0[...,3]*np.clip((1.435-q2)/.03,0,1), 0) if 0 else im0[...,3]; u.alpha_composite(im); u.save(OUT+f'isla{R}.png'); print(R,W,D,PW,PH,'altura',PH/PX)
