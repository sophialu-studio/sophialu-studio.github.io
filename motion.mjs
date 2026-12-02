import Lenis from './vendor/lenis.mjs';

// Original choreography using documented Lenis + ScrollTrigger APIs.
// Native scrolling remains the fallback; controls and content never depend on motion.
export function setupMotion({reduced, isPaused, onQuestion=()=>{}}) {
  const gsap=window.gsap, ScrollTrigger=window.ScrollTrigger;
  if(!gsap||!ScrollTrigger)return null;
  gsap.registerPlugin(ScrollTrigger);
  const $=s=>document.querySelector(s);
  const desktop=matchMedia('(min-width: 900px) and (min-height: 650px)');
  let lenis=null,context=null,opening=null,stage=null,openingTrigger=null;
  const home=$('#home'),idea=$('#idea'),main=$('main');
  const deco=document.createElement('div');deco.id='continuity-art';deco.setAttribute('aria-hidden','true');
  deco.innerHTML='<svg viewBox="0 0 300 300"><defs><linearGradient id="glass-ribbon" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#eedfff" stop-opacity=".7"/><stop offset=".3" stop-color="#a568e8" stop-opacity=".12"/><stop offset=".65" stop-color="#c7a3f2" stop-opacity=".5"/><stop offset="1" stop-color="#8c56c2" stop-opacity=".08"/></linearGradient></defs><ellipse cx="150" cy="150" rx="103" ry="66" transform="rotate(-35 150 150)" fill="none" stroke="url(#glass-ribbon)" stroke-width="16"/><ellipse cx="150" cy="150" rx="103" ry="66" transform="rotate(35 150 150)" fill="none" stroke="url(#glass-ribbon)" stroke-width="5"/></svg>';
  document.body.append(deco);
  const ribbon=document.createElement('div');ribbon.id='corner-ribbon';ribbon.setAttribute('aria-hidden','true');
  ribbon.innerHTML='<svg viewBox="0 0 320 260"><defs><linearGradient id="ribbon-light" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#a46ed7" stop-opacity="0"/><stop offset=".32" stop-color="#b58ade" stop-opacity=".16"/><stop offset=".58" stop-color="#ebd9ff" stop-opacity=".55"/><stop offset=".8" stop-color="#a76fd8" stop-opacity=".15"/><stop offset="1" stop-color="#9a64ca" stop-opacity="0"/></linearGradient></defs><path class="ribbon-body" d="M-35 215 C40 215 75 172 119 111 C167 44 233 25 344 57" fill="none" stroke="url(#ribbon-light)" stroke-width="6" stroke-linecap="round"/><path class="ribbon-edge" d="M-35 210 C40 210 75 167 119 106 C167 39 233 20 344 52" fill="none" stroke="url(#ribbon-light)" stroke-width="1.4"/><path class="ribbon-glimmer" pathLength="100" d="M-35 210 C40 210 75 167 119 106 C167 39 233 20 344 52" fill="none" stroke="#f1e4ff" stroke-width="1.8" stroke-linecap="round"/></svg>';
  document.body.append(ribbon);
  const bridge=document.createElement('div');bridge.id='chain-bridge';bridge.setAttribute('aria-hidden','true');document.body.append(bridge);
  const guide=document.createElement('div');guide.id='journey-thread';guide.setAttribute('aria-hidden','true');
  guide.innerHTML='<svg viewBox="0 0 32 500" preserveAspectRatio="none"><path d="M16 0 C2 130 30 270 16 500"/><circle cx="16" cy="250" r="3"/></svg>';document.body.append(guide);
  let lastMarkup='',settleTimer=null,settling=false,scrollQuestion='';
  function selectScrollQuestion(value){if(value!==scrollQuestion){scrollQuestion=value;onQuestion(value);}}
  let holdUntil=0,previousScroll=scrollY,stickyAt=null,releasedAt=null;
  const scrollHold=createScrollHold();
  function scenePoints(){return [0,...(openingTrigger?[openingTrigger.start+(openingTrigger.end-openingTrigger.start)*.55,openingTrigger.start+(openingTrigger.end-openingTrigger.start)*.88]:[idea.offsetTop]),$('#model').getBoundingClientRect().top+scrollY,$('#simulation').getBoundingClientRect().top+scrollY];}
  function arrived(){stickyAt=scrollY;releasedAt=null;scrollHold.reset();holdUntil=performance.now()+(Math.abs($('#simulation').getBoundingClientRect().top)<4?420:160);previousScroll=scrollY;document.dispatchEvent(new Event('mdgbm-arrived'));}
  function catchArrival(){
    const now=scrollY,from=previousScroll;previousScroll=now;
    if(settling||!desktop.matches||Math.abs(now-from)<.5)return;
    const crossed=scenePoints().find(y=>y>0&&((from<y-2&&now>=y)||(from>y+2&&now<=y)));
    if(crossed===undefined)return;
    settling=true;lenis.scrollTo(crossed,{duration:.32,easing:t=>1-Math.pow(1-t,3),onComplete:()=>{settling=false;arrived();}});
  }
  // A settled scene absorbs small wheel gestures before releasing normal scrolling.
  window.addEventListener('wheel',e=>{
    if(!lenis||!desktop.matches||reduced.matches||isPaused()||e.ctrlKey||e.metaKey||e.target.closest?.('dialog,input,textarea,select,[contenteditable="true"]')||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
    if(releasedAt!==null&&Math.abs(scrollY-releasedAt)>48)releasedAt=null;
    if(stickyAt!==null&&Math.abs(scrollY-stickyAt)>4){stickyAt=null;scrollHold.reset();}
    if(stickyAt===null&&releasedAt===null&&!settling){
      const point=scenePoints().find(y=>Math.abs(scrollY-y)<3);
      if(point!==undefined){stickyAt=point;scrollHold.reset();}
    }
    const now=performance.now();
    const block=()=>{e.preventDefault();e.stopImmediatePropagation();};
    if(now<holdUntil){block();return;}
    if(stickyAt===null)return;
    const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);
    if(!delta)return;
    if(scrollHold.push(delta,now)){
      releasedAt=stickyAt;stickyAt=null;scrollHold.reset();
      return;
    }
    block();
  },{passive:false,capture:true});
  function settleNearby(){
    clearTimeout(settleTimer);
    if(settling||!lenis||!desktop.matches||reduced.matches||isPaused())return;
    settleTimer=setTimeout(()=>{
      if(document.activeElement?.matches('input,textarea,select')||document.querySelector('dialog[open]'))return;
      const points=scenePoints();
      const nearest=points.reduce((a,b)=>Math.abs(a-scrollY)<Math.abs(b-scrollY)?a:b);
      const gap=Math.abs(nearest-scrollY),radius=innerHeight*(nearest===points.at(-1)?.42:.3);
      if(gap<3||gap>radius||releasedAt!==null&&Math.abs(nearest-releasedAt)<4)return;
      settling=true;
      lenis.scrollTo(nearest,{duration:.7,easing:t=>1-Math.pow(1-t,3),onComplete:()=>{settling=false;updateBridge();arrived();}});
    },120);
  }
  function interruptSettling(){clearTimeout(settleTimer);if(settling){settling=false;if(lenis)lenis.scrollTo(scrollY,{immediate:true});}}
  window.addEventListener('wheel',interruptSettling,{passive:true});
  window.addEventListener('touchstart',interruptSettling,{passive:true});

  let bridgeFrame=0;
  function scheduleBridge(){if(!bridgeFrame)bridgeFrame=requestAnimationFrame(()=>{bridgeFrame=0;updateBridge();});}
  function updateBridge(){
    if(!openingTrigger){const r=idea.getBoundingClientRect();if(r.top<innerHeight&&r.bottom>0)selectScrollQuestion(r.top<innerHeight*.1?'magnitude':'direction');}
    const source=$('#calibration-chain'),target=$('#simulation-chain');
    const start=$('#model').getBoundingClientRect().top+scrollY,end=$('#simulation').getBoundingClientRect().top+scrollY;
    const t=(scrollY-start)/(end-start);
    if(desktop.matches&&!reduced.matches&&!isPaused()){
      const ideaY=openingTrigger?openingTrigger.start+(openingTrigger.end-openingTrigger.start)*.55:idea.offsetTop;
      const keys=[{at:0,x:0,y:0,scale:1,rotation:0,opacity:.7},{at:ideaY,x:68,y:-innerHeight*.58,scale:.48,rotation:100,opacity:.6},{at:start,x:-55,y:-innerHeight*.17,scale:innerWidth*.72/deco.offsetWidth,rotation:125,opacity:.14},{at:end,x:-55,y:-innerHeight*.35,scale:innerWidth*.72/deco.offsetWidth,rotation:155,opacity:.09}];
      let i=0;while(i<keys.length-2&&scrollY>keys[i+1].at)i++;
      const a=keys[i],b=keys[i+1],u=Math.max(0,Math.min(1,(scrollY-a.at)/(b.at-a.at))),t=u*u*(3-2*u),mix=k=>a[k]+(b[k]-a[k])*t;
      gsap.set(deco,{xPercent:mix('x'),y:mix('y'),scale:mix('scale'),rotation:mix('rotation'),opacity:mix('opacity')});
    }
    const on=desktop.matches&&!reduced.matches&&!isPaused()&&t>.25&&t<.985;
    document.documentElement.classList.toggle('chain-in-transit',on);
    bridge.hidden=!on;source.style.opacity=on?'0':'';target.style.opacity=on?'0':'';
    if(!on)return;
    const a=source.getBoundingClientRect(),b=target.getBoundingClientRect(),mix=(x,y)=>x+(y-x)*Math.max(0,(t-.25)/.75);
    const markup=source.innerHTML;
    if(markup!==lastMarkup){lastMarkup=markup;bridge.innerHTML=markup.replace(/id="([^"]+)"/g,(_,id)=>'id="bridge-'+id+'"').replace(/url\(#([^)]*)\)/g,(_,id)=>'url(#bridge-'+id+')');}
    Object.assign(bridge.style,{left:mix(a.left,b.left)+'px',top:mix(a.top,b.top)+'px',width:mix(a.width,b.width)+'px',height:mix(a.height,b.height)+'px'});
  }
  function build(){
    stickyAt=null;releasedAt=null;scrollHold.reset();
    clearTimeout(settleTimer);settling=false;cancelAnimationFrame(bridgeFrame);bridgeFrame=0;
    if(context){context.revert();context=null;}
    if(lenis){lenis.destroy();lenis=null;}
    if(opening){main.insertBefore(home,opening);main.insertBefore(idea,opening);opening.remove();opening=null;}
    openingTrigger=null;home.inert=false;idea.inert=false;
    document.documentElement.classList.remove('smooth-experience');
    deco.hidden=reduced.matches||isPaused();ribbon.hidden=deco.hidden;guide.hidden=deco.hidden;bridge.hidden=true;
    if(reduced.matches||isPaused()){updateBridge();return;}
    document.documentElement.classList.add('smooth-experience');
    lenis=new Lenis({duration:1.05,smoothWheel:true,syncTouch:false,autoRaf:false,anchors:false,prevent:el=>el.closest('dialog')});
    lenis.on('scroll',()=>{catchArrival();ScrollTrigger.update();scheduleBridge();settleNearby();});
    if(desktop.matches){
      opening=document.createElement('div');opening.id='opening';stage=document.createElement('div');stage.className='opening-stage';main.insertBefore(opening,home);opening.append(stage);stage.append(home,idea);
    }
    context=gsap.context(()=>{
      if(opening){
        const tl=gsap.timeline({scrollTrigger:{trigger:opening,start:'top top',end:()=>'+='+innerHeight*2,pin:stage,scrub:true,anticipatePin:1,invalidateOnRefresh:true,onUpdate:self=>{home.inert=self.progress>.24;idea.inert=self.progress<.24;selectScrollQuestion(self.progress>=.72?'magnitude':'direction');}}});
        openingTrigger=tl.scrollTrigger;
        tl.to('#hero-art',{yPercent:-45,scale:.78,opacity:0,ease:'power2.in',duration:.4},0)
          .to('.hero-bottom',{opacity:0,y:-30,duration:.25},0)
          .to('.hero-full-name',{opacity:0,y:-60,duration:.4},0)
          .fromTo('#idea',{opacity:0,y:100},{opacity:1,y:0,ease:'power2.out',duration:.45},.48)
          .fromTo('.idea-copy h2',{y:65},{y:0,duration:.45,ease:'power2.out'},.48)
          .fromTo('.question-stage',{y:110,rotate:3},{y:0,rotate:0,duration:.5,ease:'power2.out'},.52)
          .to(ribbon,{xPercent:-35,yPercent:-38,scale:.65,rotation:-28,opacity:.8,duration:.9,ease:'power2.inOut'},0)
          .to({},{duration:1},1.02);
      }else{
        gsap.to('#hero-art',{yPercent:-22,opacity:0,ease:'none',scrollTrigger:{trigger:home,start:'top top',end:'bottom 20%',scrub:true}});
      }
      gsap.fromTo(guide,{opacity:0,scaleY:.2},{opacity:.7,scaleY:1,ease:'none',scrollTrigger:{trigger:'#model',start:'top bottom',end:'top 20%',scrub:true}});
      gsap.to(ribbon,{y:()=>innerHeight*.47,rotation:12,ease:'none',scrollTrigger:{trigger:'#model',start:'top bottom',end:'top top',scrub:true}});

      gsap.to(guide,{yPercent:20,ease:'none',scrollTrigger:{trigger:'#simulation',start:'top bottom',end:'top top',scrub:true}});
      gsap.fromTo('.calibration-grid',{y:35,opacity:.35},{y:0,opacity:1,stagger:.1,ease:'power2.out',scrollTrigger:{trigger:'#model',start:'top 100%',end:'top 10%',scrub:true}});
      if(desktop.matches)gsap.to('#calibration-screen > .screen-heading, #calibration-screen > .screen-bottom, .direction-controls, .magnitude-controls, .calibration-part h3, .calibration-part .part-intro, #density',{opacity:0,y:-45,ease:'power1.in',scrollTrigger:{trigger:'#model',start:'top -12%',end:'top -25%',scrub:true}});
      gsap.fromTo('#simulation .simulation-grid>div:last-child',{x:desktop.matches?70:0,y:desktop.matches?0:35,opacity:0},{x:0,y:0,opacity:1,ease:'power2.out',scrollTrigger:{trigger:'#simulation',start:'top 85%',end:'top 15%',scrub:true}});
      gsap.fromTo('#simulation .screen-heading',{y:40,opacity:.1},{y:0,opacity:1,scrollTrigger:{trigger:'#simulation',start:'top 85%',end:'top 20%',scrub:true}});
    });
    ScrollTrigger.refresh();updateBridge();
  }
  gsap.ticker.add(time=>{if(lenis)lenis.raf(time*1000);});
  window.addEventListener('scroll',scheduleBridge,{passive:true});
  window.addEventListener('resize',scheduleBridge);
  desktop.addEventListener('change',build);reduced.addEventListener('change',build);
  document.addEventListener('mdgbm-motion',build);
  build();
  function navigate(id){
    const el=$('#'+id);if(!el)return;
    const y=id==='idea'&&openingTrigger?openingTrigger.start+(openingTrigger.end-openingTrigger.start)*.55: id==='home'?0:el.getBoundingClientRect().top+scrollY;
    stickyAt=null;releasedAt=null;scrollHold.reset();holdUntil=0;
    clearTimeout(settleTimer);
    if(lenis){settling=true;lenis.scrollTo(y,{duration:1.15,onComplete:()=>{settling=false;arrived();}});}else window.scrollTo({top:y,behavior:reduced.matches||isPaused()?'instant':'smooth'});
    history.replaceState(null,'','#'+id);
  }
  if(location.hash&&['#home','#idea','#model','#simulation'].includes(location.hash))requestAnimationFrame(()=>navigate(location.hash.slice(1)));
  return {navigate,currentScene(){if(openingTrigger&&scrollY<=openingTrigger.end+10)return scrollY<openingTrigger.end*.5?0:1;return scrollY<$('#simulation').offsetTop-innerHeight*.5?2:3;}};
}

// Wheel input is normalized to pixels by the caller. A lone nudge never releases.
export function createScrollHold(){
  let amount=0,direction=0,last=-Infinity;
  return {
    reset(){amount=0;direction=0;last=-Infinity;},
    push(delta,now){
      const next=Math.sign(delta);
      if(!next)return false;
      if(now-last>360||next!==direction)amount=0;
      direction=next;last=now;
      amount+=Math.min(Math.abs(delta),80);
      return amount>=140;
    }
  };
}
