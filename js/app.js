/* UI, rendering and events (rev2 behaviour, split out of index.html). */
import {
  DEFAULT_CATS, DEFAULT_INCOME_CATS, PALETTE, LANG, setLang, loc, todayStr, parseAmount,
  shiftMonth, fmt, fmtSigned, itype, summarize, catOrder, cleanItem, cleanCats,
  daysIn, ymd, itemKey, cleanTpl, tplKey, norm, ALIAS, findCat,
  parseMoney, dateTok, parseQuick
} from './core.js';
import {MON_EN,I18N,t,dc} from './i18n.js';

var $=function(s){return document.querySelector(s)};
var esc=function(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};

var VIEW=(window.innerWidth>=900?'web':'phone');
var THEME='auto';
try{var _l=localStorage.getItem('mw.lang');if(_l==='vi'||_l==='en')setLang(_l);var _v=localStorage.getItem('mw.view');if(_v==='web'||_v==='phone')VIEW=_v;var _t=localStorage.getItem('mw.theme');if(_t==='light'||_t==='dark')THEME=_t}catch(e){}
function applyView(){document.documentElement.setAttribute('data-view',VIEW)}
function applyTheme(){if(THEME==='auto')document.documentElement.removeAttribute('data-theme');else document.documentElement.setAttribute('data-theme',THEME)}
function applyStatic(){
  document.documentElement.lang=LANG;
  $('#sumTitle').textContent=t('sumTitle');$('#sumInTitle').textContent=t('sumInTitle');$('#listTitle').textContent=t('listTitle');
  $('#note').placeholder=t('notePh');$('#newcat').placeholder=t('newCatPh');$('#addcat').textContent=t('add');
  var _p=state.month.split('-');$('#export').textContent=t('export')(_p[1],_p[0]);$('#exall').textContent=t('exportAll');$('#rangeTitle').textContent=t('rangeTitle');$('#imp').textContent=t('importBtn');$('#quick').placeholder=t('quickPh');$('#qadd').textContent=t('qAdd');$('#qhTitle').textContent=t('qhTitle');$('#qhNew').textContent=t('qhNew');$('#qhEdit').textContent=qhEditing?t('qhDone'):t('qhEdit');$('#qhHint').textContent=t('qhHint');$('#qhReset').textContent=t('qhReset');$('#qfKey').placeholder=t('qfKey');$('#qfNote').placeholder=t('qfNote');$('#qfAmt').placeholder=t('qfAmt');$('#qfSave').textContent=t('qfSave');$('#qfCancel').textContent=t('qfCancel');$('#qhBtn').title=t('qhTitle');$('#budTitle').textContent=t('budTitle');$('#exToggle').textContent=$('#exPanel').hidden?t('exToggleShut'):t('exToggleOpen');$('#bk').textContent=t('bkBtn');$('#rs').textContent=t('rsBtn');$('#exHelp').innerHTML=t('exHelp').map(function(x){return '<li>'+x+'</li>'}).join('');$('#exnote').hidden=true;dzLabels();$('#trendTitle').textContent=t('trendTitle');$('#fq').placeholder=t('fq');$('#fclear').textContent=t('fClear');$('#fToggle').textContent=state.filter.open?t('fClose'):t('fToggle');$('#budEdit').textContent=state.budEdit?t('budDone'):t('budSet');$('#tplLabel').textContent=t('tplLabel');$('#saveTpl').textContent=t('saveTpl');$('#exrange').textContent=t('rangeGo');  $('#exnote').textContent=t('exNote');$('#cancel').textContent=t('cancel');$('#tiptxt').textContent=t('tip');
  $('#lIn').textContent=t('typeIn');$('#lOut').textContent=t('typeOut');$('#lBal').textContent=t('balance');
  $('#segOut').textContent=t('typeOut');$('#segIn').textContent=t('typeIn');
  $('#prev').setAttribute('aria-label',t('prevM'));$('#next').setAttribute('aria-label',t('nextM'));
  $('#amt').setAttribute('aria-label',t('amount'));$('#date').setAttribute('aria-label',t('date'));
  $('#view').innerHTML=VIEW==='web'?t('viewPhone')+' · <b>Web</b>':'<b>'+t('viewPhone')+'</b> · Web';$('#view').title=t('viewTitle');
  $('#lang').innerHTML=LANG==='vi'?'<b>VI</b> · EN':'VI · <b>EN</b>';$('#lang').title=t('langTitle');
  $('#theme').textContent=THEME==='auto'?'◐':(THEME==='light'?'☀':'☾');
  $('#theme').title=THEME==='auto'?t('themeAuto'):(THEME==='light'?t('themeLight'):t('themeDark'));
}

var state={hidden:{},alias:{},budgets:{},filter:{open:false,q:'',cat:'',from:'',to:''},budEdit:false,tpl:[],cats:DEFAULT_CATS.slice(),incCats:DEFAULT_INCOME_CATS.slice(),items:new Map(),month:todayStr().slice(0,7),
  type:'out',sel:{out:DEFAULT_CATS[0],in:DEFAULT_INCOME_CATS[0]},editId:null,storageOk:true,manage:false,delArmed:false};
var chart=null,toastTimer=null,persistAsked=false;
function catsOf(ty){return ty==='in'?state.incCats:state.cats}
function fixSel(){['out','in'].forEach(function(ty){var c=catsOf(ty);if(c.indexOf(state.sel[ty])<0&&!(state.editId&&ty===state.type))state.sel[ty]=c[0]})}

/* ---------- storage (on this device) ---------- */
var LS_KEY='mywallet.v1';
function applyData(d,merge){
  if(!d||typeof d!=='object')return 0;
  var cats=cleanCats(d.cats),inc=cleanCats(d.incomeCats);
  if(merge){
    cats.forEach(function(c){if(state.cats.indexOf(c)<0)state.cats.push(c)});
    inc.forEach(function(c){if(state.incCats.indexOf(c)<0)state.incCats.push(c)});
  }else{
    if(cats.length)state.cats=cats;
    if(inc.length)state.incCats=inc;
  }
  var n=0,it=d.items&&typeof d.items==='object'?d.items:{};
  Object.keys(it).slice(0,50000).forEach(function(k){
    var c=cleanItem(it[k]);
    if(c&&/^[\w.~:@+-]{1,60}$/.test(k)){state.items.set(k,c);n++}
  });
  if(Array.isArray(d.hidden))d.hidden.slice(0,80).forEach(function(k){k=String(k).slice(0,20);if(ALIAS[k])state.hidden[k]=1});
  if(d.alias&&typeof d.alias==='object'){
    Object.keys(d.alias).slice(0,40).forEach(function(k){var x=cleanTpl(Object.assign({},d.alias[k],{amount:d.alias[k]&&d.alias[k].amount>0?d.alias[k].amount:1}));var kk=norm(k).slice(0,20);if(x&&kk&&!/\s/.test(kk)){var am=Math.round(Number(d.alias[k].amount))||0;state.alias[kk]={type:x.type,cat:x.cat,note:x.note,amount:am>0?am:0}}});
  }
  if(d.budgets&&typeof d.budgets==='object'){
    Object.keys(d.budgets).slice(0,60).forEach(function(k){var v=Math.round(Number(d.budgets[k]));var kk=String(k).slice(0,40);if(kk&&isFinite(v)&&v>0&&v<=1e12&&(!merge||!state.budgets[kk]))state.budgets[kk]=v});
  }
  if(Array.isArray(d.tpl)){
    d.tpl.slice(0,12).forEach(function(x){var c=cleanTpl(x);if(c&&!state.tpl.some(function(y){return tplKey(y)===tplKey(c)})&&state.tpl.length<12)state.tpl.push(c)});
  }
  fixSel();
  return n;
}
function load(){
  try{var raw=localStorage.getItem(LS_KEY);if(raw)applyData(JSON.parse(raw),false)}catch(e){}
}
function snapshot(){
  var obj={v:1,cats:state.cats,incomeCats:state.incCats,tpl:state.tpl,alias:state.alias,hidden:Object.keys(state.hidden),budgets:state.budgets,items:{}};
  state.items.forEach(function(v,k){obj.items[k]=v});
  return obj;
}
function save(){
  try{
    localStorage.setItem(LS_KEY,JSON.stringify(snapshot()));state.storageOk=true;
    if(!persistAsked&&navigator.storage&&navigator.storage.persist){persistAsked=true;navigator.storage.persist().catch(function(){})}
  }catch(e){state.storageOk=false}
}
function newId(){return Math.random().toString(36).slice(2,9)+Date.now().toString(36)}

