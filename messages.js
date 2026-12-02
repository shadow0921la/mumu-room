(() => {
  const form=document.getElementById("messageForm");
  const field=document.getElementById("roomMessage");
  const layer=document.getElementById("messages");
  const feedback=document.getElementById("messageFeedback");
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const laneTimes=Array(5).fill(0);
  let recent=[], lastCheer=-Infinity, composing=false;
  field.addEventListener("compositionstart",()=>{composing=true;});
  field.addEventListener("compositionend",()=>{composing=false;});
  field.addEventListener("keydown",event=>{
    if(event.key==="Enter"&&(composing||event.isComposing||event.keyCode===229))event.stopPropagation();
  });
  form.addEventListener("submit",event=>{
    event.preventDefault();
    if(composing)return;
    const value=field.value.replace(/\s+/gu," ").trim();
    if(!value){feedback.textContent="先寫一句話給姆姆。";field.focus();return;}
    const time=performance.now();
    const lane=laneTimes.indexOf(Math.min(...laneTimes));
    laneTimes[lane]=time;
    const item=document.createElement("bdi");
    item.className="room-message";item.textContent=value;
    item.style.setProperty("--lane",String(lane));
    item.setAttribute("dir","auto");
    if(layer.children.length>=10)layer.firstElementChild.remove();
    layer.append(item);
    setTimeout(()=>item.remove(),reduced.matches?3700:8500);
    feedback.textContent="姆姆收到你的留言了。";
    field.value="";
    recent=recent.filter(sent=>sent>time-10000);
    recent.push(time);
    if(recent.length>=3&&time-lastCheer>10000){
      lastCheer=time;recent=[];
      document.dispatchEvent(new Event("mumu:cheer"));
    }
  });
})();
