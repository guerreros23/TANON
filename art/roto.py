# Parte un edificio en trozos sacados de su propio modelo y los fotografia dando vueltas, con la misma luz y el mismo angulo.
# Cada trozo es una celda de Voronoi: al juntarlos todos en su sitio vuelve a salir el edificio entero.
# Deja en out/ una lamina por edificio (rz_torre.png) y sus datos (rz_torre.json). Uso: python roto.py torre muralla mercado cuartel templo canon
from pieces import *
import json
import numpy as np
ESC=.74/.56; PU=240; VUELTAS=8 # del modelo al mapa; puntos por unidad de mapa en la lamina; dibujos por vuelta
rad=math.radians
UP=Vector((0,K,H)); DER=Vector((1,0,0)); OJO=Vector((0,H,-K)) # ejes de la camara
def anillo(z,n,r,g=0): return [Vector((math.cos(2*math.pi*(i+g)/n)*r,math.sin(2*math.pi*(i+g)/n)*r,z)) for i in range(n)]
def tiembla(L,k,seed): R=random.Random(seed); return [p+Vector((R.uniform(-k,k),R.uniform(-k,k),R.uniform(-k,k)*1.2)) for p in L]
# centros de los trozos, en el modelo sin inclinar; 'suelto': piezas enteras que salen por su lado
SEM={'torre':lambda:tiembla(anillo(.030,3,.034,.1)+anillo(.108,3,.030,.55)+anillo(.186,3,.030,.2)+anillo(.262,3,.032,.7)+anillo(.312,4,.052,.12),.010,4)}
# Los demas, por partes: (que es, de que esta hecho, piezas del modelo por orden, centros por donde se rompe). Sin centros, la parte sale entera; con un numero, por la mitad de esa cara de la malla.
# De que esta hecho: p piedra, c cristal, m metal, t tela, w madera, f fruta. El juego mueve cada parte a su manera (src/ruina.js), y la reconoce por su letra
def rejas(X,Y,Z,k=.008,s=3): return tiembla([Vector((x,y,z)) for x in X for y in Y for z in Z],k,s)
def en(x,y,L): return [p+Vector((x,y,0)) for p in L]
def torre_(x,s): return en(x,0,tiembla(anillo(.032,3,.03,.1+s*.1)+anillo(.10,3,.03,.6+s*.1)+anillo(.172,3,.036,.25+s*.1),.007,4+s))
def eje_(a,b,T): a,b=Vector(a),Vector(b); return [a.lerp(b,t) for t in T]
PARTES={
 'muralla':lambda:[('i','p',range(0,12),torre_(-.13,0)),('d','p',range(12,24),torre_(.13,1)),('m','p',range(24,30),tiembla([Vector((x,-.005,z)) for x,z in ((-.078,.036),(.004,.030),(.080,.038),(-.098,.106),(-.034,.098),(.030,.108),(.094,.100))],.006,2)),('p','w',(30,31),None)],
 'mercado':lambda:[('t','t',(8,),en(-.05,.03,anillo(.17,6,.07,.5))),('l','t',(9,),en(-.05,.03,anillo(.07,5,.1,.75))),('b','w',(0,10,11),None)]+[('c','w',(i,),None) for i in (12,13,14)]+[('f','f',(i,),None) for i in range(1,8)]+[('o','w',(15,),None)],
 'cuartel':lambda:[('i','t',((0,0),),eje_((-.17,.03,0),(-.04,.03,.2),(.17,.5,.83))),('d','t',((0,1),),eje_((.09,.03,0),(-.04,.03,.2),(.17,.5,.83))),('b','t',((0,2),),None),('n','t',(1,),None)]+[('v','w',(i,),None) for i in (2,3,4)]+[('l','m',(i,i+1),None) for i in (5,7,9)]+[('e','w',(11,),None)],
 'templo':lambda:[('u','m',(0,14),None),('s','p',(1,2,3),rejas((-.1,0,.1),(-.06,.06),(.028,),.012))]+[('c','p',(i,),[Vector((x,-.085,.086)),Vector((x+.004,-.085,.158))]) for i,x in ((4,-.105),(6,-.035),(8,.035),(10,.105))]+[('a','p',(i,),None) for i in (5,7,9,11)]+[('n','p',(12,),rejas((-.045,.045),(0,),(.085,.155))),('r','p',(13,),tiembla([Vector((x,y,.205)) for x,y in ((-.09,-.05),(-.01,-.06),(.08,-.045),(-.065,.06),(.06,.06))],.008,5))],
 'canon':lambda:[('t','m',range(0,9),[Vector((.108,.014,.058)),Vector((.046,-.008,.112)),Vector((.028,-.052,.098)),Vector((.018,-.012,.084)),Vector((-.062,-.072,.158))]),('v','w',(9,),eje_((-.03,.02,.12),(.183,.09,.04),(.15,.5,.85))),('v','w',(17,),eje_((.01,-.075,.1),(.21,-.01,.02),(.15,.5,.85))),('r','w',range(10,17),None),('r','w',range(18,25),None),('v','w',(25,),None),('x','m',(26,),None)],
}
DENTRO={'p':('#9a948a',.95,.3),'w':('#c98d54',.85,.25),'m':('#7d8492',.5,.1)} # de que color es por dentro
def clase(o): # de que esta hecho, para saber como suena y de que color echa polvo
    m=o.data.materials[0]; c=m.node_tree.nodes['Principled BSDF']; return 'c' if c.inputs['Emission Strength'].default_value>1.2 and c.inputs['Roughness'].default_value<.2 else 'm' if c.inputs['Metallic'].default_value>.5 else 'p'