/* ---------- derived ---------- */
function monthItems(){
  var out=[];state.items.forEach(function(v,k){if(String(v.date).slice(0,7)===state.month)out.push(Object.assign({id:k},v))});
  out.sort(function(a,b){return a.date<b.date?1:a.date>b.date?-1:(b.ts||0)-(a.ts||0)});
  return out;
}
function allSorted(){
  var all=[];state.items.forEach(function(v){all.push(v)});
  all.sort(function(a,b){return a.date<b.date?-1:a.date>b.date?1:(a.ts||0)-(b.ts||0)});
  return all;
}
function colorOf(name,order){var i=order.indexOf(name);return PALETTE[(i<0?PALETTE.length-1:i)%PALETTE.length]}
function ofType(list,ty){return list.filter(function(e){return itype(e)===ty})}

/* ---------- render ---------- */
function render(){
  var list=monthItems();
  var sm=summarize(list);
  var bal=sm.in.total-sm.out.total;
  var p=state.month.split('-');
  applyStatic();
  $('#mtitle').textContent=t('month')(p[1],p[0]);
  $('#next').disabled=state.month>=todayStr().slice(0,7);
  $('#sIn').textContent=fmt(sm.in.total);
  $('#sOut').textContent=fmt(sm.out.total);
  var sb=$('#sBal');sb.textContent=fmtSigned(bal);sb.className=bal>0?'pos':(bal<0?'neg':'');
  $('#count').textContent=list.length?t('nItems')(list.length):t('noItems');
  var s=$('#sync');
  s.textContent=state.storageOk?t('syncLocal'):t('syncFail');
  s.className='sync'+(state.storageOk?'':' warn');

  var ty=state.type;
  $('#segOut').classList.toggle('on',ty==='out');$('#segIn').classList.toggle('on',ty==='in');
  var save=$('#save');
  save.classList.toggle('in',ty==='in');save.classList.toggle('out',ty==='out');
  save.textContent=state.editId?t('saveEdit'):(ty==='in'?t('saveIn'):t('save'));
  $('#formTitle').textContent=state.editId?t('formEdit'):t('formAdd');
  $('#cancel').hidden=!state.editId;
  var del=$('#del');del.hidden=!state.editId;
  del.textContent=state.delArmed?t('delConfirm'):t('del');
  del.classList.toggle('arm',state.delArmed);

  var typeList=ofType(list,ty);
  var order=catOrder(catsOf(ty),typeList);
  var names=catsOf(ty).slice();
  var cur=state.sel[ty];
  if(cur&&names.indexOf(cur)<0)names.push(cur);
  $('#chips').innerHTML=names.map(function(n){
    return '<button class="chip'+(n===cur?' on':'')+'" data-cat="'+esc(n)+'"><i style="background:'+colorOf(n,order)+'"></i>'+esc(dc(n))+'</button>';
  }).join('');
  $('#managePanel').hidden=!state.manage;
  $('#manage').textContent=state.manage?t('doneCats'):t('editCats');
  if(state.manage){
    var cl=catsOf(ty);
    $('#manageChips').innerHTML=cl.map(function(n){
      return '<span class="chip"><i style="background:'+colorOf(n,order)+'"></i>'+esc(dc(n))+
        (cl.length>1?'<button data-rmcat="'+esc(n)+'" aria-label="'+esc(t('rmCat'))+'">×</button>':'')+'</span>';
    }).join('');
  }

  renderSummary(list,sm);
  renderBudgets(sm);
  renderQh();
  renderTrend();
  refreshList();
  renderReminder();
  renderTpl();
}

function tableHtml(ty,sm,order){
  var tot=sm[ty];
  var rows=order.filter(function(n){return tot.map[n]}).sort(function(a,b){return tot.map[b]-tot.map[a]});
  return {rows:rows,html:'<table>'+rows.map(function(n){
    return '<tr><td><i style="background:'+colorOf(n,order)+'"></i>'+esc(dc(n))+'</td><td class="n">'+esc(fmt(tot.map[n]))+'</td><td class="p">'+Math.round(tot.map[n]/tot.total*100)+'%</td></tr>';
  }).join('')+'<tr class="sum"><td>'+t('total')+'</td><td class="n">'+esc(fmt(tot.total))+'</td><td class="p"></td></tr></table>'};
}

function renderSummary(list,sm){
  var body=$('#sumBody'),inWrap=$('#sumInWrap'),inBody=$('#sumInBody');
  if(chart){chart.destroy();chart=null}
  var outList=ofType(list,'out'),inList=ofType(list,'in');
  if(!outList.length){
    body.innerHTML='<div class="empty">'+t('emptyMonth')+'</div>';
  }else{
    var order=catOrder(state.cats,outList);
    var tb=tableHtml('out',sm,order);
    var canChart=typeof Chart!=='undefined';
    body.innerHTML=(canChart?'<div class="chartbox"><canvas id="pie"></canvas><div class="center"><small>'+t('total')+'</small><b>'+esc(fmt(sm.out.total))+'</b></div></div>':'')+tb.html;
    if(canChart){
      var cardColor=getComputedStyle(document.documentElement).getPropertyValue('--card').trim()||'#fff';
      chart=new Chart($('#pie'),{
        type:'doughnut',
        data:{labels:tb.rows.map(dc),datasets:[{data:tb.rows.map(function(n){return sm.out.map[n]}),backgroundColor:tb.rows.map(function(n){return colorOf(n,order)}),borderColor:cardColor,borderWidth:2}]},
        options:{responsive:true,maintainAspectRatio:false,cutout:'64%',animation:false,
          plugins:{legend:{display:false},tooltip:{callbacks:{label:function(c){return ' '+c.label+': '+fmt(c.parsed)}}}}}
      });
    }
  }
  if(inList.length){
    inWrap.hidden=false;
    inBody.innerHTML=tableHtml('in',sm,catOrder(state.incCats,inList)).html;
  }else{inWrap.hidden=true;inBody.innerHTML=''}
}

