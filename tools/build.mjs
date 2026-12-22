/* Собирает страницы сайта из tools/data.mjs и tools/template.html.
   Запуск из корня репозитория: node tools/build.mjs */
import {readFileSync as read,writeFileSync as write,mkdirSync} from "node:fs";
import {createHash} from "node:crypto";
import {LINKS,T,P} from "./data.mjs";

const root=new URL("../",import.meta.url),file=p=>new URL(p,root);
const SITE="https://claythingsjewelry.com",IG="https://www.instagram.com/clay_things_jewelry";
const PATH={en:"/",ru:"/ru/",he:"/he/"},LOCALE={en:"en_US",ru:"ru_RU",he:"he_IL"};
const SHORT={en:"EN",ru:"RU",he:"HE"},LONG={en:"English",ru:"Русский",he:"עברית"};
const LANGS=Object.keys(PATH);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const template=read(file("tools/template.html"),"utf8");
const waIcon=template.match(/<svg class="wa"[^]*?<\/svg>/)[0];
/* Версия в адресе css/js: после правки браузеры сразу берут новый файл. */
const v=createHash("sha256").update(["css/site.css","js/lang.js","js/site.js"].map(f=>read(file(f),"utf8")).join("")).digest("hex").slice(0,8);

const chat=msg=>LINKS.whatsapp?LINKS.whatsapp+(msg?"?text="+encodeURIComponent(msg):""):LINKS.instagram;
const webpWidth=n=>{const b=read(file(`img/${n}.webp`));for(const[id,at,mask]of[["VP8 ",26,0x3fff],["VP8X",24,0xffffff]])if(b.toString("latin1",12,16)===id)return id==="VP8 "?[b.readUInt16LE(at)&mask,b.readUInt16LE(at+2)&mask]:[b.readUIntLE(24,3)+1,b.readUIntLE(27,3)+1];throw Error("webp: "+n)};
const srcset=n=>`/img/${n}-480.webp 480w, /img/${n}-800.webp 800w, /img/${n}.webp ${webpWidth(n)[0]}w`;
const heroSizes="(max-width:860px) 80vw, 560px",cardSizes="(max-width:560px) 80vw, (max-width:900px) 46vw, 380px";

function card(p,l){
  const t=T[l],sold=p.stock===0,name=esc(p.n[l]),[w,h]=webpWidth(p.img);
  const msg=sold?`${t.waSim} ${p.n[l]}`:`${t.waHi} ${p.n[l]}${p.price?" — "+p.price:""}. ${t.waQ}`;
  const href=esc(chat(msg)),pos=p.pos.replace(/%/g,"").replace(" ","-");
  const badge=sold?t.sold:p.stock?t.stock:"";
  return `
        <article class="item${sold?" sold":""}" data-cat="${p.cat}">
          <a class="ph" href="${href}" target="_blank" rel="noopener noreferrer">${badge?`<span class="badge">${esc(badge)}</span>`:""}<img class="pos-${pos}" src="/img/${p.img}.webp" srcset="${srcset(p.img)}" sizes="${cardSizes}" alt="${name}" width="${w}" height="${h}" loading="lazy" decoding="async"></a>
          <div class="top"><h3>${name}</h3>${p.price?`<span class="price">${esc(p.price)}</span>`:""}</div>
          ${p.price?"":`<p class="ask">${esc(t.price)}</p>`}
          <p class="spec">${esc(p.s[l])}</p>
          <a class="order" href="${href}" target="_blank" rel="noopener noreferrer">${waIcon}${esc(sold?t.similar:t.order)}</a>
        </article>`;
}

function jsonld(l){
  const products=P.filter(p=>p.price).map(p=>({"@type":"Product",name:p.n[l],description:p.s[l],image:`${SITE}/img/${p.img}.webp`,brand:{"@id":SITE+"/#org"},
    offers:{"@type":"Offer",price:p.price.replace(/[^\d.]/g,""),priceCurrency:"ILS",availability:"https://schema.org/"+(p.stock===0?"SoldOut":"InStock"),url:SITE+PATH[l],seller:{"@id":SITE+"/#org"}}}));
  return JSON.stringify({"@context":"https://schema.org","@graph":[
    {"@type":"Organization","@id":SITE+"/#org",name:"Clay Things",url:SITE+"/",logo:SITE+"/apple-touch-icon.png",sameAs:[IG,LINKS.facebook]},
    {"@type":"WebSite",name:"Clay Things",url:SITE+"/",inLanguage:LANGS},...products]}).replace(/</g,"\\u003c");
}

const langLinks=(l,names)=>LANGS.map(x=>`<a href="${PATH[x]}" hreflang="${x}" lang="${x}" aria-label="${LONG[x]}"${x===l?' aria-current="true"':""}>${names[x]}</a>`).join("");

for(const l of LANGS){
  const t=T[l],keys=["all",...new Set(P.map(p=>p.cat))];
  const vars={lang:l,dir:l==="he"?"rtl":"ltr",v,title:esc(t.title),desc:esc(t.desc),url:SITE+PATH[l],locale:LOCALE[l],
    alternates:[...LANGS.map(x=>[x,PATH[x]]),["x-default","/"]].map(([x,p])=>`<link rel="alternate" hreflang="${x}" href="${SITE}${p}">`).join("\n"),
    jsonld:jsonld(l),heroSet:srcset("05-tri-kulona"),aboutSet:srcset("01-klubnika-na-modeli"),heroSizes,
    langsShort:langLinks(l,SHORT),langsLong:langLinks(l,LONG),
    wa:esc(chat("")),waGift:esc(chat(t.gMsg)),ig:IG,fb:esc(LINKS.facebook),
    filters:keys.map(k=>`<button type="button" data-c="${k}" aria-pressed="${k==="all"}">${esc(t[k])} (${k==="all"?P.length:P.filter(p=>p.cat===k).length})</button>`).join(""),
    cards:P.map(p=>card(p,l)).join("")+"\n      "};
  const need=(o,k)=>{if(o[k]===undefined)throw Error(`нет текста «${k}» (${l})`);return o[k]};
  const html=template
    .replace(/ data-t="(\w+)"([^>]*)>[^<]*/g,(_,k,rest)=>`${rest}>${esc(need(t,k))}`)
    .replace(/\{\{t\.(\w+)\}\}/g,(_,k)=>esc(need(t,k)))
    .replace(/\{\{(\w+)\}\}/g,(_,k)=>need(vars,k));
  mkdirSync(file("."+PATH[l]),{recursive:true});
  write(file("."+PATH[l]+"index.html"),html);
}

write(file("404.html"),`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Clay Things</title>
<link rel="stylesheet" href="/css/site.css?v=${v}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
</head>
<body>
<main class="nf">
${LANGS.map(l=>`<p lang="${l}"${l==="he"?' dir="rtl"':""}>${esc(T[l].nf)}. <a href="${PATH[l]}" hreflang="${l}">${esc(T[l].cta1)}</a></p>`).join("\n")}
</main>
</body>
</html>
`);
write(file("sitemap.xml"),`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${LANGS.map(l=>`<url><loc>${SITE}${PATH[l]}</loc></url>`).join("\n")}
</urlset>
`);
console.log("Готово:",LANGS.map(l=>PATH[l]).join(" "),"404.html sitemap.xml");
