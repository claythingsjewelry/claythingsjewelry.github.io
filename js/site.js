/* Первый экран: прозрачная шапка и кулоны, которые качаются на шнурках. */
(function(){
  var header=document.querySelector("header"),hero=document.querySelector(".hero");
  function top(){header.classList.toggle("over",scrollY<40)}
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
    return{el:el,img:el.querySelector("img"),a:(narrow?[7,6,8]:[14,-16,12])[i%3]*side,v:0,drag:false,moved:false,x:0,from:0,phase:i*2.1};
  });
  /* конфетти в цветах фрукта: летят от точки x,y внутри первого экрана или карточки */
  var COLORS=["#ff2e7e","#ffd23f","#19a85b","#ff4b33","#fff6e3","#7fd4ff"];
  function confetti(box,x,y,n){
    for(var i=0;i<n;i++){
      var d=document.createElement("i"),a=Math.PI*2*(i+Math.random())/n,r=60+Math.random()*90,s=9+Math.random()*10;
      d.className="bit";
      d.style.left=x+"px";d.style.top=y+"px";d.style.width=s+"px";d.style.height=s*(i%3?1:1.7)+"px";
      d.style.background=COLORS[i%COLORS.length];d.style.borderRadius=i%3?"50%":"60% 60% 50% 50%";
      box.appendChild(d);
      d.animate([{transform:"translate(-50%,-50%) scale(0)",opacity:1},
        {transform:"translate("+Math.cos(a)*r+"px,"+(Math.sin(a)*r-30)+"px) scale(1) rotate("+a*90+"deg)",opacity:1,offset:.45,easing:"ease-in"},
        {transform:"translate("+Math.cos(a)*r*1.25+"px,"+(Math.sin(a)*r+130)+"px) scale(.4) rotate("+a*260+"deg)",opacity:0}],
        {duration:900+Math.random()*400,easing:"cubic-bezier(.1,.8,.3,1)"}).onfinish=function(){this.effect.target.remove()};
    }
  }
  function squash(img){
    img.animate([{transform:"scale(1)"},{transform:"scale(1.14,.86)"},{transform:"scale(.92,1.1)"},{transform:"scale(1.05,.96)"},{transform:"scale(1)"}],{duration:520,easing:"ease-out"});
  }
  function burst(p,n){
    var h=hero.getBoundingClientRect(),r=p.img.getBoundingClientRect();
    confetti(hero,r.left-h.left+r.width/2,r.top-h.top+r.height/2,n);
  }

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
    /* кулон долетел: пружинит и рассыпает конфетти */
    el.addEventListener("animationend",function(e){if(e.target===el){squash(p.img);burst(p,10)}});
    function angle(e){
      var r=hero.getBoundingClientRect(),x=el.offsetLeft+el.offsetWidth/2;
      return Math.atan2(x-(e.clientX-r.left),Math.max(60,e.clientY-r.top))*180/Math.PI;
    }
    el.addEventListener("pointerdown",function(e){
      if(e.button)return;
      p.drag=true;p.moved=false;p.x=e.clientX;p.from=p.a-angle(e);p.v=0;squash(p.img);
    });
    addEventListener("pointermove",function(e){
      if(!p.drag)return;
      if(Math.abs(e.clientX-p.x)>6)p.moved=true;
      if(p.moved){var a=limit(p.from+angle(e));p.v=(a-p.a)*12;p.a=a}
    });
    function drop(){if(p.drag&&p.moved)burst(p,16);p.drag=false}
    addEventListener("pointerup",drop);
    addEventListener("pointercancel",drop);
    /* потянули кулон, а не нажали: WhatsApp не открываем */
    el.addEventListener("click",function(e){if(p.moved&&e.detail){e.preventDefault();p.moved=false}});
  });

  /* карточки: конфетти из-под пальца */
  document.querySelectorAll(".item").forEach(function(c){
    c.addEventListener("click",function(e){
      var r=c.getBoundingClientRect();
      confetti(c,e.detail?e.clientX-r.left:r.width/2,e.detail?e.clientY-r.top:r.height/2,14);
    });
  });
})();
