/* Pure helpers: no DOM, no storage. Tested with node --test tests/. */

var DEFAULT_CATS = ['Ăn uống','Đi lại','Mua sắm','Hóa đơn & nhà ở','Khác'];
var DEFAULT_INCOME_CATS = ['Lương','Thưởng','Kinh doanh','Khác'];
var PALETTE = ['#2a7de1','#e8833a','#2fa77a','#c2487d','#8a6ee0','#d4a72c','#3aa6b9','#7a8590','#b5533c','#5b9a3a'];
var LANG='vi';
function setLang(l){LANG=l}
function loc(){return LANG==='en'?'en-US':'vi-VN'}
function pad(n){return String(n).padStart(2,'0')}
function todayStr(d){d=d||new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
function parseAmount(raw){
  var digits=String(raw).replace(/\D/g,'').slice(0,10);
  if(!digits) return {typed:0,value:0,shorthand:false};
  var typed=parseInt(digits,10), sh=typed>0&&typed<1000;
  return {typed:typed,value:sh?typed*1000:typed,shorthand:sh};
}
function shiftMonth(m,delta){var p=m.split('-').map(Number);var d=new Date(p[0],p[1]-1+delta,1);return d.getFullYear()+'-'+pad(d.getMonth()+1)}
function fmt(n){return Math.round(n).toLocaleString(loc())+'đ'}
function fmtSigned(n){var r=Math.round(n);return r>0?'+'+fmt(r):(r<0?'−'+fmt(-r):fmt(0))}
function itype(e){return e&&e.type==='in'?'in':'out'}
function totalsByCat(list){var map={},total=0;list.forEach(function(e){map[e.cat]=(map[e.cat]||0)+e.amount;total+=e.amount});return {map:map,total:total}}
function summarize(list){
  return {out:totalsByCat(list.filter(function(e){return itype(e)==='out'})),in:totalsByCat(list.filter(function(e){return itype(e)==='in'}))};
}
function catOrder(cats,list){
  var extra=[];list.forEach(function(e){if(cats.indexOf(e.cat)<0&&extra.indexOf(e.cat)<0)extra.push(e.cat)});
  return cats.concat(extra.sort());
}
function cleanItem(v){
  if(!v||typeof v!=='object')return null;
  var amt=Number(v.amount);if(!isFinite(amt)||amt<=0||amt>1e12)return null;
  var date=String(v.date||'');if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return null;
  var cat=String(v.cat||'').trim().slice(0,40);if(!cat)return null;
  return {amount:Math.round(amt),cat:cat,type:v.type==='in'?'in':'out',note:String(v.note||'').slice(0,200),date:date,ts:Number(v.ts)||Date.now()};
}
function cleanCats(a){
  var out=[];
  if(Array.isArray(a))a.forEach(function(c){c=String(c==null?'':c).trim().slice(0,24);if(c&&out.indexOf(c)<0)out.push(c)});
  return out;
}
function cleanFileName(raw){
  var s=String(raw||'').replace(/\.xlsx\s*$/i,'').replace(/[\\\/:*?"<>|\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().replace(/[. ]+$/,'').slice(0,100);
  return (s||'My Wallet')+'.xlsx';
}

function daysIn(m){var p=m.split('-').map(Number);return new Date(p[0],p[1],0).getDate()}

function ymd(v){
  if(typeof v==='number'&&v>20000&&v<80000){var d=new Date(Math.round((v-25569)*86400000));return d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate())}
  var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(v||'').trim());
  return m?m[1]+'-'+m[2]+'-'+m[3]:'';
}
function itemKey(e){return [e.date,itype(e),e.cat,e.amount,e.note||''].join('|')}

function cleanTpl(x){
  if(!x||typeof x!=='object')return null;
  var amt=Math.round(Number(x.amount));if(!isFinite(amt)||amt<=0||amt>1e12)return null;
  var cat=String(x.cat||'').trim().slice(0,40);if(!cat)return null;
  return {type:x.type==='in'?'in':'out',cat:cat,note:String(x.note||'').slice(0,80),amount:amt};
}
function tplKey(x){return [x.type,x.cat,x.note,x.amount].join('|')}
function norm(s){return String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/gi,'d').toLowerCase().trim()}
var ALIAS={cf:['an uong','Cà phê'],cafe:['an uong','Cà phê'],caphe:['an uong','Cà phê'],'ca phe':['an uong','Cà phê'],
  an:['an uong',''],com:['an uong','Cơm'],pho:['an uong','Phở'],bun:['an uong','Bún'],
  xang:['di lai','Xăng'],grab:['di lai','Grab'],taxi:['di lai','Taxi'],gui:['di lai','Gửi xe'],
  luong:['luong','','in'],thuong:['thuong','','in']};