var openDays=new Set(),dayInit=false;
function renderList(list){
  var el=$('#list');
  if(!list.length){el.innerHTML='<div class="empty">'+t(filterActive()?'fEmpty':'emptyList')+'</div>';return}
  var orderOut=catOrder(state.cats,ofType(list,'out')),orderIn=catOrder(state.incCats,ofType(list,'in'));
  var days=[],byDay={};
  list.forEach(function(e){if(!byDay[e.date]){byDay[e.date]=[];days.push(e.date)}byDay[e.date].push(e)});
  if(!dayInit){openDays.add(days[0]);dayInit=true}
  if(state.editId){var ed=state.items.get(state.editId);if(ed)openDays.add(ed.date)}
  var html='';
  days.forEach(function(date){
    var items=byDay[date],net=0;
    items.forEach(function(e){net+=itype(e)==='in'?e.amount:-e.amount});
    var d=date.split('-'),wd=t('wd')[new Date(+d[0],+d[1]-1,+d[2]).getDay()],open=openDays.has(date);
    html+='<button class="day'+(open?'':' shut')+'" data-day="'+esc(date)+'" aria-expanded="'+open+'"><span class="ar">▼</span><span>'+t('day')(wd,d[2],d[1])+' <span class="dc">· '+items.length+'</span></span><span class="dn">'+esc(fmtSigned(net))+'</span></button>';
    if(!open)return;
    items.forEach(function(e){
      var isIn=itype(e)==='in';
      html+='<button class="item'+(e.id===state.editId?' sel':'')+'" data-id="'+esc(e.id)+'"><i style="background:'+colorOf(e.cat,isIn?orderIn:orderOut)+'"></i>'+
        '<span class="t"><b>'+esc(dc(e.cat))+'</b>'+(e.note?'<span>'+esc(e.note)+'</span>':'')+'</span><span class="a'+(isIn?' pos':'')+'">'+(isIn?'+':'\u2212')+esc(fmt(e.amount))+'</span></button>';
    });
  });
  el.innerHTML=html;
}

/* ---------- actions ---------- */
var toastAct=null;
function toast(msg,act,ms){
  var el=$('#toast');toastAct=act||null;el.textContent=act?msg+' · '+t('undo'):msg;el.classList.add('on');el.classList.toggle('act',!!act);
  clearTimeout(toastTimer);toastTimer=setTimeout(function(){el.classList.remove('on','act');toastAct=null},act?(ms||5000):2200);
}
$('#toast').onclick=function(){if(toastAct){var f=toastAct;toastAct=null;this.classList.remove('on','act');f()}};
function updateHint(){
  var a=parseAmount($('#amt').value);
  $('#hint').textContent=a.shorthand?'= '+fmt(a.value)+t('hintShort'):(a.value?'= '+fmt(a.value):'');
}
function resetForm(){
  state.editId=null;state.delArmed=false;fixSel();
  $('#amt').value='';$('#note').value='';$('#date').value=todayStr();updateHint();
}
function onSave(){
  var a=parseAmount($('#amt').value);
  if(a.value<=0){toast(t('enterAmount'));$('#amt').focus();return}
  var ty=state.type,cat=state.sel[ty];
  if(!cat){toast(t('pickCat'));return}
  var date=$('#date').value||todayStr();
  var note=$('#note').value.trim();
  var editing=state.editId,old=editing?state.items.get(editing):null;
  var before=ty==='out'?spentIn(cat,date.slice(0,7))-(old&&itype(old)==='out'&&old.cat===cat&&String(old.date).slice(0,7)===date.slice(0,7)?old.amount:0):0;
  state.items.set(editing||newId(),{amount:a.value,cat:cat,type:ty,note:note,date:date,ts:(old&&old.ts)||Date.now()});
  save();
  state.month=date.slice(0,7);openDays.add(date);
  var warn=ty==='out'?budgetWarn(cat,date.slice(0,7),before,before+a.value):'';
  toast((editing?t('saved'):t('added')+fmt(a.value))+(warn?' · '+warn:''));
  resetForm();render();
}
function onDelete(){
  if(!state.editId)return;
  if(!state.delArmed){state.delArmed=true;render();return}
  var did=state.editId,dit=state.items.get(did);
  state.items.delete(did);save();
  toast(t('deleted'),function(){state.items.set(did,dit);save();toast(t('undone'));render()});
  resetForm();render();
}

/* ---------- export ---------- */
function inRange(from,to){return allSorted().filter(function(e){return (!from||e.date>=from)&&(!to||e.date<=to)})}
function buildXlsx(from,to,period){
  var all=inRange(from,to);
  var S1=t('xs1'),S2=t('xs2'),TO=t('typeOut'),TI=t('typeIn');
  var data=[t('xh')].concat(all.map(function(e){return [e.date,String(e.date).slice(0,7),itype(e)==='in'?TI:TO,e.cat,e.amount,e.note||'']}));
  var ws1=XLSX.utils.aoa_to_sheet(data);
  ws1['!cols']=[{wch:12},{wch:9},{wch:9},{wch:20},{wch:15},{wch:36}];
  for(var r=2;r<=data.length;r++){var c=ws1['E'+r];if(c)c.z='#,##0'}
  var sm=summarize(all);
  var sum=[[t('xperiod'),period],['','']];
  function section(label,typeLabel,names,tot){
    sum.push([label,t('xamt')]);
    var start=sum.length+1;
    names.forEach(function(n,i){
      sum.push([n,{t:'n',v:tot.map[n]||0,f:"SUMIFS('"+S1+"'!E:E,'"+S1+"'!D:D,A"+(start+i)+",'"+S1+"'!C:C,\""+typeLabel+"\")",z:'#,##0'}]);
    });
    var totRow=sum.length+1;
    sum.push([t('total'),{t:'n',v:tot.total,f:names.length?'SUM(B'+start+':B'+(totRow-1)+')':'0',z:'#,##0'}]);
    return totRow;
  }
  var inTot=section(TI,TI,catOrder(state.incCats,ofType(all,'in')),sm.in);
  sum.push(['','']);
  var outTot=section(TO,TO,catOrder(state.cats,ofType(all,'out')),sm.out);
  sum.push(['','']);
  sum.push([t('balance'),{t:'n',v:sm.in.total-sm.out.total,f:'B'+inTot+'-B'+outTot,z:'#,##0'}]);
  var ws2=XLSX.utils.aoa_to_sheet(sum);
  ws2['!cols']=[{wch:22},{wch:16}];
  var wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,ws1,S1);
  XLSX.utils.book_append_sheet(wb,ws2,S2);
  return XLSX.write(wb,{type:'array',bookType:'xlsx'});
}
/* Share sheet first (iPhone: "Save to Files" -> OneDrive); plain download as fallback. Must run inside a tap handler. */
async function deliver(name,mime,data){
  var blob=new Blob([data],{type:mime});
  try{
    var file=new File([blob],name,{type:mime});
    if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file]});return 'shared'}
  }catch(e){if(e&&e.name==='AbortError')return 'cancel'}
  var url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(function(){URL.revokeObjectURL(url)},5000);
  return 'download';
}
async function runExport(name,mime,build){
  try{
    var data=build();
    var r=await deliver(name,mime,data);
    if(r!=='cancel'){toast(t('exDone'));return true}
  }catch(e){toast(t('exFail'))}
  return false;
}
var XLSX_MIME='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
function exportedSet(){try{return JSON.parse(localStorage.getItem('mw.exported')||'{}')||{}}catch(e){return {}}}
function markExported(months){var m=exportedSet();months.forEach(function(k){m[k]=1});try{localStorage.setItem('mw.exported',JSON.stringify(m))}catch(e){}}
async function exportMonth(mon){
  if(typeof XLSX==='undefined'){toast(t('exFail'));return}
  var r=await runExport('my-wallet-'+mon+'.xlsx',XLSX_MIME,function(){return buildXlsx(mon+'-01',mon+'-31',mon)});
  if(r){markExported([mon]);renderReminder()}
}
async function exportAll(){
  if(typeof XLSX==='undefined'){toast(t('exFail'));return}
  var months=[];state.items.forEach(function(v){var k=String(v.date).slice(0,7);if(months.indexOf(k)<0)months.push(k)});
  var r=await runExport('my-wallet-all.xlsx',XLSX_MIME,function(){return buildXlsx(null,null,t('allPeriod'))});
  if(r){markExported(months);renderReminder()}
}
async function exportRange(){
  if(typeof XLSX==='undefined'){toast(t('exFail'));return}
  var from=$('#rfrom').value,to=$('#rto').value;
  if(!from||!to){toast(t('rangePick'));return}
  if(from>to){toast(t('rangeBad'));return}
  if(!inRange(from,to).length){toast(t('rangeEmpty'));return}
  await runExport('my-wallet-'+from+'_'+to+'.xlsx',XLSX_MIME,function(){return buildXlsx(from,to,from+' → '+to)});
}
function daysSinceBackup(){
  var lb=null,fu=null;try{lb=localStorage.getItem('mw.lastBackup');fu=localStorage.getItem('mw.firstUse')}catch(e){}
  var ref=lb||fu;if(!ref)return 0;
  var a=new Date(ref+'T00:00:00'),b=new Date(todayStr()+'T00:00:00');
  return Math.max(0,Math.round((b-a)/86400000))+(lb?0:0);
}
async function exportBackup(){
  var d=new Date();
  var r=await runExport('my-wallet-backup-'+todayStr(d)+'.json','application/json',function(){
    var o=snapshot();o.app='my-wallet';o.exportedAt=d.toISOString();return JSON.stringify(o);
  });
  if(r){try{localStorage.setItem('mw.lastBackup',todayStr())}catch(e){}renderReminder()}
}
/* reminder: past months with data not yet exported, or this month from the 28th */
var reminderHidden=false;
function dueMonth(){
  var today=todayStr(),cur=today.slice(0,7),ex=exportedSet(),has={};
  state.items.forEach(function(v){has[String(v.date).slice(0,7)]=1});
  var due=Object.keys(has).filter(function(m){return !ex[m]&&(m<cur||(m===cur&&+today.slice(8)>=28))}).sort();
  return due.length?due[due.length-1]:null;
}
function renderReminder(){
  var el=$('#remind'),m=reminderHidden?null:dueMonth();
  if(m){
    var p=m.split('-');
    $('#remtxt').textContent=t('remind')(p[1],p[0]);
    $('#remgo').textContent=t('remindGo');$('#remgo').setAttribute('data-m',m);$('#remgo').setAttribute('data-act','month');
    el.hidden=false;return;
  }
  var n=daysSinceBackup();
  if(!reminderHidden&&state.items.size>0&&n>=7){
    $('#remtxt').textContent=t('bkRemind')(n);
    $('#remgo').textContent=t('bkGo');$('#remgo').setAttribute('data-act','backup');
    el.hidden=false;return;
  }
  el.hidden=true;
}


