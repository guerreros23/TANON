# Convierte los renders en imagenes ligeras para el juego. Vacia assets/ y lo rehace entero: hacen falta todos los renders en out/
# Las laminas de animacion (h_*.webp) y el dragon posado los hace laminas.py, y no se tocan
from borde import *
falta=[n for n in ('_o_aldea0','_o_fort0','_o_sold0','_o_e_torre','_o_a_can0','_o_ficha','isla2','hero_h','i_madera') if not os.path.exists(O+n+'.png')]
if falta: sys.exit('No toco assets/: faltan renders en art/out/ ('+', '.join(falta)+'…)')
[os.remove(f) for f in glob.glob(D+'*') if not os.path.basename(f).startswith(('h_','dragon.'))]
for f in sorted(glob.glob(O+'*.png')):
    n=os.path.basename(f)[:-4]; m=Image.open(f)
    if n[0]=='_' or n=='e_cuartel' and 0: continue
    if n.startswith(('t_',)): save(clean(m),n,84)
    elif n.startswith('road'): save(m,n,86)
    elif n.startswith('isla'): save(m,n,76)
    elif n.startswith(('i_','a_')) : save(m,n,88)
    elif n.startswith('dado'): save(m,n,86)
    elif n.startswith('u_'): m.save(D+n+'.webp',quality=90,method=6)
    elif n=='c_incendio':
        a=np.asarray(m.convert('RGB')).astype(float).copy(); r,g,b=a[...,0],a[...,1],a[...,2]; k=np.clip((r-150)/60,0,1)*np.clip((b-70)/60,0,1); L=(r+g+b)/3; a[...,1]=g*(1-k)+k*np.clip((L-120)*1.75,60,235); a[...,2]=b*(1-k)+k*np.clip((L-185)*1.6,10,120); save(Image.fromarray(a.clip(0,255).astype('uint8')),n,80)
    elif n=='hero_v': save(m.convert('RGB').crop((0,0,900,1105)),n,80)
    elif n=='hero_h': save(m.convert('RGB'),n,78)
    elif n.startswith(('c_','e_')): save(m.convert('RGB'),n,80)
# piezas del mapa, con su contorno
for i in range(8): save(borde(f'aldea{i}',5,3),f'aldea{i}',86); save(borde(f'fort{i}',5,3),f'fort{i}',86); save(borde(f'sold{i}',4.2,2.4),f'sold{i}',86)
for k in ('muralla','mercado','torre','cuartel','templo','canon'): save(borde('e_'+k,4.4,2.6),'e_'+k,86)
for i in range(7): save(borde(f'a_can{i}',4,2.4),f'a_can{i}',84)
save(borde('ficha',3.2,0),'ficha',86); save(borde('a_bala',5,3,sombra=False),'a_bala',88)
def marco(src,n,oscuro,claro): # lo mismo para dibujos que ya venian sueltos, dejando sitio al borde
    m=Image.open(O+src+'.png').convert('RGBA'); k=round(m.width*.07); M=Image.new('RGBA',(m.width+2*k,m.height+2*k)); M.paste(m,(k,k)); M.save(O+'_o_'+n+'.png'); return borde(n,oscuro,claro,sombra=False)
save(marco('i_corona','corona',4,2.6),'corona',88)
def ajusta(m,px,aire=.03): # recorta al dibujo y lo centra en un cuadrado
    b=m.getchannel('A').point(lambda v:255 if v>24 else 0).getbbox(); m=m.crop(b); l=round(max(m.size)*(1+2*aire)); M=Image.new('RGBA',(l,l)); M.paste(m,((l-m.width)//2,(l-m.height)//2)); return M.resize((px,px),Image.LANCZOS)
save(ajusta(marco('i_oveja','oveja',3.4,0),150),'i_oveja',90) # la lana blanca necesita contorno sobre el pergamino
# mar en bucle
N=512; yy,xx=np.mgrid[0:N,0:N]/N; rng=np.random.default_rng(4)
def per(k,seed):
    r=np.random.default_rng(seed); z=np.zeros((N,N))
    for _ in range(26):
        kx,ky=r.integers(-k,k+1),r.integers(-k,k+1); z+=np.sin(2*np.pi*(kx*xx+ky*yy)+r.random()*6.28)
    return z/5
w1,w2=per(3,1),per(3,2); P=[(rng.random(),rng.random()) for _ in range(70)]
d=np.full((2,N,N),9.); X=(xx+w1*.03)%1; Y=(yy+w2*.03)%1
for a,b in P:
    dx=np.abs(X-a); dx=np.minimum(dx,1-dx); dy=np.abs(Y-b); dy=np.minimum(dy,1-dy); q=np.hypot(dx,dy*1.25); d=np.sort(np.concatenate([d,q[None]]),0)[:2]
c=np.clip(1-(d[1]-d[0])/.026,0,1)**2; t=per(4,7)*.5+.5
col=np.stack([14+t*10+c*20,96+t*22+c*34,128+t*24+c*30],-1); save(Image.fromarray(col.clip(0,255).astype('uint8')),'mar',70)
# nube suave
W,H=420,190; yy,xx=np.mgrid[0:H,0:W]; A=np.zeros((H,W)); r=np.random.default_rng(3)
for _ in range(30): cx,cy,s=r.uniform(90,330),r.uniform(80,115),r.uniform(18,42); A=1-(1-A)*(1-.5*np.exp(-(((xx-cx)/s)**2+((yy-cy)/(s*.62))**2)))
A*=np.clip(np.minimum.reduce([xx,W-xx,yy*2,(H-yy)*2])/50,0,1); im=np.zeros((H,W,4)); im[...,:3]=np.array([244,248,252])-(np.clip((yy-80)/70,0,1)*38)[...,None]*np.array([1,.75,.45]); im[...,3]=A*225; save(Image.fromarray(im.astype('uint8'),'RGBA').filter(ImageFilter.GaussianBlur(1.5)),'nube',60)
# texturas de panel: madera oscura y pergamino
def fb(w,h,sx,sy,seed): 
    r=np.random.default_rng(seed); o=np.zeros((h,w)); 
    for k in range(4): 
        a,b=max(2,int(w/sx*2**k)),max(2,int(h/sy*2**k)); z=r.random((b,a)); z=np.pad(z,((0,1),(0,1)),mode='wrap'); o+=np.asarray(Image.fromarray((z*255).astype('uint8')).resize((w+w//a,h+h//b),Image.BICUBIC))[:h,:w]/255./2**k
    return (o/1.875-.5)*2
g=fb(512,256,512,14,5)*.6+fb(512,256,90,5,6)*.4; plank=np.zeros((256,512)); 
for y in (0,64,128,192): plank[y:y+3]-=1.5; plank[y+3:y+5]+=.5
wood=np.stack([44+g*13+plank*12,30+g*9+plank*8,26+g*7+plank*7],-1); save(Image.fromarray(wood.clip(0,255).astype('uint8')),'madera_f',62)
g=fb(384,384,150,150,8)*.6+fb(384,384,12,12,9)*.4; pg=np.stack([243+g*12,226+g*15,190+g*20],-1); save(Image.fromarray(pg.clip(0,255).astype('uint8')),'pergamino',66)
print(len(os.listdir(D)),'imagenes',sum(os.path.getsize(D+f) for f in os.listdir(D))//1024,'KB'); 
