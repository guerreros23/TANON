# Bocanadas de polvo con volumen de verdad, en blanco: el juego las tine de polvo, humo o ceniza. Uso: python humo.py
from pieces import *
N=8 # formas distintas, en fila
def nube(x,sd):
    m=bpy.data.materials.new('v'+str(sd)); m.use_nodes=True; nt=m.node_tree; L=nt.links.new; [nt.nodes.remove(n) for n in list(nt.nodes) if n.type=='BSDF_PRINCIPLED']
    v=nt.nodes.new('ShaderNodeVolumePrincipled'); v.inputs['Color'].default_value=(1,1,1,1); v.inputs['Anisotropy'].default_value=.1; L(v.outputs[0],nt.nodes['Material Output'].inputs['Volume'])
    tc=nt.nodes.new('ShaderNodeTexCoord'); ma=nt.nodes.new('ShaderNodeMapping'); ma.inputs['Location'].default_value=(sd*3.7,sd*1.9,sd*5.1); L(tc.outputs['Object'],ma.inputs['Vector'])
    n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=2.3; n.inputs['Detail'].default_value=5; n.inputs['Roughness'].default_value=.55; L(ma.outputs[0],n.inputs['Vector'])
    ln=nt.nodes.new('ShaderNodeVectorMath'); ln.operation='LENGTH'; L(tc.outputs['Object'],ln.inputs[0])
    def op(o,a,b): q=nt.nodes.new('ShaderNodeMath'); q.operation=o; q.use_clamp=False; [L(z,q.inputs[i]) if hasattr(z,'links') else setattr(q.inputs[i],'default_value',z) for i,z in enumerate((a,b))]; return q.outputs[0]
    d=op('SUBTRACT',op('ADD',.62,op('MULTIPLY',op('SUBTRACT',n.outputs[0],.5),2.1)),ln.outputs['Value']); d=op('MULTIPLY',op('MAXIMUM',d,0.0),46.0); L(d,v.inputs['Density'])
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1,location=(x,0,0),segments=24,ring_count=12); o=bpy.context.object; o.data.materials.append(m); o.rotation_euler=(sd*1.3,sd*.7,sd*2.1)
if __name__=='__main__':
    reset(); random.seed(5); world('#c9d6ea',1.0); sun(34,-26,4.2,'#fff3dd',10)
    for i in range(N): nube((i-(N-1)/2)*2.05,i+1)
    ortho(2.05*N,0,0); s=bpy.context.scene; s.cycles.volume_step_rate=2.0; s.cycles.volume_bounces=6; s.cycles.max_bounces=8; s.cycles.use_denoising=True; render('_humo',192*N,192,64)