/* ---------- import (files exported by this app: Date, Month, Type, Category, Amount, Note) ---------- */
function importRows(rows){
  var have={},added=0,dup=0;
  state.items.forEach(function(v){have[itemKey(v)]=(have[itemKey(v)]||0)+1});
  rows.forEach(function(r){
    var ty=/^(thu|income|in)$/i.test(String(r[2]||'').trim())?'in':'out';
    var amt=typeof r[4]==='number'?r[4]:parseFloat(String(r[4]||'').replace(/[^\d.]/g,''));
    var c=cleanItem({amount:amt,date:ymd(r[0]),cat:r[3],type:ty,note:r[5],ts:Date.now()+added});
    if(!c)return;
    var k=itemKey(c);
    if(have[k]){have[k]--;dup++;return}
    var list=ty==='in'?state.incCats:state.cats;
    if(list.indexOf(c.cat)<0)list.push(c.cat);
    state.items.set(newId(),c);added++;
  });
  return {added:added,dup:dup};
}
$('#imp').onclick=function(){$('#impfile').click()};
$('#impfile').addEventListener('change',function(){
  var f=this.files&&this.files[0];this.value='';
  if(!f)return;
  if(typeof XLSX==='undefined'){toast(t('impFail'));return}
  if(f.size>20*1024*1024){toast(t('impFail'));return}
  var rd=new FileReader();
  rd.onload=function(){
    try{
      var wb=XLSX.read(new Uint8Array(rd.result),{type:'array'});
      var name=wb.SheetNames.filter(function(n){return n===I18N.vi.xs1||n===I18N.en.xs1})[0]||wb.SheetNames[0];
      var rows=XLSX.utils.sheet_to_json(wb.Sheets[name],{header:1,raw:true,defval:''}).slice(1);
      var res=importRows(rows);
      if(!res.added&&!res.dup){toast(t('impNone'));return}
      save();
      var ds=state.items.size?allSorted():[];
      if(res.added&&ds.length){state.month=ds[ds.length-1].date.slice(0,7);if(state.month>todayStr().slice(0,7))state.month=todayStr().slice(0,7)}
      dayInit=false;openDays.clear();
      toast(t('impDone')(res.added,res.dup));render();
    }catch(e){toast(t('impFail'))}
  };
  rd.onerror=function(){toast(t('impFail'))};
  rd.readAsArrayBuffer(f);
});


