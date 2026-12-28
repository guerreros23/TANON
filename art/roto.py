# Parte un edificio en trozos sacados de su propio modelo y los fotografia dando vueltas, con la misma luz y el mismo angulo.
# Cada trozo es una celda de Voronoi: al juntarlos todos en su sitio vuelve a salir el edificio entero.
# Deja en out/ una lamina por edificio (rz_torre.png) y sus datos (rz_torre.json). Uso: python roto.py torre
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
    O=[o for o in bpy.data.objects if o.type=='MESH']; S=[mt@s for s in SEM[k]()]; piedra=mat('#9a948a',.95,noise_amt=.3,scale=30,bump=.6); cri=mat('#d9b8ff',.12,emit=1.9,col2='#a35cff')
    P=[dict(bm=[],t='p',s=s) for s in S]; sueltas=[]
    for o in O:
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
        if len(F)<3: continue
        lo=Vector([min(v[i] for v in V) for i in range(3)]); hi=Vector([max(v[i] for v in V) for i in range(3)]); c=(lo+hi)/2; me=bpy.data.meshes.new('t'); me.from_pydata([v-c for v in V],[],F)
        for m in M: me.materials.append(m)
        for f,i,s in zip(me.polygons,fm,sm): f.material_index=i; f.use_smooth=s
        me.update(); out.append(dict(me=me,c=c,s=q['s'],t=q['t'],r=max((v-c).length for v in V)))
    for o in list(bpy.data.objects):
        if o.type=='MESH' or (o.type=='LIGHT' and o.data.type=='POINT'): bpy.data.objects.remove(o)
    return out
def pon(me,m): o=bpy.data.objects.new('t',me); bpy.context.collection.objects.link(o); o.matrix_world=m; return o
def lee(n): im=bpy.data.images.load(OUT+n+'.png'); w,h=im.size; a=np.empty(w*h*4,np.float32); im.pixels.foreach_get(a); return a.reshape(h,w,4)[::-1]
def lamina(k):
    scene(False); mt=Matrix.Rotation(rad(-16),4,'X'); T=trozos(k,mt); ss=2; pu=PU*ESC*ss # puntos por unidad de modelo, al doble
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
    ortho(max(W_,H_),0,0); s=bpy.context.scene; s.cycles.use_denoising=False; w,h=int(W_*pu),int(H_*pu); render('_rz_'+k,w,h,32); a=lee('_rz_'+k); e=w/W_
    # comprobacion: todo en su sitio tiene que dar el edificio
    for o in list(bpy.data.objects):
        if o.type=='MESH': bpy.data.objects.remove(o)
    for t in T: pon(t['me'],Matrix.Translation(t['c']))
    ortho(.56,0,.20); render('_rz_'+k+'_junto',440,440,32)
    json.dump(dict(w=w,h=h,e=e,pu=pu,t=[dict(g=[(u*e,v*e) for u,v in t['g']],r=t['r'],c=list(t['c']),s=list(t['s']),t=t['t']) for t in T]),open(OUT+'_rz_'+k+'.json','w')); print('>> ',k,len(T),'trozos',w,h)
if __name__=='__main__':
    for a in sys.argv[1:]: lamina(a)
