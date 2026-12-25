/* Первый экран: прозрачная шапка и кулоны, которые качаются на шнурках. */
(function(){
  var header=document.querySelector("header"),hero=document.querySelector(".hero");
  /* страница прокручена: под шапкой появляется тень, видно, что она лежит выше */
  var calm=matchMedia("(prefers-reduced-motion:reduce)").matches;
  function top(){header.classList.toggle("over",scrollY>4)}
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
  /* рамка вокруг выбранного нужна только тем, кто ходит по сайту клавишей Tab */
  var root=document.documentElement;
  addEventListener("pointerdown",function(){root.classList.add("mouse")},true);
  addEventListener("keydown",function(e){if(e.key==="Tab"||/^Arrow/.test(e.key))root.classList.remove("mouse")},true);
  /* без этого iPhone не показывает отклик кнопок на нажатие */
  document.addEventListener("touchstart",function(){},{passive:true});
  if(!hero)return;

  /* окно изделия: крупное фото, описание и кнопка заказа */
  var view=document.querySelector(".view"),cards=[].slice.call(document.querySelectorAll("a.item"));
  var zoom=document.querySelector(".zoom"),pan=zoom.querySelector(".pan"),loupe=document.querySelector("template.lens").content.firstElementChild;
  /* номер фото, которое сейчас в рамке, и переход к другому; на иврите фото идут справа налево */
  function current(s){return Math.round(Math.abs(s.scrollLeft)/s.clientWidth)}
  function go(i){
    var s=view.querySelector(".shots"),to=s.children[i];
    if(to)s.scrollTo({left:to.offsetLeft-s.firstChild.offsetLeft,behavior:calm?"auto":"smooth"});
  }
  /* какое фото показано: миниатюра подсвечена, лупа доступна с клавиатуры только у него;
     на телефоне рамка выше у обложек и вытянутых фото, чтобы изделие было крупным */
  function mark(s,at){
    if(!s.children[at])return;
    s.classList.toggle("tall",/\b(cover|whole)\b/.test(s.children[at].className));
    [].forEach.call(s.children,function(p,i){p.querySelector(".loupe").tabIndex=i===at?0:-1});
    [].forEach.call(view.querySelectorAll(".thumbs button"),function(b,i){b.setAttribute("aria-current",i===at)});
  }
  function show(card){
    var q=function(c){return view.querySelector(c)},price=card.querySelector(".price"),cost=q(".cost"),name=card.querySelector("h3").textContent;
    /* прежнее окно ещё уходит: закрываем его до конца, чтобы в нём не мелькнуло новое изделие */
    if(view.open)drop(view);
    /* фото: главное и остальные из <template>; листаются пальцем или миниатюрами */
    var shots=q(".shots"),thumbs=q(".thumbs"),photos=[card.querySelector("img")];
    card.querySelectorAll("template").forEach(function(t){photos.push(t.content.firstElementChild)});
    shots.replaceChildren();thumbs.replaceChildren();
    photos.forEach(function(img,i){
      /* место фото, само фото в своих пропорциях и лупа в его углу */
      var big=document.importNode(img,false),slide=document.createElement("div"),pic=document.createElement("div"),b=loupe.cloneNode(true);
      big.sizes="(max-width:760px) 100vw, 640px";big.loading="eager";big.alt=(img.alt||name)+(photos.length>1?", "+(i+1):"");big.className="";
      /* пока крупная обложка грузится, на её месте уже загруженная с карточки */
      if(!i&&img.currentSrc)big.style.backgroundImage="url("+img.currentSrc+")";
      slide.className="slide "+img.className;pic.className="pic";pic.style.setProperty("--r",img.getAttribute("width")/img.getAttribute("height"));
      pic.append(big,b);slide.append(pic);shots.append(slide);
      if(photos.length<2)return;
      var t=document.createElement("button"),small=document.importNode(img,false);
      small.sizes="56px";small.loading="eager";small.alt="";
      t.type="button";t.setAttribute("aria-label",big.alt);t.append(small);thumbs.append(t);
      t.addEventListener("click",function(){go(i)});
    });
    /* несколько фото листаются и стрелками с клавиатуры */
    shots.tabIndex=photos.length>1?0:-1;
    q("h2").textContent=name;
    cost.replaceChildren.apply(cost,[].map.call(price.childNodes,function(n){return n.cloneNode(true)}));
    /* рядом с ценой: «1 в наличии» или «Продано» */
    var badge=card.querySelector(".badge");
    if(badge){var left=document.createElement("small");left.textContent=badge.textContent;cost.append(" ",left)}
    cost.className="cost"+(price.classList.contains("ask")?" ask":"");
    q(".what").textContent=card.dataset.about;q(".dim").textContent=card.dataset.size||"";
    q(".buy").href=card.dataset.buy;q(".buy span").textContent=card.dataset.cta;
    view.style.setProperty("--c",getComputedStyle(card).getPropertyValue("--c"));
    document.documentElement.style.setProperty("--bar",innerWidth-document.documentElement.clientWidth+"px");
    shots.classList.add("still");mark(shots,0);
    view.showModal();view.scrollTop=0;shots.scrollTo({left:0,behavior:"instant"});
    requestAnimationFrame(function(){shots.classList.remove("still")});
    step();
  }
  /* закрыть окно плавно; во время ухода его можно сразу открыть с другим изделием */
  function leave(d){
    if(!d.open||d.classList.contains("leaving"))return;
    if(calm){d.close();return}
    d.classList.add("leaving");step();
    d.timer=setTimeout(function(){drop(d)},220);
  }
  function drop(d){clearTimeout(d.timer);d.classList.remove("leaving");d.close()}
  function shown(d){return d.open&&!d.classList.contains("leaving")}
  /* Кнопка «назад» закрывает увеличенное фото, потом окно, потом уводит с сайта: для этого у каждого слоя есть
     своя запись в истории. Браузер шагает по истории не сразу, поэтому новый шаг ждёт конца прежнего:
     иначе при быстрых нажатиях запоздавший шаг закрывал уже следующее изделие. */
  var busy=0;
  function depth(){return history.state&&history.state.layer||0}
  function step(){
    if(busy)return;
    var want=shown(zoom)?2:shown(view)?1:0,have=depth();
    try{
      while(have<want)history.pushState({layer:++have},"");
      if(have>want){busy=setTimeout(function(){busy=0;step()},1000);history.go(want-have)}
    }catch(x){}
  }
  if(view&&view.showModal){
    /* страницу обновили при открытом окне (телефон делает это сам после WhatsApp): убираем лишнюю запись,
       иначе первое нажатие «назад» ничего не делало бы */
    step();
    view.querySelector(".shots").addEventListener("scroll",function(){
      var at=current(this),b=view.querySelectorAll(".thumbs button")[at];
      if(b&&b.getAttribute("aria-current")!=="true")mark(this,at);
    },{passive:true});
    addEventListener("popstate",function(){
      if(busy){clearTimeout(busy);busy=0;step();return}
      if(depth()<2)leave(zoom);
      if(depth()<1)leave(view);
      step();
    });
    [zoom,view].forEach(function(d){
      d.addEventListener("cancel",function(e){if(e.target===d){e.preventDefault();leave(d)}});
      d.addEventListener("close",function(){if(d===zoom&&!d.open)pan.replaceChildren();step()});
    });
    /* стрелки листают фото, где бы ни стоял фокус в окне */
    view.addEventListener("keydown",function(e){
      var d=e.key==="ArrowRight"?1:e.key==="ArrowLeft"?-1:0,s=view.querySelector(".shots");
      if(!d||s.children.length<2)return;
      e.preventDefault();if(document.documentElement.dir==="rtl")d=-d;
      go(Math.max(0,Math.min(s.children.length-1,current(s)+d)));
    });
    /* увеличенное фото на весь экран: пальцем его двигают, мышь ведёт за собой, нажатие закрывает */
    function enlarge(img,x,y){
      /* окно уже закрывается: увеличенное фото осталось бы на экране без него */
      if(!shown(view))return;
      var big=document.importNode(img,false),nw=+img.getAttribute("width"),nh=+img.getAttribute("height");
      var k=Math.max(innerWidth/nw,innerHeight/nh)*(innerWidth<=760?1.35:1.1),w=Math.round(nw*k),h=Math.round(nh*k);
      big.className="";big.sizes=w+"px";big.style.width=w+"px";big.style.height=h+"px";
      pan.replaceChildren(big);if(zoom.open)drop(zoom);zoom.showModal();pan.focus({preventScroll:true});
      pan.scrollTo({left:(w-innerWidth)*x,top:(h-innerHeight)*y,behavior:"instant"});
      step();
    }
    view.querySelector(".shots").addEventListener("click",function(e){
      var pic=e.target.closest(".pic");if(!pic)return;
      var img=pic.querySelector("img"),r=img.getBoundingClientRect(),tap=e.target===img;
      enlarge(img,tap?(e.clientX-r.left)/r.width:.5,tap?(e.clientY-r.top)/r.height:.65);
    });
    zoom.addEventListener("click",function(){leave(zoom)});
    zoom.addEventListener("pointermove",function(e){
      if(e.pointerType==="mouse")pan.scrollTo({left:(pan.scrollWidth-innerWidth)*e.clientX/innerWidth,top:(pan.scrollHeight-innerHeight)*e.clientY/innerHeight,behavior:"instant"});
    });
    var spot=[0,0];
    view.addEventListener("click",function(e){
      /* окно ещё уходит, а нажали уже на другую карточку: открываем её сразу */
      if(view.classList.contains("leaving")){
        if(e.target!==view||Math.abs(e.clientX-spot[0])+Math.abs(e.clientY-spot[1])<30)return;
        drop(view);
        var a=document.elementFromPoint(e.clientX,e.clientY);a=a&&a.closest("a.item");if(a)a.click();
        return;
      }
      if(e.target===view||e.target.closest(".x")){spot=[e.clientX,e.clientY];leave(view)}
    });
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
  function fall(){if(!hero.classList.contains("wait"))return;hero.classList.remove("wait");items.forEach(function(p){if(!p.drag)swing(p)})}
  setTimeout(fall,3000);
  Promise.all([].map.call(hero.querySelectorAll(".pendant img"),function(i){return i.decode().catch(function(){})})).then(fall);

  /* на иврите кулоны стоят зеркально, и первый взмах тоже зеркальный */
  var side=document.documentElement.dir==="rtl"?-1:1;
  /* на узком экране кулоны висят тесно: качаются мягче и в одну сторону, чтобы не закрывать подписи */
  var narrow=innerWidth<=760;
  var flowers=hero.querySelectorAll(".flower");
  var items=[].map.call(hero.querySelectorAll(".hanger"),function(el,i){
    var p={el:el,flower:flowers[i],img:el.querySelector("img"),a:(narrow?[5,4,6]:[9,-10,8])[i%3]*side,v:0,path:null,runs:[],drag:false,moved:false,x:0,from:0,goal:0,len:0};
    return p;
  });
  /* длины меряем все сразу и до изменений, чтобы браузер не пересчитывал страницу по три раза */
  function measure(){items.forEach(function(p){p.len=p.el.offsetHeight||450})}
  measure();addEventListener("resize",measure);
  items.forEach(function(p){pose(p,p.a)});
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
    img.animate([{transform:"none"},{transform:"scale(1.045,.955)"},{transform:"scale(.985,1.015)"},{transform:"none"}],{duration:900,easing:"ease-in-out"});
  }
  function burst(p,n){
    var h=hero.getBoundingClientRect(),r=p.img.getBoundingClientRect();
    confetti(hero,r.left-h.left+r.width/2,r.top-h.top+r.height/2,n);
  }

  /* Качание. Весь путь до полной остановки считаем заранее и отдаём браузеру готовой анимацией:
     её ведёт видеокарта, поэтому нет ни рывков, ни дрожи, даже когда страница занята. */
  var STEP=1/30;
  function turn(a){return"rotate("+a.toFixed(4)+"deg)"}
  function pose(p,a){p.el.style.transform=turn(a);p.flower.style.transform=turn(a*-.5)}
  /* где кулон сейчас: угол и скорость */
  function now(p){
    if(!p.path)return;
    var t=(p.runs[0].currentTime||0)/1000/STEP,i=Math.min(p.path.length-2,Math.floor(t)),k=Math.min(1,t-i);
    p.v=(p.path[i+1]-p.path[i])/STEP;p.a=p.path[i]+(p.path[i+1]-p.path[i])*k;
  }
  function stop(p){now(p);pose(p,p.a);p.runs.forEach(function(r){r.onfinish=null;r.cancel()});p.runs=[];p.path=null}
  /* push: мягкий толчок, он нарастает и спадает за полсекунды */
  function swing(p,push){
    stop(p);
    /* длинный шнурок качается медленнее: один взмах туда и обратно 2,8–3,8 секунды */
    var w=2*Math.PI/Math.max(2.8,Math.min(3.8,3.1*Math.sqrt(p.len/450)));
    var a=p.a,v=p.v,t=0,path=[a],n;
    while(t<14){
      for(n=0;n<5;n++){
        var f=push&&t<.6?push*(1-Math.cos(t/.6*2*Math.PI))/.6:0;
        v+=(f-w*w*a-(1+t*.12)*v)*STEP/5;a+=v*STEP/5;t+=STEP/5;
      }
      path.push(a);
      if(t>1&&Math.abs(a)<.05&&Math.abs(v)<.08)break;
    }
    /* последнюю секунду движение плавно сходит на нет */
    var end=path.length-1,tail=Math.min(30,end);
    for(n=0;n<=tail;n++){var k=n/tail;path[end-tail+n]*=1-k*k*k*(k*(k*6-15)+10)}
    p.path=path;p.a=p.v=0;pose(p,0);
    p.runs=[[p.el,1],[p.flower,-.5]].map(function(x){
      return x[0].animate(path.map(function(a){return{transform:turn(a*x[1])}}),{duration:end*STEP*1000});
    });
    p.runs[0].onfinish=function(){p.path=null;p.runs=[]};
  }
  /* первый экран ушёл из виду: кулоны сразу замирают и не мешают прокрутке */
  new IntersectionObserver(function(e){
    if(!e[e.length-1].isIntersecting)items.forEach(function(p){if(p.path&&!p.drag){stop(p);p.a=p.v=0;pose(p,0)}});
  }).observe(hero);
  /* тянем рукой: кулон догоняет палец мягко, а не прыгает за ним; у края натягивается всё туже */
  function soft(a){return 26*Math.tanh(a/26)}
  function pull(p){
    var last=performance.now();
    requestAnimationFrame(function step(t){
      if(!p.drag)return;
      var dt=Math.max(.001,Math.min(.05,(t-last)/1000));last=t;
      var a=p.a+(p.goal-p.a)*(1-Math.exp(-dt/.06));
      p.v+=((a-p.a)/dt-p.v)*(1-Math.exp(-dt/.05));p.a=a;pose(p,a);
      requestAnimationFrame(step);
    });
  }

  items.forEach(function(p){
    var el=p.el;
    /* кулон долетел: пружинит и рассыпает конфетти */
    el.addEventListener("animationend",function(e){if(e.target!==el)return;
      squash(p.img);burst(p,6)});
    function angle(e){
      var r=hero.getBoundingClientRect(),x=el.offsetLeft+el.offsetWidth/2;
      return Math.atan2(x-(e.clientX-r.left),Math.max(60,e.clientY-r.top))*180/Math.PI;
    }
    el.addEventListener("pointerdown",function(e){
      if(e.button)return;
      stop(p);p.drag=true;p.moved=false;p.x=e.clientX;p.goal=p.a;p.from=p.a-angle(e);pull(p);
    });
    addEventListener("pointermove",function(e){
      if(!p.drag)return;
      if(Math.abs(e.clientX-p.x)>6)p.moved=true;
      if(p.moved)p.goal=soft(p.from+angle(e));
    });
    function drop(){
      if(!p.drag)return;
      p.drag=false;p.v=Math.max(-60,Math.min(60,p.v));
      if(p.moved)burst(p,12);
      swing(p);
    }
    addEventListener("pointerup",drop);
    addEventListener("pointercancel",drop);
    /* потянули кулон, а не нажали: окно не открываем */
    el.addEventListener("click",function(e){if(p.moved&&e.detail){e.preventDefault();p.moved=false}},true);
  });

  /* мышь задела спокойный кулон: он мягко качнулся */
  if(matchMedia("(hover:hover)").matches)items.forEach(function(p){
    p.img.parentNode.addEventListener("pointerenter",function(e){
      if(p.drag||e.buttons||e.pointerType==="touch")return;
      now(p);
      if(!p.path||Math.abs(p.a)+Math.abs(p.v)<1.5)swing(p,(e.movementX<0?1:-1)*9);
    });
  });
})();