def real(o,dg): # malla final, con sus biseles y ya colocada
    me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); return me
def corta(me,S,i,dentro): # lo que cae mas cerca del centro i que de los demas
    bm=bmesh.new(); bm.from_mesh(me); p=S[i]
    for j,q in enumerate(S):
        if j==i: continue
        if not bm.faces: break
        r=bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],dist=1e-7,plane_co=(p+q)/2,plane_no=(q-p),clear_outer=True)
        cut=[e for e in r['geom_cut'] if isinstance(e,bmesh.types.BMEdge)]
        if cut:
            for f in bmesh.ops.holes_fill(bm,edges=cut,sides=0)['faces']: f.material_index=dentro; f.smooth=False
    return bm
def trozos(k,mt):
    p,b=grupo(); edif(k); cierra(p,b,tilt=mt.to_euler().x); bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get()
    O=[o for o in bpy.data.objects if o.type=='MESH']; S=[mt@s for s in SEM[k]()] if k in SEM else []; piedra=mat('#9a948a',.95,noise_amt=.3,scale=30,bump=.6); cri=mat('#d9b8ff',.12,emit=1.9,col2='#a35cff')
    P=[dict(bm=[],t='p',s=s) for s in S]; sueltas=[]
    for q in (PARTES[k]() if k in PARTES else ()): # por partes
        letra,t,cuales,cen=q; Z=[mt@s for s in cen] if cen else [Vector()]; cel=[dict(bm=[],t=t,s=s,l=letra) for s in Z]; P+=cel
        for i in cuales:
            i,cara=i if isinstance(i,tuple) else (i,None); me=real(O[i],dg)
            if cara is not None: # solo una cara de la malla
                bm=bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.index!=cara],context='FACES'); bm.to_mesh(me); bm.free()
            c=sum((v.co for v in me.vertices),Vector())/len(me.vertices); R=max((v.co-c).length for v in me.vertices); n=len(me.materials)-1
            if t in DENTRO: d=DENTRO[t]; me.materials.append(mat(d[0],d[1],noise_amt=d[2],scale=30,bump=.5)); n+=1
            if not cen or R<.034: j=min(range(len(Z)),key=lambda j:(Z[j]-c).length); bm=bmesh.new(); bm.from_mesh(me); cel[j]['bm'].append((bm,list(me.materials)))
            else:
                for j in range(len(Z)): cel[j]['bm'].append((corta(me,Z,j,n),list(me.materials)))
    for o in (() if k in PARTES else O):
        me=real(o,dg); c=sum((v.co for v in me.vertices),Vector())/len(me.vertices); R=max((v.co-c).length for v in me.vertices); t=clase(o)
        if t=='c': # la bola de cristal: siete esquirlas
            g=random.Random(9); Q=[c+Vector((g.uniform(-1,1),g.uniform(-1,1),g.uniform(-1,1))).normalized()*R*.55 for _ in range(7)]
            for i in range(len(Q)): me2=me.copy(); me2.materials.append(cri); bm=corta(me2,Q,i,len(me2.materials)-1); sueltas.append(dict(bm=[(bm,list(me2.materials))],t='c',s=Q[i]))
        elif t=='m': sueltas.append(dict(bm=[((lambda x:(x.from_mesh(me),x)[1])(bmesh.new()),list(me.materials))],t='m',s=c))
        elif R<.045: i=min(range(len(S)),key=lambda j:(S[j]-c).length); bm=bmesh.new(); bm.from_mesh(me); P[i]['bm'].append((bm,list(me.materials)))
        else:
            me.materials.append(piedra)
            for i in range(len(S)): P[i]['bm'].append((corta(me,S,i,len(me.materials)-1),list(me.materials)))
    out=[]
    for q in P+sueltas: # todo lo de una celda, en una sola malla
        V=[];F=[];fm=[];M=[];sm=[]
        for bm,ms in q['bm']:
            if not bm.faces: continue
            bm.verts.index_update(); n=len(V); V+=[v.co.copy() for v in bm.verts]
            for m in ms:
                if m not in M: M.append(m)
            for f in bm.faces: F.append([n+v.index for v in f.verts]); fm.append(M.index(ms[f.material_index])); sm.append(f.smooth)
        if len(F)<(1 if q['t']=='t' else 3): continue
        lo=Vector([min(v[i] for v in V) for i in range(3)]); hi=Vector([max(v[i] for v in V) for i in range(3)]); c=(lo+hi)/2; me=bpy.data.meshes.new('t'); me.from_pydata([v-c for v in V],[],F)
        for m in M: me.materials.append(m)
        for f,i,s in zip(me.polygons,fm,sm): f.material_index=i; f.use_smooth=s
        me.update(); out.append(dict(me=me,c=c,s=q['s'],t=q['t'],l=q.get('l'),r=max((v-c).length for v in V)))
    for o in list(bpy.data.objects):
        if o.type=='MESH' or (o.type=='LIGHT' and o.data.type=='POINT'): bpy.data.objects.remove(o)
    return out
