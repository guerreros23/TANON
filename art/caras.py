# Las seis reacciones que se mandan desde el movil: caras de soldado con su casco, unas manos que aplauden y un brindis. Misma luz que los demas iconos.
# Uso: python caras.py [risa enfado susto llanto aplauso brindis]   y luego python laminas.py caras
from icons import *
def en(ax,az,r=.4): ax,az=math.radians(ax),math.radians(az); return Vector((math.sin(ax)*math.cos(az)*r,-math.cos(ax)*math.cos(az)*r,math.sin(az)*r))
def tubo(L,r,m,n=10): return sweep([en(a,z,q) for a,z,q in L],[r*.55]+[r]*(len(L)-2)+[r*.55],m,n)
def pega(ax,az,w,h,g,m,r=.395,ro=0): # una pieza plana y redondeada sobre la cara
    p=en(ax,az,r); o=ball(p.x,p.y,p.z,1,m,4,sc=(w,g,h),smooth=True); o.rotation_euler=(-math.radians(az)*.9,math.radians(ro),math.radians(ax)); return o
def cabeza(piel,pluma='#e52a39',casco=0):
    p,b=grupo(); S=mat(piel,.55,sss=.1); M=mat('#c9cfda',.3,.9); ball(0,0,0,.4,S,5,sc=(1,.95,1),smooth=True); q,c=grupo()
    n=28; V=[];F=[] # casco: media esfera abierta por delante, con su reborde
    for j in range(9):
        z=math.radians(30+60*j/8)
        for i in range(n): t=2*math.pi*i/n; f=max(0,-math.sin(t))**2; e=z+(math.radians(6)*(1-f) if j==0 else 0)*-3.2*(1-f); V.append((math.cos(t)*math.cos(e)*.435,math.sin(t)*math.cos(e)*.42,math.sin(e)*.435))
    for j in range(8):
        for i in range(n): F.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
    o=obj(V,F,M,smooth=True); o.modifiers.new('s','SOLIDIFY').thickness=.03; sweep([V[i%n] for i in range(0,n+1,2)],[.026]*(n//2+1),GOLD(),8); ball(0,0,.45,.045,GOLD(),2,smooth=True)
    for i in range(5): ball(0,-.10+i*.075,.52-.02*(i-1.5)**2,.062,mat(pluma,.6),2,sc=(.6,1.1,1.25),smooth=True)
    cierra(q,c,0,0,casco); q.rotation_euler=(math.radians(-14 if casco else 0),math.radians(12 if casco else 0),0); cierra(p,b); return p
N_=lambda:mat('#1d0f0a',.6); BL=lambda:mat('#ffffff',.3); AG=lambda:mat('#4fb7ff',.08,emit=.25,col2='#4fb7ff',coat=1)
def ojo(a,z,w,h,pw=.4,dx=0,dz=0): pega(a,z,w,h,.05,BL(),.375); pega(a+dx,z+dz,w*pw,h*pw,.03,N_(),.418); pega(a+dx+4,z+dz+4,w*pw*.32,h*pw*.32,.02,BL(),.436)
def ceja(a,z,g,l=11,r=.026,m=None): s=1 if a>0 else -1; tubo([(a-s*l,z-g,.415),(a,z,.43),(a+s*l,z+g,.41)],r,m or mat('#5a2f17',.8))
def risa():
    cabeza('#ffc98f')
    for s in (-1,1): tubo([(s*36,2,.41),(s*30,9,.425),(s*22,12,.43),(s*14,8,.43),(s*9,1,.42)],.024,N_()); pega(s*42,-10,.07,.045,.03,mat('#ff8f7a',.6),.385); ball(*en(s*47,-1,.44),.045,AG(),3,sc=(.8,.8,1.25),smooth=True)
    pega(0,-27,.20,.145,.07,mat('#7a1518',.6),.36); pega(0,-14,.165,.04,.05,BL(),.405); pega(0,-37,.11,.055,.05,mat('#ff6b6b',.5),.40)
def enfado():
    cabeza('#ff6a4d')
    for s in (-1,1): ojo(s*20,2,.085,.075,.42,-s*3,-2); ceja(s*20,13,9,13,.036,N_())
    pega(0,-27,.17,.075,.05,mat('#5a0f10',.6),.375); [pega(a,-27,.030,.048,.022,BL(),.412) for a in (-18,-9,0,9,18)]
    for s in (-1,1): # resopla por las orejas
        for i,(d,r) in enumerate(((.47,.055),(.56,.075),(.66,.06))): ball(s*d,0,.05+i*.045,r,mat('#ffffff',.95),3,.1,smooth=True)
def susto():
    cabeza('#cfe3f2',casco=.20)
    for s in (-1,1): ojo(s*19,5,.115,.135,.26); ceja(s*19,26,-5,9,.022); q=en(s*46,-22,.45); ball(q.x,q.y,q.z,.085,mat('#cfe3f2',.55),3,sc=(.8,.8,1.2),smooth=True); [ball(q.x-s*.05,q.y-.05,q.z+.06-i*.045,.028,mat('#cfe3f2',.55),2,sc=(1.7,1,1),smooth=True) for i in range(4)]
    pega(0,-29,.082,.125,.06,N_(),.375); pega(0,-37,.045,.04,.04,mat('#ff6b6b',.5),.415); ball(*en(38,24,.44),.04,AG(),3,sc=(.8,.8,1.4),smooth=True)
def llanto():
    cabeza('#ffc98f')
    for s in (-1,1): tubo([(s*31,-2,.41),(s*25,-7,.425),(s*18,-8,.43),(s*11,-3,.425)],.024,N_()); ceja(s*21,9,-6,11,.024); sweep([en(s*21,-9,.42),en(s*24,-22,.43),en(s*27,-36,.43),en(s*29,-50,.42)],[.03,.045,.05,.06],AG(),12); ball(*(en(s*31,-60,.46)),.05,AG(),3,smooth=True)
    pega(0,-33,.115,.075,.05,mat('#7a1518',.6),.375); pega(0,-39,.075,.035,.04,mat('#ff6b6b',.5),.408); tubo([(-15,-33,.405),(-8,-24,.42),(0,-22,.425),(8,-24,.42),(15,-33,.405)],.017,N_())
def mano(s): # guante de cuero con su puno de color
    p,b=grupo(); G=mat('#ffc98f',.55); o=ball(0,0,.1,.2,G,4,sc=(.42,.8,1),smooth=True)
    for i in range(4): a=(-1.5+i)*.26; sweep([(0,a*.42,.2),(0,a*.62,.36),(-.02,a*.72,.50-.03*abs(i-1.3))],[.052,.05,.044],G,12)
    sweep([(-.02,-.12,.06),(-.08,-.22,.14),(-.10,-.25,.25)],[.05,.05,.042],G,12); cone(0,0,-.23,.13,.115,.2,mat('#e52a39' if s<0 else '#3563ee',.6),20,smooth=True); o=cone(0,0,-.07,.125,.125,.045,GOLD(),20); cierra(p,b,s*.17,0,-.14); p.scale=(-s,1,1); p.rotation_euler=(math.radians(-14),math.radians(-s*13),math.radians(s*24)); return p
def aplauso():
    mano(-1); mano(1)
    for a in (-52,-26,0,26,52): t=math.radians(a); d=Vector((math.sin(t),0,math.cos(t))); o=cone(0,0,0,.030,.012,.16,mat('#ffd04a',.35,emit=.9,col2='#ffb52e'),10,smooth=True); o.location=Vector((0,-.05,.16))+d*.52; o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
def jarra(s):
    p,b=grupo(); W=mat('#a8662f',.7,noise_amt=.3,scale=10,bump=.4); M=mat('#c9cfda',.3,.9); n=12
    for i in range(n): a=2*math.pi*i/n; box(math.cos(a)*.17,math.sin(a)*.17,-.22,.095,.045,.42,W if i%2 else mat('#8f5426',.7,noise_amt=.3,scale=10,bump=.4),a+math.pi/2,.012)
    cone(0,0,-.17,.208,.208,.05,M,28); cone(0,0,.08,.205,.205,.05,M,28); cone(0,0,-.2,.16,.16,.38,mat('#ffb52e',.3),20)
    F=mat('#fffaf0',.9); [ball(math.cos(i*2.4)*.115,math.sin(i*2.4)*.115,.20+.03*math.sin(i*5),.078,F,3,.1,smooth=True) for i in range(9)]; ball(0,0,.26,.10,F,3,.1,smooth=True); ball(-s*.17,-.10,.13,.05,F,3,sc=(.8,.8,1.7),smooth=True)
    sweep([(s*.19,0,.10),(s*.34,0,.09),(s*.36,0,-.05),(s*.31,0,-.15),(s*.19,0,-.13)],[.03]*5,W,12); cierra(p,b,s*.235,0,-.02); p.rotation_euler=(0,math.radians(-s*17),0); return p
def brindis():
    jarra(-1); jarra(1); F=mat('#fffaf0',.8)
    for x,z,r in ((0,.40,.05),(-.12,.46,.035),(.13,.48,.04),(.03,.55,.028),(-.22,.38,.028),(.25,.40,.03)): ball(x,-.05,z,r,F,2,smooth=True)
C={'risa':(risa,1.26,.08,-9),'enfado':(enfado,1.62,.05,5),'susto':(susto,1.5,.14,0),'llanto':(llanto,1.28,.06,5),'aplauso':(aplauso,1.42,.12,None),'brindis':(brindis,1.34,.1,None)} # que se dibuja, ancho, altura y ladeo de la cara
if __name__=='__main__':
    r='-r' in sys.argv
    for k in [a for a in sys.argv[1:] if a[0]!='-'] or C:
        f,w,cz,g=C[k]; reset(); random.seed(7); world('#c4d6f0',.95); sun(38,-30,3.6); area((1.5,-2,2),(0,0,.3),2,30,'#ffe8c8'); p,b=grupo(); f(); cierra(p,b); p.rotation_euler=(-.5,math.radians(g),0) if g is not None else (0,0,0); ortho(w,0,cz,0,IE); render('_o_c_'+k,300 if r else 480,300 if r else 480,10 if r else 64)
