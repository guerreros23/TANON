import * as E from '../src/engine.js'; import { botAct } from '../src/bot.js';
const N=+process.argv[2]||60;
for (const [n,target,size] of (process.argv[3]?JSON.parse(process.argv[3]):[[2,15],[3,15],[4,15],[5,15],[6,10],[6,15],[6,20],[7,15],[8,15]])) {
  let gw=0,ga=0,shots=0,hits=0,fulls=0,guns=0,ports=0,disc=0,nt=0; let rounds=[],fail=0,att=0,conq=0,hunt=0,awin=0,mis=0,deals=0,first=0,src={},mk={},stuck=0; const t0=Date.now();
  let hotbad=0,ultC=0,cae=0,bote=0,mar=0,pasan=0,apu=0,abor=0,bar=0,gb=0;
  for (let k=0;k<N;k++) {
    const s=E.newGame(Array.from({length:n},(_,i)=>({id:'b'+i,name:'B'+i,bot:true})),{seed:k*7919+n,target,size});
    {const g=E.G(s);g.hexes.forEach((h,i)=>{if([6,8].includes(s.hexes[i].n)&&h.n.some(j=>[6,8].includes(s.hexes[j].n)))hotbad++;}); if(s.hexes.length!==[0,0,19,37,61][s.R]) throw 'n';}
    let it=0,idle=0; ultC=0;
    while(s.phase!=='over'&&it++<60000&&s.round<200){ let any=false;
      for(let p=0;p<n;p++){const a=botAct(s,p); if(!a) continue; const before=JSON.stringify(s);
        try{E.act(s,p,a);any=true;
          if(a.t==='attack'||a.t==='hunt'||a.t==='bet'){const f=s.fx.filter(f=>f.type==='combat').pop(); if(f&&f.i!==ultC){ultC=f.i; if(f.hunt){hunt++;if(f.win){cae++;bote+=E.total(f.bot);}}else{att++;if(f.win)awin++;if(f.mar)mar++;}}} if(a.t==='bet')if(a.no)pasan++;else apu++; if(a.t==='abordar')abor++; if(a.t==='build'&&a.k==='barco')bar++; if(a.t==='end')nt++; if(a.t==='discard')disc++; if(a.t==='shoot'){shots++;const f=s.fx.filter(f=>f.type==='shot').pop();if(f.hit)hits++;if(f.full)fulls++;} if(a.t==='build'&&a.k==='canon')guns++; if(a.t==='bank'&&/puerto/.test(s.log[s.log.length-1].t))ports++; if((s.ported||0)>2) throw new Error('puertos'); if(a.t==='loot'&&a.k==='conquistar')conq++; if(a.t==='deal')deals++;
        }catch(e){ fail++; if(fail<4)console.log('ERR',a,e.message, s.phase); if(JSON.stringify(s)!==before)console.log('  ¡estado tocado!'); if(s.cur===p&&s.phase==='main')E.act(s,p,{t:'end'}); }
        for(const P of s.players) for(const r of E.RES) if(!(P.hand[r]>=0)) throw new Error('mano negativa '+JSON.stringify(a));
        for(const v in s.B) if(s.B[v].tr<0||s.B[v].tr>E.cap(s.B[v])+2) throw new Error('tropas '+JSON.stringify([a,s.B[v]]));
      }
      if(!any){idle++; if(idle>3){stuck++;break;}} }
    rounds.push(s.round); if(s.winner!==null){ if(s.order[0]===s.winner)first++; gb+=E.barcos(s,s.winner).length; gw+=E.guns(s,s.winner).length?1:0; ga+=s.players.filter((_,i)=>E.guns(s,i).length).length/n; const pt=E.points(s,s.winner,true); for(const x in pt)src[x]=(src[x]||0)+pt[x]/N; }
    s.players.forEach(P=>P.missions.forEach(m=>{mk[m.k]=mk[m.k]||[0,0];mk[m.k][0]++;if(m.done)mk[m.k][1]++;}));
  }
  rounds.sort((a,b)=>a-b);
  console.log(`${n}j a ${target} isla ${size||'auto'}: rondas p10/50/90 ${rounds[N*.1|0]}/${rounds[N/2|0]}/${rounds[N*.9|0]} rojos juntos ${hotbad} err ${fail} stuck ${stuck} ataques/part ${(att/N).toFixed(1)} (gana ${(awin/att*100)|0}%) conq ${(conq/N).toFixed(1)} caza ${(hunt/N).toFixed(1)} tratos ${(deals/N).toFixed(1)} 1º gana ${(first/N*100)|0}% ${Date.now()-t0}ms`);
  console.log(`   cañones/part ${(guns/N).toFixed(1)} disparos ${(shots/N).toFixed(1)} aciertan ${(hits/shots*100)|0}% de lleno ${(fulls/shots*100)|0}% cambios en puerto ${(ports/N).toFixed(1)} descartes ${(disc/N).toFixed(1)} · con cañón: ganadores ${(gw/N*100)|0}%, todos ${(ga/N*100)|0}%`); console.log(`   barcos/part ${(bar/N).toFixed(1)} (quien gana acaba con ${(gb/N).toFixed(1)}) ataques por mar ${(mar/N).toFixed(1)} abordajes ${(abor/N).toFixed(1)} · dragón vencido ${(cae/N).toFixed(1)}, botín medio ${(bote/(cae||1)).toFixed(1)} · apuestas ${(apu/N).toFixed(1)}, pasan ${(pasan/N).toFixed(1)}`); console.log('   puntos ganador', Object.entries(src).map(([k,v])=>k+' '+v.toFixed(1)).join(', '));
  if(n===6) console.log('   misiones %', Object.entries(mk).map(([k,v])=>k+' '+(v[1]/v[0]*100|0)).join(', '));
}
