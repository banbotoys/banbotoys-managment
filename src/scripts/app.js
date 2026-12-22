// Stock Banbo UA · lógica de la página (navegador).
// Dibuja las tablas y los formularios y calcula el stock: entradas − salidas de los movimientos no anulados.
// Los datos llegan de ./datos.js, que habla con /api. Aquí no hay claves ni acceso directo a Supabase.
import { crearDatos } from './datos.js';
import { SALE, pid } from './reglas.js';

{
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ymd=t=>{const d=new Date(t);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const fd=t=>{const d=new Date(t);return pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear()};
const fdt=t=>{const d=new Date(t);return fd(t)+' '+pad(d.getHours())+':'+pad(d.getMinutes())};
const fwhen=m=>m.dateOnly?fd(m.ts):fdt(m.ts);
const dstamp=t=>{const d=new Date(t);return String(d.getFullYear()).slice(2)+pad(d.getMonth()+1)+pad(d.getDate())};
const num=v=>{const n=parseInt(v,10);return isNaN(n)?0:n};

const UK={b_exit:'Вийти',sub:'Надходження, видачі та автоматичний номер кожного руху',t_stock:'Залишки',t_in:'Прихід',t_out:'Видачі',t_hist:'Історія',t_prod:'Товари',
k_units:'одиниць на складі',k_refs:'позицій',k_low:'нижче мінімуму або в мінусі',k_out:'видач сьогодні',f_all:'Усе',f_low:'Лише нижче мінімуму',f_has:'Лише в наявності',
c_prod:'Товар',c_line:'Категорія',c_min:'Мін.',c_boxes:'Коробки',c_last:'Останній рух',c_ref:'Номер',c_date:'Дата',c_type:'Тип',c_qty:'К-сть',c_party:'Клієнт / джерело',c_from:'Постачальник / джерело',c_to:'Клієнт / адресат',c_reason:'Причина',c_ship:'Доставка',l_car:'Перевізник (необовʼязково)',l_track:'ТТН / трек-номер (необовʼязково)',ph_car:'Назва перевізника',c_user:'Користувач',c_upb:'Од./кор.',c_es:'Іспанською',c_uk:'Українською',
e_stock:'Товарів ще немає. Створіть каталог у «Товари» і внесіть залишки через надходження (причина: Початкова інвентаризація).',e_hist:'Немає рухів за цими фільтрами.',
h_in:'Надходження',p_in:'Товар, що надходить на склад. Кожне надходження автоматично отримує номер (SBTUA + 4 цифри). Один рядок на товар: усі надходять під одним номером.',b_new_in:'+ Нове надходження',l_prods:'Товари цього номера',l_prod:'Товар',l_boxes:'Коробки',l_units:'Одиниці',l_reason:'Причина',l_ref:'Номер',b_add:'+ Додати ще один товар',l_from:'Постачальник / джерело',l_doc:'№ документа (необовʼязково)',l_note:'Примітка',l_date:'Дата (необовʼязково)',n_date:'Порожньо: зберігаються поточні дата й час.',b_in:'Зареєструвати надходження',
h_out:'Видачі',p_out:'Кожне замовлення автоматично отримує номер (BTUA + 4 цифри). Один рядок на товар: усі видаються під одним номером. Якщо залишку не вистачає, видача все одно реєструється, а залишок стає відʼємним.',b_new_out:'+ Нова видача',n_nostock:'Немає зареєстрованого залишку жодного товару. Видачу можна зареєструвати все одно: залишок буде відʼємним, доки не зареєструєте надходження.',n_goin:'Перейти до надходжень',l_reason2:'Причина *',l_to:'Клієнт / адресат *',l_phone:'Телефон клієнта (необовʼязково)',l_dest:'Пункт доставки (необовʼязково)',ph_dest:'Нова Пошта, місто, відділення',l_doc2:'Зовнішній № документа (необовʼязково)',b_out:'Зареєструвати видачу',
h_hist:'Історія рухів',p_hist:'Усі надходження та видачі разом, від найновіших до найстаріших.',b_csv:'Експорт CSV',h_prod:'Товари',p_prod:'SKU унікальний. Якщо зберегти існуючий SKU, його дані оновляться (залишок не змінюється). Потрібен принаймні один опис.',l_name_es:'Опис іспанською',l_name_uk:'Опис українською',l_upb:'Одиниць у коробці',l_min:'Мінімальний залишок (попередження)',b_save:'Зберегти товар',
imp_t:'Імпорт кількох товарів (вставити з Excel)',imp_p:'Один рядок на товар, стовпці: SKU · Опис іспанською · Опис українською · Категорія · Од./кор. · Мінімум. Розділені табуляцією або «;».',imp_b:'Імпортувати',
ph_search:'Пошук SKU, товару або категорії',ph_hist:'Пошук номера, SKU, клієнта…',ph_ext:'Маркетплейс / рахунок'};
const RS={es:{in:['Compra / importación','Devolución de cliente','Inventario inicial','Ajuste de inventario'],out:['Venta B2C (marketplace)','Venta B2B','Consignación','Muestra / regalo','Rotura / merma','Devolución a proveedor','Ajuste de inventario']},
uk:{in:['Закупівля / імпорт','Повернення від клієнта','Початкова інвентаризація','Коригування залишків'],out:['Продаж B2C (маркетплейс)','Продаж B2B','Консигнація','Зразок / подарунок','Брак / списання','Повернення постачальнику','Коригування залишків']}};
const MSG={es:{needParty:'Indica el cliente o destino.',needDesc:'Indica el SKU y al menos una descripción.',pick:'Elige el producto en la lista que se abre al escribir.',nomatch:'Ningún producto coincide.',phProd:'Busca por jugador, equipo o SKU',noqty:'indica las unidades (más de 0).',noLines:'Añade al menos un producto con sus unidades.',willBe:' · sin stock suficiente: quedará en ',av:'Disponible: ',inStock:'En stock ahora: ',nProd:' productos · ',u:' uds',perBox:'/caja',saved:'Guardado.',fail:'No se pudo guardar: ',shipAdd:'+ Envío',carNone:'— Sin indicar —',carOther:'Otra…',carName:'Nombre de la empresa',track:'Nº de tracking',carrier:'Transporte',shipSave:'Guardar',needCar:'Escribe el nombre de la empresa de transporte.',offline:'Sin conexión con el servidor. Comprueba Internet y vuelve a intentarlo.',net:'Sin conexión. Reintentando…',noAccess:'El acceso ha caducado. Abre de nuevo tu enlace.',loading:'Cargando datos…',slow:'Los datos tardan en llegar. Comprueba la conexión.',
refAuto:'automática · se confirma al guardar',refNone:'Sin referencia: este motivo no es una venta',recOrder:'Pedido de venta',recOut:'Registro de salida',recIn:'Entrada',partial:'No se guardaron todas las líneas. Pulsa «Reintentar». Pendientes: ',retry:'Reintentar',
copy:'Copiar registro',copied:'Copiado',void:'Anular',voided:'ANULADO',confirm:'¿Anular? Pulsa otra vez para confirmar',out:'Salida',in:'Entrada',rows:' movimientos',never:'—',imp:' productos importados',newStock:'Stock restante: ',left:'Stock restante',user:'Usuario',reg:'Registrado',regShort:'reg. ',badDate:'La fecha no puede ser posterior a hoy.',date:'Fecha',prod:'Producto',qty:'Cantidad',to:'Cliente / destino',phone:'Teléfono',dest:'Punto de entrega',doc:'Documento',why:'Motivo',from:'Origen',note:'Nota',edit:'Editar',rm:'Quitar',csvc:'CSV copiado al portapapeles',csvBtn:'Copiar CSV'},
uk:{needParty:'Вкажіть клієнта або адресата.',needDesc:'Вкажіть SKU і принаймні один опис.',pick:'Виберіть товар зі списку, що відкривається під час введення.',nomatch:'Немає такого товару.',phProd:'Пошук за гравцем, командою або SKU',noqty:'вкажіть кількість (більше 0).',noLines:'Додайте принаймні один товар із кількістю.',willBe:' · залишку не вистачає: стане ',av:'Доступно: ',inStock:'Зараз на складі: ',nProd:' товарів · ',u:' од.',perBox:'/кор.',saved:'Збережено.',fail:'Не вдалося зберегти: ',shipAdd:'+ Доставка',carNone:'— Не вказано —',carOther:'Інша…',carName:'Назва перевізника',track:'ТТН / трек-номер',carrier:'Перевізник',shipSave:'Зберегти',needCar:'Вкажіть назву перевізника.',offline:'Немає зʼєднання із сервером. Перевірте Інтернет і спробуйте ще раз.',net:'Немає зʼєднання. Повторна спроба…',noAccess:'Доступ завершився. Відкрийте своє посилання ще раз.',loading:'Завантаження…',slow:'Дані завантажуються повільно. Перевірте зʼєднання.',
refAuto:'автоматично · підтверджується при збереженні',refNone:'Без номера: ця причина не є продажем',recOrder:'Замовлення',recOut:'Запис видачі',recIn:'Надходження',partial:'Не всі рядки збережено. Натисніть «Повторити». Залишилось: ',retry:'Повторити',
copy:'Копіювати запис',copied:'Скопійовано',void:'Анулювати',voided:'АНУЛЬОВАНО',confirm:'Анулювати? Натисніть ще раз',out:'Видача',in:'Надходження',rows:' рухів',never:'—',imp:' товарів імпортовано',newStock:'Залишок: ',left:'Залишок',user:'Користувач',reg:'Зареєстровано',regShort:'реєстр. ',badDate:'Дата не може бути пізнішою за сьогодні.',date:'Дата',prod:'Товар',qty:'Кількість',to:'Клієнт / адресат',phone:'Телефон',dest:'Пункт доставки',doc:'Документ',why:'Причина',from:'Джерело',note:'Примітка',edit:'Редагувати',rm:'Прибрати',csvc:'CSV скопійовано',csvBtn:'Копіювати CSV'}};
let lang='es';try{lang=localStorage.getItem('sbua-lang')||'es'}catch(e){}
const M=k=>MSG[lang][k];
const ES={};
const T=k=>lang==='uk'&&UK[k]?UK[k]:ES[k];
const reasonTxt=(type,i)=>typeof i==='number'?(RS[lang][type][i]||''):String(i||'');

/* ---- state ---- */
let db=null,me=document.body.dataset.usuario||'',noDl=false;
let products={},moves=[],ready={p:false,m:false};
/* one form per movement type: entries take SBTUA references, sales orders BTUA */
const F={in:{pre:'SBTUA',busy:false,sig:null,op:null},out:{pre:'BTUA',busy:false,sig:null,op:null}};
/* product description: name = Ukrainian, nameEs = Spanish; show the interface language first */
const pn=p=>p?((lang==='uk'?(p.name||p.nameEs):(p.nameEs||p.name))||''):'';
const pn2=p=>{if(!p)return'';const b=lang==='uk'?p.nameEs:p.name;return b&&b!==pn(p)?b:''};
const live=()=>moves.filter(m=>!m.voided);
function stockMap(){const s={};for(const m of live()){s[m.pid]=(s[m.pid]||0)+(m.type==='in'?m.qty:-m.qty)}return s}
const stockOf=id=>stockMap()[id]||0;
const skuFromInput=v=>pid(String(v).split(' — ')[0]);
const uname=n=>n||'—';
const who=m=>m.byName||'—';
const myName=()=>me||'—';
const isLow=(p,s)=>s<0||(p.min>0&&s<p.min);
const IMG=new Set(__FOTOS__);   /* ids con foto en public/img (lista hecha al compilar) */
const imgOf=id=>{id=String(id);if(IMG.has(id))return id;const b=id.replace(/-\d+$/,'');return IMG.has(b)?b:''};
const ph=id=>{const f=imgOf(id);return f?`<img class="ph" src="/img/${f}.webp" alt="" width="44" height="44">`:'<span class="ph"></span>'};
document.addEventListener('error',e=>{const t=e.target;if(t&&t.tagName==='IMG'&&t.classList.contains('ph')){const s=document.createElement('span');s.className='ph';t.replaceWith(s)}},true);

const code=(pre,n)=>pre+String(n).padStart(4,'0');
/* reference and document of a movement (also reads rows saved before references had this format) */
const refOf=m=>m.ref||(m.type==='out'&&m.po?code('BTUA',m.po):'');
const docOf=m=>m.ref?(m.doc||''):(m.po?(m.extDoc||''):(m.doc||''));
const nextNum=pre=>1+moves.reduce((a,m)=>{const r=refOf(m);return r.startsWith(pre)&&/^\d+$/.test(r.slice(pre.length))?Math.max(a,+r.slice(pre.length)):a},0);

/* ---- product search: by player, team, category or SKU, in either language ---- */
const fold=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[—·|,()«»]/g,' ');
function matches(q){
  const toks=fold(q).split(/\s+/).filter(Boolean);
  return Object.entries(products).filter(([id,p])=>{const h=fold([p.sku,String(p.sku).replace(/\s+/g,''),p.nameEs,p.name,p.line].join(' '));return toks.every(t=>h.includes(t))})
    .sort((a,b)=>pn(a[1]).localeCompare(pn(b[1]))||a[0].localeCompare(b[0]));
}

/* ---- product rows of the entry and exit forms: one row per product, all under one reference ---- */
let rowSeq=0;
const formOf=r=>r.parentElement.id.slice(0,-5);
function rowPid(r){
  const v=r.querySelector('.sku').value.trim();if(!v)return '';
  if(r._sel&&v===r._label)return r._sel;
  const direct=skuFromInput(v);if(products[direct])return direct;
  const m=matches(v);return m.length===1?m[0][0]:'';
}
const rowQty=r=>num(r.querySelector('.qty').value);
/* units of each product already asked for in the other rows of the same form */
function usedBy(r){const u={};for(const x of r.parentElement.children){if(x===r)continue;const id=rowPid(x);if(id)u[id]=(u[id]||0)+rowQty(x)}return u}
function labelRows(){
  document.querySelectorAll('.row').forEach(r=>{const s=r.querySelector('.sku'),b=r.querySelector('.box'),q=r.querySelector('.qty');
    s.placeholder=M('phProd');s.setAttribute('aria-label',T('l_prod'));b.placeholder=T('l_boxes');b.setAttribute('aria-label',T('l_boxes'));q.placeholder=T('l_units');q.setAttribute('aria-label',T('l_units'));r.querySelector('.rm').setAttribute('aria-label',M('rm'))});
}
function addRow(k,focus){
  const r=document.createElement('div');r.className='row';r.dataset.n=++rowSeq;
  r.innerHTML=`<div class="combo"><input class="sku" autocomplete="off" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="ol${rowSeq}"><div class="opts" id="ol${rowSeq}" role="listbox" hidden></div></div><input class="box" type="number" min="0" step="1" inputmode="numeric"><input class="qty" type="number" min="1" step="1" inputmode="numeric"><button type="button" class="ghost rm">✕</button><div class="avail"></div>`;
  $('#'+k+'-rows').appendChild(r);labelRows();updRows();if(focus)r.querySelector('.sku').focus();return r;
}
function updRows(){
  const anyBox=Object.values(products).some(p=>p.upb>0),st=stockMap();
  for(const k of ['in','out']){
    $('#'+k+'-lined').classList.toggle('nobox',!anyBox);
    const rows=[...$('#'+k+'-rows').children],ids=rows.map(rowPid);let n=0,u=0;
    rows.forEach((r,i)=>{const id=ids[i],p=products[id],av=r.querySelector('.avail'),q=rowQty(r);
      r.classList.remove('bad');
      if(!p){av.textContent='';av.className='avail';return}
      n++;u+=q;
      let s=st[id]||0;if(k==='out')rows.forEach((x,j)=>{if(j!==i&&ids[j]===id)s-=rowQty(x)});
      const short=k==='out'&&q>0&&q>s;
      av.textContent=M(k==='out'?'av':'inStock')+s+M('u')+(short?M('willBe')+(s-q)+M('u'):'')+(p.upb>0?' · '+p.upb+M('perBox'):'');
      av.className='avail'+(k==='in'?' mut':(short||s<=0)?' bad':'')});
    $('#'+k+'-sum').textContent=n?n+M('nProd')+u+M('u'):'';
  }
  $('#out-nostock').hidden=!(ready.p&&ready.m)||Object.keys(products).some(id=>(st[id]||0)>0);
}
function openOpts(r){
  const k=formOf(r),el=r.querySelector('.sku'),box=r.querySelector('.opts'),st=stockMap(),used=k==='out'?usedBy(r):{},list=matches(el.value).slice(0,80);
  box.innerHTML=list.map(([id,p],i)=>{const s=(st[id]||0)-(used[id]||0),alt=pn2(p);
    return `<div class="opt${k==='out'&&s<=0?' zero':''}" role="option" id="o${r.dataset.n}-${i}" data-pid="${esc(id)}" aria-selected="false"><span><b>${esc(pn(p))}</b><small>${esc([p.sku,p.line,alt].filter(Boolean).join(' · '))}</small></span><span class="st">${s}</span></div>`}).join('')||`<div class="opt none">${esc(M('nomatch'))}</div>`;
  box.hidden=false;box.scrollTop=0;el.setAttribute('aria-expanded','true');el.removeAttribute('aria-activedescendant');r._act=-1;
}
function closeOpts(r){r.querySelector('.opts').hidden=true;r.querySelector('.sku').setAttribute('aria-expanded','false')}
function choose(r,id){const p=products[id];if(!p)return;r._sel=id;r._label=p.sku+' — '+pn(p);r.querySelector('.sku').value=r._label;closeOpts(r);updRows();r.querySelector('.qty').focus()}
function moveAct(r,d){const o=[...r.querySelectorAll('.opts [data-pid]')];if(!o.length)return;
  r._act=r._act<0?(d>0?0:o.length-1):(r._act+d+o.length)%o.length;
  o.forEach((x,i)=>x.setAttribute('aria-selected',i===r._act));
  o[r._act].scrollIntoView({block:'nearest'});r.querySelector('.sku').setAttribute('aria-activedescendant',o[r._act].id)}

/* ---- shipping of an order: carrier + tracking number, set from the exits list or when registering ---- */
const CARRIERS=[['Nova Poshta','Нова Пошта'],['Meest','Meest'],['Ukrposhta','Укрпошта'],['Rozetka','Розетка']];
const carName=v=>{const c=CARRIERS.find(c=>c[0]===v);return c?(lang==='uk'?c[1]:c[0]):(v||'')};
const carOpts=v=>`<option value="">${esc(M('carNone'))}</option>`+CARRIERS.map(c=>`<option value="${esc(c[0])}"${v===c[0]?' selected':''}>${esc(lang==='uk'?c[1]:c[0])}</option>`).join('')+`<option value="__other"${v==='__other'?' selected':''}>${esc(M('carOther'))}</option>`;
let ship={id:null,car:'',other:'',track:'',busy:false,err:''};   /* the one editor that can be open, and what has been typed in it */
const shipLabel=m=>m.carrier||m.track?`${m.carrier?`<b>${esc(carName(m.carrier))}</b> `:''}${m.track?`<span class="trk">${esc(m.track)}</span>`:''}`:`<span class="mut">${esc(M('shipAdd'))}</span>`;
const shipForm=()=>`<div class="shipform"><select class="sc" aria-label="${esc(M('carrier'))}">${carOpts(ship.car)}</select><input class="so" aria-label="${esc(M('carName'))}" placeholder="${esc(M('carName'))}" value="${esc(ship.other)}"${ship.car==='__other'?'':' hidden'}><input class="st" aria-label="${esc(M('track'))}" placeholder="${esc(M('track'))}" value="${esc(ship.track)}" autocomplete="off" autocapitalize="characters" spellcheck="false"><div class="err" role="alert">${esc(ship.err)}</div><button type="button" class="mini sb"${ship.busy?' disabled':''}>${esc(M('shipSave'))}</button></div>`;
const shipCell=m=>m.voided?`<td class="c-ship">${m.carrier||m.track?shipLabel(m):''}</td>`:`<td class="c-ship"><details class="ship" data-ship="${esc(m.id)}"${ship.id===m.id?' open':''}><summary>${shipLabel(m)}</summary>${ship.id===m.id?shipForm():''}</details></td>`;
function openShip(id){
  const m=id&&moves.find(x=>x.id===id&&!x.voided);
  if(!m)ship={id:null,car:'',other:'',track:'',busy:false,err:''};
  else{const known=CARRIERS.some(c=>c[0]===m.carrier);ship={id,car:m.carrier?(known?m.carrier:'__other'):'',other:m.carrier&&!known?m.carrier:'',track:m.track||'',busy:false,err:''}}
  renderLists();
}
async function saveShip(){
  const m=moves.find(x=>x.id===ship.id),f=document.querySelector('[data-list=out] details.ship[open] .shipform');if(!m||!f||ship.busy)return;
  const show=t=>{ship.err=t;f.querySelector('.err').textContent=t};
  if(!db){show(M('offline'));return}
  const carrier=ship.car==='__other'?ship.other.trim():ship.car,track=ship.track.trim();
  if(ship.car==='__other'&&!carrier){show(M('needCar'));f.querySelector('.so').focus();return}
  ship.busy=true;f.querySelector('.sb').disabled=true;show('');
  try{await db.envio(m.id,carrier,track)}   /* the server saves it on every line of the same order */
  catch(x){ship.busy=false;f.querySelector('.sb').disabled=false;show(M('fail')+(x&&x.message||x));return}
  openShip(null);
}

/* ---- the three lists: entries, exits, everything ---- */
const LISTS=[...document.querySelectorAll('[data-list]')];

function applyLang(){
  document.documentElement.lang=lang==='uk'?'uk':'es';
  document.querySelectorAll('[data-t]').forEach(el=>{const k=el.dataset.t;if(!(k in ES))ES[k]=el.textContent;el.textContent=T(k)});
  document.querySelectorAll('[data-tp]').forEach(el=>{const k=el.dataset.tp;if(!(k in ES))ES[k]=el.placeholder;el.placeholder=T(k)});
  const fill=(sel,list)=>{const v=sel.selectedIndex;sel.innerHTML=list.map((r,i)=>`<option value="${i}">${esc(r)}</option>`).join('');sel.selectedIndex=v<0?0:v};
  fill($('#in-why'),RS[lang].in);fill($('#out-why'),RS[lang].out);
  {const s=$('#out-car');s.innerHTML=carOpts(s.value)}ship.id=null;
  $('#l-es').setAttribute('aria-pressed',lang==='es');$('#l-uk').setAttribute('aria-pressed',lang==='uk');
  if(noDl)document.querySelectorAll('.csv').forEach(b=>b.textContent=M('csvBtn'));
  labelRows();render();
}
$('#l-es').onclick=()=>{lang='es';try{localStorage.setItem('sbua-lang',lang)}catch(e){}applyLang()};
$('#l-uk').onclick=()=>{lang='uk';try{localStorage.setItem('sbua-lang',lang)}catch(e){}applyLang()};

function banner(t){const b=$('#banner');b.textContent=t||'';b.hidden=!t}

/* ---- routing ---- */
const VIEWS=['stock','entradas','salidas','historial','productos'],OLD={entrada:'entradas',salida:'salidas'};
function route(){let v=location.hash.slice(1);v=OLD[v]||v;if(!VIEWS.includes(v))v='stock';
  VIEWS.forEach(x=>$('#v-'+x).hidden=x!==v);
  document.querySelectorAll('nav a').forEach(a=>a.toggleAttribute('aria-current',a.getAttribute('href')==='#'+v));
  renderLists();}
addEventListener('hashchange',route);
/* phone keyboards that shrink the page would leave the bottom bar floating over the form: hide it while typing */
let baseH=innerHeight;
const kb=()=>{const t=document.activeElement,typing=!!(t&&t.matches&&t.matches('input:not([type=date]),textarea'));
  if(!typing)baseH=innerHeight;document.body.classList.toggle('typing',typing&&innerHeight<baseH-120)};
addEventListener('resize',kb);addEventListener('focusin',kb);addEventListener('focusout',()=>setTimeout(kb,0));

/* ---- render ---- */
function render(){
  const st=stockMap(),plist=Object.entries(products).sort((a,b)=>a[0].localeCompare(b[0]));
  const lastMv={};for(const m of live()){if(!lastMv[m.pid]||m.ts>lastMv[m.pid].ts)lastMv[m.pid]=m}
  $('#dl-cli').innerHTML=[...new Set(moves.filter(m=>m.type==='out'&&m.party).sort((a,b)=>b.ts-a.ts).map(m=>m.party))].slice(0,200).map(c=>`<option value="${esc(c)}">`).join('');
  $('#dl-line').innerHTML=[...new Set(plist.map(([,p])=>p.line).filter(Boolean))].map(c=>`<option value="${esc(c)}">`).join('');
  const today=ymd(Date.now());
  $('#k-units').textContent=plist.reduce((a,[id])=>a+Math.max(0,st[id]||0),0).toLocaleString('es-ES');
  $('#k-refs').textContent=plist.length;
  $('#k-low').textContent=plist.filter(([id,p])=>isLow(p,st[id]||0)).length;
  $('#k-out').textContent=live().filter(m=>m.type==='out'&&ymd(m.ts)===today).length;
  const q=$('#s-q').value.trim().toLowerCase(),f=$('#s-f').value;
  const rows=plist.filter(([id,p])=>{const s=st[id]||0;
    if(f==='low'&&!isLow(p,s))return false;if(f==='has'&&s<=0)return false;
    return !q||[p.sku,String(p.sku).replace(/\s+/g,''),p.name,p.nameEs,p.line].join(' ').toLowerCase().includes(q)});
  $('#t-stock tbody').innerHTML=rows.map(([id,p])=>{const s=st[id]||0,lm=lastMv[id],alt=pn2(p),last=lm?(lm.type==='out'?'↓ ':'↑ ')+fwhen(lm):'';
    return `<tr class="click${isLow(p,s)?' low':''}" data-id="${esc(id)}"><td class="im">${ph(id)}</td><td class="d"><b>${esc(p.sku)}</b></td><td><span class="pn">${esc(pn(p))}</span>${alt?`<div class="mut">${esc(alt)}</div>`:''}<div class="m mut">${esc([p.sku,p.line,p.min>0?T('c_min')+' '+p.min:'',last].filter(Boolean).join(' · '))}</div></td><td class="d">${esc(p.line||'')}</td><td class="n qty">${s}</td><td class="n d">${p.min||''}</td><td class="n d">${p.upb>0&&s>0?(Math.floor(s/p.upb)+(s%p.upb?` +${s%p.upb}`:'')):''}</td><td class="mut d">${last?esc(last):M('never')}</td></tr>`}).join('');
  $('#e-stock').hidden=!(ready.p&&plist.length===0);
  $('#t-prod tbody').innerHTML=plist.map(([id,p])=>`<tr><td><b>${esc(p.sku)}</b></td><td class="d">${esc(p.nameEs||'')}</td><td class="d">${esc(p.name||'')}</td><td class="d">${esc(p.line||'')}</td><td class="n d">${p.upb||''}</td><td class="n d">${p.min||''}</td><td class="c-act"><button class="ghost mini" data-edit="${esc(id)}">${esc(M('edit'))}</button></td><td class="m wide">${esc(p.nameEs||'')}<div class="mut">${esc(p.name||'')}</div><div class="mut">${esc([p.line,p.upb>0?p.upb+M('perBox'):'',p.min>0?T('c_min')+' '+p.min:''].filter(Boolean).join(' · '))}</div></td></tr>`).join('');
  renderLists();updRows();updRef();
  document.querySelectorAll('.row .opts:not([hidden])').forEach(b=>openOpts(b.closest('.row')));
}
const cx=(m,s)=>{const t=[m.phone,m.dest&&m.dest!==m.party?m.dest:''].concat(s?[m.carrier?carName(m.carrier):'',m.track]:[]).filter(Boolean).join(' · ');return t?`<div class="mut">${esc(t)}</div>`:''};
function listRows(el){
  const k=el.dataset.list,q=el.querySelector('.q').value.trim().toLowerCase(),fr=el.querySelector('.from').value,to=el.querySelector('.to').value;
  return moves.filter(m=>{if(k!=='all'&&m.type!==k)return false;const d=ymd(m.ts);if(fr&&d<fr)return false;if(to&&d>to)return false;
    if(!q)return true;const p=products[m.pid]||{};return [refOf(m),docOf(m),m.sku,String(m.sku).replace(/\s+/g,''),p.name,p.nameEs,m.party,m.note,m.byName,m.id,m.phone,String(m.phone||'').replace(/\D/g,''),m.dest,m.carrier,carName(m.carrier),m.track].join(' ').toLowerCase().includes(q)}).sort((a,b)=>b.ts-a.ts);
}
function renderLists(){
  for(const el of LISTS){if(el.closest('section').hidden)continue;
    const k=el.dataset.list,r=listRows(el);
    el.querySelector('.count').textContent=r.length+M('rows');
    const row=m=>{const canVoid=!m.voided,rf=refOf(m),dc=docOf(m),why=reasonTxt(m.type,m.reason);
      return `<tr class="${m.voided?'void':''}" data-mid="${esc(m.id)}"><td><b>${esc(rf||'—')}</b>${dc?`<div class="mut">${esc(dc)}</div>`:''}</td><td class="c-date">${esc(fwhen(m))}${m.reg?`<div class="mut">${esc(M('regShort')+fd(m.reg))}</div>`:''}</td>${k==='all'?`<td class="d"><span class="tag ${m.type}">${esc(M(m.type))}</span></td>`:''}<td>${esc(m.sku)}<div class="mut">${esc(pn(products[m.pid]))}</div></td><td class="n c-qty ${m.type}"><b>${m.type==='out'?'−':'+'}${m.qty}</b></td><td class="d">${esc(m.party||'')}${cx(m,k==='all')}</td>${k==='out'?shipCell(m):''}<td class="d">${esc(why)}${m.note?`<div class="mut">${esc(m.note)}</div>`:''}</td><td class="d">${esc(who(m))}</td><td class="m">${esc(m.party||'—')}${cx(m,k==='all')}<div class="mut">${esc([why,m.note,who(m)].filter(Boolean).join(' · '))}</div></td><td class="c-act">${m.voided?`<span class="tag out">${esc(M('voided'))}</span><div class="mut">${esc(uname(m.voidedBy))}</div>`:canVoid?`<button class="ghost mini" data-void="${esc(m.id)}">${esc(M('void'))}</button>`:''}</td></tr>`};
    /* an editor that is open stays exactly as it is (its row is never rebuilt), the rest of the list is redrawn around it */
    const tb=el.querySelector('tbody'),rows=r.slice(0,500),od=k==='out'&&ship.id?tb.querySelector('details.ship[open]'):null,ktr=od&&od.dataset.ship===ship.id?od.closest('tr'):null,ki=ktr?rows.findIndex(m=>m.id===ship.id):-1;
    if(ki>=0){[...tb.children].forEach(t=>{if(t!==ktr)t.remove()});ktr.insertAdjacentHTML('beforebegin',rows.slice(0,ki).map(row).join(''));ktr.insertAdjacentHTML('afterend',rows.slice(ki+1).map(row).join(''))}
    else{if(k==='out'&&ship.id&&!rows.some(m=>m.id===ship.id))ship.id=null;tb.innerHTML=rows.map(row).join('')}
    el.querySelector('.empty').hidden=!(ready.m&&r.length===0)}
}
function updRef(){
  $('#in-ref').innerHTML=`${esc(code('SBTUA',nextNum('SBTUA')))} <small>${esc(M('refAuto'))}</small>`;
  $('#out-ref').innerHTML=SALE.includes(num($('#out-why').value))?`${esc(code('BTUA',nextNum('BTUA')))} <small>${esc(M('refAuto'))}</small>`:`<small>${esc(M('refNone'))}</small>`;
}

$('#s-q').addEventListener('input',render);$('#s-f').addEventListener('change',render);
$('#t-stock').addEventListener('click',e=>{const tr=e.target.closest('tr[data-id]');if(!tr)return;$('[data-list=all] .q').value=(products[tr.dataset.id]||{}).sku||'';location.hash='#historial';renderLists()});


/* ---- receipt (entry, exit or whole order) ---- */
function showReceipt(type,o){
  const box=$('#'+type+'-ok'),sign=type==='out'?'−':'+';
  const ls=o.lines.map(l=>{const pending=o.lines.filter(x=>x.pid===l.pid&&!moves.some(m=>m.id===x.id)).reduce((a,x)=>a+x.qty,0);
    return {t:l.sku+' — '+pn(products[l.pid]),q:sign+l.qty+M('u'),rest:stockOf(l.pid)+(type==='out'?-pending:pending)}});
  const text=o.head+' '+o.code+'\n'+o.rows.map(([a,b])=>a+': '+b).join('\n')+'\n'+ls.map(l=>l.t+': '+l.q+' · '+M('newStock')+l.rest+M('u')).join('\n')+(o.note?'\n'+M('note')+': '+o.note:'');
  box.innerHTML=`<h2>${esc(o.head)} <span class="text-brand">${esc(o.code)}</span></h2><dl>${o.rows.map(([a,b])=>`<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl><table><thead><tr><th>${esc(M('prod'))}</th><th class="n">${esc(M('qty'))}</th><th class="n">${esc(M('left'))}</th></tr></thead><tbody>${ls.map(l=>`<tr><td>${esc(l.t)}</td><td class="n"><b>${esc(l.q)}</b></td><td class="n">${l.rest}</td></tr>`).join('')}</tbody></table><p class="mt-0"><button class="ghost" id="${type}-copy">${esc(M('copy'))}</button></p>`;
  box.hidden=false;try{box.scrollIntoView({block:'nearest'})}catch(e){}
  $('#'+type+'-copy').onclick=async ev=>{try{await navigator.clipboard.writeText(text);ev.target.textContent=M('copied')}catch(e){}};
}

/* ---- entry and exit forms: read the rows, take the reference, save ---- */
function fail(k,msg){const e=$('#'+k+'-err');e.textContent=msg;try{e.scrollIntoView({block:'nearest'})}catch(x){}}
function readRows(k){
  const lines=[],need={};
  for(const r of $('#'+k+'-rows').children){const v=r.querySelector('.sku').value.trim(),qv=r.querySelector('.qty').value.trim();
    if(!v&&!qv)continue;
    const id=rowPid(r),qty=num(qv);
    if(!products[id]){r.classList.add('bad');return {err:M('pick')}}
    if(qty<=0){r.classList.add('bad');return {err:pn(products[id])+': '+M('noqty')}}
    lines.push({pid:id,sku:products[id].sku,qty,r});need[id]=(need[id]||0)+qty}
  if(!lines.length)return {err:M('noLines')};
  return {lines:lines.map(({pid,sku,qty})=>({pid,sku,qty}))};   /* an exit is saved even without enough stock: the row only warns */
}
/* An entry or an exit is saved with one call: the server takes the next number of the series (BTUA or SBTUA)
   and writes every line together. Sending the same form again after an error keeps the same operation id,
   so nothing is saved twice. */
const newOp=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10)+Math.random().toString(36).slice(2,10);
async function submit(k){
  const S=F[k],btn=$('#f-'+k+' button[type=submit]');$('#'+k+'-err').textContent='';
  if(!db){fail(k,M('offline'));return}
  if(S.busy)return;
  const rr=readRows(k);if(rr.err){fail(k,rr.err);return}
  const lines=rr.lines;
  const party=$('#'+k+'-party').value.trim(),reason=num($('#'+k+'-why').value),doc=$('#'+k+'-doc').value.trim(),note=$('#'+k+'-note').value.trim();
  if(k==='out'&&!party){fail(k,M('needParty'));$('#out-party').focus();return}
  const now=Date.now();let ts=now,manual=false;
  const dv=$('#'+k+'-date').value;
  if(dv&&dv!==ymd(now)){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(dv)||dv>ymd(now)){fail(k,M('badDate'));$('#'+k+'-date').focus();return}
    const [y,mo,d]=dv.split('-').map(Number),sod=new Date(now);sod.setHours(0,0,0,0);
    ts=new Date(y,mo-1,d,12,0,0,0).getTime()+Math.floor((now-sod.getTime())/4);manual=true;   /* noon of that day plus a small offset that keeps the order of registration */
  }
  const phone=k==='out'?$('#out-phone').value.trim():'',dest=k==='out'?$('#out-dest').value.trim():'';
  const cs=k==='out'?$('#out-car').value:'',carrier=cs==='__other'?$('#out-car-o').value.trim():cs,track=k==='out'?$('#out-track').value.trim():'';
  if(cs==='__other'&&!carrier){fail(k,M('needCar'));$('#out-car-o').focus();return}
  const body={type:k,lines:lines.map(l=>({pid:l.pid,qty:l.qty})),party,reason,doc,note,phone,dest,carrier,track,dateOnly:manual,ts:manual?ts:null,stamp:dstamp(ts)};
  const sig=JSON.stringify(body);if(S.sig!==sig){S.sig=sig;S.op=newOp()}
  S.busy=true;btn.disabled=true;
  let res;
  try{res=await db.crearMovimiento(Object.assign({op:S.op},body))}
  catch(x){S.busy=false;btn.disabled=false;btn.textContent=M('retry');fail(k,M('fail')+(x&&x.message||x));return}
  S.busy=false;S.sig=S.op=null;btn.disabled=false;btn.textContent=T(k==='in'?'b_in':'b_out');
  const ms=res.moves,f0=ms[0];
  const o={ref:res.ref,code:res.ref||f0.id,ts:f0.ts,dateOnly:!!f0.dateOnly,reg:f0.reg,party,phone,dest,carrier,track,reason,doc,note,lines:ms.map(m=>({id:m.id,pid:m.pid,sku:m.sku,qty:m.qty}))};
  for(const f of k==='out'?['party','phone','dest','doc','note','date','car','car-o','track']:['party','doc','note','date'])$('#'+k+'-'+f).value='';
  if(k==='out')$('#out-car-o').hidden=true;
  $('#'+k+'-rows').innerHTML='';addRow(k);
  $('#d-'+k).open=false;updRef();
  showReceipt(k,{head:k==='in'?M('recIn'):o.ref?M('recOrder'):M('recOut'),code:o.code,note:o.note,
    rows:[[M('date'),o.dateOnly?fd(o.ts):fdt(o.ts)]].concat(o.reg?[[M('reg'),fdt(o.reg)]]:[],[[k==='in'?M('from'):M('to'),o.party||'—']],o.phone?[[M('phone'),o.phone]]:[],o.dest?[[M('dest'),o.dest]]:[],o.carrier?[[M('carrier'),carName(o.carrier)]]:[],o.track?[[M('track'),o.track]]:[],[[M('why'),reasonTxt(k,o.reason)]],o.doc?[[M('doc'),o.doc]]:[],[[M('user'),myName()]]),lines:o.lines});
}
for(const k of ['in','out']){
  const R=$('#'+k+'-rows');
  R.addEventListener('input',e=>{const r=e.target.closest('.row');if(!r)return;
    if(e.target.classList.contains('sku')){r._sel='';openOpts(r)}
    if(e.target.classList.contains('box')){const p=products[rowPid(r)],b=num(e.target.value);if(p&&p.upb>0&&b>0)r.querySelector('.qty').value=b*p.upb}
    $('#'+k+'-err').textContent='';updRows()});
  R.addEventListener('focusin',e=>{if(!e.target.classList.contains('sku'))return;openOpts(e.target.closest('.row'));try{e.target.select();if(innerWidth<=640)e.target.scrollIntoView({block:'start'})}catch(x){}});
  R.addEventListener('focusout',e=>{if(!e.target.classList.contains('sku'))return;const r=e.target.closest('.row');setTimeout(()=>{if(r.isConnected)closeOpts(r)},180)});
  R.addEventListener('keydown',e=>{const r=e.target.closest('.row');if(!r)return;
    if(e.target.classList.contains('sku')){const ob=r.querySelector('.opts');
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(ob.hidden)openOpts(r);moveAct(r,e.key==='ArrowDown'?1:-1)}
      else if(e.key==='Enter'){e.preventDefault();if(!ob.hidden){const o=[...ob.querySelectorAll('[data-pid]')],hit=r._act>=0?o[r._act]:o.length===1?o[0]:null;if(hit)choose(r,hit.dataset.pid)}}
      else if(e.key==='Escape')closeOpts(r)}
    else if(e.key==='Enter'&&e.target.classList.contains('qty')){e.preventDefault();const nx=r.nextElementSibling;if(nx)nx.querySelector('.sku').focus();else if(rowPid(r)&&rowQty(r)>0&&!F[k].busy)addRow(k,true)}});
  R.addEventListener('mousedown',e=>{if(e.target.closest('.opts'))e.preventDefault()});
  R.addEventListener('click',e=>{const o=e.target.closest('.opt[data-pid]');if(o){choose(o.closest('.row'),o.dataset.pid);return}
    const b=e.target.closest('.rm');if(!b||F[k].busy)return;const r=b.closest('.row');
    if(R.children.length>1)r.remove();else{r._sel='';for(const c of ['.sku','.box','.qty'])r.querySelector(c).value=''}
    $('#'+k+'-err').textContent='';updRows()});
  $('#'+k+'-add').addEventListener('click',()=>{if(!F[k].busy)addRow(k,true)});
  $('#f-'+k).addEventListener('submit',e=>{e.preventDefault();submit(k)});
  $('#d-'+k).addEventListener('toggle',()=>{if($('#d-'+k).open)$('#'+k+'-ok').hidden=true});
}
$('#out-why').addEventListener('change',updRef);
$('#out-car').addEventListener('change',()=>{const o=$('#out-car-o');o.hidden=$('#out-car').value!=='__other';if(!o.hidden)o.focus()});
for(const k of ['in','out']){const e=$('#'+k+'-date'),f=()=>{e.max=ymd(Date.now())};f();e.addEventListener('focus',f)}

/* ---- lists: filters, void, CSV ---- */
let armed=null;
async function exportCsv(el){
  const cell=v=>{const s=String(v??'');return /[;"\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
  const head=['Referencia','Documento','Fecha','Tipo','SKU','Producto (ES)','Producto (UK)','Cantidad','Cliente/origen','Teléfono','Punto de entrega','Transporte','Tracking','Motivo','Nota','Usuario','Registrado','Estado','ID'];
  const rows=listRows(el).map(m=>{const p=products[m.pid]||{};return [refOf(m),docOf(m),fwhen(m),M(m.type),m.sku,p.nameEs||'',p.name||'',m.type==='out'?-m.qty:m.qty,m.party,m.phone||'',m.dest||'',m.carrier||'',/^\d{11,}$/.test(m.track||'')?'="'+m.track+'"':m.track||'',reasonTxt(m.type,m.reason),m.note,who(m),m.reg?fdt(m.reg):'',m.voided?M('voided'):'',m.id]});
  const csv='﻿'+[head,...rows].map(r=>r.map(cell).join(';')).join('\r\n');
  const fn=({in:'entradas',out:'salidas',all:'movimientos'})[el.dataset.list]+'-stock-banbo-ua-'+ymd(Date.now())+'.csv';
  try{const a=document.createElement('a'),u=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.href=u;a.download=fn;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);return}catch(e){}
  try{await navigator.clipboard.writeText(csv);el.querySelector('.count').textContent=M('csvc')}catch(e){}
}
for(const el of LISTS){
  for(const c of ['.q','.from','.to'])el.querySelector(c).addEventListener('input',renderLists);
  el.querySelector('.csv').addEventListener('click',()=>exportCsv(el));
  el.addEventListener('click',async e=>{const b=e.target.closest('[data-void]');if(!b||!db)return;
    if(armed!==b.dataset.void){armed=b.dataset.void;b.textContent=M('confirm');b.classList.add('red');setTimeout(()=>{if(armed===b.dataset.void){armed=null;renderLists()}},4000);return}
    armed=null;b.disabled=true;try{await db.anular(b.dataset.void)}catch(err){b.disabled=false;b.textContent=M('fail')}});
  if(el.dataset.list==='out'){
    el.addEventListener('click',e=>{const sm=e.target.closest('.ship>summary');
      if(sm){e.preventDefault();const id=sm.parentElement.dataset.ship;openShip(ship.id===id?null:id);return}
      if(e.target.closest('.sb')){e.preventDefault();saveShip()}});
    const sync=e=>{const f=e.target.closest('.shipform');if(!f)return;ship.car=f.querySelector('.sc').value;ship.other=f.querySelector('.so').value;ship.track=f.querySelector('.st').value;
      const o=f.querySelector('.so'),was=o.hidden;o.hidden=ship.car!=='__other';if(was&&!o.hidden)o.focus()};
    el.addEventListener('input',sync);el.addEventListener('change',sync);
    el.addEventListener('keydown',e=>{if(!e.target.closest('.shipform'))return;if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();saveShip()}else if(e.key==='Escape'){e.preventDefault();openShip(null)}});
  }
}

/* ---- products ---- */
async function saveProduct(p){await db.guardarProducto(p)}
$('#f-prod').addEventListener('submit',async e=>{e.preventDefault();const err=$('#p-err');err.textContent='';
  if(!db){err.textContent=M('offline');return}
  const sku=$('#p-sku').value.trim().toUpperCase(),es=$('#p-es').value.trim(),uk=$('#p-uk').value.trim();
  if(!sku||!(es||uk)){err.textContent=M('needDesc');return}
  try{await saveProduct({sku,name:uk,nameEs:es,line:$('#p-line').value.trim(),upb:num($('#p-upb').value),min:num($('#p-min').value)});err.textContent=M('saved');
    for(const f of ['sku','es','uk','line','upb','min'])$('#p-'+f).value=''}catch(x){err.textContent=M('fail')+(x&&x.message||x)}});
$('#t-prod').addEventListener('click',e=>{const b=e.target.closest('[data-edit]');if(!b)return;const p=products[b.dataset.edit];
  $('#p-sku').value=p.sku;$('#p-es').value=p.nameEs||'';$('#p-uk').value=p.name||'';$('#p-line').value=p.line||'';$('#p-upb').value=p.upb||'';$('#p-min').value=p.min||'';$('#p-es').focus()});
$('#imp-go').addEventListener('click',async()=>{const msg=$('#imp-msg');if(!db){msg.textContent=M('offline');return}
  const lines=$('#imp').value.split(/\r?\n/).map(l=>l.split(/\t|;/).map(c=>c.trim())).filter(c=>c[0]&&(c[1]||c[2]));
  let n=0;for(const c of lines){try{await saveProduct({sku:c[0].toUpperCase(),name:c[2]||'',nameEs:c[1]||'',line:c[3]||'',upb:num(c[4]),min:num(c[5])});n++;msg.textContent=n+' / '+lines.length}catch(e){}}
  msg.textContent=n+M('imp');if(n===lines.length)$('#imp').value=''});

/* ---- boot ---- */
route();applyLang();addRow('in');addRow('out');banner(M('loading'));
{
  let net='ok';
  const slow=setTimeout(()=>{if(!ready.p||!ready.m)banner(M('slow'))},10000);
  db=crearDatos({
    alCambiar(p,m){products=p;moves=m;ready.p=ready.m=true;clearTimeout(slow);if(net==='ok')banner('');render()},
    alEstado(e){net=e;banner(e==='acceso'?M('noAccess'):e==='red'?M('net'):(ready.m?'':M('loading')))},
  });
  db.iniciar();
}
}
