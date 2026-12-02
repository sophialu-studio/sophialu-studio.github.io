import {DEFAULTS, simulate, foldedDensity} from './model.mjs';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const state={p:{...DEFAULTS},seed:2026,initial:1,count:0,view:'together',playing:false,paused:false};
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let timer=null,points=[],last=null;
const pct=n=>(n*100).toFixed(2)+'%';
const signName=s=>s===1?'up':'down';
function recalc(){points=simulate(state.p,{seed:state.seed,count:20,initial:state.initial});last=points[state.count];render();}
function render(){
  const prev=state.count?last.previous:state.initial;
  $('#live-state').textContent=state.count?'Current move: '+signName(last.direction):'Previous move: '+signName(prev);
  $('#node-up').classList.toggle('current',last.direction===1);$('#node-down').classList.toggle('current',last.direction===-1);
  $$('.edge').forEach(e=>e.classList.remove('active'));
  if(state.count)$('#edge-'+(last.previous===1?'u':'d')+(last.direction===1?'u':'d')).classList.add('active');
  for(const [id,value] of [['uu',state.p.pUU],['ud',1-state.p.pUU],['du',state.p.pDU],['dd',1-state.p.pDU]])$('#edge-'+id+'-label').textContent=Math.round(value*100)+'%'+(id==='ud'||id==='du'?' switch':'');
  $('#step-count').textContent=state.count+' / 20 steps';
  $('#direction-trace').innerHTML=state.count?points.slice(1,state.count+1).map((p,i)=>`<span class="direction-token ${p.direction===-1?'down':''} ${i===state.count-1?'last':''}" title="Step ${i+1}: ${signName(p.direction)}">${p.direction===1?'↑':'↓'}</span>`).join(''):'<span class="trace-start">Your path starts here.</span>';
  $('#step').disabled=state.count>=20;
  $('#play').disabled=state.count>=20;
  $('#recipe-sign').textContent=last.direction===1?'Up (+)':'Down (−)';$('#recipe-size').textContent=pct(last.magnitude);$('#recipe-return').textContent=(last.direction===1?'+':'−')+pct(last.magnitude);
  $('#seed-label').textContent='Seed '+state.seed+' · same draws when you adjust a rule';
  if(!state.count)$('#step-story').textContent=autoUsed?'Press Play the path to replay, or take one step.':'The path starts when this view settles. You can also press Play the path.';
  else if(state.view==='direction')$('#step-story').innerHTML=`After <strong>${signName(last.previous)}</strong>, this draw selected <strong>${signName(last.direction)}</strong>. That becomes the memory for the next step.`;
  else if(state.view==='magnitude')$('#step-story').innerHTML=`Direction chosen: <strong>${signName(last.direction)}</strong>. Sampled its size: <strong>${pct(last.magnitude)}</strong> in log-return units.`;
  else $('#step-story').innerHTML=`<strong>${last.direction===1?'+':'−'}${pct(last.magnitude)}</strong> log return. The index moves from <strong>${points[state.count-1].price.toFixed(2)}</strong> to <strong>${last.price.toFixed(2)}</strong>.`;
  if(state.count>=20){stop();$('#step-story').innerHTML+=' <span>Path complete. Reset or try another path.</span>';}
  $('.recipe').hidden=state.count===0;
  $('.recipe-label').hidden=state.count===0;
  $('#price-readout').textContent=last.price.toFixed(2);
  drawDensity();drawPrice();
  syncSimulationChain();
}
function syncSimulationChain(){
  const svg=$('#markov').outerHTML.replace(/id="([^"]+)"/g,(_,id)=>'id="sim-'+id+'"').replace(/url\(#([^)]*)\)/g,(_,id)=>'url(#sim-'+id+')');
  $('#simulation-chain').innerHTML=svg;
}
function axes(w,h){return `<path d="M56 35 V${h-40} H${w-25}" fill="none" stroke="#9b73bd" stroke-opacity=".2" stroke-width="1"/>`;}
function drawDensity(){
  const w=660,h=320,xmax=.045,x=x=>56+x/xmax*(w-90),scaleMax=Math.max(foldedDensity(.006*state.p.scaleUp,state.p.scaleUp),foldedDensity(.006*state.p.scaleDown,state.p.scaleDown))*1.12,y=y=>h-40-y/scaleMax*(h-90);
  const path=scale=>Array.from({length:121},(_,i)=>{const a=i*xmax/120;return(i?'L':'M')+x(a).toFixed(1)+' '+y(foldedDensity(a,scale)).toFixed(1)}).join(' ');
  let html=axes(w,h)+`<text x="56" y="22">Relative likelihood</text><text x="350" y="315" text-anchor="middle">Movement size · absolute log return (%)</text>`;
  for(let i=0;i<=4;i++)html+=`<text x="${x(i/100)}" y="300" text-anchor="middle">${i}%</text>`;
  html+=`<path d="${path(state.p.scaleDown)}" fill="none" stroke="#8760ad" stroke-width="3.5" stroke-dasharray="5 4"/><path d="${path(state.p.scaleUp)}" fill="none" stroke="#d5b3fa" stroke-width="3.5"/>`;
  if(state.count){const a=Math.min(last.magnitude,xmax);const scale=last.direction===1?state.p.scaleUp:state.p.scaleDown;const cy=y(foldedDensity(a,scale));html+=`<path d="M${x(a)} ${h-40} V${cy}" stroke="#f5a66d" stroke-opacity=".6" stroke-dasharray="3 4"/><circle cx="${x(a)}" cy="${cy}" r="4" fill="#f5a66d"/><text x="${Math.min(x(a)+10,510)}" y="${Math.max(cy-13,40)}" style="fill:#f5a66d">${pct(last.magnitude)} sampled</text>`;}
  $('#density').innerHTML=html;
}
function drawPrice(){
  const shown=points.slice(0,state.count+1),values=points.map(p=>p.price);const min=Math.min(...values,100),max=Math.max(...values,100),pad=Math.max(2,(max-min)*.12);const low=min-pad,high=max+pad,x=i=>56+i/20*575,y=v=>280-(v-low)/(high-low)*225;
  let html=axes(660,320)+`<text x="56" y="22">Simulated price index · starts at 100</text><text x="355" y="315" text-anchor="middle">Time · daily steps</text>`;
  for(const v of [low,(low+high)/2,high])html+=`<text x="45" y="${y(v)+4}" text-anchor="end">${v.toFixed(0)}</text><path d="M56 ${y(v)} H632" stroke="#bb93d5" stroke-opacity=".07"/>`;
  for(const t of [0,5,10,15,20])html+=`<text x="${x(t)}" y="300" text-anchor="middle">${t}</text>`;
  const d=shown.map((p,i)=>(i?'L':'M')+x(i).toFixed(2)+' '+y(p.price).toFixed(2)).join(' ');
  html+=`<path d="${d}" fill="none" stroke="#c7a3f2" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>`;
  if(state.count){let a=shown.at(-2),b=shown.at(-1);html+=`<path class="latest-segment" d="M${x(state.count-1)} ${y(a.price)} L${x(state.count)} ${y(b.price)}" fill="none" stroke="#f5a66d" stroke-width="4.5"/>`;}
  html+=`<circle cx="${x(state.count)}" cy="${y(last.price)}" r="4" fill="#f5a66d"/><text x="${Math.min(x(state.count)+12,565)}" y="${Math.max(y(last.price)-13,40)}" style="fill:#f5a66d">${last.price.toFixed(2)}</text>`;
  $('#price').innerHTML=html;
}
function stop(){clearInterval(timer);timer=null;state.playing=false;$('#play').textContent='Play the path';$('#play').setAttribute('aria-pressed','false');}
function advance(){if(state.count>=20)return;state.count++;last=points[state.count];render();if(!reduced.matches&&!state.paused){
  const segment=$('#price .latest-segment');
  if(segment){const length=segment.getTotalLength();segment.animate([{strokeDasharray:String(length),strokeDashoffset:length},{strokeDasharray:String(length),strokeDashoffset:0}],{duration:450,easing:'ease-out'});}
  $('#simulation-chain .current circle').animate([{filter:'drop-shadow(0 0 22px #c7a3f2)'},{filter:'drop-shadow(0 0 10px #c7a3f244)'}],{duration:450});
}}
$('#step').addEventListener('click',()=>{stop();advance()});
function play(){if(state.playing||state.count>=20)return;state.playing=true;$('#play').textContent='Pause';$('#play').setAttribute('aria-pressed','true');advance();if(state.playing)timer=setInterval(advance,800);}
let autoUsed=false,autoTimer=null,motionReady=false,lastScrollAt=performance.now();
function simulationReady(){
  const r=$('#simulation').getBoundingClientRect();
  const visible=Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,0));
  return visible/Math.min(r.height,innerHeight)>.72&&!document.documentElement.classList.contains('chain-in-transit');
}
function scheduleAutoplay(){
  clearTimeout(autoTimer);
  autoTimer=setTimeout(()=>{if(motionReady&&!autoUsed&&!document.hidden&&!state.paused&&!reduced.matches&&simulationReady()){autoUsed=true;play();}},350);
}
// Visibility changes and initial/deep-link arrivals also trigger the dwell check.
new IntersectionObserver(scheduleAutoplay,{threshold:[0,.5,.75,1]}).observe($('#simulation'));
window.addEventListener('pageshow',scheduleAutoplay);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)scheduleAutoplay();});
for(const id of ['play','step','reset','new-path'])$('#'+id).addEventListener('click',()=>{autoUsed=true;clearTimeout(autoTimer);});
$('#play').addEventListener('click',()=>{if(state.playing)stop();else play();});
window.addEventListener('scroll',()=>{lastScrollAt=performance.now();scheduleAutoplay();},{passive:true});
setInterval(()=>{if(!autoUsed&&motionReady&&performance.now()-lastScrollAt>450&&simulationReady())scheduleAutoplay();},600);
window.addEventListener('wheel',scheduleAutoplay,{passive:true});
document.addEventListener('mdgbm-arrived',scheduleAutoplay);
scheduleAutoplay();
$('#reset').addEventListener('click',()=>{stop();state.count=0;recalc()});
$('#new-path').addEventListener('click',()=>{stop();state.seed++;state.count=0;recalc()});
for(const [id,initial] of [['initial-up',1],['initial-down',-1]])$('#'+id).addEventListener('click',()=>{stop();state.initial=initial;state.count=0;$$('.segmented button').forEach(b=>{const active=b.id===id;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active))});recalc()});
for(const [id,key,factor] of [['p-up','pUU',.01],['p-down','pDU',.01],['size-up','scaleUp',.1],['size-down','scaleDown',.1]])$('#'+id).addEventListener('input',e=>{stop();state.count=0;state.p[key]=Number(e.target.value)*factor;$('#'+id+'-out').value=factor===.01?e.target.value+'%':state.p[key].toFixed(1)+'×';if(factor===.01)$('#'+id+'-complement').textContent=(100-Number(e.target.value))+'%';recalc()});
function question(which){$('#question-stage').classList.toggle('magnitude',which==='magnitude');$$('.question').forEach(b=>{let on=b.dataset.question===which;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on)});$('#question-description').textContent=which==='direction'?'The next direction is a probability, informed by the previous direction.':'Upward and downward moves draw their sizes separately. They do not have to be mirror images.';}
$$('.question').forEach(b=>{for(const event of ['click','focus'])b.addEventListener(event,()=>question(b.dataset.question))});
const hero=$('#hero-art');$('#home').addEventListener('pointermove',e=>{if(reduced.matches||state.paused||e.pointerType!=='mouse')return;const r=hero.getBoundingClientRect();hero.style.setProperty('--tilt-x',((e.clientX-r.left)/r.width-.5)*1.5+'deg');hero.style.setProperty('--tilt-y',-((e.clientY-r.top)/r.height-.5)*1.5+'deg')});$('#home').addEventListener('pointerleave',()=>{hero.style.setProperty('--tilt-x','0deg');hero.style.setProperty('--tilt-y','0deg')});
$('#motion').addEventListener('click',()=>{state.paused=!state.paused;document.documentElement.classList.toggle('motion-paused',state.paused);$('#motion').setAttribute('aria-pressed',state.paused);$('#motion').textContent=state.paused?'Resume motion':'Pause motion';if(state.paused)stop();document.dispatchEvent(new Event('mdgbm-motion'))});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
new IntersectionObserver(es=>{if(!es[0].isIntersecting){stop();autoUsed=false;}else scheduleAutoplay()},{threshold:.05}).observe($('#simulation-screen'));
const about=$('#about');$('#about-open')?.addEventListener('click',()=>{stop();about.showModal()});$('#about-close').addEventListener('click',()=>about.close());about.addEventListener('click',e=>{const r=about.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)about.close()});
const img=$('#glass-title');img.addEventListener('error',()=>hero.classList.add('asset-error'));if(img.complete&&!img.naturalWidth)hero.classList.add('asset-error');
recalc();


