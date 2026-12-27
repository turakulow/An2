const $ = id => document.getElementById(id);
const views = [...document.querySelectorAll('.view')];
function go(id){
  views.forEach(v=>v.classList.toggle('active',v.id===id));
  document.querySelectorAll('.bottom-nav [data-go]').forEach(b=>b.classList.toggle('active',b.dataset.go===id));
  window.scrollTo({top:0,behavior:'smooth'});
}
document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.go)));

// Переключение разделов горизонтальным свайпом.
let swipeStartX=0, swipeStartY=0;
const main=document.querySelector('main');
main.addEventListener('touchstart',e=>{
  if(e.touches.length!==1)return;
  swipeStartX=e.touches[0].clientX;
  swipeStartY=e.touches[0].clientY;
},{passive:true});
main.addEventListener('touchend',e=>{
  if(!swipeStartX||!e.changedTouches.length)return;
  const dx=e.changedTouches[0].clientX-swipeStartX;
  const dy=e.changedTouches[0].clientY-swipeStartY;
  swipeStartX=0;swipeStartY=0;
  if(Math.abs(dx)<65||Math.abs(dx)<Math.abs(dy)*1.25)return;
  if(e.target.closest('input,textarea,select,[contenteditable="true"]'))return;
  const activeIndex=views.findIndex(v=>v.classList.contains('active'));
  const nextIndex=activeIndex+(dx<0?1:-1);
  if(nextIndex>=0&&nextIndex<views.length)go(views[nextIndex].id);
},{passive:true});

const num = id => Number($(id).value);
const fmt = (n,d=1) => Number(n).toFixed(d);
function normAngle(a){return ((a%360)+360)%360}

$('windCalc').addEventListener('click',()=>{
  const r=num('runway'), d=num('windDir'), s=num('windSpeed');
  if(!Number.isFinite(r)||!Number.isFinite(d)||!Number.isFinite(s)||$('runway').value===''||$('windDir').value===''||$('windSpeed').value===''||r<1||r>360||d<0||d>360||s<0){
    $('windResult').className='result-card empty';$('windResult').textContent='Проверь ввод: ВПП 1–360°, ветер 0–360°, скорость неотрицательная.';return;
  }
  const delta=((normAngle(d)-normAngle(r)+540)%360)-180;
  const cross=s*Math.sin(delta*Math.PI/180);
  const head=s*Math.cos(delta*Math.PI/180);
  const side=Math.abs(cross);
  const sideText=side<0.05?'почти отсутствует':(cross>0?'справа':'слева');
  const longText=head>0.05?'встречная':head<-.05?'попутная':'практически нулевая';
  const kmh=s*3.6;
  $('windResult').className='result-card';
  $('windResult').innerHTML=`<div class="result-title">Результат для ВПП ${r}°</div><div class="result-grid">
    <div class="metric"><small>Боковая составляющая</small><strong>${fmt(side)} м/с</strong><em>${sideText} · ${fmt(side*3.6)} км/ч</em></div>
    <div class="metric"><small>Продольная составляющая</small><strong>${fmt(Math.abs(head))} м/с</strong><em>${longText} · ${fmt(Math.abs(head)*3.6)} км/ч</em></div>
    <div class="metric"><small>Полная скорость ветра</small><strong>${fmt(s)} м/с</strong><em>${fmt(kmh)} км/ч</em></div>
    <div class="metric"><small>Угол к оси ВПП</small><strong>${fmt(Math.abs(delta),0)}°</strong><em>${delta>=0?'справа':'слева'} от направления ВПП</em></div></div>
    <div class="result-note">Математическое разложение вектора ветра. Сверь допустимость ветра и ограничения по конкретному борту с действующей документацией.</div>`;
});

