/* Первый вход на главную: открыть сайт на языке посетителя. Выбор языка запоминается. */
(function(){
  /* на незащищённом адресе сразу переходим на https */
  if(location.protocol==="http:"&&/claythingsjewelry\.com$/.test(location.hostname)){location.replace("https:"+location.href.slice(5));return}
  var pages={he:"/he/",ru:"/ru/"},saved="";
  document.addEventListener("click",function(e){
    var a=e.target.closest&&e.target.closest("a[hreflang]");
    if(a)try{localStorage.setItem("ct-lang2",a.hreflang)}catch(x){}
  });
  if(location.pathname!=="/")return;
  if(document.referrer.indexOf(location.origin+"/")===0)return;
  try{saved=localStorage.getItem("ct-lang2")||""}catch(x){}
  if(!/^(en|he|ru)$/.test(saved)){
    var list=navigator.languages||[navigator.language||""];
    for(var i=0;i<list.length;i++){
      var l=String(list[i]).slice(0,2).toLowerCase();
      if(l==="iw")l="he";
      if(l==="en"||pages[l]){saved=l;break}
    }
  }
  if(pages[saved])location.replace(pages[saved]+location.search+location.hash);
})();