/* ---------- quick entry: templates, shorthand, note suggestions ---------- */
function lineOf(r){
  return (r.type==='in'?t('typeIn'):t('typeOut'))+' · '+dc(r.cat)+(r.note?' · '+r.note:'')+' · '+(r.amount?fmt(r.amount):t('qNoAmt'))+(r.date&&r.date!==todayStr()?' · '+r.date.slice(8)+'/'+r.date.slice(5,7):'');
}
function quickPreview(){
  var el=$('#qprev'),p=parseQuick($('#quick').value,state);
  if(!p){el.textContent='';return}
  if(p.def){el.textContent=t('aliasDef')(p.def)+lineOf(p.r);return}
  var lines=p.list.map(function(r){return (p.list.length>1?'• ':'')+lineOf(r)});
  if(p.list.length>1){var tot=0,miss=0;p.list.forEach(function(r){if(r.amount){tot+=(r.type==='in'?0:r.amount)}else miss++});lines.push(t('qCount')(p.list.length,fmt(tot)))}
  el.textContent=lines.join('\n');
}
function addMany(rs,silent){
  var ids=[],total=0,warn='',month=null;
  rs.forEach(function(r){
    var date=r.date||todayStr(),m=date.slice(0,7);
    var bw=r.type==='out'?spentIn(r.cat,m):0;
    var id=newId();ids.push(id);
    state.items.set(id,{amount:r.amount,cat:r.cat,type:r.type,note:r.note||'',date:date,ts:Date.now()+ids.length});
    if(r.type==='out'){total+=r.amount;if(!warn)warn=budgetWarn(r.cat,m,bw,bw+r.amount)}
    month=m;openDays.add(date);
  });
  save();state.month=month;
  var msg=rs.length>1?t('addedN')(rs.length,fmt(total)):t('added')+fmt(rs[0].amount);
  toast(msg+(warn?' · '+warn:''),function(){ids.forEach(function(id){state.items.delete(id)});save();toast(t('undone'));render()});
  render();
}
function addNow(r,date){r.date=date||r.date;addMany([r])}
function quickAdd(){
  var p=parseQuick($('#quick').value,state);
  if(!p)return;
  if(p.def){
    var cnt=Object.keys(state.alias).length;
    if(!state.alias[p.def]&&cnt>=40){toast(t('aliasFull'));return}
    state.alias[p.def]={type:p.r.type,cat:p.r.cat,note:p.r.note,amount:p.r.amount||0};
    save();toast(t('aliasSaved')(p.def));$('#quick').value='';$('#qprev').textContent='';renderTpl();return;
  }
  var bad=p.list.filter(function(r){return !r.amount});
  if(bad.length){toast(t('qNoAmt'));return}
  addMany(p.list);$('#quick').value='';$('#qprev').textContent='';
}
function saveTemplate(){
  var a=parseAmount($('#amt').value);
  if(a.value<=0){toast(t('enterAmount'));$('#amt').focus();return}
  var c=cleanTpl({type:state.type,cat:state.sel[state.type],note:$('#note').value.trim(),amount:a.value});
  if(!c){toast(t('pickCat'));return}
  if(state.tpl.some(function(y){return tplKey(y)===tplKey(c)})){toast(t('tplDup'));return}
  if(state.tpl.length>=12){toast(t('tplFull'));return}
  state.tpl.push(c);save();toast(t('tplSaved'));render();
}
var tplEditing=false;
function renderTpl(){
  var bar=$('#tplbar');
  var has=state.tpl.length||Object.keys(state.alias).length;
  bar.hidden=!has;
  if(!has){tplEditing=false;return}
  $('#tplEdit').textContent=tplEditing?t('tplDone'):t('tplEdit');
  $('#tplchips').innerHTML=state.tpl.map(function(x,i){
    var label=(x.note||dc(x.cat))+' '+(x.amount%1000===0&&x.amount<1e6?(x.amount/1000)+'k':fmt(x.amount).replace('đ',''));
    return '<button class="chip tpl'+(x.type==='in'?' in':'')+'" data-tpl="'+i+'">'+esc(label)+(tplEditing?'<span class="x">×</span>':'')+'</button>';
  }).join('');
  var ak=Object.keys(state.alias);
  $('#tplchips').innerHTML+=(tplEditing&&ak.length?'<div style="width:100%;font-size:12px;color:var(--mute);margin-top:4px">'+esc(t('aliasLabel'))+'</div>'+ak.map(function(k){var a=state.alias[k];return '<button class="chip tpl" data-al="'+esc(k)+'">'+esc(k)+' → '+esc(a.note||dc(a.cat))+'<span class="x">×</span></button>'}).join(''):'');
  var dl=$('#notes'),seen={},opts=[];
  allSorted().reverse().forEach(function(e){var n=e.note;if(n&&!seen[n]&&opts.length<60){seen[n]=1;opts.push(n)}});
  dl.innerHTML=opts.map(function(n){return '<option value="'+esc(n)+'">'}).join('');
}

/* ---------- shortcut list beside quick entry (tap to insert, customizable) ---------- */
var qhEditing=false,qhEditKey=null;
function shortK(a){return a>0?(a%1000===0&&a<1e6?(a/1000)+'k':String(a)):''}
function shortcuts(){
  var out=[],seen={};
  Object.keys(state.alias).forEach(function(k){var a=state.alias[k];seen[a.cat+'|'+a.note]=1;out.push({key:k,type:a.type,cat:a.cat,note:a.note,amount:a.amount||0,user:true})});
  Object.keys(ALIAS).forEach(function(k){
    if(state.alias[k]||state.hidden[k])return;
    var al=ALIAS[k],ty=al[2]||'out',c=findCat(catsOf(ty),al[0]);if(!c)return;
    var sig=c+'|'+al[1];if(seen[sig])return;seen[sig]=1;
    out.push({key:k,type:ty,cat:c,note:al[1],amount:0,user:false});
  });
  return out;
}
function renderQh(){
  var box=$('#qhelp');
  box.hidden=!qhOpen;
  if(!qhOpen)return;
  $('#qhEdit').textContent=qhEditing?t('qhDone'):t('qhEdit');
  $('#qhNew').hidden=!qhEditing;
  $('#qhReset').hidden=!(qhEditing&&Object.keys(state.hidden).length);
  $('#qhChips').innerHTML=shortcuts().map(function(x){
    return '<button class="chip sc'+(x.type==='in'?' in':'')+'" data-k="'+esc(x.key)+'">'+esc(x.key)+'<small>'+esc((x.note||dc(x.cat))+(x.amount?' '+shortK(x.amount):''))+'</small></button>';
  }).join('');
}
var qhOpen=false;
function fillCatSel(ty,cat){
  $('#qfCat').innerHTML=catsOf(ty).map(function(c){return '<option value="'+esc(c)+'"'+(c===cat?' selected':'')+'>'+esc(dc(c))+'</option>'}).join('');
}
function openQf(x){
  qhEditKey=x?x.key:null;
  $('#qhForm').hidden=false;
  $('#qfType').innerHTML='<option value="out">'+esc(t('typeOut'))+'</option><option value="in">'+esc(t('typeIn'))+'</option>';
  var ty=x?x.type:'out';$('#qfType').value=ty;fillCatSel(ty,x&&x.cat);
  $('#qfKey').value=x?x.key:'';$('#qfNote').value=x?x.note:'';$('#qfAmt').value=x&&x.amount?x.amount.toLocaleString(loc()):'';
  var del=$('#qfDel');del.hidden=!x;del.textContent=x&&!x.user?t('qfHide'):t('qfDel');
  $('#qfKey').focus();
}
function insertQuick(txt){
  var inp=$('#quick'),v=inp.value.replace(/\s+$/,'');
  if(v&&!/[,;]$/.test(v))v+=', ';else if(v)v+=' ';
  inp.value=v+txt;inp.focus();quickPreview();
}
$('#qhBtn').onclick=function(){qhOpen=!qhOpen;if(!qhOpen){qhEditing=false;$('#qhForm').hidden=true}renderQh()};
$('#qhEdit').onclick=function(){qhEditing=!qhEditing;if(!qhEditing)$('#qhForm').hidden=true;renderQh()};
$('#qhNew').onclick=function(){openQf(null)};
$('#qhChips').onclick=function(e){
  var b=e.target.closest('[data-k]');if(!b)return;
  var x=shortcuts().filter(function(y){return y.key===b.getAttribute('data-k')})[0];if(!x)return;
  if(qhEditing){openQf(x);return}
  insertQuick(x.key+(x.amount?' '+shortK(x.amount):' '));
};
$('#qfType').onchange=function(){fillCatSel(this.value,null)};
$('#qfAmt').addEventListener('input',function(){var d=this.value.replace(/\D/g,'').slice(0,10);this.value=d?parseInt(d,10).toLocaleString(loc()):''});
$('#qfSave').onclick=function(){
  var key=norm($('#qfKey').value);
  if(!key||/\s/.test(key)||/[=,;+]/.test(key)||parseMoney(key)>0||dateTok(key)){toast(t('qfBad'));return}
  var ty=$('#qfType').value,cat=$('#qfCat').value;if(!cat){toast(t('pickCat'));return}
  var am=parseAmount($('#qfAmt').value).value;
  if(!state.alias[key]&&Object.keys(state.alias).length>=40){toast(t('aliasFull'));return}
  state.alias[key]={type:ty,cat:cat,note:$('#qfNote').value.trim().slice(0,40),amount:am};
  delete state.hidden[key];
  save();$('#qhForm').hidden=true;toast(t('qfSaved')(key));renderQh();renderTpl();quickPreview();
};
$('#qfDel').onclick=function(){
  var key=qhEditKey;if(!key)return;
  if(state.alias[key])delete state.alias[key];
  else if(ALIAS[key]){var al=ALIAS[key];Object.keys(ALIAS).forEach(function(k){if(ALIAS[k][0]===al[0]&&ALIAS[k][1]===al[1])state.hidden[k]=1})}
  save();$('#qhForm').hidden=true;toast(t('qfGone'));renderQh();renderTpl();quickPreview();
};
$('#qfCancel').onclick=function(){$('#qhForm').hidden=true};
$('#qhReset').onclick=function(){state.hidden={};save();renderQh();quickPreview()};

