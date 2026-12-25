/* Собирает страницы сайта из tools/data.mjs и tools/template.html.
   Запуск из корня репозитория: node tools/build.mjs */
import {readFileSync as read,writeFileSync as write,mkdirSync,existsSync} from "node:fs";
import {createHash} from "node:crypto";
import {LINKS,T,P,PLACES} from "./data.mjs";

const root=new URL("../",import.meta.url),file=p=>new URL(p,root);
const SITE="https://claythingsjewelry.com",IG="https://www.instagram.com/clay_things_jewelry";
const PATH={en:"/",ru:"/ru/",he:"/he/"},LOCALE={en:"en_US",ru:"ru_RU",he:"he_IL"};
const SHORT={en:"EN",ru:"RU",he:"HE"},LONG={en:"English",ru:"Русский",he:"עברית"};
/* Шрифт нужного алфавита грузим сразу, чтобы буквы не перескакивали. */
const FONT={en:"rubik-latin",ru:"rubik-cyrillic",he:"rubik-hebrew"};
const LANGS=Object.keys(PATH);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
/* Русские предлоги и союзы из одной-двух букв не остаются в конце строки. */
const glue=(s,l)=>l==="ru"?s.replace(/(?<=^|[\s«(])([а-яё]{1,2}) /gi,"$1\u00a0"):s;
const template=read(file("tools/template.html"),"utf8");
/* Значки, которые встречаются на странице несколько раз. */
const ICON=`<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3z"/><path d="M8.8 8.1c.3-.5.6-.5.9-.5h.5l1 2.4-.6.9c.5 1 1.5 1.9 2.6 2.5l.9-.8 2.3 1v.6c0 .4-.3.8-.7 1-1.5.8-3.9-.3-5.6-2.1S8.1 9.6 8.8 8.1z" fill="currentColor" stroke="none"/></svg>`;
const GO=`<svg class="go" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>`;
/* Версия в адресе css/js: после правки браузеры сразу берут новый файл. */
const v=createHash("sha256").update(["css/site.css","js/lang.js","js/site.js"].map(f=>read(file(f),"latin1")).join("")).digest("hex").slice(0,8);

const chat=msg=>LINKS.whatsapp?LINKS.whatsapp+(msg?"?text="+encodeURIComponent(msg):""):LINKS.instagram;
/* "40% 50%" превращается в класс pos-40-50: встроенные стили запрещены политикой безопасности. */
const posClass=(pos="50% 50%")=>"pos-"+pos.replaceAll("%","").replace(" ","-");
const webpSize=n=>{const b=read(file(`img/${n}.webp`));for(const[id,at,mask]of[["VP8 ",26,0x3fff],["VP8X",24,0xffffff]])if(b.toString("latin1",12,16)===id)return id==="VP8 "?[b.readUInt16LE(at)&mask,b.readUInt16LE(at+2)&mask]:[b.readUIntLE(24,3)+1,b.readUIntLE(27,3)+1];throw Error("webp: "+n)};
/* Проверка перед сборкой: опечатка в data.mjs останавливает её с понятным сообщением. */
{
  const bad=[],css=read(file("css/site.css"),"utf8"),keys=Object.keys(T.ru);
  for(const l of LANGS)for(const k of new Set([...keys,...Object.keys(T[l])]))if(!T[l][k])bad.push(`нет текста «${k}» (${l})`);
  for(const p of P){
    for(const l of LANGS)for(const k of ["n","s",...(p.hang?["h"]:[])])if(!p[k]?.[l])bad.push(`${p.img}: нет поля ${k}.${l}`);
    if(p.price&&!/^₪[\d,]+$/.test(p.price))bad.push(`${p.img}: цена «${p.price}», а нужно как "₪99"`);
    if(![0,1,undefined].includes(p.stock))bad.push(`${p.img}: stock может быть 1, 0 или не указан`);
    for(const f of [...[p.img,...(p.more||[]).map(m=>m.img)].flatMap(n=>[n,n+"-480",n+"-800"]),...(p.hang?["cut-"+p.hang,"ten-"+p.hang]:[])])if(!existsSync(file(`img/${f}.webp`)))bad.push(`нет файла img/${f}.webp`);
    if(p.video)for(const x of ["mp4","webp"])if(!existsSync(file(`video/${p.video}.${x}`)))bad.push(`нет файла video/${p.video}.${x}`);
    for(const {fon} of p.more||[])if(fon&&!(css.includes(`.fon-${fon}{`)&&existsSync(file(`img/fon-${fon}.webp`))))bad.push(`нет img/fon-${fon}.webp или класса .fon-${fon} в css/site.css`);
    for(const {img,pos} of [p,...(p.more||[])])if(!css.includes(`.${posClass(pos)}{`))bad.push(`${img}: в css/site.css нет класса .${posClass(pos)}`);
  }
  if(bad.length){console.error("Сборка остановлена:\n- "+bad.join("\n- "));process.exit(1)}
}
const srcset=n=>`/img/${n}-480.webp 480w, /img/${n}-800.webp 800w, /img/${n}.webp ${webpSize(n)[0]}w`;
const aboutSizes="(max-width:760px) 300px, 560px",cardSizes="(max-width:760px) 41vw, 332px";

const order=(p,l)=>{const t=T[l];return esc(chat(p.stock===0?`${t.waSim} ${p.n[l]}`:`${t.waHi} ${p.n[l]}${p.price?" — "+p.price:""}. ${p.price?t.waQ:t.waP}`))};

/* Знак шекеля в жирном начертании слипается: рисуем его отдельно, тоньше цифр. */
const money=s=>esc(s).replace("₪",'<i class="cur">₪</i>');

/* Шнурок (тёмный кант и сам шнурок) и крепление как у настоящих кулонов: колечко обнимает шнурок и держится за петельку. */
const CORD="M24 0C25 45 36 86 47 98Q50 101 53 98C64 86 75 45 76 0";
const link=(c,d)=>`<svg class="link ${c}" viewBox="0 0 24 40" aria-hidden="true">${d.map(x=>`<path d="${x}"/>`.repeat(3)).join("")}</svg>`;
const LINK=link("back",["M12 4C16.5 4 18 9 18 14S16.5 24 12 24","M12 40V31A4.5 4.5 0 0 1 12 22"])+link("front",["M12 4C7.5 4 6 9 6 14S7.5 24 12 24","M12 22A4.5 4.5 0 0 1 12 31"]);

/* Кулон на шнурке для первого экрана. */
function hanger(p,l){
  const [w,h]=webpSize("cut-"+p.hang);
  return `
        <a class="hanger h-${p.hang}" data-item="${P.indexOf(p)}" href="${order(p,l)}" target="_blank" rel="noopener noreferrer" draggable="false">
          <svg class="cord" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${CORD}"/><path d="${CORD}"/></svg>
          <span class="pendant">${LINK}<img src="/img/cut-${p.hang}.webp" alt="" width="${w}" height="${h}" fetchpriority="high" draggable="false"></span>
          <span class="label"><b>${esc(p.h[l])}</b> <span>${p.stock===0?esc(T[l].sold):money(p.price||T[l].price)}</span></span>
        </a>`;
}

/* Цветок-подложка за кулоном. */
const FLOWER="M50 10A10.56 10.56 0 0 1 70 15.36A10.56 10.56 0 0 1 84.64 30A10.56 10.56 0 0 1 90 50A10.56 10.56 0 0 1 84.64 70A10.56 10.56 0 0 1 70 84.64A10.56 10.56 0 0 1 50 90A10.56 10.56 0 0 1 30 84.64A10.56 10.56 0 0 1 15.36 70A10.56 10.56 0 0 1 10 50A10.56 10.56 0 0 1 15.36 30A10.56 10.56 0 0 1 30 15.36A10.56 10.56 0 0 1 50 10Z";
const flower=p=>`<svg class="flower h-${p.hang}" viewBox="0 0 100 100" aria-hidden="true"><path d="${FLOWER}"/></svg>`;

const photo=(n,pos,alt,fon)=>{const[w,h]=webpSize(n);return`<img class="${fon?`whole fon-${fon}`:n.startsWith("cover-")&&!pos?"cover":posClass(pos)}" src="/img/${n}.webp" srcset="${srcset(n)}" sizes="${cardSizes}" alt="${esc(alt)}" width="${w}" height="${h}" loading="lazy" decoding="async">`};

/* Видео грузится, только когда его открыли в окне изделия. */
const video=(n,label,whole)=>`<video${whole?` class="whole"`:""} src="/video/${n}.mp4" poster="/video/${n}.webp" aria-label="${esc(label)}" preload="none" muted loop playsinline></video>`;

/* Карточка: открывает окно с крупным фото (js/site.js). Без скриптов ведёт сразу в WhatsApp. */
function card(p,l){
  const t=T[l],sold=p.stock===0;
  const badge=sold?t.sold:p.stock?t.stock:"";
  return `
        <a class="item${sold?" sold":""}" data-cta="${esc(sold?t.sim:p.price?t.buy:t.ask)}" data-about="${esc(glue(p.s[l],l).replaceAll(" ·","\u00a0·"))}"${p.size?` data-size="${esc(t.size+": "+p.size)}"`:""} href="${order(p,l)}" target="_blank" rel="noopener noreferrer">
          <span class="ph">${badge?`<span class="badge">${esc(badge)}</span>`:""}${photo(p.img,p.pos,"")}</span>
${(p.more||[]).map(m=>`          <template>${photo(m.img,m.pos,p.n[l],m.fon)}</template>\n`).join("")}${p.video?`          <template>${video(p.video,`${p.n[l]}, ${t.vid}`,p.whole)}</template>\n`:""}          <h3>${esc(p.n[l])}</h3>
          <span class="price${p.price?"":" ask"}">${money(p.price||t.price)}</span>
        </a>`;
}

/* Свободное место в коллекции: цветок и пустой шнурок ждут новый кулон.
   Экранный диктор читает «Скоро» один раз, а не на каждой такой карточке. */
const soon=(t,again)=>`
        <div class="item soon"${again?' aria-hidden="true"':""}>
          <span class="ph"><svg viewBox="0 0 100 133" aria-hidden="true"><path class="petals" transform="translate(9 39) scale(.82)" d="${FLOWER}"/><path class="string" d="M39 0C39 32 44 64 50 74C56 64 61 32 61 0"/><circle class="ring" cx="50" cy="77.6" r="3.6"/></svg></span>
          <h3>${esc(t.soon)}</h3>
        </div>`;

function jsonld(l){
  const products=P.filter(p=>p.price).map(p=>({"@type":"Product",name:p.n[l],description:p.s[l],image:[p.img,...(p.more||[]).map(m=>m.img)].map(n=>`${SITE}/img/${n}.webp`),brand:{"@id":SITE+"/#org"},
    offers:{"@type":"Offer",price:p.price.replace(/[^\d.]/g,""),priceCurrency:"ILS",...(p.stock===undefined?{}:{availability:"https://schema.org/"+(p.stock===0?"SoldOut":"InStock")}),url:SITE+PATH[l],seller:{"@id":SITE+"/#org"}}}));
  return JSON.stringify({"@context":"https://schema.org","@graph":[
    {"@type":"Organization","@id":SITE+"/#org",name:"Clay Things",url:SITE+"/",logo:SITE+"/apple-touch-icon.png",sameAs:[IG,LINKS.facebook]},
    {"@type":"WebSite",name:"Clay Things",url:SITE+"/",inLanguage:LANGS},...products]}).replace(/</g,"\\u003c");
}

const langLinks=(l,names)=>LANGS.map(x=>`<a href="${PATH[x]}" hreflang="${x}" lang="${x}" aria-label="${names[x]===LONG[x]?LONG[x]:names[x]+" "+LONG[x]}"${x===l?' aria-current="true"':""}>${names[x]}</a>`).join("");

for(const l of LANGS){
  const t=T[l];
  const vars={lang:l,dir:l==="he"?"rtl":"ltr",v,title:esc(t.title),desc:esc(t.desc),url:SITE+PATH[l],locale:LOCALE[l],
    alternates:[...LANGS.map(x=>[x,PATH[x]]),["x-default","/"]].map(([x,p])=>`<link rel="alternate" hreflang="${x}" href="${SITE}${p}">`).join("\n"),
    jsonld:jsonld(l),aboutSet:srcset("15-klubnika-v-cvetke"),aboutSizes,
    fonts:`<link rel="preload" as="font" type="font/woff2" href="/fonts/${FONT[l]}.woff2" crossorigin>`,
    langs:langLinks(l,SHORT),icon:ICON,go:GO,
    wa:esc(chat("")),ig:IG,fb:esc(LINKS.facebook),
    hangers:P.filter(p=>p.hang).map(flower).join("")+P.filter(p=>p.hang).map(p=>hanger(p,l)).join("")+"\n      ",
    cards:P.map(p=>card(p,l)).join("")+Array.from({length:Math.max(0,PLACES-P.length)},(_,i)=>soon(t,i)).join("")+"\n      "};
  const need=(o,k)=>{if(o[k]===undefined)throw Error(`нет текста «${k}» (${l})`);return o[k]};
  const html=template
    .replace(/\{\{t\.(\w+)\}\}/g,(_,k)=>esc(glue(need(t,k),l)))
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
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta name="theme-color" content="#ff9ccb">
</head>
<body>
<main class="nf">
<a class="logo" href="/">Clay Things</a>
<div>${flower({hang:"yabloko"})}<img src="/img/cut-yabloko.webp" alt="" width="560" height="512"></div>
<h1>404</h1>
${LANGS.map(l=>`<p lang="${l}" dir="${l==="he"?"rtl":"ltr"}">${esc(T[l].nf)}</p>`).join("\n")}
<nav aria-label="Language">${LANGS.map(l=>`<a class="more" href="${PATH[l]}" hreflang="${l}" lang="${l}">${LONG[l]}</a>`).join("")}</nav>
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