def pon(me,m): o=bpy.data.objects.new('t',me); bpy.context.collection.objects.link(o); o.matrix_world=m; return o
def lee(n): im=bpy.data.images.load(OUT+n+'.png'); w,h=im.size; a=np.empty(w*h*4,np.float32); im.pixels.foreach_get(a); return a.reshape(h,w,4)[::-1]
def lamina(k,mu=32,PU=PU):
    scene(False); mt=Matrix.Rotation(rad({'templo':-24,'canon':0}.get(k,-16)),4,'X'); T=trozos(k,mt); ss=2; pu=PU*ESC*ss # puntos por unidad de modelo, al doble
    # cuadricula en el plano de la camara: bien separados, para que ninguno haga sombra a otro
    filas=[];x=0;y=0;alto=0;ancho=6.0
    for i,t in enumerate(T):
        l=t['r']*2.9
        if x+l*VUELTAS>ancho: x=0;y+=alto;alto=0
        t['g']=[(x+l*(j+.5),y+l*.5) for j in range(VUELTAS)]; x+=l*VUELTAS; alto=max(alto,l)
    H_=y+alto; W_=ancho
    for i,t in enumerate(T):
        eje=(DER*1.0+UP*((-1)**i)*.35).normalized()
        for j,(u,v) in enumerate(t['g']): pon(t['me'],Matrix.Translation(DER*(u-W_/2)+UP*(H_/2-v))@Matrix.Rotation(2*math.pi*j/VUELTAS,4,eje))
    ortho(max(W_,H_),0,0); s=bpy.context.scene; s.cycles.use_denoising=False; w,h=int(W_*pu),int(H_*pu); render('_rz_'+k,w,h,mu); a=lee('_rz_'+k); e=w/W_
    # comprobacion: todo en su sitio tiene que dar el edificio
    for o in list(bpy.data.objects):
        if o.type=='MESH': bpy.data.objects.remove(o)
    for t in T: pon(t['me'],Matrix.Translation(t['c']))
    ortho(.56,0,{'torre':.20,'mercado':.13,'templo':.12,'muralla':.11}.get(k,.10)); render('_rz_'+k+'_junto',440,440,mu)
    json.dump(dict(w=w,h=h,e=e,pu=pu,t=[dict(g=[(u*e,v*e) for u,v in t['g']],r=t['r'],c=list(t['c']),s=list(t['s']),t=t['t'],l=t['l']) for t in T]),open(OUT+'_rz_'+k+'.json','w')); print('>> ',k,len(T),'trozos',w,h)
if __name__=='__main__':
    for a in sys.argv[1:]: a[0]!='-' and lamina(a,*((5,130) if '-r' in sys.argv else ()))