$('#quick').addEventListener('input',quickPreview);
$('#qadd').onclick=quickAdd;
$('#quick').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();quickAdd()}});
$('#saveTpl').onclick=saveTemplate;
$('#tplEdit').onclick=function(){tplEditing=!tplEditing;renderTpl()};
$('#tplchips').onclick=function(e){
  var ab=e.target.closest('[data-al]');
  if(ab&&tplEditing){delete state.alias[ab.getAttribute('data-al')];save();render();return}
  var b=e.target.closest('[data-tpl]');if(!b)return;
  var i=+b.getAttribute('data-tpl'),x=state.tpl[i];if(!x)return;
  if(tplEditing){state.tpl.splice(i,1);save();render();return}
  addNow({type:x.type,cat:x.cat,note:x.note,amount:x.amount});
};
$('#note').addEventListener('change',function(){
  if(state.editId)return;
  var n=this.value.trim();if(!n)return;
  var best=null;
  state.items.forEach(function(v){if(v.note===n&&(!best||(v.ts||0)>(best.ts||0)))best=v});
  if(!best)return;
  state.type=itype(best);state.sel[state.type]=best.cat;
  if(!parseAmount($('#amt').value).value){$('#amt').value=best.amount.toLocaleString(loc());updateHint()}
  render();
});


/* ---------- budgets ---------- */
function spentIn(cat,month){
  var n=0;state.items.forEach(function(v){if(itype(v)==='out'&&v.cat===cat&&String(v.date).slice(0,7)===month)n+=v.amount});return n;
}
function budgetWarn(cat,month,before,after){
  var b=state.budgets[cat];if(!b)return '';
  if(before<b&&after>=b)return t('bud100')(dc(cat));
  if(before<b*0.8&&after>=b*0.8)return t('bud80')(dc(cat));
  return '';
}
function renderBudgets(sm){
  var body=$('#budBody'),cats=Object.keys(state.budgets).filter(function(c){return state.cats.indexOf(c)>=0});
  var cur=todayStr(),isCur=state.month===cur.slice(0,7);
  var html='';
  cats.forEach(function(c){
    var b=state.budgets[c],sp=sm.out.map[c]||0,pct=Math.round(sp/b*100);
    var cls=sp>=b?'over':(sp>=b*0.8?'warn':'');
    var note='';
    if(sp>=b)note=t('budOver')(sp-b);
    else if(isCur){var left=daysIn(state.month)-(+cur.slice(8))+1;note=t('budLeft')((b-sp)/Math.max(left,1))}
    html+='<div class="bud"><div class="bh"><b>'+esc(dc(c))+'</b><span>'+esc(fmt(sp))+' / '+esc(fmt(b))+'</span></div>'+
      '<div class="bar '+cls+'"><i style="width:'+Math.min(pct,100)+'%"></i></div>'+
      '<div class="bs '+cls+'">'+pct+'% '+t('budUsed')+(note?' · '+esc(note):'')+'</div></div>';
  });
  if(cats.length){
    var tb=0,ts=0;cats.forEach(function(c){tb+=state.budgets[c];ts+=sm.out.map[c]||0});
    var tp=Math.round(ts/tb*100),tc=ts>=tb?'over':(ts>=tb*0.8?'warn':''),tn='';
    if(ts>=tb)tn=t('budOver')(ts-tb);
    else if(isCur){var tl=daysIn(state.month)-(+cur.slice(8))+1;tn=t('budLeft')((tb-ts)/Math.max(tl,1))}
    html+='<div class="bud tot"><div class="bh"><b>'+esc(t('budTotal'))+'</b><b>'+esc(fmt(ts))+' / '+esc(fmt(tb))+'</b></div>'+
      '<div class="bar '+tc+'"><i style="width:'+Math.min(tp,100)+'%"></i></div>'+
      '<div class="bs '+tc+'">'+tp+'% '+t('budUsed')+(tn?' · '+esc(tn):'')+'</div></div>';
  }
  body.innerHTML=html||'<div class="empty" style="padding:8px 0">'+esc(t('budNone'))+'</div>';
  $('#budPanel').hidden=!state.budEdit;
  if(state.budEdit){var sig=state.cats.join('|')+'#'+LANG;if($('#budPanel').getAttribute('data-sig')!==sig)buildBudPanel(sig)}
}
function buildBudPanel(sig){
  var p=$('#budPanel');p.setAttribute('data-sig',sig);
  p.innerHTML='<div class="budgrid">'+state.cats.map(function(c,i){
    var v=state.budgets[c];
    return '<div class="budcell"><label for="bud'+i+'">'+esc(dc(c))+'</label><input id="bud'+i+'" data-bc="'+esc(c)+'" inputmode="numeric" autocomplete="off" placeholder="'+esc(t('budPh'))+'" value="'+(v?v.toLocaleString(loc()):'')+'"></div>';
  }).join('')+'</div>';
}
$('#budEdit').onclick=function(){
  state.budEdit=!state.budEdit;
  $('#budPanel').removeAttribute('data-sig');
  render();
};
$('#budPanel').addEventListener('input',function(e){
  var inp=e.target.closest('[data-bc]');if(!inp)return;
  var d=inp.value.replace(/\D/g,'').slice(0,10);
  inp.value=d?parseInt(d,10).toLocaleString(loc()):'';
  var c=inp.getAttribute('data-bc'),v=d?parseAmount(d).value:0;
  if(v>0)state.budgets[c]=v;else delete state.budgets[c];
  save();
  var sm=summarize(monthItems());renderBudgets(sm);
});

