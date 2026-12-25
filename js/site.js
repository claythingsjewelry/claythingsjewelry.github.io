/* Первый экран: прозрачная шапка и кулоны, которые качаются на шнурках. */
(function(){
  var header=document.querySelector("header"),hero=document.querySelector(".hero");
  /* пока кулоны падают (landed=false), шапка закрашена и не даёт им закрыть логотип */
  var calm=matchMedia("(prefers-reduced-motion:reduce)").matches,landed=!hero||calm;
  function top(){header.classList.toggle("over",landed&&scrollY<40)}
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

  /* окно изделия: крупное фото, описание и кнопка заказа */
  var view=document.querySelector(".view"),cards=[].slice.call(document.querySelectorAll("a.item"));
  var PLAY='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3l15 9-15 9z"/><path d="M5 3h5v18H5zM14 3h5v18h-5z"/></svg>';
  function toggle(film){if(film.paused){var p=film.play();if(p)p.catch(function(){})}else film.pause()}
  function show(card){
    var q=function(c){return view.querySelector(c)},price=card.querySelector(".price"),cost=q(".cost"),name=card.querySelector("h3").textContent;
    /* фото: главное и остальные из <template>; листаются пальцем или миниатюрами */
    var shots=q(".shots"),thumbs=q(".thumbs"),photos=[card.querySelector("img")];
    card.querySelectorAll("template").forEach(function(t){photos.push(t.content.firstElementChild)});
    shots.replaceChildren();thumbs.replaceChildren();
    photos.forEach(function(img,i){
      var big=document.importNode(img,false),film=img.tagName==="VIDEO";
      if(film)big.muted=true;else{big.sizes="(max-width:760px) 100vw, 520px";big.loading="eager";big.alt=img.alt||name}
      shots.append(big);
      if(photos.length<2)return;
      var b=document.createElement("button"),small=film?new Image():document.importNode(img,false);
      if(film)small.src=img.poster;else{small.sizes="56px";small.loading="eager"}
      small.alt="";b.type="button";b.setAttribute("aria-label",film?big.getAttribute("aria-label"):big.alt+", "+(i+1));b.setAttribute("aria-current",!i);b.append(small);thumbs.append(b);
      if(film){
        b.insertAdjacentHTML("beforeend",PLAY);
        ["play","pause"].forEach(function(n){big.addEventListener(n,function(){b.classList.toggle("playing",!big.paused)})});
        /* второе нажатие ставит на паузу и снова запускает */
        b.addEventListener("click",function(){if(b.getAttribute("aria-current")==="true")toggle(big)});
        big.addEventListener("click",function(){toggle(big)});
      }
      b.addEventListener("click",function(){shots.scrollTo({left:big.offsetLeft-shots.firstChild.offsetLeft,behavior:calm?"auto":"smooth"})});
    });
    /* несколько фото листаются и стрелками с клавиатуры */
    shots.tabIndex=photos.length>1?0:-1;
    q("h2").textContent=name;
    cost.replaceChildren.apply(cost,[].map.call(price.childNodes,function(n){return n.cloneNode(true)}));
    /* рядом с ценой: «1 в наличии» или «Продано» */
    var badge=card.querySelector(".badge");
    if(badge){var left=document.createElement("small");left.textContent=badge.textContent;cost.append(left)}
    cost.className="cost"+(price.classList.contains("ask")?" ask":"");
    q(".what").textContent=card.dataset.about;q(".dim").textContent=card.dataset.size||"";
    q(".buy").href=card.dataset.buy;q(".buy span").textContent=card.dataset.cta;
    view.style.setProperty("--c",getComputedStyle(card).getPropertyValue("--c"));
    document.documentElement.style.setProperty("--bar",innerWidth-document.documentElement.clientWidth+"px");
    view.showModal();view.scrollTop=0;shots.scrollLeft=0;
    try{history.pushState({view:1},"")}catch(x){}
  }
  if(view&&view.showModal){
    view.querySelector(".shots").addEventListener("scroll",function(){
      var shots=this,at=Math.round(Math.abs(this.scrollLeft)/this.clientWidth);
      [].forEach.call(view.querySelectorAll(".thumbs button"),function(b,i){if(b.getAttribute("aria-current")===String(i===at))return;
        b.setAttribute("aria-current",i===at);
        /* видео играет, только пока его видно */
        var film=shots.children[i];
        if(film.tagName==="VIDEO"&&(i===at?!calm&&film.paused:!film.paused))toggle(film);
      });
    },{passive:true});
    /* кнопка «назад» на телефоне закрывает окно, а не уводит с сайта */
    addEventListener("popstate",function(){if(view.open)view.close()});
    view.addEventListener("close",function(){view.querySelectorAll("video").forEach(function(f){f.pause()});if(history.state&&history.state.view)history.back()});
    view.addEventListener("click",function(e){if(e.target===view||e.target.closest(".x"))view.close()});
    cards.concat([].slice.call(hero.querySelectorAll(".hanger"))).forEach(function(a){
      /* ссылка на WhatsApp переезжает на кнопку в окне: иначе браузер внутри приложения открывает её вместо окна */
      a.dataset.buy=a.href;a.removeAttribute("href");a.tabIndex=0;
      a.setAttribute("role","button");a.setAttribute("aria-haspopup","dialog");
      a.addEventListener("click",function(e){
        if(e.defaultPrevented)return;
        e.preventDefault();show(a.dataset.item?cards[a.dataset.item]:a);
      });
      a.addEventListener("keydown",function(e){if(e.key===" "||e.key==="Enter"){e.preventDefault();a.click()}});
    });
  }
  if(calm)return;

  /* кулоны падают, когда их картинки уже загрузились, но ждём не дольше 3 секунд */
  function fall(){hero.classList.remove("wait")}
  setTimeout(fall,3000);
  Promise.all([].map.call(hero.querySelectorAll(".pendant img"),function(i){return i.decode().catch(function(){})})).then(fall);

  /* на иврите кулоны стоят зеркально, и первый взмах тоже зеркальный */
  var side=document.documentElement.dir==="rtl"?-1:1;
  /* на узком экране кулоны висят тесно: качаются мягче и в одну сторону, чтобы не закрывать подписи */
  var narrow=innerWidth<=760;
  var flowers=hero.querySelectorAll(".flower");
  var MAX=28,tilt=0,last=0,lastY=scrollY,running=false;
  var items=[].map.call(hero.querySelectorAll(".hanger"),function(el,i){
    return{el:el,flower:flowers[i],img:el.querySelector("img"),a:(narrow?[7,6,8]:[14,-16,12])[i%3]*side,v:0,drag:false,moved:false,x:0,from:0};
  });
  /* конфетти в цветах фрукта: летят от точки x,y внутри первого экрана */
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

  /* считаем движение, только пока первый экран виден и кулоны качаются: успокоились, значит стоим */
  var seen=false;
  function wake(){if(seen&&!running){running=true;last=performance.now();requestAnimationFrame(frame)}}
  function frame(now){
    var dt=Math.min(.033,(now-last)/1000||0),still=true;last=now;
    items.forEach(function(p){
      if(!p.drag){
        /* длинный шнурок качается медленнее */
        p.v+=((tilt-p.a)*4200/(p.el.offsetHeight||400)-p.v*1.15)*dt;
        p.a=limit(p.a+p.v*dt);
      }
      if(p.drag||Math.abs(p.v)>.25||Math.abs(p.a-tilt)>.08)still=false;else p.a=tilt;
      p.el.style.transform="rotate("+p.a.toFixed(2)+"deg)";
      p.flower.style.transform="rotate("+(p.a*-1.4).toFixed(2)+"deg)";
    });
    running=seen&&!still;
    if(running)requestAnimationFrame(frame);
  }
  new IntersectionObserver(function(e){seen=e[e.length-1].isIntersecting;wake()}).observe(hero);

  addEventListener("scroll",function(){
    var d=Math.max(-40,Math.min(40,scrollY-lastY));lastY=scrollY;
    items.forEach(function(p,i){p.v+=d*(narrow?.16:i%2?-.35:.35)});
    wake();
  },{passive:true});

  addEventListener("deviceorientation",function(e){
    if(e.gamma===null||innerHeight<=innerWidth)return;
    var t=Math.max(-12,Math.min(12,-e.gamma*.35));
    if(Math.abs(t-tilt)>.6){tilt=t;wake()}
  });

  items.forEach(function(p){
    var el=p.el;
    /* кулон долетел: пружинит и рассыпает конфетти */
    el.addEventListener("animationend",function(e){if(e.target!==el)return;
      squash(p.img);burst(p,8);
      if(p===items[items.length-1]){landed=true;top()}});
    function angle(e){
      var r=hero.getBoundingClientRect(),x=el.offsetLeft+el.offsetWidth/2;
      return Math.atan2(x-(e.clientX-r.left),Math.max(60,e.clientY-r.top))*180/Math.PI;
    }
    el.addEventListener("pointerdown",function(e){
      if(e.button)return;
      p.drag=true;p.moved=false;wake();p.x=e.clientX;p.from=p.a-angle(e);p.v=0;squash(p.img);
    });
    addEventListener("pointermove",function(e){
      if(!p.drag)return;
      if(Math.abs(e.clientX-p.x)>6)p.moved=true;
      if(p.moved){var a=limit(p.from+angle(e));p.v=(a-p.a)*12;p.a=a}
    });
    function drop(){if(p.drag&&p.moved)burst(p,16);p.drag=false}
    addEventListener("pointerup",drop);
    addEventListener("pointercancel",drop);
    /* потянули кулон, а не нажали: окно не открываем */
    el.addEventListener("click",function(e){if(p.moved&&e.detail){e.preventDefault();p.moved=false}},true);
  });

  /* мышь задела кулон: он чуть качнулся */
  if(matchMedia("(hover:hover)").matches)items.forEach(function(p){
    p.img.parentNode.addEventListener("pointerenter",function(e){if(!p.drag&&Math.abs(p.v)<4){p.v+=(e.movementX<0?1:-1)*16;wake()}});
  });
})();
