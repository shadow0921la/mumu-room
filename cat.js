(() => {
  const T=THREE, {mesh,ball,group}=Room3D;
  const ease=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
  function coatGeometry(segments, rows, colorAt){
    const geo=new T.SphereGeometry(1,segments,rows), pos=geo.attributes.position, values=[];
    for(let i=0;i<pos.count;i++){
      const c=colorAt(pos.getX(i),pos.getY(i),pos.getZ(i));
      values.push(c.r,c.g,c.b);
    }
    geo.setAttribute("color",new T.Float32BufferAttribute(values,3));
    return geo;
  }
  // One set of markings per flank. Each band describes its spine and belly ends in body space.
  const flanks=[
    { shoulder:-.44, whiteRise:.06, bands:[
      [-.82,-.97,.13,-.48,.11],[-.53,-.85,.64,-.47,.16],
      [-.25,-.62,.80,-.49,.17],[.04,-.30,.85,-.25,.13],
      [.25,.12,.73,.08,.08],[.63,.46,.70,-.39,.16]
    ] },
    { shoulder:-.37, whiteRise:-.015, bands:[
      [-.77,-.91,.60,-.36,.17],[-.53,-.79,.78,-.49,.13],
      [-.31,-.64,.83,-.41,.15],[.02,-.36,.80,-.52,.21],
      [.20,-.10,.66,-.22,.11],[.62,.37,.79,-.44,.18]
    ] }
  ];
  function bodyMap(base,stripe,white,patch){
    const baseTone=base.clone().convertLinearToSRGB();
    const stripeTone=stripe.clone().convertLinearToSRGB();
    const whiteTone=white.clone().convertLinearToSRGB();
    const patchTone=patch.clone().convertLinearToSRGB();
    const color=new T.Color(), random=Room3D.seed(72);
    return Room3D.texture(768,384,(ctx,w,h)=>{
      const pixels=ctx.createImageData(w,h);
      const azimuth=Array.from({length:w},(_,i)=>{
        const angle=(i+.5)*Math.PI*2/w;
        return [-Math.cos(angle),Math.sin(angle)];
      });
      for(let row=0;row<h;row++){
        const theta=(row+.5)*Math.PI/h, y=Math.cos(theta), radius=Math.sin(theta);
        for(let col=0;col<w;col++){
          const [cx,cz]=azimuth[col], x=cx*radius, z=cz*radius;
          const side=flanks[x<0?0:1], flank=ease(.12,.60,Math.abs(x));
          const grain=Math.sin(y*320+z*38+Math.sin(z*38+x*80)*1.4)*.017+(random()-.5)*.048;
          const contour=Math.sin(z*17+y*8+x*9)*.026+Math.sin(z*41-x*31)*.016+grain*.52;
          let stripes=0;
          for(const [topZ,bottomZ,topY,bottomY,width] of side.bands){
            const progress=ease(bottomY,topY,y);
            const curve=T.MathUtils.lerp(bottomZ,topZ,progress)-Math.sin(progress*Math.PI)*.16;
            const taper=ease(bottomY-.14,bottomY+.09,y)*(1-ease(topY-.10,topY+.22,y));
            const band=1-ease(width*.45,width,Math.abs(z-curve+contour));
            stripes=Math.max(stripes,band*taper*flank);
          }
          const saddle=1-ease(.56,1.08,Math.hypot((z+.35)/.76,(y-.20)/.74));
          const spine=ease(.62,.93,y+contour)*(1-ease(.70,1,Math.abs(z)));
          const shoulder=1-ease(.57,1.02,Math.hypot((z-.49+contour)/.26,(y-side.shoulder-.45)/.44));
          const bib=ease(.40,.83,z)*.51;
          const bellyEdge=-.45+side.whiteRise*flank+bib+.18*Math.exp(-((z+.76)**2)/.11)
            -.105*Math.exp(-((z+.36)**2)/.045)+Math.sin(z*14+x*9)*.036+contour;
          const pale=1-ease(bellyEdge-.035,bellyEdge+.036,y);
          const mottling=Math.sin(z*28+y*19)*Math.sin(x*23-y*24)*.035;
          color.copy(baseTone).lerp(patchTone,Math.max(saddle*.68,shoulder*.92,spine*.66));
          color.lerp(stripeTone,Math.max(stripes*.91,spine*.58,shoulder*.36));
          color.lerp(whiteTone,pale);
          const fleck=(grain+mottling)*(1-pale*.63);
          const offset=(row*w+col)*4;
          pixels.data[offset]=(color.r+fleck)*255;
          pixels.data[offset+1]=(color.g+fleck)*255;
          pixels.data[offset+2]=(color.b+fleck)*255;
          pixels.data[offset+3]=255;
        }
      }
      ctx.putImageData(pixels,0,0);
    });
  }
  function make(scene,pet) {
    const c=pet.coat, ginger=c.ginger===true;
    const base=new T.Color(c.tabby), stripe=new T.Color(c.stripe), white=new T.Color(c.white), patch=new T.Color(c.patch);
    const fur=new T.MeshStandardMaterial({vertexColors:true,roughness:.95});
    const mixed=(a,b,t)=>a.clone().lerp(b,t);
    const bodyGeo=new T.SphereGeometry(1,40,28);
    const bodyFur=new T.MeshStandardMaterial({map:bodyMap(base,stripe,white,patch),roughness:.95});
    const headGeo=coatGeometry(60,36,(x,y,z)=>{
      const lines=ease(.38,.89,Math.cos(x*20+Math.abs(x)*y*6+Math.sin(y*7)*.5));
      const cheek=ease(.34,.82,Math.cos(y*20+z*4))*ease(.38,.68,Math.abs(x))*(1-ease(.03,.38,y));
      const blaze=ease(.08,.19,.27-Math.abs(x+.032*Math.sin(y*12))) * ease(.14,.54,z) * (1-ease(.39,.76,y));
      const jaw=ease(.05,.38,-y+ease(.04,.72,z)*.17);
      return mixed(mixed(base,stripe,Math.max(lines*ease(-.20,.37,y)*.83,cheek*.78)),white,ginger?jaw*.7:Math.max(jaw,blaze));
    });
    const root=group(scene,-1.7,0,-1.07);
    root.scale.setScalar(pet.scale??(pet.id==="mumu"?.85:1));
    const rig=group(root,0,.57,0);
    const torso=mesh(rig,bodyGeo,bodyFur,0,.0,-.16,.48,.405,.66);
    ball(rig,ginger?c.chest:c.white,0,-.03,.33,.333,.377,.263);
    const head=group(rig,0,.255,.42);
    if(ginger)head.scale.set(.94,1.025,1.025);
    const face=mesh(head,headGeo,fur,0,.025,.028,.364,.305,.324);
    const earShape=new T.Shape();
    earShape.moveTo(-.11,0);earShape.quadraticCurveTo(-.096,.23,-.003,.295);
    earShape.quadraticCurveTo(.046,.304,.127,.0);earShape.closePath();
    const earGeo=new T.ExtrudeGeometry(earShape,{depth:.079,bevelEnabled:true,bevelThickness:.023,bevelSize:.024,bevelSegments:3,curveSegments:10});
    const inner=new T.ShapeGeometry(earShape,10);
    const eyes=[], pupils=[];
    for(const side of [-1,1]){
      const ear=group(head,side*.238,.208,.022);ear.rotation.y=side*.26;ear.rotation.z=-side*.28;
      if(ginger){ear.scale.y=1.18;ear.rotation.z=-side*.34;}
      mesh(ear,earGeo,c.tabby,0,0,-.058);
      mesh(ear,inner,c.ear,0,.01,.046,.72,.74,1);
      const eye=group(head,side*.153,.065,.302);eye.rotation.y=side*.25;eye.rotation.z=side*.10;
      ball(eye,"#3b312b",0,0,0,.087,.078,.032);
      ball(eye,c.eye,0,0,.025,.069,.063,.025);
      const pupil=ball(eye,"#212728",0,0,.048,.034,.054,.012);
      ball(eye,"#fff5da",-.019,.022,.057,.016,.014,.005);
      ball(eye,"#fff5da",.019,-.024,.054,.007,.006,.005);
      eyes.push(eye);pupils.push(pupil);
      ball(head,c.white,side*.083,-.069,.319,.111,.082,.071);
      for(let n=0;n<3;n++){
        const curve=new T.QuadraticBezierCurve3(new T.Vector3(side*.126,-.06-n*.023,.364),
          new T.Vector3(side*.227,-.028-n*.031,.387),new T.Vector3(side*(.373-n*.023),-.028-n*.058,.347));
        mesh(head,new T.TubeGeometry(curve,6,.003,3,false),"#efe4d6",0,0,0);
      }
    }
    const heartNose=new T.Shape();
    heartNose.moveTo(0,-.037);heartNose.quadraticCurveTo(-.069,.018,-.04,.024);
    heartNose.quadraticCurveTo(0,.034,.043,.024);heartNose.quadraticCurveTo(.065,.011,0,-.037);
    mesh(head,new T.ExtrudeGeometry(heartNose,{depth:.015,bevelEnabled:true,bevelSegments:2,bevelSize:.006,bevelThickness:.006}),c.nose,0,-.044,.389);
    ball(head,"#77534c",0,-.102,.369,.029,.01,.007);
    const legs=[];
    for(const front of [true,false])for(const side of [-1,1]){
      const leg=group(rig,side*(front?.226:.294),-.20,front?.321:-.52);
      ball(leg,front&&!ginger?c.white:c.tabby,0,-.10,0,front?.115:.142,.183,.135);
      ball(leg,ginger?c.paw:c.white,0,-.27,.036,.12,.092,.146);
      legs.push({leg,front,side});
    }
    const tail=group(rig,0,.045,-.69);
    const smoothTail=new T.CatmullRomCurve3([
      new T.Vector3(0,0,0),new T.Vector3(0,.07,-.25),new T.Vector3(-.10,.23,-.50),
      new T.Vector3(-.12,.47,-.69),new T.Vector3(-.035,.68,-.74),new T.Vector3(.10,.77,-.70)
    ]);
    let tailCurve=smoothTail;
    if(pet.tailKinkDegrees){
      const midpoint=smoothTail.getPointAt(.5);
      const axis=smoothTail.getTangentAt(.5).cross(new T.Vector3(1,0,0)).normalize();
      const angle=T.MathUtils.degToRad(pet.tailKinkDegrees);
      tailCurve=new class extends T.Curve {
        getPoint(u,target=new T.Vector3()){
          smoothTail.getPointAt(u,target);
          if(u>.5)target.sub(midpoint).applyAxisAngle(axis,angle).add(midpoint);
          return target;
        }
        getPointAt(u,target){return this.getPoint(u,target);}
        getTangentAt(u,target){return this.getTangent(u,target);}
      }();
    }
    const tailGeo=new T.TubeGeometry(tailCurve,30,.088,9,false);
    const tailColors=[], tailUV=tailGeo.attributes.uv;
    for(let i=0;i<tailUV.count;i++){
      const u=tailUV.getX(i), bands=ease(-.38,.47,Math.cos(u*53+Math.sin(tailUV.getY(i)*6.28)*.63));
      const tint=mixed(base,stripe,Math.max(bands,ease(.89,.99,u)));
      tailColors.push(tint.r,tint.g,tint.b);
    }
    tailGeo.setAttribute("color",new T.Float32BufferAttribute(tailColors,3));
    mesh(tail,tailGeo,fur,0,0,0);
    const tailTip=tailCurve.getPointAt(1);
    ball(tail,c.stripe,tailTip.x,tailTip.y,tailTip.z,.088,.087,.089);
    const clamp=T.MathUtils.clamp;
    function animate(state,elapsed,t,dt,moving) {
      const blend=1-Math.exp(-7*dt), wave=Math.sin(t*10.8);
      const down=["nap","roll","rollToy","loaf","house"].includes(state);
      const roll=state==="roll"||state==="rollToy", eat=state==="eat", happy=state==="pet"||state==="bump", inside=state==="house";
      const chewing=state==="chew";
      const crouching=state==="crouch", airborne=state==="jumpUp"||state==="jumpDown";
      const playing=state==="play";
      const swipe=playing?Math.sin(Math.PI*clamp((elapsed-.18)/.68,0,1)):0;
      const jumpPitch=state==="jumpUp"?-.36+elapsed*.53:state==="jumpDown"?.14+elapsed*.35:0;
      const stretch=state==="stretch"?Math.sin(Math.PI*clamp(elapsed/2.3,0,1)):0;
      const bump=state==="bump"?Math.sin(Math.PI*clamp(elapsed/1.5,0,1)):0;
      const breath=Math.sin(t*2.4)*.009;
      const rollOver=roll?ease(.30,1.42,elapsed):0;
      const rollAngle=roll?(1.06+rollOver*(2.01+Math.sin(t*2.6)*.16)):0;
      const height=down?(roll?.49:.386):crouching?.42:.57;
      rig.position.y=T.MathUtils.lerp(rig.position.y,height+breath+(moving?Math.abs(wave)*.030:0)-stretch*.07,blend);
      rig.rotation.z=T.MathUtils.lerp(rig.rotation.z,roll?rollAngle:state==="nap"?.48:0,blend*.62);
      rig.rotation.x=T.MathUtils.lerp(rig.rotation.x,airborne?jumpPitch:eat?.26:stretch*.26,blend);
      rig.scale.z=T.MathUtils.lerp(rig.scale.z,1+stretch*.13+(airborne?.1:crouching?-.06:0),blend);
      head.position.y=T.MathUtils.lerp(head.position.y,eat?-.06:down?.123:.255,blend);
      head.position.z=T.MathUtils.lerp(head.position.z,.42+bump*.18+stretch*.09,blend);
      head.rotation.x=T.MathUtils.lerp(head.rotation.x,chewing?.25+Math.sin(elapsed*17)*.13:eat?.50+Math.sin(t*13)*.11:playing?.32:down?.108:happy?-.13:0,blend);
      head.rotation.z=T.MathUtils.lerp(head.rotation.z,happy?Math.sin(elapsed*3)*.19:roll?.26:state==="call"?.23:0,blend);
      tail.rotation.x=T.MathUtils.lerp(tail.rotation.x,down?(inside?-.82:-.72):eat?.15:0,blend);
      tail.rotation.y=T.MathUtils.lerp(tail.rotation.y,Math.sin(t*(happy?5.2:2.15))*(down?.12:.27),blend);
      for(const {leg,front,side} of legs){
        const stride=moving?wave*.50*side*(front?1:-1):0;
        const curl=rollOver*((front?-.42:.24)+Math.sin(t*(state==="rollToy"?6:3)+side)*.22);
        const jumpLeg=airborne?(front?-.66:.53):crouching?(front?-.72:.53):stretch*(front?-1.18:.31);
        const tap=front&&side===1?-swipe*1.14:0;
        leg.rotation.x=T.MathUtils.lerp(leg.rotation.x,stride+(roll?curl:down?(front?-.93:.74):jumpLeg)+tap,blend);
        leg.rotation.z=T.MathUtils.lerp(leg.rotation.z,roll?side*.57:0,blend);
        leg.position.y=T.MathUtils.lerp(leg.position.y,down||crouching||airborne?-.10:-.20+Math.max(0,stride)*.12,blend);
      }
      const blink=Math.pow(Math.max(0,Math.cos(t*1.65)),74);
      const slit=happy||down?.13:eat?.39:1-blink*.90;
      for(const eye of eyes)eye.scale.y=T.MathUtils.lerp(eye.scale.y,slit,Math.min(1,dt*22));
      for(const pupil of pupils)pupil.scale.x=.034*(happy?1.15:1);
    }
    if(pet.id==="mumu")window.applyMumuPhotoCoat?.(root,[torso,face]);
    return {root,rig,head,animate};
  }
  window.makeMemorialCat=make;
})();