$('flightCalc').addEventListener('click',()=>{
  const dist=num('distance'),tas=num('tas'),track=num('flightTrack');
  const windDir=num('flightWindDir'),windSpeed=num('flightWindSpeed');
  const rate=$('fuelRate').value===''?null:num('fuelRate'), onboard=$('fuelOnboard').value===''?null:num('fuelOnboard');
  const required=['distance','tas','flightTrack','flightWindDir','flightWindSpeed'];
  if(required.some(id=>$(id).value.trim()==='')||!Number.isFinite(dist)||!Number.isFinite(tas)||!Number.isFinite(track)||!Number.isFinite(windDir)||!Number.isFinite(windSpeed)||dist<=0||tas<=0||track<0||track>360||windDir<0||windDir>360||windSpeed<0){
    $('flightResult').className='result-card empty';$('flightResult').textContent='Введи расстояние, TAS, направление маршрута, направление ветра ОТ и скорость ветра. Углы — 0–360°, скорость ветра — неотрицательная.';return;
  }
  const delta=((normAngle(windDir)-normAngle(track)+540)%360)-180;
  const headwind=windSpeed*Math.cos(delta*Math.PI/180),crosswind=windSpeed*Math.sin(delta*Math.PI/180);
  const tailwindKmh=-headwind*3.6,gs=tas+tailwindKmh;
  if(gs<=0){$('flightResult').className='result-card empty';$('flightResult').textContent='Расчётная путевая скорость не положительна. Проверь исходные данные.';return;}
  if(rate!==null&&(!Number.isFinite(rate)||rate<0)||onboard!==null&&(!Number.isFinite(onboard)||onboard<0)){$('flightResult').className='result-card empty';$('flightResult').textContent='Проверь расход топлива и запас на борту.';return;}
  const hours=dist/gs,mins=hours*60;let fuelHtml='';
  if(rate!==null){const fuel=rate*hours;fuelHtml+=`<div class="metric"><small>Расчётное топливо на участок</small><strong>${fmt(fuel)} л</strong><em>по введённому расходу</em></div>`;if(onboard!==null)fuelHtml+=`<div class="metric"><small>Остаток после участка</small><strong>${fmt(onboard-fuel)} л</strong><em>${onboard>=fuel?'положительный расчётный остаток':'расчётный дефицит'}</em></div>`;}
  const windType=headwind>0.05?'встречный':headwind<-.05?'попутный':'боковой';
  const crossSide=Math.abs(crosswind)<0.05?'почти отсутствует':crosswind>0?'справа':'слева';
  $('flightResult').className='result-card';
  $('flightResult').innerHTML=`<div class="result-title">Планировочный результат</div><div class="result-grid"><div class="metric"><small>Ветер вдоль маршрута</small><strong>${windType}</strong><em>${fmt(Math.abs(headwind),1)} м/с · ${fmt(Math.abs(tailwindKmh),1)} км/ч</em></div><div class="metric"><small>Боковая составляющая</small><strong>${fmt(Math.abs(crosswind),1)} м/с</strong><em>${crossSide}</em></div><div class="metric"><small>Путевая скорость</small><strong>${fmt(gs,1)} км/ч</strong><em>с учётом продольной составляющей</em></div><div class="metric"><small>Время участка</small><strong>${Math.floor(mins/60)} ч ${Math.round(mins%60)} мин</strong><em>${fmt(hours,2)} часа</em></div>${fuelHtml}</div><div class="result-note">Ветер задан как метеорологическое направление ОТ. Упрощённая оценка для одного участка: не учитывает угол сноса для удержания линии пути, изменение ветра, набор/снижение, манёвры и резервы. Не использовать как единственный навигационный расчёт.</div>`;
});

