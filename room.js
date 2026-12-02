(() => {
  const byId=id=>document.getElementById(id);
  const pet=window.petConfig, status=byId("status"), stage=byId("stage"), actions=byId("actions");
  const bubble=byId("bubble"), soundButton=byId("sound"), viewButton=byId("view");
  const storyLine=pet.lines;
  let visited=false;
  try{
    const key="sunset-room-visit-"+pet.id;
    visited=localStorage.getItem(key)==="yes";
    localStorage.setItem(key,"yes");
  }catch{}
  const date=new Intl.DateTimeFormat("zh-TW",{dateStyle:"long",timeZone:"UTC"}).format(new Date(pet.departed));
  const greeting=visited?storyLine.returning:storyLine.first;
  document.title=pet.name+"的小房間";
  byId("name").textContent=byId("tagName").textContent=pet.name;
  byId("dates").textContent=pet.id==="mumu"?"2015/07～2026/11":"約 "+pet.ageYears+" 歲 · "+date;
  byId("welcome").textContent=greeting[0];byId("welcomeDetail").textContent=greeting[1];
  byId("portrait").src=pet.portrait;byId("portrait").alt=pet.name+"的照片";
  function fail(message){
    byId("error").textContent=message;byId("error").hidden=false;status.hidden=true;
    viewButton.disabled=soundButton.disabled=true;
  }
  if(!window.THREE || !window.Room3D || !window.makeMemorialCat) {
    fail("小房間的 3D 元件載入失敗，請確認網站資料夾中的檔案都在。");return;
  }
  const T=THREE, v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const clamp=T.MathUtils.clamp;
  const coarse=matchMedia("(pointer: coarse)").matches;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  let renderer;
  try{
    renderer=new T.WebGLRenderer({antialias:!coarse,alpha:true,powerPreference:"low-power"});
  }catch{
    fail("這個瀏覽器目前無法顯示 3D 小房間。可以試著用支援 WebGL 的瀏覽器開啟。");return;
  }
  renderer.setClearColor(0x000000,0);
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.19;
  renderer.domElement.tabIndex=0;
  renderer.domElement.setAttribute("aria-label","小房間場景。使用方向鍵移動，或拖曳轉動視角。");
  stage.append(renderer.domElement);
  renderer.domElement.addEventListener("webglcontextlost",e=>{
    e.preventDefault();renderer.setAnimationLoop(null);
    fail("3D 畫面暫時中斷，請重新整理頁面回到小房間。");
  });
  const scene=new T.Scene();
  scene.add(new T.HemisphereLight("#ffe2bf","#b9a3ad",2.25));
  const sun=new T.DirectionalLight("#ffca88",2.2);sun.position.set(-.6,4.8,-3.3);scene.add(sun);
  const fill=new T.DirectionalLight("#ffead9",1.12);fill.position.set(4,4,8);scene.add(fill);
  const world=Room3D.build(scene,pet);
  const cat=makeMemorialCat(scene,pet);
  cat.root.rotation.y=.72;
  const camera=new T.PerspectiveCamera(44,1,.085,45);
  const player=v(.48,0,1.74), pivot=v(.12,.52,.10), look=v();
  let yaw=.48, tilt=.71, firstPerson=false, firstPitch=.32;
  let width=1,height=1, frame=new Float32Array(55), samples=0;
  let resolution=Math.min(devicePixelRatio,coarse?1.28:1.65);
  function resize(){
    width=Math.max(1,stage.clientWidth);height=Math.max(1,stage.clientHeight);
    camera.aspect=width/height;camera.updateProjectionMatrix();
    renderer.setPixelRatio(resolution);renderer.setSize(width,height,false);
  }
  new ResizeObserver(resize).observe(stage);resize();

  const marker=new T.Group();scene.add(marker);
  const ring=Room3D.mesh(marker,new T.RingGeometry(.128,.155,32),
    new T.MeshBasicMaterial({color:0xffdca5,transparent:true,opacity:.87,side:T.DoubleSide}),0,0,0);
  ring.rotation.x=-Math.PI/2;
  const dot=Room3D.mesh(marker,new T.CircleGeometry(.05,20),
    new T.MeshBasicMaterial({color:0xfbe5c4,transparent:true,opacity:.68,side:T.DoubleSide}),0,0,0);
  dot.rotation.x=-Math.PI/2;
  const dustCount=39, dustRandom=Room3D.seed(13), dustData=[];
  const dustGeo=new T.BufferGeometry(), dustPositions=new Float32Array(dustCount*3);
  for(let i=0;i<dustCount;i++)dustData.push([dustRandom()*5.7-2.8,dustRandom()*2.4+.16,dustRandom()*5.5-3,dustRandom()*7]);
  dustGeo.setAttribute("position",new T.BufferAttribute(dustPositions,3));
  const dustMap=Room3D.texture(32,32,(ctx)=>{
    const g=ctx.createRadialGradient(16,16,0,16,16,16);
    g.addColorStop(0,"#fff3d5");g.addColorStop(.35,"#ffedc7bb");g.addColorStop(1,"#ffdb9600");
    ctx.fillStyle=g;ctx.fillRect(0,0,32,32);
  });
  const dust=new T.Points(dustGeo,new T.PointsMaterial({color:"#ffe3ac",map:dustMap,size:.058,transparent:true,depthWrite:false,opacity:.65}));
  dust.frustumCulled=false;scene.add(dust);
  function updateDust(t){
    for(let i=0;i<dustCount;i++){
      const [x,y,z,p]=dustData[i];
      dustPositions[i*3]=x+Math.sin(t*.22+p)*.25;
      dustPositions[i*3+1]=y+Math.sin(t*.35+p)*.18;
      dustPositions[i*3+2]=z+Math.cos(t*.21+p)*.16;
    }
    dustGeo.attributes.position.needsUpdate=true;
  }

  function allowed(x,z,r=.20){
    return x>=-3.96&&x<=3.98&&z>=-3.47&&z<=3.42&&
      !world.obstacles.some(([a,b,c,d])=>x>a-r&&x<b+r&&z>c-r&&z<d+r);
  }
  function slide(point,dx,dz,r){
    if(allowed(point.x+dx,point.z,r))point.x+=dx;
    if(allowed(point.x,point.z+dz,r))point.z+=dz;
  }
  function clear(a,b,r){
    const steps=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.085);
    for(let i=1;i<=steps;i++){
      const t=i/steps;
      if(!allowed(T.MathUtils.lerp(a.x,b.x,t),T.MathUtils.lerp(a.z,b.z,t),r))return false;
    }
    return true;
  }
  function route(from,to,r){
    if(clear(from,to,r))return [to.clone()];
    const pad=r+.09;
    const corners=world.obstacles.flatMap(([a,b,c,d])=>[
      v(a-pad,0,c-pad),v(a-pad,0,d+pad),v(b+pad,0,c-pad),v(b+pad,0,d+pad)
    ]).filter(p=>allowed(p.x,p.z,r));
    const nodes=[from,to,...corners], distances=nodes.map((_,i)=>i?Infinity:0);
    const prev=[], pending=new Set(nodes.keys());
    while(pending.size){
      let curr=-1,best=Infinity;
      for(const i of pending)if(distances[i]<best){curr=i;best=distances[i];}
      if(curr<0||curr===1)break;
      pending.delete(curr);
      for(const j of pending){
        const d=best+nodes[curr].distanceTo(nodes[j]);
        if(d<distances[j]&&clear(nodes[curr],nodes[j],r)){distances[j]=d;prev[j]=curr;}
      }
    }
    if(!Number.isFinite(distances[1]))return [];
    const path=[];
    for(let i=1;i!==0;i=prev[i])path.unshift(nodes[i].clone());
    return path;
  }
  const keys=new Set(), motor=new Set(["KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"]);
  const stick=byId("joystick"), handle=stick.querySelector("i");
  const joy=new T.Vector2(), ray=new T.Raycaster(), screen=new T.Vector2();
  let stickId=null, drag=null, playerPath=[];
  const forward=v(), right=v(), motion=v();
  const canvas=renderer.domElement;
  function joystick(e){
    const rect=stick.getBoundingClientRect(), span=rect.width*.33;
    joy.set((e.clientX-rect.left-rect.width/2)/span,(e.clientY-rect.top-rect.height/2)/span).clampLength(0,1);
    handle.style.transform="translate("+joy.x*span+"px,"+joy.y*span+"px)";
  }
  stick.addEventListener("pointerdown",e=>{stickId=e.pointerId;stick.setPointerCapture(e.pointerId);joystick(e);});
  stick.addEventListener("pointermove",e=>{if(e.pointerId===stickId)joystick(e);});
  stick.addEventListener("lostpointercapture",()=>{stickId=null;joy.set(0,0);handle.style.transform="";});
  addEventListener("keydown",e=>{
    if(!motor.has(e.code)||e.ctrlKey||e.altKey||e.metaKey||e.target.matches("button,input,textarea,select,summary"))return;
    e.preventDefault();keys.add(e.code);
  });
  addEventListener("keyup",e=>keys.delete(e.code));
  addEventListener("blur",()=>keys.clear());
  canvas.addEventListener("pointerdown",e=>{
    if(e.button!==0||drag)return;
    canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,startX:e.clientX,startY:e.clientY,x:e.clientX,y:e.clientY,moved:false};
  });
  canvas.addEventListener("pointermove",e=>{
    if(drag?.id!==e.pointerId)return;
    if(!drag.moved&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<6)return;
    drag.moved=true;
    yaw-=(e.clientX-drag.x)*.006;
    if(firstPerson)firstPitch=clamp(firstPitch-(e.clientY-drag.y)*.005,-.53,1.23);
    else{
      yaw=clamp(yaw,-.13,1.38);
      tilt=clamp(tilt+(e.clientY-drag.y)*.005,.51,1.14);
    }
    drag.x=e.clientX;drag.y=e.clientY;
  });
  canvas.addEventListener("pointerup",e=>{
    if(drag?.id!==e.pointerId)return;
    if(!drag.moved){
      const rect=canvas.getBoundingClientRect();
      screen.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);
      ray.setFromCamera(screen,camera);
      const hit=ray.intersectObject(world.floor)[0];
      if(hit&&allowed(hit.point.x,hit.point.z))playerPath=route(player,hit.point,.20);
    }
    drag=null;
  });
  canvas.addEventListener("lostpointercapture",()=>{drag=null;});
  viewButton.addEventListener("click",()=>{
    firstPerson=!firstPerson;
    if(firstPerson){
      const angle=Math.atan2(player.x-cat.root.position.x,player.z-cat.root.position.z);
      yaw=Number.isFinite(angle)?angle:yaw;firstPitch=.38;
    }else yaw=.48;
    viewButton.textContent=firstPerson?"切換房間視角":"切換第一人稱";
    cameraUpdate(1);
  });
  function movePlayer(dt){
    forward.set(-Math.sin(yaw),0,-Math.cos(yaw));
    right.set(Math.cos(yaw),0,-Math.sin(yaw));
    const held=(a,b)=>Number(keys.has(a)||keys.has(b));
    const x=held("KeyD","ArrowRight")-held("KeyA","ArrowLeft")+joy.x;
    const z=held("KeyW","ArrowUp")-held("KeyS","ArrowDown")-joy.y;
    motion.copy(right).multiplyScalar(x).addScaledVector(forward,z).clampLength(0,1);
    const step=dt*2.05;
    if(motion.lengthSq()>.003){playerPath=[];slide(player,motion.x*step,motion.z*step);}
    else if(playerPath.length){
      const target=playerPath[0];
      motion.copy(target).sub(player);motion.y=0;
      if(motion.length()<=step){player.copy(playerPath.shift());}
      else{motion.setLength(step);slide(player,motion.x,motion.z);}
    }
    marker.visible=!firstPerson;
    marker.position.set(player.x,.105,player.z);
  }
  function cameraUpdate(dt){
    if(firstPerson){
      camera.position.set(player.x,1.38,player.z);
      look.set(player.x-Math.sin(yaw)*Math.cos(firstPitch),1.38-Math.sin(firstPitch),player.z-Math.cos(yaw)*Math.cos(firstPitch));
    }else{
      const blend=1-Math.exp(-5*dt);
      pivot.lerp(look.set(player.x*.19,.62,player.z*.19-.28),blend);
      const radius=(camera.aspect<.84?11.15:10.5)*Math.max(1,.83/camera.aspect);
      const horizontal=radius*Math.cos(tilt);
      camera.position.set(pivot.x+Math.sin(yaw)*horizontal,pivot.y+Math.sin(tilt)*radius,pivot.z+Math.cos(yaw)*horizontal);
      look.copy(pivot);
    }
    camera.lookAt(look);
  }

  let audio=null, gain=null, muted=true, melody=null, toneIndex=0;
  const notes=[261.63,329.63,392,440,392,329.63,293.66,349.23,440,523.25,440,349.23];
  function voice({hz,end=hz,duration=.5,volume=.05,type="sine",delay=0,tremolo=0}){
    if(muted||!audio)return;
    const now=audio.currentTime+delay, oscillator=audio.createOscillator(), env=audio.createGain();
    oscillator.type=type;oscillator.frequency.setValueAtTime(hz,now);
    oscillator.frequency.exponentialRampToValueAtTime(end,now+duration*.77);
    env.gain.setValueAtTime(.0001,now);env.gain.exponentialRampToValueAtTime(volume,now+Math.min(.11,duration*.32));
    env.gain.exponentialRampToValueAtTime(.0001,now+duration);
    oscillator.connect(env).connect(gain);
    if(tremolo){
      const pulse=audio.createOscillator(), depth=audio.createGain();
      pulse.frequency.value=tremolo;depth.gain.value=volume*.27;pulse.connect(depth).connect(env.gain);
      pulse.start(now);pulse.stop(now+duration);pulse.onended=()=>{pulse.disconnect();depth.disconnect();};
    }
    oscillator.start(now);oscillator.stop(now+duration+.02);oscillator.onended=()=>{oscillator.disconnect();env.disconnect();};
  }
  function motif(){
    const hz=notes[toneIndex++%notes.length];
    voice({hz,duration:2.3,volume:.027});
    voice({hz:hz/2,duration:2.8,volume:.017,delay:.21});
  }
  const purr=()=>{voice({hz:42,end:36,duration:1.65,type:"triangle",volume:.077,tremolo:23});voice({hz:87,end:76,duration:1.55,volume:.028,tremolo:24});};
  const meow=()=>{voice({hz:560,end:295,duration:.48,type:"triangle",volume:.059});voice({hz:680,end:330,duration:.33,volume:.039,delay:.045});};
  soundButton.addEventListener("click",async()=>{
    try{
      if(!audio){
        audio=new (window.AudioContext||window.webkitAudioContext)();
        gain=audio.createGain();gain.gain.value=.6;gain.connect(audio.destination);
      }
      muted=!muted;
      if(muted){
        clearInterval(melody);gain.gain.setTargetAtTime(0,audio.currentTime,.04);
      }else{
        await audio.resume();
        if(!muted){
          gain.gain.setTargetAtTime(.6,audio.currentTime,.08);motif();
          clearInterval(melody);melody=setInterval(motif,1850);
        }
      }
      soundButton.setAttribute("aria-pressed",String(!muted));
      soundButton.textContent=muted?"♫ 聲音關閉":"♫ 聲音開啟";
    }catch{
      muted=true;soundButton.textContent="聲音無法開啟";soundButton.disabled=true;
    }
  });

  const personality=pet.personality, spots=world.spots;
  const schedule=["loaf","cabinet","play","sofa","bowl","stretch","nap","roll","house"];
  const restDuration={loaf:7,stretch:2.3,nap:8,roll:6,house:10,play:2.6};
  const perches={
    sofa:{floor:spots.sofaFloor,seat:spots.sofaSeat,restHeading:[0,1]},
    cabinet:{floor:spots.cabinetFloor,seat:spots.cabinetTop,restHeading:[-1,-.12]}
  };
  const householdActions={feed:"bowl",roll:"roll",sofa:"sofa",cabinet:"cabinet",play:"play"};
  const destination={loaf:spots.sun,nap:spots.nap,roll:spots.roll,house:spots.door,bowl:spots.bowl,sofa:spots.sofaFloor,cabinet:spots.cabinetFloor};
  const toyTarget=v(), toyHome=world.toyHome;
  const root=cat.root, rootPos=root.position;
  const projected=v(), toPlayer=v(), catMove=v();
  let time=0, prev=performance.now(), state="welcome", since=0, idleCycle=0, nextRest=5.2;
  let nextMeow=personality.meowEvery[0], bubbleUntil=0, itinerary=[], goalTag="", goal=null;
  let ritual=null, outsideHouse=true, closeWas=false, lastBump=-8;
  let lastStatus="", notice="", noticeUntil=0;
  const say=(line,seconds=2.6)=>{notice=line;noticeUntil=time+seconds;};
  let cheerUntil=0, cheerStart=-10, hop=0;
  document.addEventListener("mumu:cheer",()=>{
    cheerUntil=time+20;
    say("好多留言！"+pet.name+"開心地跳了跳。",3.1);
    showBubble("♡ ♡",2.6);
  });
  function switchState(next) {
    if(next!==state){state=next;since=time;}
  }
  function showBubble(text,seconds){
    bubble.textContent=text;bubbleUntil=time+seconds;
  }
  function cancelTrip(){
    itinerary=[];goalTag="";goal=null;
  }
  function turn(dx,dz,dt){
    if(Math.hypot(dx,dz)<.001)return;
    const desired=Math.atan2(dx,dz), diff=Math.atan2(Math.sin(desired-root.rotation.y),Math.cos(desired-root.rotation.y));
    root.rotation.y+=diff*(1-Math.exp(-10*dt));
  }
  function travel(tag,dest,speed,dt,direct=false){
    if(goalTag!==tag||!goal||goal.distanceToSquared(dest)>.105){
      goalTag=tag;goal=dest.clone();
      itinerary=direct?[goal]:route(rootPos,goal,.13);
    }
    const next=itinerary[0];
    if(!next)return rootPos.distanceTo(dest)<.35;
    catMove.copy(next).sub(rootPos);
    const d=catMove.length(), step=speed*dt;
    turn(catMove.x,catMove.z,dt);
    if(d<=step){rootPos.copy(itinerary.shift());return itinerary.length===0;}
    rootPos.addScaledVector(catMove,step/d);return false;
  }
  function follow(distance,speed,dt){
    toPlayer.copy(rootPos).sub(player).setY(0).normalize();
    const dest=player.clone().addScaledVector(toPlayer,distance);
    if(allowed(dest.x,dest.z,.13))return travel("player",dest,speed,dt);
    return travel("player",player,speed,dt);
  }
  function bump(){
    switchState("bump");lastBump=time;say(storyLine.hello);showBubble("♥",1.8);purr();
  }
  function startRitual(type,fromPlayer=false){
    ritual={type,phase:"travel",fromPlayer};cancelTrip();
    if(type==="bowl"&&fromPlayer){
      world.treats.visible=true;say(storyLine.feed,3.4);showBubble("♪",1.15);
    }
    if(type==="roll"&&fromPlayer)say(storyLine.rollWalk,3.4);
    if(perches[type]&&fromPlayer)say(storyLine[type+"Walk"],3.4);
    if(type==="play"){
      const side=world.toy.position.x-toyHome.x>.20?-1:1;
      ritual.toyFrom=world.toy.position.x;
      ritual.toyTo=toyHome.x+(side>0?.59:0);
      toyTarget.copy(spots.play);
      toyTarget.x=ritual.toyFrom-side*(toyHome.x-spots.play.x);
      toyTarget.z+=side*.19;
    }
  }
  function endRitual(){
    ritual=null;nextRest=time+7.5;cancelTrip();switchState("idle");
  }
  function handlePerch(dt){
    const {phase,type}=ritual, {floor,seat,restHeading}=perches[type];
    if(phase==="prepareUp"||phase==="prepareDown"){
      const up=phase==="prepareUp";
      const direction=up?1:-1;
      turn((seat.x-floor.x)*direction,(seat.z-floor.z)*direction,dt);
      if(time-since>(up?.34:.48)){
        ritual.phase=up?"jumpUp":"jumpDown";switchState(up?"jumpUp":"jumpDown");
      }
      return false;
    }
    if(phase==="jumpUp"||phase==="jumpDown"){
      const up=phase==="jumpUp", t=clamp((time-since)/(up?.71:.63),0,1);
      rootPos.lerpVectors(up?floor:seat,up?seat:floor,t);
      rootPos.y+=(up?.38:.31)*4*t*(1-t);
      if(t===1){
        if(up){ritual.phase="perchRest";switchState("loaf");say(storyLine[type],4);}
        else{ritual.phase="landing";switchState("crouch");}
      }
      return false;
    }
    if(phase==="perchRest"){
      turn(...restHeading,dt);
      if(time-since>5.7){ritual.phase="prepareDown";switchState("crouch");}
    }else if(time-since>.22){
      say(storyLine.sofaDown);
      endRitual();
    }
    return false;
  }
  function handleRitual(dt,speed){
    const {type,phase,fromPlayer}=ritual;
    if(perches[type]&&phase!=="travel")return handlePerch(dt);
    if(phase==="travel"){
      if(type==="stretch"){switchState(type);ritual.phase="rest";say(storyLine.stretch);return false;}
      switchState("walk");
      if(travel(type,type==="play"?toyTarget:destination[type],type==="bowl"&&fromPlayer?speed*1.55:speed,dt)){
        cancelTrip();
        if(type==="house"){ritual.phase="enter";outsideHouse=false;}
        else if(perches[type]){ritual.phase="prepareUp";switchState("crouch");}
        else{
          switchState(type==="bowl"?fromPlayer?"eat":"bowl":type);ritual.phase="rest";
          if(type!=="bowl"&&type!=="play")say(storyLine[type],3.1);
          if(type==="roll"&&fromPlayer)showBubble("♡",1.8);
        }
        return false;
      }
      return true;
    }
    if(phase==="enter"){
      switchState("walk");
      if(travel("inside",spots.house,speed*.65,dt,true)){
        outsideHouse=false;cancelTrip();switchState("house");ritual.phase="rest";say(storyLine.house,3.2);
      }
      return true;
    }
    if(phase==="exit"){
      switchState("walk");
      if(travel("outside",spots.door,speed*.65,dt,true)){
        outsideHouse=true;cancelTrip();
        if(ritual.next)startRitual(ritual.next.type,ritual.next.fromPlayer);
        else endRitual();
      }
      return true;
    }
    if(type==="bowl"||type==="house")turn(0,1,dt);
    if(type==="play"){
      const age=time-since, progress=clamp((age-.55)/1.2,0,1);
      turn(ritual.toyTo-ritual.toyFrom,0,dt);
      if(age>=.55&&!ritual.tapped){ritual.tapped=true;say(storyLine.play);showBubble("♪",1.2);}
      const oldX=world.toy.position.x;
      world.toy.position.x=T.MathUtils.lerp(ritual.toyFrom,ritual.toyTo,1-(1-progress)**3);
      world.toy.rotation.z-=(world.toy.position.x-oldX)/.102;
      world.toyShadow.position.x=world.toy.position.x;
    }
    if(type==="loaf"||type==="nap"||(type==="roll"&&time-since<.5))turn(player.x-rootPos.x,player.z-rootPos.z,dt);
    if(time-since>(type==="bowl"?(fromPlayer?3.1:2.1):restDuration[type])){
      if(type==="bowl"&&fromPlayer){world.treats.visible=false;say(storyLine.eat);showBubble("♡",1.35);}
      if(type==="house"){ritual.phase="exit";cancelTrip();}
      else endRitual();
    }
    return false;
  }
  function react(action){
    const distance=Math.hypot(player.x-rootPos.x,player.z-rootPos.z);
    if(distance>2.07)return;
    if(action==="feed"&&!personality.lovesTreats)return;
    if(ritual?.fromPlayer||(perches[ritual?.type]&&ritual.phase!=="travel"))return;
    const requested=householdActions[action];
    if(ritual?.type==="house"&&!outsideHouse){
      if(action==="call"){ritual.phase="exit";cancelTrip();say(storyLine.call);showBubble("♪",1.2);}
      if(requested){ritual.phase="exit";ritual.next={type:requested,fromPlayer:true};cancelTrip();}
      return;
    }
    ritual=null;cancelTrip();nextRest=time+8.5;outsideHouse=true;
    if(requested)startRitual(requested,true);
    if(action==="pet"){switchState("pet");since=time;say(storyLine.pet);showBubble("♥",1.7);purr();}
    if(action==="call"){switchState("call");since=time;say(storyLine.call);showBubble("♪",1.2);}
  }
  actions.addEventListener("click",e=>{
    const action=e.target.closest("button")?.dataset.action;
    if(action)react(action);
  });
  actions.querySelector('[data-action="feed"]').hidden=!personality.lovesTreats;
  function updateCat(dt){
    const distance=Math.hypot(player.x-rootPos.x,player.z-rootPos.z), age=time-since, speed=personality.walksPerSecond;
    let moving=false;
    if(ritual)moving=handleRitual(dt,speed);
    else if(state==="welcome"&&time<.72){}
    else if(state==="welcome"||state==="approach"){
      switchState("approach");
      if(distance>1.06){follow(.99,speed*.92,dt);moving=true;}
      else{
        cancelTrip();nextRest=time+5.2;
        if(personality.headBumps)bump();else switchState("idle");
      }
    }else if(state==="bump"||state==="pet"||state==="call"){
      turn(player.x-rootPos.x,player.z-rootPos.z,dt);
      if(state==="call"&&age>.40&&distance>1.05){follow(.96,speed*1.1,dt);moving=true;}
      if(age>(state==="call"?2.65:state==="pet"?2.12:1.52)){cancelTrip();switchState("idle");}
    }else if(personality.follows&&distance>2.12&&time<nextRest){
      switchState("walk");follow(1.12,speed*.98,dt);moving=true;
    }else if(time>=nextRest){
      startRitual(schedule[idleCycle++%schedule.length]);
    }else{
      cancelTrip();switchState("idle");
      if(distance<1.07&&!closeWas&&time-lastBump>6.5&&personality.headBumps)bump();
      if(distance<1.82)turn(player.x-rootPos.x,player.z-rootPos.z,dt*.5);
    }
    if(!ritual&&time>=nextMeow&&outsideHouse){
      showBubble(storyLine.meow,1.85);meow();
      nextMeow=time+T.MathUtils.lerp(...personality.meowEvery,Math.random());
    }
    closeWas=distance<1.14;
    const canCheer=!ritual||(ritual.phase==="travel"&&rootPos.y<.1);
    if(cheerUntil>time&&canCheer){
      cheerUntil=0;cheerStart=time;
      say("好多留言！"+pet.name+"開心地跳了跳。",3.1);
      showBubble("♡ ♡",2.6);
    }
    const cheerAge=time-cheerStart;
    const cheering=cheerAge<2.25&&canCheer;
    hop=cheering&&!reduced?Math.max(0,Math.sin(cheerAge*9.2))*.24*(1-cheerAge/2.6):0;
    const cheerPose=cheering&&(state==="idle"||state==="bump")&&!reduced;
    cat.animate(cheerPose?"bump":state,cheerPose?cheerAge%1.48:time-since,time,dt,moving);
    const sleeping=state==="house";
    const perch=perches[ritual?.type], perched=perch&&ritual.phase==="perchRest";
    world.catShadow.visible=!sleeping&&(perched||rootPos.y<.15);
    world.catShadow.position.x=rootPos.x;world.catShadow.position.z=rootPos.z;
    world.catShadow.position.y=perched?perch.seat.y+.008:.035;
    actions.hidden=distance>2.07;
    const busy=Boolean(ritual?.fromPlayer||(perch&&ritual.phase!=="travel"));
    for(const button of actions.children)button.disabled=busy||(!outsideHouse&&button.dataset.action==="pet");
    const label=time<noticeUntil?notice:distance<=2.07?storyLine.near:storyLine.far;
    if(lastStatus!==label){status.textContent=label;lastStatus=label;}
  }
  function updateBubble(){
    if(time>=bubbleUntil){bubble.hidden=true;return;}
    cat.head.getWorldPosition(projected);
    projected.y+=.46;projected.project(camera);
    bubble.hidden=projected.z>1||projected.z< -1||Math.abs(projected.x)>.97||Math.abs(projected.y)>.97;
    if(!bubble.hidden){
      bubble.style.left=(projected.x*.5+.5)*width+"px";
      bubble.style.top=(.5-projected.y*.5)*height+"px";
    }
  }
  const companion=window.makeDandanCompanion?.({scene,player,other:cat.root,route,allowed,camera,stage,purr});
  cameraUpdate(1);
  renderer.setAnimationLoop(now=>{
    const delta=now-prev;prev=now;
    const dt=clamp(delta/1000,0,.05);time+=dt;
    if(delta<110&&time>1.5){
      frame[samples++%frame.length]=delta;
      if(samples%frame.length===0&&resolution>.86&&frame.reduce((a,b)=>a+b,0)/frame.length>29){
        resolution=Math.max(.86,resolution*.82);resize();
      }
    }
    movePlayer(dt);cameraUpdate(dt);updateCat(dt);companion?.update(time,dt);updateBubble();updateDust(reduced?0:time);
    rootPos.y+=hop;
    renderer.render(scene,camera);
    rootPos.y-=hop;
  });
})();