/* ---------- trends ---------- */
var chart2=null;
function monthTotals(m){
  var o=0,i=0;state.items.forEach(function(v){if(String(v.date).slice(0,7)===m){if(itype(v)==='in')i+=v.amount;else o+=v.amount}});return {out:o,in:i};
}
function renderTrend(){
  if(chart2){chart2.destroy();chart2=null}
  var months=[];for(var k=5;k>=0;k--)months.push(shiftMonth(state.month,-k));
  var tot=months.map(monthTotals);
  var canChart=typeof Chart!=='undefined';
  $('#barbox').hidden=!canChart;
  if(canChart){
    var cs=getComputedStyle(document.documentElement);
    var accent=cs.getPropertyValue('--expense').trim()||'#d63a2f',pos=cs.getPropertyValue('--pos').trim()||'#1f8a5b',mute=cs.getPropertyValue('--mute').trim()||'#888';
    chart2=new Chart($('#bar6'),{type:'bar',
      data:{labels:months.map(function(m){var p=m.split('-');return LANG==='en'?MON_EN[+p[1]-1]:'T'+(+p[1])}),
        datasets:[{label:t('typeOut'),data:tot.map(function(x){return x.out}),backgroundColor:accent,borderRadius:4},
                  {label:t('typeIn'),data:tot.map(function(x){return x.in}),backgroundColor:pos,borderRadius:4}]},
      options:{responsive:true,maintainAspectRatio:false,animation:false,
        plugins:{legend:{position:'bottom',labels:{boxWidth:10,color:mute}},tooltip:{callbacks:{label:function(c){return ' '+c.dataset.label+': '+fmt(c.parsed.y)}}}},
        scales:{x:{ticks:{color:mute},grid:{display:false}},y:{ticks:{color:mute,callback:function(v){return v>=1e6?(v/1e6)+'tr':(v>=1e3?(v/1e3)+'k':v)}},grid:{color:'rgba(128,128,128,.15)'}}}}});
  }
  var cur=tot[5],prev=tot[4],today=todayStr(),isCur=state.month===today.slice(0,7);
  var dayCount=isCur?+today.slice(8):daysIn(state.month);
  var rows=[];
  var vs;
  if(prev.out>0){var diff=cur.out-prev.out,pc=Math.round(diff/prev.out*100);vs=diff===0?t('tSame'):((diff>0?'+':'−')+Math.abs(pc)+'% ('+fmtSigned(diff)+')')}
  else vs=t('tNoPrev');
  rows.push([t('tVsPrev'),vs]);
  rows.push([t('tAvg'),fmt(cur.out/Math.max(dayCount,1))]);
  if(isCur&&cur.out>0)rows.push([t('tForecast'),fmt(cur.out/Math.max(dayCount,1)*daysIn(state.month))]);
  var html=rows.map(function(r){return '<div class="ins"><span>'+esc(r[0])+'</span><b>'+esc(r[1])+'</b></div>'}).join('');
  var top=monthItems().filter(function(e){return itype(e)==='out'}).sort(function(a,b){return b.amount-a.amount}).slice(0,5);
  html+='<div class="ins" style="display:block"><span>'+esc(t('tTop'))+'</span>'+(top.length?top.map(function(e){
    var d=e.date.split('-');
    return '<div class="topitem"><span>'+esc(dc(e.cat))+(e.note?' · '+esc(e.note):'')+' <small>'+d[2]+'/'+d[1]+'</small></span><b>'+esc(fmt(e.amount))+'</b></div>';
  }).join(''):'<div class="topitem"><small>'+esc(t('tNone'))+'</small></div>')+'</div>';
  $('#trendBody').innerHTML=html;
}

/* ---------- search & filter ---------- */
function filterActive(){var f=state.filter;return !!(f.q||f.cat||f.from||f.to)}
function filteredList(){
  var f=state.filter,src;
  if(f.from||f.to){
    src=[];state.items.forEach(function(v,k){if((!f.from||v.date>=f.from)&&(!f.to||v.date<=f.to))src.push(Object.assign({id:k},v))});
    src.sort(function(a,b){return a.date<b.date?1:a.date>b.date?-1:(b.ts||0)-(a.ts||0)});
  }else src=monthItems();
  var q=norm(f.q);
  return src.filter(function(e){
    if(f.cat&&e.cat!==f.cat)return false;
    if(q&&norm(e.note).indexOf(q)<0&&norm(dc(e.cat)).indexOf(q)<0&&norm(e.cat).indexOf(q)<0)return false;
    return true;
  });
}
function refreshList(){
  var f=state.filter;
  $('#fbar').hidden=!f.open;
  var sel=$('#fcat'),cats=[];
  state.cats.concat(state.incCats).forEach(function(c){if(cats.indexOf(c)<0)cats.push(c)});
  sel.innerHTML='<option value="">'+esc(t('fAll'))+'</option>'+cats.map(function(c){return '<option value="'+esc(c)+'"'+(c===f.cat?' selected':'')+'>'+esc(dc(c))+'</option>'}).join('');
  var shown=filteredList();
  $('#listTitle').textContent=filterActive()?t('listFiltered'):t('listTitle');
  if(filterActive()){
    var net=0;shown.forEach(function(e){net+=itype(e)==='in'?e.amount:-e.amount});
    $('#fsum').textContent=t('fCount')(shown.length,fmtSigned(net));
  }else $('#fsum').textContent='';
  renderList(shown);
}
$('#fToggle').onclick=function(){state.filter.open=!state.filter.open;$('#fToggle').textContent=state.filter.open?t('fClose'):t('fToggle');refreshList()};
$('#fq').addEventListener('input',function(){state.filter.q=this.value.trim();refreshList()});
$('#fcat').addEventListener('change',function(){state.filter.cat=this.value;refreshList()});
$('#ffrom').addEventListener('change',function(){state.filter.from=this.value;refreshList()});
$('#fto').addEventListener('change',function(){state.filter.to=this.value;refreshList()});
$('#fclear').onclick=function(){state.filter.q='';state.filter.cat='';state.filter.from='';state.filter.to='';$('#fq').value='';$('#ffrom').value='';$('#fto').value='';refreshList()};


/* ---------- danger zone: clear / reset (typed confirmation + undo) ---------- */
function dzMode(){var r=document.querySelector('input[name=dzmode]:checked');return r?r.value:'tx'}
function dzLabels(){
  var open=!$('#dzBody').hidden;
  $('#dzToggle').textContent=(open?'▾ ':'▸ ')+t('dzTitle');
  $('#dzWarn').textContent=t('dzWarn');$('#dzExport').textContent=t('dzExport');
  $('#dzTx').textContent=t('dzTx');$('#dzAll').textContent=t('dzAll');
  $('#dzType').textContent=t('dzType')(t('dzWord'));$('#dzInput').placeholder=t('dzWord');
  $('#dzGo').textContent=dzMode()==='all'?t('dzGoAll'):t('dzGoTx');
}
function dzCheck(){$('#dzGo').disabled=$('#dzInput').value.trim().toUpperCase()!==t('dzWord')}
function dzClose(){$('#dzBody').hidden=true;$('#dzToggle').setAttribute('aria-expanded','false');$('#dzInput').value='';dzCheck();dzLabels()}
function restoreAll(d){
  state.items=new Map();state.tpl=[];state.alias={};state.hidden={};state.budgets={};
  state.cats=DEFAULT_CATS.slice();state.incCats=DEFAULT_INCOME_CATS.slice();
  applyData(d,false);fixSel();
}
$('#dzToggle').onclick=function(){var b=$('#dzBody');b.hidden=!b.hidden;this.setAttribute('aria-expanded',String(!b.hidden));if(b.hidden){$('#dzInput').value='';dzCheck()}dzLabels();if(!b.hidden)b.scrollIntoView({behavior:'smooth',block:'nearest'})};
$('#dzInput').addEventListener('input',dzCheck);
document.querySelectorAll('input[name=dzmode]').forEach(function(r){r.addEventListener('change',dzLabels)});
$('#dzExport').onclick=exportAll;
$('#dzGo').onclick=function(){
  if(this.disabled)return;
  var mode=dzMode(),backup=JSON.parse(JSON.stringify(snapshot()));
  if(mode==='all'){
    state.items=new Map();state.tpl=[];state.alias={};state.hidden={};state.budgets={};
    state.cats=DEFAULT_CATS.slice();state.incCats=DEFAULT_INCOME_CATS.slice();
    state.sel={out:DEFAULT_CATS[0],in:DEFAULT_INCOME_CATS[0]};
    try{localStorage.removeItem('mw.exported')}catch(e){}
  }else state.items.clear();
  state.month=todayStr().slice(0,7);state.editId=null;state.filter={open:false,q:'',cat:'',from:'',to:''};
  $('#fq').value='';$('#ffrom').value='';$('#fto').value='';
  dayInit=false;openDays.clear();
  save();resetForm();dzClose();render();
  toast(t('dzDone'),function(){restoreAll(backup);save();toast(t('dzUndone'));render()},12000);
};