function parseMetar(){
 const raw=$('metarInput').value.trim().toUpperCase();
 if(!raw){$('metarResult').className='result-card empty';$('metarResult').textContent='Сначала вставь строку METAR или TAF.';return;}
 const t=raw.split(/\s+/), out=[];
 const wind=t.find(x=>/^\d{3}(?:\d{2,3})(?:G\d{2,3})?(?:MPS|KT|KMH)$/.test(x));
 if(wind){const m=wind.match(/^(\d{3})(\d{2,3})(?:G(\d{2,3}))?(MPS|KT|KMH)$/);out.push(['Ветер',`${m[1]}° · ${m[2]} ${m[4]}${m[3]?` · порывы ${m[3]}`:''}`]);}
 const vis=t.find(x=>/^\d{4}$/.test(x)||x==='CAVOK');
 if(vis)out.push(['Видимость',vis==='CAVOK'?'CAVOK':`${vis} м`]);
 const clouds=t.filter(x=>/^(FEW|SCT|BKN|OVC|VV)\d{3}/.test(x));
 if(clouds.length)out.push(['Облачность',clouds.join(', ')]);
 const temp=t.find(x=>/^\d{2}\/(?:M)?\d{2}$/.test(x));
 if(temp)out.push(['Температура / точка росы',temp.replace('M','−')+' °C']);
 const q=t.find(x=>/^Q\d{4}$/.test(x));
 if(q)out.push(['QNH',q.slice(1)+' гПа']);
 const date=t.find(x=>/^\d{6}Z$/.test(x));
 if(date)out.push(['Время наблюдения',date]);
 $('metarResult').className='result-card';
 $('metarResult').innerHTML=`<div class="result-title">Распознанные группы</div>${out.length?out.map(a=>`<div class="placeholder-row"><div><b>${a[0]}</b><small>${a[1]}</small></div></div>`).join(''):'<p>Не удалось распознать основные группы. Проверь формат строки.</p>'}<div class="result-note">Это ограниченный парсер основных групп, не полноценная расшифровка METAR/TAF. Явления погоды, тренды, прогнозы и специальные коды требуют отдельной проверки.</div>`;
}
$('metarParse').addEventListener('click',parseMetar);

const defaultChecks=['Документы и актуальные данные на полёт проверены','Метеорологическая информация получена и оценена','Маршрут и запасные аэродромы проработаны','Расчёты выполнены и независимо проверены','Состояние самолёта проверено по утверждённому чек-листу'];
let checks=JSON.parse(localStorage.getItem('an2_checks')||'null')||defaultChecks.map(text=>({text,done:false}));
function saveChecks(){localStorage.setItem('an2_checks',JSON.stringify(checks));renderChecks();}
function renderChecks(){$('checkItems').innerHTML=checks.map((c,i)=>`<label class="check-row"><input type="checkbox" data-check="${i}" ${c.done?'checked':''}><span>${c.text}</span></label>`).join('');document.querySelectorAll('[data-check]').forEach(el=>el.addEventListener('change',()=>{checks[Number(el.dataset.check)].done=el.checked;localStorage.setItem('an2_checks',JSON.stringify(checks));}));}
$('addCheck').addEventListener('click',()=>{const v=$('newCheck').value.trim();if(v){checks.push({text:v,done:false});$('newCheck').value='';saveChecks();}});
$('resetChecks').addEventListener('click',()=>{checks=checks.map(c=>({...c,done:false}));saveChecks();});
renderChecks();

if('serviceWorker' in navigator) window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));

