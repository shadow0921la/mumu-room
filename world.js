(() => {
  const T = THREE;
  const unitBox = new T.BoxGeometry();
  const unitBall = new T.SphereGeometry(1, 18, 12);
  const rounded = new T.ExtrudeGeometry(new T.Shape([
    new T.Vector2(-.40,-.40),new T.Vector2(.40,-.40),
    new T.Vector2(.40,.40),new T.Vector2(-.40,.40)
  ]), {depth:.8, bevelEnabled:true, bevelSize:.10, bevelThickness:.10, bevelSegments:3, steps:1});
  rounded.translate(0,0,-.4);
  const materials = new Map();
  function mat(color) {
    if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({color,roughness:.88}));
    return materials.get(color);
  }
  function mesh(parent, geo, color, x,y,z, sx=1,sy=1,sz=1) {
    const item = new T.Mesh(geo, typeof color === "object" ? color : mat(color));
    item.position.set(x,y,z);
    item.scale.set(sx,sy,sz);
    parent.add(item);
    return item;
  }
  function box(parent,color,x,y,z,sx,sy,sz,soft=false) {
    return mesh(parent,soft?rounded:unitBox,color,x,y,z,sx,sy,sz);
  }
  function ball(parent,color,x,y,z,sx,sy,sz) {
    return mesh(parent,unitBall,color,x,y,z,sx,sy,sz);
  }
  function group(parent,x=0,y=0,z=0) {
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
  }
  function texture(w,h,paint) {
    const c=document.createElement("canvas");c.width=w;c.height=h;
    paint(c.getContext("2d"),w,h);
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
  }
  function seed(value) {
    return () => {value=(Math.imul(value,1664525)+1013904223)>>>0;return value/4294967296;};
  }
  const flat = (map,extra={}) => new T.MeshBasicMaterial({map,...extra});
  const fabric = (map,extra={}) => new T.MeshStandardMaterial({map,roughness:1,...extra});
  function build(scene, pet) {
    const g=group(scene);
    const ground = new T.PlaneGeometry(8.4,7.35);
    const wood=texture(1024,896,(ctx,w,h)=>{
      const random=seed(71), plank=64;
      ctx.fillStyle="#684837";ctx.fillRect(0,0,w,h);
      for(let row=0;row<14;row++) {
        const offset=(row%3)*125;
        for(let x=-offset;x<w;x+=320){
          ctx.fillStyle=["#b88058","#c38f65","#c59670","#b68461","#c28b60","#ce9a70"][Math.floor(random()*6)];
          ctx.fillRect(x+1,row*plank+1,318,plank-2);
          for(let n=0;n<25;n++){
            const y=row*plank+3+random()*57, start=x+4+random()*250;
            ctx.strokeStyle=random()>.5?"#72453220":"#f7cb932c";ctx.beginPath();ctx.moveTo(start,y);
            ctx.bezierCurveTo(start+12,y-2,start+30,y+3,Math.min(x+317,start+38+random()*56),y);ctx.stroke();
          }
        }
      }
    });
    const floor=mesh(g,ground,fabric(wood),0,0,0);floor.rotation.x=-Math.PI/2;
    box(g,"#8a624e",0,-.115,0,8.48,.22,7.43);
    const wall="#dbc1a4", edge="#9a6651";
    const left=box(g,wall,-4.18,1.66,0,.16,3.32,7.5);
    const backZ=-3.67, windowX=-.54, winW=3.43, winH=1.78, winY=1.98;
    const windowLeft=windowX-winW/2, windowRight=windowX+winW/2;
    box(g,wall,(-4.2+windowLeft)/2,1.66,backZ,windowLeft+4.2,3.32,.17);
    box(g,wall,(4.2+windowRight)/2,1.66,backZ,4.2-windowRight,3.32,.17);
    box(g,wall,windowX,.545,backZ,winW,1.09,.17);
    box(g,wall,windowX,3.10,backZ,winW,.44,.17);
    box(g,edge,0,.12,-3.56,8.39,.18,.08);
    box(g,edge,-4.06,.12,.02,.085,.18,7.27);
    box(g,"#edd3b4",0,3.32,-3.67,8.51,.08,.23);
    box(g,"#edd3b4",-4.18,3.32,0,.22,.08,7.42);
    const garden=texture(900,460,(ctx,w,h)=>{
      const rnd=seed(112), sky=ctx.createLinearGradient(0,0,0,320);
      sky.addColorStop(0,"#777490");sky.addColorStop(.48,"#c48b99");sky.addColorStop(1,"#f8c38e");
      ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
      const sun=ctx.createRadialGradient(605,200,10,605,200,145);
      sun.addColorStop(0,"#fff0bb");sun.addColorStop(.48,"#ffc79d88");sun.addColorStop(1,"#ffc79d00");
      ctx.fillStyle=sun;ctx.fillRect(445,45,320,310);
      ctx.fillStyle="#fff1c9";ctx.beginPath();ctx.arc(605,200,40,0,7);ctx.fill();
      for(let i=0;i<42;i++){const x=rnd()*w,y=rnd()*190,r=rnd()*2+1;ctx.fillStyle="#fff1c7cc";ctx.fillRect(x-r,y-.55,r*2,1.1);ctx.fillRect(x-.55,y-r,1.1,r*2);}
      ["#9a7580","#856b79","#727776","#536d65","#425e55"].forEach((color,i)=>{
        const yy=255+i*36;
        ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,yy);
        ctx.bezierCurveTo(155,yy-120+i*16,234,yy+83-i*9,438,yy-8);
        ctx.bezierCurveTo(643,yy-96+i*5,754,yy-12,900,yy-33+i*8);
        ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.fill();
      });
      for(let i=0;i<130;i++){
        const x=rnd()*w,y=359+rnd()*104,s=(y-330)/45;
        ctx.strokeStyle="#a3a984";ctx.beginPath();ctx.moveTo(x,y+5*s);ctx.lineTo(x+2*s,y);ctx.stroke();
        ctx.fillStyle=["#f8c17f","#ffdcb0","#dca2ac","#dbb7d8"][i%4];ctx.beginPath();ctx.ellipse(x+2*s,y,s*1.7,s*.95,0,0,7);ctx.fill();
      }
    });
    mesh(g,new T.PlaneGeometry(winW+.04,winH+.04),flat(garden),windowX,winY,-3.76);
    const trim="#865944", trimIn="#d0a071";
    for(const x of [windowLeft,windowRight])box(g,trim,x,winY,-3.52,.13,winH+.19,.2);
    for(const y of [winY-winH/2,winY+winH/2])box(g,trim,windowX,y,-3.52,winW+.24,.13,.2);
    box(g,trimIn,windowX,winY,-3.55,.065,winH,.10);
    box(g,trimIn,windowX,winY-.16,-3.55,winW,.052,.10);
    box(g,"#a67656",windowX,winY-winH/2-.065,-3.42,winW+.36,.078,.43,true);
    const lightTex=texture(256,256,(ctx,w,h)=>{
      const glow=ctx.createRadialGradient(w/2,h/2,1,w/2,h/2,w/2);
      glow.addColorStop(0,"#ffe397b5");glow.addColorStop(.44,"#ffc77c52");glow.addColorStop(1,"#ffc77c00");
      ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
    });
    const glow=mesh(g,new T.PlaneGeometry(5.5,4.3),flat(lightTex,{transparent:true,depthWrite:false,blending:T.AdditiveBlending}),.25,.009,-1.47);
    glow.rotation.x=-Math.PI/2;
    const shadow=texture(64,64,(ctx,w,h)=>{
      const fade=ctx.createRadialGradient(32,32,7,32,32,32);fade.addColorStop(0,"#2b19168a");fade.addColorStop(.58,"#2b19164a");fade.addColorStop(1,"#2b191600");
      ctx.fillStyle=fade;ctx.fillRect(0,0,w,h);
    });
    function shade(x,z,w,d,y=.015){
      const s=mesh(g,new T.PlaneGeometry(w,d),flat(shadow,{transparent:true,depthWrite:false}),x,y,z);s.rotation.x=-Math.PI/2;return s;
    }
    const rug=texture(512,512,(ctx,w,h)=>{
      const rnd=seed(36);
      ctx.fillStyle="#bc7965";ctx.fillRect(0,0,w,h);
      ctx.save();ctx.translate(w/2,h/2);
      for(const [r,c,thick] of [[245,"#e1a789",5],[231,"#e9b694",2],[220,"#915349",8],[202,"#e0a383",3]]){
        ctx.strokeStyle=c;ctx.lineWidth=thick;ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.stroke();
      }
      ctx.strokeStyle="#f5c6a580";ctx.lineWidth=2;
      for(let i=0;i<36;i++){ctx.save();ctx.rotate(i*Math.PI/18);ctx.beginPath();ctx.ellipse(0,210,4,7,0,0,7);ctx.stroke();ctx.restore();}
      for(let i=0;i<11000;i++){ctx.fillStyle=rnd()>.5?"#fff4d229":"#572d2b24";ctx.fillRect(rnd()*w-w/2,rnd()*h-h/2,1+rnd()*3,1);}
      ctx.restore();
    });
    const ovalShape=new T.CircleGeometry(1,80);
    shade(.38,.46,6.24,4.36);
    const carpet=mesh(g,ovalShape,fabric(rug),.38,.027,.46,2.87,1.99,1);carpet.rotation.x=-Math.PI/2;
    const sofa=group(g,-3.11,0,-.67);sofa.rotation.y=Math.PI/2;
    shade(-3.13,-.67,2.28,4.48);
    const cloth=fabric(texture(128,128,(ctx,w,h)=>{
      const rnd=seed(92);ctx.fillStyle="#86858a";ctx.fillRect(0,0,w,h);
      for(let i=0;i<3600;i++){ctx.fillStyle=rnd()>.5?"#fff2d81e":"#423d4b1e";ctx.fillRect(rnd()*w,rnd()*h,2,1);}
    }));
    for(const x of [-1.33,1.33])for(const z of [-.42,.43])box(sofa,"#704735",x,.115,z,.13,.23,.14,true);
    box(sofa,"#74747a",0,.34,0,3.15,.42,1.31,true);
    box(sofa,cloth,0,.91,-.49,3.13,1.17,.42,true);
    for(const x of [-.99,0,.99]){
      box(sofa,cloth,x,.61,.12,.96,.29,.94,true);
      const back=box(sofa,cloth,x,1.03,-.35,.96,.77,.31,true);back.rotation.x=-.11;
    }
    for(const x of [-1.54,1.54])box(sofa,"#818087",x,.73,.04,.39,.75,1.34,true);
    const pillow=box(sofa,"#dba174",-1.04,.94,-.05,.56,.56,.25,true);pillow.rotation.z=.31;pillow.rotation.x=-.20;
    const second=box(sofa,"#aa6e61",1.09,.92,-.06,.49,.52,.25,true);second.rotation.z=-.27;
    box(sofa,"#d5b6a1",1.53,.735,.45,.405,.055,.52,true);
    box(sofa,"#cfab94",1.32,.64,.46,.06,.28,.51,true);

    const house=group(g,2.85,0,-2.55);
    shade(2.85,-2.55,2.25,2.0);
    const outline = new T.Shape();
    outline.moveTo(-.78,.04);outline.lineTo(.78,.04);outline.lineTo(.78,1.12);
    outline.lineTo(0,1.53);outline.lineTo(-.78,1.12);outline.closePath();
    const entry = new T.Path();
    entry.moveTo(-.57,.18);entry.lineTo(-.57,.76);
    entry.bezierCurveTo(-.57,1.22,.57,1.22,.57,.76);
    entry.lineTo(.57,.18);entry.closePath();outline.holes.push(entry);
    mesh(house,new T.ExtrudeGeometry(outline,{depth:1.36,bevelEnabled:true,bevelSize:.045,bevelThickness:.038,bevelSegments:2}),"#777278",0,0,-.72);
    box(house,"#3e3942",0,.61,-.68,1.47,1.10,.09,true);
    box(house,"#c2aba0",0,.151,.02,1.29,.19,1.21,true);
    box(house,"#e4cbb4",0,.237,.16,1.16,.07,.92,true);

    const corrugation=texture(256,128,(ctx,w,h)=>{
      ctx.fillStyle="#b88758";ctx.fillRect(0,0,w,h);
      ctx.lineWidth=1.7;
      for(let y=3;y<h;y+=6){
        ctx.strokeStyle=y%12===3?"#68492f":"#e2b37e";ctx.beginPath();ctx.moveTo(0,y);
        for(let x=4;x<=w;x+=4)ctx.lineTo(x,y+Math.sin(x*.55+y*.25)*.8);
        ctx.stroke();
      }
    });
    const scratchX=2.68,scratchZ=-.05;
    shade(scratchX,scratchZ,2.15,1.06,.029);
    box(g,"#9a674b",scratchX,.055,scratchZ,1.64,.11,.81,true);
    const scratchTop=mesh(g,new T.PlaneGeometry(1.49,.67),fabric(corrugation),scratchX,.113,scratchZ);
    scratchTop.rotation.x=-Math.PI/2;
    const toyHome=new T.Vector3(2.62,.105,.96), toy=group(g,...toyHome.toArray());
    ball(toy,"#bd695a",0,0,0,.102,.102,.102);
    const toyBand=mesh(toy,new T.TorusGeometry(.097,.009,7,28),"#f2ce98",0,0,0);
    toyBand.rotation.x=.95;
    const toyShadow=shade(toyHome.x,toyHome.z,.34,.32,.031);

    const tableX=-.76,tableZ=.73;
    const tableWood=texture(256,256,(ctx,w,h)=>{
      const grain=seed(52), tone=ctx.createLinearGradient(0,0,w,h);
      tone.addColorStop(0,"#ae754c");tone.addColorStop(.5,"#cb996b");tone.addColorStop(1,"#b38258");
      ctx.fillStyle=tone;ctx.fillRect(0,0,w,h);
      for(let i=0;i<130;i++){
        const y=grain()*h;ctx.strokeStyle=i%3?"#6e432820":"#edc69855";
        ctx.beginPath();ctx.moveTo(0,y);ctx.bezierCurveTo(w*.25,y+4,w*.62,y-5,w,y+1);ctx.stroke();
      }
    });
    shade(tableX,tableZ,2.10,1.39,.030);
    mesh(g,new T.CylinderGeometry(1,1,.12,48),fabric(tableWood),tableX,.61,tableZ,.92,1,.56);
    mesh(g,new T.CylinderGeometry(1,1,.06,48),"#a97250",tableX,.543,tableZ,.87,1,.51);
    for(const dx of [-.52,.52])for(const dz of [-.27,.27]){
      const leg=box(g,"#9b6a4f",tableX+dx,.278,tableZ+dz,.102,.54,.102,true);
      leg.rotation.z=Math.sign(dx)*.13;leg.rotation.x=-Math.sign(dz)*.10;
    }
    const cabinetX=-.60,cabinetZ=-3.10;
    shade(cabinetX,cabinetZ,1.95,.96);
    for(const dx of [-.59,.59])for(const dz of [-.25,.25])box(g,"#795748",cabinetX+dx,.054,cabinetZ+dz,.11,.11,.11,true);
    box(g,"#9f7459",cabinetX,.37,cabinetZ,1.52,.57,.72,true);
    box(g,"#bb8c65",cabinetX,.67,cabinetZ,1.65,.09,.80,true);
    for(const dx of [-.365,.365]){
      box(g,"#bd946f",cabinetX+dx,.365,cabinetZ+.365,.685,.49,.041,true);
      box(g,"#8a5740",cabinetX+dx+(dx<0?.20:-.20),.375,cabinetZ+.398,.075,.036,.044,true);
    }
    const bowl=group(g,2.92,0,2.1);
    shade(2.92,2.1,1.0,.78);
    const bowlGeo=new T.LatheGeometry([[.0,.043],[.23,.043],[.29,.065],[.32,.16],[.32,.192],[.29,.197],[.267,.171],[.236,.089],[0,.083]].map(p=>new T.Vector2(...p)),32);
    mesh(bowl,bowlGeo,"#9f7864",0,0,0);
    const rim=mesh(bowl,new T.TorusGeometry(.305,.017,8,36),"#f0c8a0",0,.184,0);rim.rotation.x=Math.PI/2;
    const treats=group(bowl);
    const snackRand=seed(13);
    for(let i=0;i<12;i++){const a=snackRand()*6.28,r=snackRand()*.204;ball(treats,i%2?"#ad7047":"#80513b",Math.cos(a)*r,.114,Math.sin(a)*r,.036,.023,.033);}
    treats.visible=false;

    const plant=group(g,1.59,0,-2.93);
    shade(1.59,-2.93,1.1,1.0);
    mesh(plant,new T.CylinderGeometry(.31,.23,.44,16),"#b87862",0,.22,0);
    mesh(plant,new T.CylinderGeometry(.313,.313,.075,16),"#cf8b73",0,.42,0);
    mesh(plant,new T.CylinderGeometry(.27,.27,.025,16),"#594035",0,.462,0);
    const rnd=seed(27);
    for(let i=0;i<12;i++){
      const branch=group(plant,0,.43,0);branch.rotation.y=i*2.39;branch.rotation.z=(.22+rnd()*.7)*(i%2?1:-1);
      const h=.34+rnd()*.66;
      mesh(branch,new T.CylinderGeometry(.012,.012,h,5),"#6f8057",0,h/2,0);
      const leaf=ball(branch,i%3===0?"#9baa6c":"#687e5f",0,h,.07,.112,.24,.048);leaf.rotation.x=.63;
    }
    const photo=group(g,-3.04,2.25,-3.54);
    box(photo,"#8e583e",0,0,0,1.21,1.05,.11,true);
    box(photo,"#e9ca9f",0,0,.06,1.055,.90,.028);
    const glass=mesh(photo,new T.PlaneGeometry(.945,.79),new T.MeshBasicMaterial({color:0xc18c70}),0,0,.078);
    const image=new Image();
    image.onload=()=>{
      const t=texture(432,360,(ctx,w,h)=>{
        const aspect=w/h, cropH=Math.min(image.height,image.width/aspect), cropW=cropH*aspect;
        ctx.drawImage(image,(image.width-cropW)*.26,(image.height-cropH)*.40,cropW,cropH,0,0,w,h);
      });
      glass.material.dispose();glass.material=flat(t);
    };
    image.src=pet.framePortrait || pet.portrait;
    const lamp=group(g,-3.53,0,-2.82);
    shade(-3.53,-2.82,.9,.9);
    mesh(lamp,new T.CylinderGeometry(.24,.24,.06,18),"#98664b",0,.04,0);
    mesh(lamp,new T.CylinderGeometry(.028,.032,1.86,10),"#a07152",0,.96,0);
    const lampshade=new T.MeshStandardMaterial({color:"#f1c791",emissive:"#d28145",emissiveIntensity:.64,side:T.DoubleSide});
    mesh(lamp,new T.CylinderGeometry(.21,.40,.41,24,1,true),lampshade,0,1.84,0);
    const lampLight=new T.PointLight("#ffc18a",12,5,2);lampLight.position.set(0,1.72,.16);lamp.add(lampLight);
    const rollSpot=new T.Vector3(1.25,0,-.05);
    return {
      floor,treats,toy,toyHome,toyShadow,catShadow:shade(0,0,1.52,1.18,.097),
      obstacles:[[-3.99,-2.13,-2.39,1.1],[2.04,3.67,-3.32,-1.79],[1.20,1.96,-3.32,-2.55],[2.57,3.27,1.75,2.45],
        [tableX-.92,tableX+.92,tableZ-.56,tableZ+.56],[cabinetX-.825,cabinetX+.825,cabinetZ-.40,cabinetZ+.40],
        [scratchX-.82,scratchX+.82,scratchZ-.405,scratchZ+.405]],
      // Older cached room scripts still look up the roll location by its previous name.
      spots:{roll:rollSpot, mat:rollSpot, play:new T.Vector3(2.08,0,.96), house:new T.Vector3(2.85,.15,-2.48),
        door:new T.Vector3(2.85,0,-1.44), sun:new T.Vector3(.26,0,-1.86),
        nap:new T.Vector3(-1.06,0,-.68), bowl:new T.Vector3(2.92,0,1.61),
        sofaFloor:new T.Vector3(-1.94,0,-.67), sofaSeat:new T.Vector3(-2.94,.755,-.67),
        cabinetFloor:new T.Vector3(cabinetX,0,-2.47),cabinetTop:new T.Vector3(cabinetX,.715,cabinetZ+.03)}
    };
  }
  window.Room3D={mesh,box,ball,group,texture,seed,build,mat};
})();

