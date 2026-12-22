/* Фильтры коллекции. */
(function(){
  var box=document.getElementById("filters");
  if(!box)return;
  box.addEventListener("click",function(e){
    var b=e.target.closest("[data-c]");
    if(!b)return;
    box.querySelectorAll("[data-c]").forEach(function(x){x.setAttribute("aria-pressed",x===b)});
    document.querySelectorAll("#grid .item").forEach(function(i){
      i.hidden=b.dataset.c!=="all"&&i.dataset.cat!==b.dataset.c;
    });
  });
})();