// Every scene remains in normal document flow. Navigation scrolls; it never hides pages.
let motionExperience=null;
const scenes=['home','idea','model','simulation'].map(id=>$('#'+id));
function navigate(id){
  if(motionExperience){motionExperience.navigate(id);return;}
  const target=$('#'+id);if(!target)return;
  target.scrollIntoView({behavior:reduced.matches||state.paused?'instant':'smooth',block:'start'});
  history.replaceState(null,'','#'+id);
}
$('#run-model').addEventListener('click',()=>navigate('simulation'));
$('#edit-calibration').addEventListener('click',()=>navigate('model'));
function closestScene(){if(motionExperience?.currentScene)return motionExperience.currentScene();return scenes.reduce((best,el,i)=>Math.abs(el.getBoundingClientRect().top)<Math.abs(scenes[best].getBoundingClientRect().top)?i:best,0)}
$('#page-up').addEventListener('click',()=>navigate(scenes[Math.max(0,closestScene()-1)].id));
$('#page-down').addEventListener('click',()=>navigate(scenes[Math.min(scenes.length-1,closestScene()+1)].id));
let scrollPending=false;
window.addEventListener('scroll',()=>{if(scrollPending)return;scrollPending=true;requestAnimationFrame(()=>{scrollPending=false;const i=closestScene();$('#page-up').disabled=i===0;$('#page-down').disabled=i===scenes.length-1;});},{passive:true});

// Anchor links use the same coordinated scroll as the arrows and primary controls.
$$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{const id=a.getAttribute('href').slice(1);if(document.getElementById(id)){e.preventDefault();navigate(id);}}));
import('./motion.mjs?v=cinematic-18').then(({setupMotion})=>{
  motionExperience=setupMotion({reduced,isPaused:()=>state.paused,onQuestion:question});motionReady=true;scheduleAutoplay();
}).catch(error=>{motionReady=true;scheduleAutoplay();console.warn('Motion enhancement unavailable; native scrolling remains active.',error);});
