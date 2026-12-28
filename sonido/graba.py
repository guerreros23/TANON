# Graba la música y los efectos a archivos wav, para medirlos y escucharlos sin abrir el juego. uso: graba.py <carpeta>
import asyncio, base64, os, subprocess, sys, wave
from playwright.async_api import async_playwright
D=os.path.dirname(os.path.abspath(__file__))+'/..'; S=sys.argv[1]; os.makedirs(S,exist_ok=True)
open('/tmp/graba.entrada.js','w').write("import * as F from '%s/src/fx.js'; import * as M from '%s/src/musica.js'; window.F=F; window.M=M;"%(D,D))
subprocess.run(['node','-e',"import('esbuild').then(e=>e.build({entryPoints:['/tmp/graba.entrada.js'],bundle:true,format:'iife',outfile:'/tmp/graba.js'}))"],cwd=D,check=True)
snd='{'+','.join('"%s":"%s"'%(f[:-4],base64.b64encode(open(D+'/sonidos/'+f,'rb').read()).decode()) for f in os.listdir(D+'/sonidos') if f.endswith('.mp3'))+'}'
open('/tmp/graba.html','w').write('<script>window.VB_NOTAS=%s;window.VB_SND=%s</script><script>%s</script>'%(open(D+'/sonidos/notas.json').read(),snd,open('/tmp/graba.js').read()))
JS="""async ([k,dur,tipo,semilla])=>{let z=semilla;Math.random=()=>{z|=0;z=z+0x6D2B79F5|0;let t=Math.imul(z^z>>>15,1|z);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};const ac=new OfflineAudioContext(2,44100*dur,44100),A=F.monta(ac,false);let notas=[];
 if(tipo==='musica'){await M.carga(ac,k);let t=.1;const e={};while(t<dur-1){const s=M.TEMAS[k](e);s.l.forEach(x=>{if(t+x[2]<dur-.5){if(!window.SOLO||window.SOLO.indexOf(x[0])>=0)M.pon(A,A.mus,x,t);notas.push([x[0],x[1],t+x[2],x[3].d||0,x[3].v])}});t+=s.d;if(k==='victoria')break}}
 else{await F.trae(ac,Object.keys(window.VB_SND));let t=.1;for(const x of k){F.suena(A,x[0],x[1],t);t+=x[2]}}
 const b=await ac.startRendering(),l=b.getChannelData(0),r=b.getChannelData(1),o=new Int16Array(l.length*2);let pk=0;for(let i=0;i<l.length;i++){pk=Math.max(pk,Math.abs(l[i]),Math.abs(r[i]));o[2*i]=Math.max(-1,Math.min(1,l[i]))*32767;o[2*i+1]=Math.max(-1,Math.min(1,r[i]))*32767}
 const u=new Uint8Array(o.buffer);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return {b:btoa(s),pk,notas}}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome'); g=await b.new_page(); g.on('pageerror',lambda e:print('ERR',e)); g.on('console',lambda m:print('c',m.text[:200])); await g.goto('file:///tmp/graba.html')
        import json
        for n,k,dur,t,z in [('mapa','mapa',150,'musica',3),('sala','sala',75,'musica',5),('batalla','batalla',16,'musica',2),('victoria','victoria',14,'musica',1),
            ('efectos',[['dice',None,1.2],['turn',None,1],['coin',None,.6],['r_madera',None,.5],['r_piedra',None,.5],['r_trigo',None,.5],['r_mana',None,.6],['build','camino',.9],['build','aldea',1],['build','fortaleza',1.8],['build','tropa',.8],['build','canon',1.6],['marcha',None,1.5],['combat',None,1.5],['win',None,1.8],['bad',None,1],['dragon',None,3],['event',None,2.6],['fuse',None,1],['boom',None,2],['whistle',None,1.1],['impacto',None,2],['thud',None,1.4],['rayo',None,2.6],['fuego',None,1.7],['magia',None,2],['papel',None,.6],['oveja',None,2.4],['horda',None,3.2],['premio',0,1.1],['premio',1,1.1],['premio',2,1.1],['premio',3,1.1],['redoble',None,2.6],['aplauso',None,3]],62,'fx',9)]:
            o=await g.evaluate(JS,[k,dur,t,z]); w=wave.open(f'{S}/{n}.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(44100); w.writeframes(base64.b64decode(o['b'])); w.close(); json.dump(o['notas'],open(f'{S}/{n}.json','w')); print(n,'pico',round(o['pk'],3),'notas',len(o['notas']))
        await b.close()
asyncio.run(main())
