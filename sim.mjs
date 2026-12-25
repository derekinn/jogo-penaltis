import { step, makeBall, DT, autoWall } from './src/physics.js';
import { Keeper, LEVELS } from './src/keeper.js';
import { SHOTS, buildShot, applyError } from './src/shots.js';
const N=+process.argv[2]||300;
function run(id,p0,t,pow,spin,q,lvl,wallN,jump=true,contact={x:0,y:0}){
  const k=new Keeper({reflex:60,reach:60,pos:60},lvl), wall=wallN?autoWall(p0,wallN):[];
  k.reset({mode:p0.z>11.5?'fk':'pen',ball:p0,wall});
  const s=applyError(buildShot(id,p0,t,pow,spin,contact),q,Math.hypot(p0.x,p0.z));
  const b=makeBall(p0); b.v={...s.v}; b.w={...s.w}; b.kn=s.kn;
  let r='none'; const ev=[];
  const W={wall,keeper:lvl<0?null:k,emit:(e)=>{ev.push(e);}};
  for(let i=0;i<60;i++)k.update(1/60,null);
  k.kick(s.v.x/Math.abs(s.v.z)*p0.z+p0.x);
  let T=0; while(T<3&&!b.scored&&!b.out&&!b.held){ k.update(1/240,b); for(const m of wall){const jt=T-m.delay; m.y=jump&&jt>0?Math.max(0,3*jt-4.9*jt*jt):0;} step(b,DT,W);step(b,DT,W);T+=1/240;}
  r=b.scored?'goal':ev.includes('wall')?'wall':ev.includes('save')||b.held?'save':ev.includes('post')?'post':b.out?'out':'none';
  return {r,sp:Math.hypot(s.v.x,s.v.y,s.v.z)*3.6,ev};
}
function tab(name,...a){const c={};let sp=0;for(let i=0;i<N;i++){const o=run(...a);c[o.r]=(c[o.r]||0)+1;sp+=o.sp;}
  return Object.entries(c).map(([k,v])=>k+':'+Math.round(v/N*100)).join(' ')+` ${Math.round(sp/N)}km/h`;}
const pen={x:0,y:.11,z:11};
const cases=[['colocado canto baixo',{x:3.1,y:.4},.55,0],['colocado gaveta',{x:3.1,y:2.05},.75,0],['colocado meio',{x:.8,y:1},.6,0],['forte canto',{x:2.9,y:1},.75,0],['curva canto',{x:3,y:1.6},.7,.7],['cavadinha',{x:0,y:1.5},.6,0],['rasteiro',{x:3.2,y:.1},.7,0],['folha',{x:2.6,y:1.6},.7,0]];
for(const q of [.92,.7]){console.log('--- PENALTI q',q);for(const [n,t,p,s] of cases){const id=n.split(' ')[0];console.log(n.padEnd(22),[0,1,2,3].map(l=>tab(n,id,pen,t,p,s,q,l,0)).join(' | '));}}
for(const d of [18,22,27]){const fk={x:-3,y:.11,z:d};console.log('--- FALTA',d,'q .92 barreira 4');
 for(const [n,t,p,s,c] of [['colocado cima',{x:-2.7,y:2},.65,0,{x:0,y:-.8}],['colocado aberto',{x:3,y:1.6},.75,0],['curva porfora',{x:-2.9,y:1.7},.75,-.9],['curva cima',{x:-2.9,y:2},.6,.5],['forte aberto',{x:2.8,y:1.6},.8,0],['folha cima',{x:-2.7,y:1.8},.65,0],['rasteiro',{x:-2.9,y:.1},.7,0]]){const id=n.split(' ')[0];console.log(n.padEnd(22),[0,1,2,3].map(l=>tab(n,id,fk,t,p,s,.92,l,4,true,c)).join(' | '));}}