/* ---------- events ---------- */
$('#prev').onclick=function(){dayInit=false;openDays.clear();state.month=shiftMonth(state.month,-1);render()};
$('#next').onclick=function(){if(state.month<todayStr().slice(0,7)){dayInit=false;openDays.clear();state.month=shiftMonth(state.month,1);render()}};
$('#mtitle').onclick=function(){dayInit=false;openDays.clear();state.month=todayStr().slice(0,7);render()};
$('#seg').onclick=function(e){
  var b=e.target.closest('[data-type]');if(!b)return;
  var ty=b.getAttribute('data-type');if(ty===state.type)return;
  state.type=ty;
  if(catsOf(ty).indexOf(state.sel[ty])<0)state.sel[ty]=catsOf(ty)[0];
  render();
};
$('#amt').addEventListener('input',function(){
  var d=this.value.replace(/\D/g,'').slice(0,10);
  this.value=d?parseInt(d,10).toLocaleString(loc()):'';
  updateHint();
});
$('#amt').addEventListener('keydown',function(e){if(e.key==='Enter')onSave()});
$('#note').addEventListener('keydown',function(e){if(e.key==='Enter')onSave()});
$('#chips').onclick=function(e){var b=e.target.closest('[data-cat]');if(!b)return;state.sel[state.type]=b.getAttribute('data-cat');render()};
$('#save').onclick=onSave;
$('#cancel').onclick=function(){resetForm();render()};
$('#del').onclick=onDelete;
$('#export').onclick=function(){exportMonth(state.month)};
$('#exall').onclick=exportAll;
$('#exrange').onclick=exportRange;
$('#remgo').onclick=function(){if(this.getAttribute('data-act')==='backup')exportBackup();else exportMonth(this.getAttribute('data-m'))};
$('#bk').onclick=exportBackup;
$('#exHelpBtn').onclick=function(){var h=$('#exHelp');h.hidden=!h.hidden};
$('#rs').onclick=function(){$('#rsfile').click()};
$('#rsfile').addEventListener('change',function(){
  var f=this.files&&this.files[0];this.value='';
  if(!f)return;
  if(f.size>20*1024*1024){toast(t('rsBad'));return}
  var rd=new FileReader();
  rd.onload=function(){
    try{
      var d=JSON.parse(String(rd.result));
      if(!d||typeof d!=='object'||!d.items||typeof d.items!=='object'){toast(t('rsBad'));return}
      var n=applyData(d,true);save();dayInit=false;openDays.clear();toast(t('rsDone')(n));render();
    }catch(e){toast(t('rsBad'))}
  };
  rd.onerror=function(){toast(t('rsBad'))};
  rd.readAsText(f);
});
$('#exToggle').onclick=function(){var p=$('#exPanel');p.hidden=!p.hidden;this.setAttribute('aria-expanded',String(!p.hidden));this.textContent=p.hidden?t('exToggleShut'):t('exToggleOpen')};
$('#remx').onclick=function(){reminderHidden=true;renderReminder()};
$('#manage').onclick=function(){state.manage=!state.manage;render()};
$('#manageChips').onclick=function(e){
  var b=e.target.closest('[data-rmcat]');if(!b)return;
  var ty=state.type,cl=catsOf(ty);if(cl.length<2)return;
  var n=b.getAttribute('data-rmcat'),next=cl.filter(function(c){return c!==n});
  if(ty==='in')state.incCats=next;else state.cats=next;
  if(state.sel[ty]===n)state.sel[ty]=next[0];
  save();render();
};
function addCat(){
  var inp=$('#newcat'),n=inp.value.trim();
  if(!n)return;
  var ty=state.type,cl=catsOf(ty);
  if(cl.some(function(c){return c.toLowerCase()===n.toLowerCase()})){toast(t('catExists'));return}
  var next=cl.concat([n]);
  if(ty==='in')state.incCats=next;else state.cats=next;
  state.sel[ty]=n;inp.value='';save();render();
}
$('#addcat').onclick=addCat;
$('#newcat').addEventListener('keydown',function(e){if(e.key==='Enter')addCat()});
$('#list').onclick=function(e){
  var dd=e.target.closest('[data-day]');
  if(dd){var k=dd.getAttribute('data-day');if(openDays.has(k))openDays.delete(k);else openDays.add(k);render();return}
  var b=e.target.closest('[data-id]');if(!b)return;
  var id=b.getAttribute('data-id'),it=state.items.get(id);if(!it)return;
  state.editId=id;state.delArmed=false;state.type=itype(it);state.sel[state.type]=it.cat;
  $('#amt').value=it.amount.toLocaleString(loc());$('#date').value=it.date;$('#note').value=it.note||'';
  updateHint();render();
  $('#form').scrollIntoView({behavior:'smooth',block:'start'});
};
$('#view').onclick=function(){
  VIEW=VIEW==='web'?'phone':'web';try{localStorage.setItem('mw.view',VIEW)}catch(e){}
  applyView();render();
  if(VIEW==='web'&&window.innerWidth<720)toast(t('viewNarrow'));
};
$('#lang').onclick=function(){
  setLang(LANG==='vi'?'en':'vi');try{localStorage.setItem('mw.lang',LANG)}catch(e){}
  var a=parseAmount($('#amt').value);$('#amt').value=a.typed?a.typed.toLocaleString(loc()):'';
  updateHint();render();
};
$('#theme').onclick=function(){
  THEME=THEME==='auto'?'light':(THEME==='light'?'dark':'auto');
  try{if(THEME==='auto')localStorage.removeItem('mw.theme');else localStorage.setItem('mw.theme',THEME)}catch(e){}
  applyTheme();render();
};

/* ---------- install tip (iPhone, not yet installed) ---------- */
function isIOS(){return /iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)}
function isStandalone(){return window.navigator.standalone===true||(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)}
function initTip(){
  var seen=false;try{seen=localStorage.getItem('mw.tip')==='1'}catch(e){}
  $('#tip').hidden=!(isIOS()&&!isStandalone()&&!seen);
}
$('#tipx').onclick=function(){$('#tip').hidden=true;try{localStorage.setItem('mw.tip','1')}catch(e){}};

/* ---------- start ---------- */
applyTheme();applyView();
try{if(!localStorage.getItem('mw.firstUse'))localStorage.setItem('mw.firstUse',todayStr())}catch(e){}
load();
fixSel();
$('#date').value=todayStr();$('#date').max=todayStr();
$('#rfrom').value=todayStr().slice(0,8)+'01';$('#rto').value=todayStr();
initTip();
render();
if('serviceWorker' in navigator&&location.protocol.indexOf('http')===0){
  navigator.serviceWorker.register('sw.js').catch(function(){});
}
