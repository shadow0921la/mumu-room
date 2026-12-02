(() => {
  const T=THREE;
  const profile={
    id:"dandan", name:"蛋蛋", scale:.92*.85, tailKinkDegrees:30,
    coat:{ginger:true,tabby:"#c48647",stripe:"#986032",patch:"#b2743e",white:"#efd6ad",chest:"#dba774",paw:"#d9ad7d",eye:"#91904d",nose:"#bc7764",ear:"#cc9281"},
    speed:1.55,
    lines:{
      bump:"蛋蛋跑過來，用頭蹭了蹭你。", rollToy:"蛋蛋翻肚，把玩具抱在前腳間。",
      chew:"蛋蛋偷偷咬了幾下玩具。", eat:"蛋蛋聽見零食聲，馬上跑來吃。", nap:"蛋蛋在地毯附近打了個盹。"
    }
  };
  const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const {ball,group,mesh,texture}=Room3D;
  window.makeDandanCompanion=({scene,player,other,route,allowed,camera,stage,purr})=>{
    const cat=makeMemorialCat(scene,profile), root=cat.root;
    root.position.set(1.34,0,-.88);
    const panel=document.getElementById("dandanPanel"), status=document.getElementById("dandanStatus");
    const bubble=document.getElementById("dandanBubble");
    const toyHome=V(1.78,.10,2.94), toy=group(scene,...toyHome.toArray());
    ball(toy,"#6fa891",0,0,0,.124,.096,.075);
    ball(toy,"#90baa3",-.083,.046,0,.045,.042,.028);
    ball(toy,"#edd6ab",.115,-.026,0,.053,.031,.021);
    const bowl=group(scene,-1.93,0,2.84);
    const bowlProfile=[[0,.025],[.20,.025],[.26,.075],[.29,.158],[.26,.158],[.23,.068],[0,.062]];
    mesh(bowl,new T.LatheGeometry(bowlProfile.map(p=>new T.Vector2(...p)),24),"#6f9388",0,0,0);
    const snacks=group(bowl);
    for(let i=0;i<7;i++){
      const a=i*2.4, r=.035+i*.019;
      ball(snacks,"#925f45",Math.cos(a)*r,.082,Math.sin(a)*r,.039,.024,.031);
    }
    snacks.visible=false;
    const shadowMap=texture(64,64,ctx=>{
      const fade=ctx.createRadialGradient(32,32,3,32,32,30);
      fade.addColorStop(0,"#37242187");fade.addColorStop(1,"#37242100");
      ctx.fillStyle=fade;ctx.fillRect(0,0,64,64);
    });
    const shadow=mesh(scene,new T.PlaneGeometry(1.35,1.1),new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false}),0,.037,0);
    shadow.rotation.x=-Math.PI/2;
    const places={rollToy:V(1.78,0,2.27),chew:V(1.78,0,2.30),eat:V(-1.29,0,2.84),nap:V(-1.64,0,1.92)};
    const lengths={bump:1.75,rollToy:5.2,chew:3.1,eat:3.0,nap:5.5};
    const schedule=["bump","rollToy","chew","eat","nap"];
    const heading=V(), origin=V(), step=V(), nextPosition=V(), toyPosition=V(), screen=V();
    let plan=null, queue=[], index=0, time=0, next=5.6, glowUntil=0;
    function face(dx,dz,dt){
      const angle=Math.atan2(dx,dz);
      const change=Math.atan2(Math.sin(angle-root.rotation.y),Math.cos(angle-root.rotation.y));
      root.rotation.y+=change*(1-Math.exp(-11*dt));
    }
    function greetingPoint(){
      heading.copy(player).sub(root.position).setY(0);
      const approach=Math.atan2(heading.x,heading.z);
      for(const offset of [0,.75,-.75,1.35,-1.35,Math.PI]){
        const angle=approach+offset;
        const point=V(player.x-Math.sin(angle)*1.04,0,player.z-Math.cos(angle)*1.04);
        if(allowed(point.x,point.z,.15)&&Math.hypot(point.x-other.position.x,point.z-other.position.z)>.84)return point;
      }
      return player.clone();
    }
    function begin(action){
      const destination=action==="bump"?greetingPoint():places[action];
      plan={action,destination,phase:"walk",started:time,lastPath:time,began:time};
      queue=route(root.position,destination,.15);
      snacks.visible=action==="eat";
      if(action==="eat")status.textContent="聽到有零食，蛋蛋立刻跑過來。";
      else if(action==="bump")status.textContent="蛋蛋來了。";
    }
    panel.addEventListener("click",event=>{
      const action=event.target.closest("button[data-dandan]")?.dataset.dandan;
      if(action&&Object.hasOwn(lengths,action))begin(action);
    });
    function show(symbol){
      bubble.textContent=symbol;glowUntil=time+1.95;
    }
    function arrive(){
      plan.phase="act";plan.began=time;
      status.textContent=profile.lines[plan.action];
      show(plan.action==="bump"?"♥":plan.action==="eat"?"♪":"✧");
      if(plan.action==="bump")purr();
    }
    function walk(dt){
      const {action}=plan;
      if(action==="bump"&&time-plan.lastPath>.42&&player.distanceTo(plan.destination)>1.48){
        plan.destination=greetingPoint();plan.lastPath=time;
        queue=route(root.position,plan.destination,.15);
      }
      if(root.position.distanceTo(plan.destination)<.085){arrive();return false;}
      if(time-plan.started>11){
        snacks.visible=false;plan=null;next=time+6;
        status.textContent="蛋蛋停下來張望了一下。";return false;
      }
      const target=queue[0];
      if(!target)return false;
      step.copy(target).sub(root.position);
      const distance=step.length(), stride=dt*profile.speed*(action==="eat"?1.27:1);
      face(step.x,step.z,dt);
      nextPosition.copy(root.position).addScaledVector(step,Math.min(1,stride/distance));
      const gap=(p)=>Math.hypot(p.x-other.position.x,p.z-other.position.z);
      if(other.position.y<.45&&gap(nextPosition)<.61&&gap(nextPosition)<gap(root.position)){
        if(time-plan.lastPath>.65&&action==="bump"){
          plan.destination=greetingPoint();plan.lastPath=time;
          queue=route(root.position,plan.destination,.15);
        }
        return false;
      }
      root.position.copy(nextPosition);
      if(distance<=stride)queue.shift();
      return true;
    }
    function update(now,dt){
      time=now;
      if(!plan&&time>=next)begin(schedule[index++%schedule.length]);
      let moving=false, pose="idle", age=0;
      if(plan?.phase==="walk"){
        moving=walk(dt);
        if(moving)pose="walk";
      }
      if(plan?.phase==="act"){
        const {action,began}=plan;
        age=time-began;pose=action;
        if(action==="bump")face(player.x-root.position.x,player.z-root.position.z,dt);
        if(action==="rollToy"||action==="chew")face(0,1,dt);
        if(action==="eat"){
          face(-1,0,dt);
          snacks.children.forEach((piece,i)=>{piece.visible=age<.4+(i+1)*.31;});
        }
        if(age>=lengths[action]){
          snacks.visible=false;
          snacks.children.forEach(piece=>{piece.visible=true;});
          plan=null;next=time+4.5;
        }
      }
      cat.animate(pose,age,time+.20,dt,moving);
      if(pose==="rollToy"){
        origin.set(.025+Math.sin(age*5)*.055,-.22,.44);
        cat.rig.localToWorld(toyPosition.copy(origin));
      }else if(pose==="chew"){
        origin.set(.015,-.11,.39);
        cat.head.localToWorld(toyPosition.copy(origin));
      }else toyPosition.copy(toyHome);
      toy.position.lerp(toyPosition,1-Math.exp(-13*dt));
      toy.rotation.z=pose==="chew"||pose==="rollToy"?Math.sin(age*8)*.22:0;
      shadow.position.x=root.position.x;shadow.position.z=root.position.z;
      if(time>=glowUntil){bubble.hidden=true;return;}
      cat.head.getWorldPosition(screen);screen.y+=.36;screen.project(camera);
      bubble.hidden=Math.abs(screen.x)>=.97||Math.abs(screen.y)>=.97||Math.abs(screen.z)>1;
      if(!bubble.hidden){
        bubble.style.left=(screen.x*.5+.5)*stage.clientWidth+"px";
        bubble.style.top=(.5-screen.y*.5)*stage.clientHeight+"px";
      }
    }
    return {update};
  };
})();