// Pilot Logbook: historical yearly totals and individual flight entries.
const LOGBOOK_KEY='an2_pilot_logbook_v1';
let logbook=loadLogbook();
function loadLogbook(){
  try{const x=JSON.parse(localStorage.getItem(LOGBOOK_KEY)||'{"history":[],"flights":[]}');return {history:Array.isArray(x.history)?x.history:[],flights:Array.isArray(x.flights)?x.flights:[]};}
  catch(e){return {history:[],flights:[]};}
}
function saveLogbook(){localStorage.setItem(LOGBOOK_KEY,JSON.stringify(logbook));renderLogbook();}
function logEsc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function minutesText(total){const h=Math.floor(total/60),m=total%60;return `${h} ч ${String(m).padStart(2,'0')} мин`;}
function getAircraft(prefix){const selected=$(prefix+'Aircraft').value;return selected==='Другой'?$(prefix+'OtherAircraft').value.trim():selected;}
function toggleOtherAircraft(prefix){const other=$(prefix+'Aircraft').value==='Другой';$(prefix+'OtherAircraft').disabled=!other;if(!other)$(prefix+'OtherAircraft').value='';}
['hist','flight'].forEach(prefix=>{$(prefix+'Aircraft').addEventListener('change',()=>toggleOtherAircraft(prefix));toggleOtherAircraft(prefix);});
function readDuration(hoursId,minutesId){const h=$(hoursId).value.trim(),m=$(minutesId).value.trim();if(h===''&&m==='')return null;const hours=h===''?0:Number(h),mins=m===''?0:Number(m);if(!Number.isInteger(hours)||hours<0||!Number.isInteger(mins)||mins<0||mins>59)return null;return hours*60+mins;}
function addHistorical(){
  const year=Number($('histYear').value),aircraft=getAircraft('hist'),role=$('histRole').value,total=readDuration('histHours','histMinutes');
  if(!Number.isInteger(year)||year<1950||year>2100||!aircraft||total===null||total<=0){alert('Проверь год, тип самолёта и время налёта. Минуты должны быть от 0 до 59.');return;}
  logbook.history.push({id:Date.now()+Math.random(),year,aircraft,role,total,note:$('histNote').value.trim()});
  ['histHours','histMinutes','histNote'].forEach(id=>$(id).value='');$('histMinutes').value='0';saveLogbook();
}
function timeOfDayMinutes(id){
  const value=$(id).value;
  if(!value)return null;
  const [h,m]=value.split(':').map(Number);
  return h*60+m;
}
function durationBetween(startId,endId){
  const start=timeOfDayMinutes(startId),end=timeOfDayMinutes(endId);
  if(start===null&&end===null)return {value:null,partial:false};
  if(start===null||end===null)return {value:null,partial:true};
  return {value:(end-start+1440)%1440,partial:false};
}
function updateFlightTimePreview(){
  const block=durationBetween('flightBlockOff','flightBlockOn');
  const air=durationBetween('flightTakeoff','flightLanding');
  const parts=[];
  if(block.partial||air.partial){$('flightTimePreview').textContent='Для расчёта продолжительности заполни обе отметки соответствующей пары.';return;}
  if(block.value!==null)parts.push('Block Time: '+minutesText(block.value));
  if(air.value!==null)parts.push('Air Time: '+minutesText(air.value));
  $('flightTimePreview').textContent=parts.length?parts.join('  ·  '):'Заполни времена, чтобы увидеть Block Time и Air Time.';
}
['flightBlockOff','flightTakeoff','flightLanding','flightBlockOn'].forEach(id=>$(id).addEventListener('change',updateFlightTimePreview));
function addFlight(){
  const date=$('flightDate').value,aircraft=getAircraft('flight'),role=$('flightRole').value;
  let total=readDuration('flightHours','flightMinutes');
  if($('flightHours').value.trim()===''&&($('flightMinutes').value.trim()===''||$('flightMinutes').value.trim()==='0'))total=null;
  const block=durationBetween('flightBlockOff','flightBlockOn'),air=durationBetween('flightTakeoff','flightLanding');
  const dayLandings=Number($('flightDayLandings').value||0),nightLandings=Number($('flightNightLandings').value||0);
  if(block.partial||air.partial){alert('Для расчёта Block Time и Air Time заполни обе отметки времени в каждой используемой паре.');return;}
  if(total===null&&air.value!==null)total=air.value;
  if(!date||!aircraft||total===null||total<=0){alert('Укажи дату, тип ВС и учётное время. Если учётное время не вводишь вручную, заполни Take-off и Landing.');return;}
  if(!Number.isInteger(dayLandings)||dayLandings<0||!Number.isInteger(nightLandings)||nightLandings<0){alert('Количество посадок должно быть целым неотрицательным числом.');return;}
  const flight={id:Date.now()+Math.random(),date,year:Number(date.slice(0,4)),aircraft,role,total,
    from:$('flightFrom').value.trim(),to:$('flightTo').value.trim(),registration:$('flightRegistration').value.trim(),note:$('flightNote').value.trim(),
    blockOff:$('flightBlockOff').value||null,takeoff:$('flightTakeoff').value||null,landing:$('flightLanding').value||null,blockOn:$('flightBlockOn').value||null,
    blockTime:block.value,airTime:air.value,day: $('flightDay').checked,night:$('flightNight').checked,ifr:$('flightIfr').checked,
    dayLandings,nightLandings,crew:$('flightCrew').value.trim()};
  logbook.flights.push(flight);
  ['flightHours','flightMinutes','flightFrom','flightTo','flightRegistration','flightNote','flightCrew','flightBlockOff','flightTakeoff','flightLanding','flightBlockOn'].forEach(id=>$(id).value='');
  $('flightMinutes').value='0';$('flightDay').checked=true;$('flightNight').checked=false;$('flightIfr').checked=false;$('flightDayLandings').value='1';$('flightNightLandings').value='0';updateFlightTimePreview();saveLogbook();
}
function aggregateLogbook(){
  const rows=[];logbook.history.forEach(x=>rows.push({...x,source:'history'}));logbook.flights.forEach(x=>rows.push({...x,source:'flight'}));
  const byType={},byYear={};let grand=0,pic=0;
  rows.forEach(x=>{const key=x.aircraft+'|'+x.role;byType[key]=(byType[key]||0)+x.total;const y=String(x.year);byYear[y]??={};byYear[y][key]=(byYear[y][key]||0)+x.total;grand+=x.total;if(x.role==='КВС'||x.role==='PIC')pic+=x.total;});
  return {rows,byType,byYear,grand,pic};
}
function renderLogbook(){
  const a=aggregateLogbook(),types=['Ан-2','Cessna',...new Set([...logbook.history,...logbook.flights].map(x=>x.aircraft).filter(x=>!['Ан-2','Cessna'].includes(x)))];
  $('logbookSummary').innerHTML=`<div class="metric highlight"><small>Общий налёт</small><strong>${minutesText(a.grand)}</strong><em>все типы и роли</em></div><div class="metric"><small>Налёт КВС · всего</small><strong>${minutesText(a.pic)}</strong><em>все типы ВС</em></div>${types.map(t=>{const n=Object.entries(a.byType).filter(([k])=>k.startsWith(t+'|')).reduce((s,[,v])=>s+v,0),pic=a.byType[t+'|КВС']||0;return `<div class="metric"><small>${logEsc(t)} · всего</small><strong>${minutesText(n)}</strong><em>КВС: ${minutesText(pic)}</em></div>`;}).join('')}`;
  const years=Object.keys(a.byYear).sort((x,y)=>Number(y)-Number(x));
  const keys=[...new Set(a.rows.map(x=>x.aircraft+'|'+x.role))].sort((x,y)=>x.localeCompare(y,'ru'));
  $('logbookYears').innerHTML=years.length?`<table class="log-table"><thead><tr><th>Год</th>${keys.map(k=>`<th>${logEsc(k.replace('|',' · '))}</th>`).join('')}<th>Итого</th></tr></thead><tbody>${years.map(y=>{const total=Object.values(a.byYear[y]).reduce((s,v)=>s+v,0);return `<tr><td>${y}</td>${keys.map(k=>`<td>${a.byYear[y][k]?minutesText(a.byYear[y][k]):'—'}</td>`).join('')}<td>${minutesText(total)}</td></tr>`;}).join('')}<tr><td>ВСЕГО</td>${keys.map(k=>`<td>${a.byType[k]?minutesText(a.byType[k]):'—'}</td>`).join('')}<td>${minutesText(a.grand)}</td></tr></tbody></table>`:'<div class="empty-log">Пока нет записей. Сначала внеси исторический налёт или добавь новый полёт.</div>';
  const entries=[...logbook.flights.map(x=>({...x,kind:'flight'})),...logbook.history.map(x=>({...x,kind:'history'}))].sort((x,y)=>(y.date||String(y.year)).localeCompare(x.date||String(x.year)));
  $('logbookCount').textContent=`${logbook.flights.length} полётов · ${logbook.history.length} годовых итогов`;
  $('logbookEntries').innerHTML=entries.length?entries.map(x=>{const details=[];if(x.kind==='flight'){if(x.from||x.to)details.push(logEsc(x.from||'—')+' → '+logEsc(x.to||'—'));if(x.registration)details.push(logEsc(x.registration));if(x.blockTime!==null&&x.blockTime!==undefined)details.push('Block '+minutesText(x.blockTime));if(x.airTime!==null&&x.airTime!==undefined)details.push('Air '+minutesText(x.airTime));const tags=[x.day?'Day':'',x.night?'Night':'',x.ifr?'IFR':''].filter(Boolean);if(tags.length)details.push(tags.join(' / '));if(x.dayLandings||x.nightLandings)details.push('Посадки: '+(x.dayLandings||0)+' дн. / '+(x.nightLandings||0)+' ноч.');if(x.crew)details.push('Экипаж: '+logEsc(x.crew));}if(x.note)details.push(logEsc(x.note));return `<div class="log-entry"><div class="log-entry-head"><div><b>${x.kind==='flight'?logEsc(x.date):'Итог за '+x.year} · ${logEsc(x.aircraft)}</b><small>${logEsc(x.role)}${details.length?' · '+details.join(' · '):''}</small></div><strong>${minutesText(x.total)}</strong></div><div class="log-entry-actions"><button class="delete" data-log-delete="${x.kind}" data-log-id="${x.id}">Удалить запись</button></div></div>`;}).join(''):'<div class="empty-log">Записей пока нет.</div>';
  document.querySelectorAll('[data-log-delete]').forEach(btn=>btn.addEventListener('click',()=>{if(!confirm('Удалить эту запись из Logbook?'))return;const arr=btn.dataset.logDelete==='flight'?'flights':'history';logbook[arr]=logbook[arr].filter(x=>String(x.id)!==btn.dataset.logId);saveLogbook();}));
}
$('addHistorical').addEventListener('click',addHistorical);$('addFlight').addEventListener('click',addFlight);
$('flightDate').value=new Date().toISOString().slice(0,10);
$('exportLogbook').addEventListener('click',()=>downloadLogbook(JSON.stringify({version:1,exportedAt:new Date().toISOString(),...logbook},null,2),'an2-pilot-logbook-backup.json','application/json'));
function downloadLogbook(data,name,type){const blob=new Blob([data],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);}
$('exportLogbookCsv').addEventListener('click',()=>{const rows=[['Вид записи','Дата/год','Тип ВС','Роль','Учётные минуты','Откуда','Куда','Бортовой номер','Block Off','Take-off','Landing','Block On','Block Time, мин','Air Time, мин','Day','Night','IFR','Дневные посадки','Ночные посадки','Экипаж','Примечание']];logbook.history.forEach(x=>rows.push(['Годовой итог',x.year,x.aircraft,x.role,x.total,'','','','','','','','','','','','','','','',x.note||'']));logbook.flights.forEach(x=>rows.push(['Полёт',x.date,x.aircraft,x.role,x.total,x.from||'',x.to||'',x.registration||'',x.blockOff||'',x.takeoff||'',x.landing||'',x.blockOn||'',x.blockTime??'',x.airTime??'',x.day?'Да':'Нет',x.night?'Да':'Нет',x.ifr?'Да':'Нет',x.dayLandings??'',x.nightLandings??'',x.crew||'',x.note||'']));const csv='\ufeff'+rows.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(';')).join('\r\n');downloadLogbook(csv,'an2-pilot-logbook.csv','text/csv;charset=utf-8');});
$('importLogbookBtn').addEventListener('click',()=>$('importLogbookFile').click());
$('importLogbookFile').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());if(!Array.isArray(data.history)||!Array.isArray(data.flights))throw new Error('bad');if(!confirm('Импорт заменит текущие данные Logbook. Продолжить?'))return;logbook={history:data.history,flights:data.flights};saveLogbook();alert('Резервная копия импортирована.');}catch(err){alert('Не удалось импортировать файл. Выбери JSON-копию Logbook.');}e.target.value='';});
$('clearLogbook').addEventListener('click',()=>{if(!confirm('Удалить ВСЕ записи Logbook на этом устройстве? Сначала рекомендуется экспортировать резервную копию.'))return;logbook={history:[],flights:[]};saveLogbook();});
renderLogbook();
