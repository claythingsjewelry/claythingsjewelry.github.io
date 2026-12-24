/* Собирает страницы сайта из tools/data.mjs и tools/template.html.
   Запуск из корня репозитория: node tools/build.mjs */
import {readFileSync as read,writeFileSync as write,mkdirSync} from "node:fs";
import {createHash} from "node:crypto";
import {LINKS,T,P} from "./data.mjs";

const root=new URL("../",import.meta.url),file=p=>new URL(p,root);
const SITE="https://claythingsjewelry.com",IG="https://www.instagram.com/clay_things_jewelry";
const PATH={en:"/",ru:"/ru/",he:"/he/"},LOCALE={en:"en_US",ru:"ru_RU",he:"he_IL"};
const SHORT={en:"EN",ru:"RU",he:"HE"},LONG={en:"English",ru:"Русский",he:"עברית"};
/* Шрифт нужного алфавита грузим сразу, чтобы буквы не перескакивали. */
const FONT={en:"rubik-latin",ru:"rubik-cyrillic",he:"rubik-hebrew"};
const LANGS=Object.keys(PATH);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const template=read(file("tools/template.html"),"utf8");
const waIcon=template.match(/<svg class="ico"[^]*?<\/svg>/)[0];
/* Версия в адресе css/js: после правки браузеры сразу берут новый файл. */
const v=createHash("sha256").update(["css/site.css","js/lang.js","js/site.js"].map(f=>read(file(f),"latin1")).join("")).digest("hex").slice(0,8);

const chat=msg=>LINKS.whatsapp?LINKS.whatsapp+(msg?"?text="+encodeURIComponent(msg):""):LINKS.instagram;
const webpWidth=n=>{const b=read(file(`img/${n}.webp`));for(const[id,at,mask]of[["VP8 ",26,0x3fff],["VP8X",24,0xffffff]])if(b.toString("latin1",12,16)===id)return id==="VP8 "?[b.readUInt16LE(at)&mask,b.readUInt16LE(at+2)&mask]:[b.readUIntLE(24,3)+1,b.readUIntLE(27,3)+1];throw Error("webp: "+n)};
const srcset=n=>`/img/${n}-480.webp 480w, /img/${n}-800.webp 800w, /img/${n}.webp ${webpWidth(n)[0]}w`;
const aboutSizes="(max-width:760px) 100vw, 560px",cardSizes="(max-width:760px) 46vw, 340px";

const order=(p,l)=>{const t=T[l];return esc(chat(p.stock===0?`${t.waSim} ${p.n[l]}`:`${t.waHi} ${p.n[l]}${p.price?" — "+p.price:""}. ${p.price?t.waQ:t.waP}`))};

/* Кулон на шнурке для первого экрана. */
function hanger(p,l){
  const [w,h]=webpWidth("cut-"+p.hang);
  return `
        <a class="hanger h-${p.hang}" href="${order(p,l)}" target="_blank" rel="noopener noreferrer" draggable="false">
          <svg class="cord" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M24 0C25 45 38 82 50 100C62 82 75 45 76 0"/></svg>
          <span class="pendant"><img src="/img/cut-${p.hang}.webp" alt="" width="${w}" height="${h}" fetchpriority="high" draggable="false"></span>
          <span class="label"><b>${esc(p.n[l])}</b> <span>${esc(p.stock===0?T[l].sold:p.price||T[l].price)}</span></span>
        </a>`;
}

/* Цветок-подложка за кулоном. */
const flower=p=>`<svg class="flower h-${p.hang}" viewBox="0 0 100 100" aria-hidden="true"><path d="M50.00 10.00A10.56 10.56 0 0 1 70.00 15.36A10.56 10.56 0 0 1 84.64 30.00A10.56 10.56 0 0 1 90.00 50.00A10.56 10.56 0 0 1 84.64 70.00A10.56 10.56 0 0 1 70.00 84.64A10.56 10.56 0 0 1 50.00 90.00A10.56 10.56 0 0 1 30.00 84.64A10.56 10.56 0 0 1 15.36 70.00A10.56 10.56 0 0 1 10.00 50.00A10.56 10.56 0 0 1 15.36 30.00A10.56 10.56 0 0 1 30.00 15.36A10.56 10.56 0 0 1 50.00 10.00Z"/></svg>`;

/* Карточка: вся целиком открывает WhatsApp с готовым сообщением. */
function card(p,l){
  const t=T[l],sold=p.stock===0,[w,h]=webpWidth(p.img),pos=p.pos.replace(/%/g,"").replace(" ","-");
  const badge=sold?t.sold:p.stock?t.stock:"";
  return `
        <a class="item${sold?" sold":""}" href="${order(p,l)}" target="_blank" rel="noopener noreferrer">
          <span class="ph">${badge?`<span class="badge">${esc(badge)}</span>`:""}<img class="pos-${pos}" src="/img/${p.img}.webp" srcset="${srcset(p.img)}" sizes="${cardSizes}" alt="" width="${w}" height="${h}" loading="lazy" decoding="async"></span>
          <h3>${esc(p.n[l])}</h3>
          <span class="price${p.price?"":" ask"}">${waIcon}${esc(p.price||t.price)}</span>
        </a>`;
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
  const t=T[l];
  const vars={lang:l,dir:l==="he"?"rtl":"ltr",v,title:esc(t.title),desc:esc(t.desc),url:SITE+PATH[l],locale:LOCALE[l],
    alternates:[...LANGS.map(x=>[x,PATH[x]]),["x-default","/"]].map(([x,p])=>`<link rel="alternate" hreflang="${x}" href="${SITE}${p}">`).join("\n"),
    jsonld:jsonld(l),aboutSet:srcset("01-klubnika-na-modeli"),aboutSizes,
    fonts:`<link rel="preload" as="font" type="font/woff2" href="/fonts/${FONT[l]}.woff2" crossorigin>`,
    langs:langLinks(l,SHORT),
    wa:esc(chat("")),waGift:esc(chat(t.gMsg)),ig:IG,fb:esc(LINKS.facebook),
    hangers:P.filter(p=>p.hang).map(flower).join("")+P.filter(p=>p.hang).map(p=>hanger(p,l)).join("")+"\n      ",
    cards:P.map(p=>card(p,l)).join("")+"\n      "};
  const need=(o,k)=>{if(o[k]===undefined)throw Error(`нет текста «${k}» (${l})`);return o[k]};
  const html=template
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
<span class="logo">Clay Things</span>
${LANGS.map(l=>`<p lang="${l}"${l==="he"?' dir="rtl"':""}>${esc(T[l].nf)} <a class="more" href="${PATH[l]}" hreflang="${l}">${esc(T[l].cta1)}</a></p>`).join("\n")}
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
