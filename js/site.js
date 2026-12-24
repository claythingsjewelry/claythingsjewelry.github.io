/* Первый экран: прозрачная шапка и кулоны, которые качаются на шнурках. */
(function(){
  var header=document.querySelector("header"),hero=document.querySelector(".hero");
  var bar=document.querySelector("meta[name=theme-color]"),over=true;
  function top(){
    if(over===(over=scrollY<40))return;
    header.classList.toggle("over",over);
    if(bar)bar.content=over?"#9bdaff":"#ffffff";
  }
  top();
  addEventListener("scroll",top,{passive:true});
  /* сменили язык: остаёмся на том же месте страницы */
  var parts=[].slice.call(document.querySelectorAll("section"));
  try{
    var at=JSON.parse(sessionStorage.getItem("ct-at"));sessionStorage.removeItem("ct-at");
    if(at&&parts[at[0]]&&!location.hash)scrollTo({top:parts[at[0]].offsetTop+at[1]*parts[at[0]].offsetHeight,behavior:"instant"});
  }catch(x){}
  document.addEventListener("click",function(e){
    if(!e.target.closest("a[hreflang]"))return;
    for(var i=parts.length-1;i>=0;i--)if(scrollY>=parts[i].offsetTop-120){
      try{sessionStorage.setItem("ct-at",JSON.stringify([i,(scrollY-parts[i].offsetTop)/parts[i].offsetHeight]))}catch(x){}
      break;
    }
  });
  /* без этого iPhone не показывает отклик кнопок на нажатие */
  document.addEventListener("touchstart",function(){},{passive:true});
  if(!hero)return;
  if(matchMedia("(prefers-reduced-motion:reduce)").matches)return;

  /* цены выпрыгивают по очереди, когда карточка показалась на экране */
  var seen=new IntersectionObserver(function(list){
    list.filter(function(e){return e.isIntersecting}).forEach(function(e,i){
      seen.unobserve(e.target);
      setTimeout(function(){e.target.classList.remove("hide")},120+i*110);
    });
  },{threshold:.3});
  document.querySelectorAll(".item").forEach(function(c){c.classList.add("hide");seen.observe(c)});

  /* кулоны падают, когда их картинки уже загрузились, но ждём не дольше 3 секунд */
  function fall(){hero.classList.remove("wait")}
  setTimeout(fall,3000);
  Promise.all([].map.call(hero.querySelectorAll(".pendant img"),function(i){return i.decode().catch(function(){})})).then(fall);

  /* на иврите кулоны стоят зеркально, и первый взмах тоже зеркальный */
  var side=document.documentElement.dir==="rtl"?-1:1;
  /* на узком экране кулоны висят тесно: качаются мягче и в одну сторону, чтобы не закрывать подписи */
  var narrow=innerWidth<=760;
  var MAX=28,tilt=0,last=0,lastY=scrollY,running=false;
  var items=[].map.call(hero.querySelectorAll(".hanger"),function(el,i){
    return{el:el,a:(narrow?[7,6,8]:[14,-16,12])[i%3]*side,v:0,drag:false,moved:false,x:0,from:0,phase:i*2.1};
  });
  function limit(a){return Math.max(-MAX,Math.min(MAX,a))}

  function frame(now){
    if(!running)return;
    var dt=Math.min(.033,(now-last)/1000||0);last=now;
    items.forEach(function(p){
      if(!p.drag){
        /* длинный шнурок качается медленнее; лёгкий сквозняк не даёт замереть */
        var rest=tilt+Math.sin(now/1700+p.phase)*1.1;
        p.v+=((rest-p.a)*4200/(p.el.offsetHeight||400)-p.v*.85)*dt;
        p.a=limit(p.a+p.v*dt);
      }
      p.el.style.transform="rotate("+p.a.toFixed(2)+"deg)";
    });
    requestAnimationFrame(frame);
  }
  /* считаем движение, только пока первый экран виден */
  new IntersectionObserver(function(e){
    var on=e[e.length-1].isIntersecting;
    if(on&&!running){running=true;last=performance.now();requestAnimationFrame(frame)}
    running=on;
  }).observe(hero);

  addEventListener("scroll",function(){
    var d=Math.max(-40,Math.min(40,scrollY-lastY));lastY=scrollY;
    items.forEach(function(p,i){p.v+=d*(narrow?.16:i%2?-.35:.35)});
  },{passive:true});

  addEventListener("deviceorientation",function(e){
    if(e.gamma!==null&&innerHeight>innerWidth)tilt=Math.max(-12,Math.min(12,-e.gamma*.35));
  });

  items.forEach(function(p){
    var el=p.el;
    function angle(e){
      var r=hero.getBoundingClientRect(),x=el.offsetLeft+el.offsetWidth/2;
      return Math.atan2(x-(e.clientX-r.left),Math.max(60,e.clientY-r.top))*180/Math.PI;
    }
    el.addEventListener("pointerdown",function(e){
      if(e.button)return;
      p.drag=true;p.moved=false;p.x=e.clientX;p.from=p.a-angle(e);p.v=0;
    });
    addEventListener("pointermove",function(e){
      if(!p.drag)return;
      if(Math.abs(e.clientX-p.x)>6)p.moved=true;
      if(p.moved){var a=limit(p.from+angle(e));p.v=(a-p.a)*12;p.a=a}
    });
    function drop(){p.drag=false}
    addEventListener("pointerup",drop);
    addEventListener("pointercancel",drop);
    /* потянули кулон, а не нажали: WhatsApp не открываем */
    el.addEventListener("click",function(e){if(p.moved&&e.detail){e.preventDefault();p.moved=false}});
  });
})();