function findCat(list,key){
  var k=norm(key);
  return list.filter(function(c){return norm(c)===k})[0]||list.filter(function(c){return norm(c).indexOf(k)===0})[0]||null;
}
function parseMoney(tok){
  var m=/^(\d+(?:[.,]\d+)*)(k|nghin|ngan|tr|trieu|m)?$/i.exec(tok);
  if(!m)return 0;
  var suf=(m[2]||'').toLowerCase(),num=m[1];
  if(!suf){
    if(/^\d{1,3}([.,]\d{3})+$/.test(num))return parseInt(num.replace(/[.,]/g,''),10);
    var v=parseFloat(num.replace(',','.'));return v>0&&v<1000?Math.round(v*1000):Math.round(v);
  }
  var f=parseFloat(num.replace(',','.'));if(!isFinite(f))return 0;
  return Math.round(f*(suf==='k'||suf==='nghin'||suf==='ngan'?1000:1000000));
}
function dateTok(tok,now){
  now=now||new Date();
  var n=norm(tok);
  if(n==='hqua'||n==='homqua'||n==='hmqua'){var d=new Date(now);d.setDate(d.getDate()-1);return todayStr(d)}
  if(n==='hkia'||n==='homkia'){var d2=new Date(now);d2.setDate(d2.getDate()-2);return todayStr(d2)}
  var m=/^(\d{1,2})\/(\d{1,2})$/.exec(tok);
  if(!m)return null;
  var dd=+m[1],mm=+m[2];if(dd<1||dd>31||mm<1||mm>12)return null;
  var y=now.getFullYear(),c=new Date(y,mm-1,dd);
  if(c>now)y--;
  return y+'-'+pad(mm)+'-'+pad(dd);
}
function catsOfCtx(ctx,ty){return ty==='in'?ctx.incCats:ctx.cats}
/* parse one entry like "cf 35", "+luong 15tr", "hqua xang 50k", "5/11 pho 45"
   ctx: {cats,incCats,sel,alias,tpl,hidden,items,now?}; app.js passes its whole app data object */
function parseOne(text,ctx){
  var s=String(text||'').trim();if(!s)return null;
  var forceIn=false;
  if(s.charAt(0)==='+'){forceIn=true;s=s.slice(1).trim()}
  var toks=s.split(/\s+/),date=null,rest=[];
  toks.forEach(function(k){var d=dateTok(k,ctx.now);if(d&&!date)date=d;else rest.push(k)});
  toks=rest;var amount=0;
  if(toks.length&&parseMoney(toks[toks.length-1])>0){amount=parseMoney(toks.pop())}
  else if(toks.length&&parseMoney(toks[0])>0){amount=parseMoney(toks.shift())}
  var kw=toks.join(' ').trim(),nk=norm(kw);
  var r={type:forceIn?'in':'out',cat:null,note:kw,amount:amount,date:date};
  if(nk){
    var hit=null,i;
    var ua=ctx.alias[nk];
    if(ua){r.type=ua.type;r.cat=ua.cat;r.note=ua.note;if(!amount&&ua.amount)r.amount=ua.amount;hit=ua}
    for(i=0;i<ctx.tpl.length&&!hit;i++){var tp=ctx.tpl[i];if(norm(tp.note)===nk||(nk.length>=2&&norm(tp.note).indexOf(nk)===0))hit=tp}
    if(hit&&!r.cat){r.type=hit.type;r.cat=hit.cat;r.note=hit.note;if(!amount)r.amount=hit.amount}
    if(!hit&&ALIAS[nk]&&!ctx.hidden[nk]){
      var al=ALIAS[nk],ty=al[2]||r.type,c=findCat(catsOfCtx(ctx,ty),al[0]);
      if(c){r.type=ty;r.cat=c;r.note=al[1]}
    }
    if(!r.cat&&nk.length>=2){
      var best=null;
      ctx.items.forEach(function(v){
        if(norm(v.note).indexOf(nk)===0&&(!forceIn||itype(v)==='in')&&(!best||(v.ts||0)>(best.ts||0)))best=v;
      });
      if(best){r.type=itype(best);r.cat=best.cat;r.note=best.note;if(!amount)r.amount=best.amount}
    }
    if(!r.cat){var cc=findCat(catsOfCtx(ctx,r.type),nk);if(cc){r.cat=cc;r.note=''}}
  }
  if(!r.cat)r.cat=ctx.sel[r.type]||catsOfCtx(ctx,r.type)[0];
  return r;
}
/* whole input: entries separated by ";" newline or ", " ; "name = entry" defines a personal shortcut */
function parseQuick(text,ctx){
  var s=String(text||'').trim();if(!s)return null;
  var eq=/^([^=;,]{1,20})=(.+)$/.exec(s);
  if(eq){
    var key=norm(eq[1]),r=parseOne(eq[2],ctx);
    if(key&&r&&!/\s/.test(key))return {def:key,r:r};
  }
  var parts=s.split(/\s*(?:;|\n|,\s+)\s*/).filter(function(x){return x.trim()});
  var list=parts.map(function(p){return parseOne(p,ctx)}).filter(Boolean);
  return list.length?{list:list}:null;
}
export {
  DEFAULT_CATS, DEFAULT_INCOME_CATS, PALETTE, LANG, setLang, loc, pad, todayStr,
  parseAmount, shiftMonth, fmt, fmtSigned, itype, totalsByCat, summarize, catOrder,
  cleanItem, cleanCats, cleanFileName, daysIn, ymd, itemKey, cleanTpl, tplKey,
  norm, ALIAS, findCat, parseMoney, dateTok, parseOne, parseQuick
};
