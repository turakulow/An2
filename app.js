const $ = id => document.getElementById(id);
const views = [...document.querySelectorAll('.view')];
function go(id){
  views.forEach(v=>v.classList.toggle('active',v.id===id));
  document.querySelectorAll('[data-go]').forEach(b=>b.classList.toggle('active',b.dataset.go===id));
  window.scrollTo({top:0,behavior:'smooth'});
}
document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.go)));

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
  const dist=num('distance'),tas=num('tas'),wind=$('alongWind').value===''?0:num('alongWind');
  const rate=$('fuelRate').value===''?null:num('fuelRate'), onboard=$('fuelOnboard').value===''?null:num('fuelOnboard');
  if(!dist||!tas||dist<0||tas<=0||tas+wind<=0){
    $('flightResult').className='result-card empty';$('flightResult').textContent='Введи корректные расстояние и воздушную скорость. Путевая скорость должна быть больше нуля.';return;
  }
  const gs=tas+wind, hours=dist/gs, mins=hours*60;
  let fuelHtml='';
  if(rate!==null&&rate>=0){const fuel=rate*hours;fuelHtml+=`<div class="metric"><small>Расчётное топливо на участок</small><strong>${fmt(fuel)} л</strong><em>по введённому расходу</em></div>`;if(onboard!==null)fuelHtml+=`<div class="metric"><small>Остаток после участка</small><strong>${fmt(onboard-fuel)} л</strong><em>${onboard>=fuel?'положительный расчётный остаток':'расчётный дефицит'}</em></div>`;}
  $('flightResult').className='result-card';
  $('flightResult').innerHTML=`<div class="result-title">Планировочный результат</div><div class="result-grid">
    <div class="metric"><small>Путевая скорость</small><strong>${fmt(gs,0)} км/ч</strong><em>при введённом ветре</em></div>
    <div class="metric"><small>Время участка</small><strong>${Math.floor(mins/60)} ч ${Math.round(mins%60)} мин</strong><em>${fmt(hours,2)} часа</em></div>${fuelHtml}</div>
    <div class="result-note">Упрощённая оценка для одного участка при постоянной скорости и ветре. Не учитывает набор/снижение, манёвры, изменение ветра, резервы и эксплуатационные нормы.</div>`;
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

// Loading worksheet: mass arithmetic and RLE limit checks.
const massIds=['emptyMass','equipmentMass','oilMass','crewMass','paxMass','baggageMass','cargoMass','fuelMass'];
$('massCalc').addEventListener('click',()=>{
  const raw=Object.fromEntries(massIds.map(id=>[id,$(id).value.trim()]));
  const paxCount=$('paxCount').value.trim();
  const cgRaw=$('cgValue').value.trim();
  const required=['emptyMass','oilMass','crewMass','fuelMass'];
  if(required.some(id=>raw[id]==='')||paxCount===''||massIds.some(id=>raw[id]!==''&&(!Number.isFinite(Number(raw[id]))||Number(raw[id])<0))||!Number.isInteger(Number(paxCount))||Number(paxCount)<0){
    $('massResult').className='result-card empty';$('massResult').textContent='Заполни массу пустого самолёта, масло, экипаж, топливо и количество пассажиров. Массы должны быть неотрицательными числами в килограммах.';return;
  }
  const v=Object.fromEntries(massIds.map(id=>[id,raw[id]===''?0:Number(raw[id])]));
  const total=massIds.reduce((sum,id)=>sum+v[id],0);
  const commercial=v.paxMass+v.baggageMass+v.cargoMass;
  const cg=cgRaw===''?null:Number(cgRaw);
  if(cgRaw!==''&&(!Number.isFinite(cg)||cg<0||cg>100)){$('massResult').className='result-card empty';$('massResult').textContent='Проверь значение центровки: введи результат центровочного графика в % САХ.';return;}
  const checks=[];
  checks.push(total<=5500?'Масса не превышает общий предел 5500 кг из РЛЭ.':`Превышен предел 5500 кг на ${(total-5500).toFixed(0)} кг.`);
  checks.push(commercial<=1500?'Коммерческая загрузка не превышает 1500 кг.':`Коммерческая загрузка превышает 1500 кг на ${(commercial-1500).toFixed(0)} кг.`);
  checks.push(Number(paxCount)<=12?'Количество пассажиров не превышает 12.':'Количество пассажиров превышает 12.');
  if(cg===null)checks.push('Центровка не проверена: внеси значение, полученное по центровочному графику именно этого борта.');
  else if(cg<17.2||cg>33)checks.push(`Центровка ${cg.toFixed(1)} % САХ вне пределов 17,2–33 % САХ для колёсного шасси.`);
  else if(cg<23||cg>28)checks.push(`Центровка ${cg.toFixed(1)} % САХ в допустимых пределах, но вне рекомендуемого диапазона 23–28 % САХ.`);
  else checks.push(`Центровка ${cg.toFixed(1)} % САХ внутри рекомендуемого диапазона 23–28 % САХ.`);
  const issues=checks.filter(x=>/Превышен|превышает|вне пределов|не проверена/.test(x));
  $('massResult').className='result-card';
  $('massResult').innerHTML=`<div class="result-title">Итог загрузки — арифметическая проверка</div><div class="mass-summary"><div class="metric"><small>Расчётная масса</small><strong>${total.toFixed(0)} кг</strong></div><div class="metric"><small>Коммерческая загрузка</small><strong>${commercial.toFixed(0)} кг</strong></div></div><div class="status-line ${issues.length?'warn':'good'}">${checks.map(x=>`<p>• ${x}</p>`).join('')}</div><div class="result-note">Не является разрешением на вылет. Не учитывает возможные более строгие ограничения конкретного самолёта, аэродрома, состояния ВПП, температуры, высоты и других условий. Значение центровки введено вручную по ЦГ; программа его не рассчитывает.</div>`;
});

// Multi-leg Navigation Log. All performance inputs are supplied by the pilot.
const routeState = { legs: [newLeg()] };
function newLeg(){ return {from:'',to:'',distance:'',track:'',variation:'',windDir:'',windSpeed:'',altitude:'',note:''}; }
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function renderLegs(){
  $('routeLegCount').textContent = `${routeState.legs.length} ${routeState.legs.length===1?'участок':routeState.legs.length<5?'участка':'участков'}`;
  $('routeLegs').innerHTML = routeState.legs.map((l,i)=>`<article class="leg-card" data-leg="${i}">
    <div class="leg-head"><b>Участок ${i+1}</b>${routeState.legs.length>1?`<button type="button" data-remove-leg="${i}">Удалить</button>`:''}</div>
    <div class="form-grid">
      <div class="field"><label>От точки</label><input data-field="from" value="${esc(l.from)}" placeholder="Кучаны"></div>
      <div class="field"><label>До точки</label><input data-field="to" value="${esc(l.to)}" placeholder="Поворотная точка"></div>
      <div class="field"><label>Расстояние, км</label><input data-field="distance" type="number" min="0" step="0.1" value="${esc(l.distance)}" placeholder="км"></div>
      <div class="field"><label>Истинный путевой угол, °</label><input data-field="track" type="number" min="0" max="360" step="1" value="${esc(l.track)}" placeholder="0–360"></div>
      <div class="field"><label>Магнитное склонение, ° <span class="optional">В + / З −</span></label><input data-field="variation" type="number" step="0.1" value="${esc(l.variation)}" placeholder="Например, +10 или −5"></div>
      <div class="field"><label>Ветер ОТ, °</label><input data-field="windDir" type="number" min="0" max="360" step="1" value="${esc(l.windDir)}" placeholder="0–360"></div>
      <div class="field"><label>Скорость ветра, км/ч</label><input data-field="windSpeed" type="number" min="0" step="0.1" value="${esc(l.windSpeed)}" placeholder="0 если штиль"></div>
      <div class="field"><label>Высота / эшелон</label><input data-field="altitude" value="${esc(l.altitude)}" placeholder="По плану"></div>
    </div>
    <label>Примечание / контрольная точка</label><input data-field="note" value="${esc(l.note)}" placeholder="Ориентир, частота, особенность участка">
    <div class="leg-result" id="legPreview${i}">Параметры участка будут рассчитаны после заполнения.</div>
  </article>`).join('');
  document.querySelectorAll('[data-leg]').forEach(card=>card.querySelectorAll('[data-field]').forEach(input=>input.addEventListener('input',()=>{routeState.legs[Number(card.dataset.leg)][input.dataset.field]=input.value;})));
  document.querySelectorAll('[data-remove-leg]').forEach(btn=>btn.addEventListener('click',()=>{routeState.legs.splice(Number(btn.dataset.removeLeg),1);renderLegs();}));
}
function readRouteInputs(){
  document.querySelectorAll('[data-leg]').forEach(card=>card.querySelectorAll('[data-field]').forEach(input=>{routeState.legs[Number(card.dataset.leg)][input.dataset.field]=input.value;}));
}
$('addLeg').addEventListener('click',()=>{readRouteInputs();routeState.legs.push(newLeg());renderLegs();});
function routeNumber(value, fallback=null){if(value===undefined||value===null||String(value).trim()==='')return fallback;const n=Number(value);return Number.isFinite(n)?n:NaN;}
function calculateLeg(l,tas,flow){
  const distance=routeNumber(l.distance), track=routeNumber(l.track), variation=routeNumber(l.variation,0);
  const wd=routeNumber(l.windDir,0), ws=routeNumber(l.windSpeed,0);
  if([distance,track,variation,wd,ws].some(Number.isNaN)||distance<=0||track<0||track>360||wd<0||wd>360||ws<0) throw new Error('Проверь расстояние, углы и ветер: значения должны быть в допустимом диапазоне.');
  const rad=Math.PI/180, tr=((track%360)+360)%360, windTo=(wd+180)%360;
  const rel=(windTo-tr)*rad;
  const along=ws*Math.cos(rel), cross=ws*Math.sin(rel);
  if(Math.abs(cross)>=tas) throw new Error('Боковая составляющая ветра равна или превышает TAS — векторное решение для заданных данных невозможно.');
  const wca=Math.asin(-cross/tas)/rad;
  const gs=tas*Math.cos(wca)+along;
  if(gs<=0) throw new Error('Расчётная путевая скорость не положительна. Проверь исходные данные.');
  const trueHeading=(tr+wca+360)%360;
  const magneticHeading=(trueHeading-variation+360)%360;
  const hours=distance/gs, fuel=flow===null?null:flow*hours;
  return {distance,track:tr,variation,wd,ws,along,cross,wca,gs,trueHeading,magneticHeading,hours,fuel};
}
function showRouteCalculation(){
  readRouteInputs();
  const tas=routeNumber($('routeTas').value), flow=routeNumber($('routeFlow').value), onboard=routeNumber($('routeFuel').value), reserve=routeNumber($('routeReserve').value);
  if(tas===null||tas<=0||Number.isNaN(tas)){ $('routeResult').className='result-card empty';$('routeResult').textContent='Введи положительную TAS в км/ч по выбранному режиму.';return; }
  if(flow!==null&&(Number.isNaN(flow)||flow<0)){ $('routeResult').className='result-card empty';$('routeResult').textContent='Проверь расход топлива: значение должно быть неотрицательным.';return; }
  if(onboard!==null&&(Number.isNaN(onboard)||onboard<0)||reserve!==null&&(Number.isNaN(reserve)||reserve<0)){ $('routeResult').className='result-card empty';$('routeResult').textContent='Проверь количество топлива и резерв.';return; }
  try{
    const rows=routeState.legs.map((l,i)=>({l,i,c:calculateLeg(l,tas,flow)}));
    let totalTime=0,totalFuel=0,totalDistance=0,remaining=onboard;
    const table=rows.map(({l,i,c})=>{
      totalTime+=c.hours;totalDistance+=c.distance; if(c.fuel!==null)totalFuel+=c.fuel;
      if(remaining!==null&&c.fuel!==null)remaining-=c.fuel;
      const from=l.from||`Точка ${i+1}`,to=l.to||`Точка ${i+2}`;
      $('legPreview'+i).textContent=`${fmt(c.gs,1)} км/ч GS · ${fmt(c.trueHeading,0)}° ИК · ${fmt(c.magneticHeading,0)}° МК · ${Math.floor(c.hours*60)} мин · ${c.fuel===null?'расход не задан':fmt(c.fuel,1)+' л'}`;
      return `<tr><td>${esc(from)} → ${esc(to)}</td><td>${fmt(c.distance,1)}</td><td>${fmt(c.track,0)}°</td><td>${fmt(c.trueHeading,0)}°</td><td>${fmt(c.magneticHeading,0)}°</td><td>${fmt(c.gs,1)}</td><td>${Math.round(c.hours*60)} мин</td><td>${c.fuel===null?'—':fmt(c.fuel,1)}</td></tr>`;
    }).join('');
    const fuelKnown=flow!==null, totalMinutes=Math.round(totalTime*60), reserveKnown=reserve!==null&&remaining!==null&&fuelKnown;
    const reserveText=reserveKnown?`Расчётный остаток ${fmt(remaining,1)} л; плановый резерв ${fmt(reserve,1)} л. ${remaining<reserve?'Остаток меньше введённого резерва.':'Сравнение выполнено только с введённым резервом.'}`:'Для сравнения остатка с резервом укажи топливо на борту, расход и плановый резерв.';
    $('routeResult').className='result-card';
    $('routeResult').innerHTML=`<div class="result-title">Navigation Log · ${esc($('routeFrom').value||'Вылет')} — ${esc($('routeTo').value||'Посадка')}</div>
      <div class="route-table-wrap"><table class="route-table"><thead><tr><th>Участок</th><th>км</th><th>ИПУ</th><th>ИК</th><th>МК</th><th>GS</th><th>Время</th><th>Топливо, л</th></tr></thead><tbody>${table}</tbody></table></div>
      <div class="route-total"><div class="metric"><small>Общее расстояние</small><strong>${fmt(totalDistance,1)} км</strong></div><div class="metric"><small>Расчётное время</small><strong>${Math.floor(totalMinutes/60)} ч ${totalMinutes%60} мин</strong></div><div class="metric"><small>Топливо по участкам</small><strong>${fuelKnown?fmt(totalFuel,1)+' л':'—'}</strong></div><div class="metric"><small>Расчётный остаток</small><strong>${remaining!==null&&fuelKnown?fmt(remaining,1)+' л':'—'}</strong></div></div>
      <div class="result-note">${esc(reserveText)} Время и топливо рассчитаны для постоянной TAS, ветра и расхода на каждом участке. Набор/снижение, руление, запуск, ожидание, обходы, изменение режима и дополнительные резервы не включены. ИК/МК — расчётные направления для удержания заданного ИПУ в модели ветра.</div>`;
  }catch(err){$('routeResult').className='result-card empty';$('routeResult').textContent=err.message;}
}
$('calcRoute').addEventListener('click',showRouteCalculation);
function routePayload(){readRouteInputs();return {from:$('routeFrom').value,to:$('routeTo').value,fuel:$('routeFuel').value,reserve:$('routeReserve').value,tas:$('routeTas').value,flow:$('routeFlow').value,legs:routeState.legs};}
$('saveRoute').addEventListener('click',()=>{localStorage.setItem('an2_navigation_log',JSON.stringify(routePayload()));$('routeResult').className='result-card';$('routeResult').textContent='План маршрута сохранён на этом устройстве.';});
$('loadRoute').addEventListener('click',()=>{const saved=localStorage.getItem('an2_navigation_log');if(!saved){$('routeResult').className='result-card empty';$('routeResult').textContent='Сохранённый план не найден на этом устройстве.';return;}try{const p=JSON.parse(saved);$('routeFrom').value=p.from||'';$('routeTo').value=p.to||'';$('routeFuel').value=p.fuel??'';$('routeReserve').value=p.reserve??'';$('routeTas').value=p.tas??'';$('routeFlow').value=p.flow??'';routeState.legs=Array.isArray(p.legs)&&p.legs.length?p.legs:[newLeg()];renderLegs();$('routeResult').className='result-card empty';$('routeResult').textContent='План загружен. Нажми «Рассчитать весь маршрут» для пересчёта.';}catch(e){$('routeResult').className='result-card empty';$('routeResult').textContent='Не удалось прочитать сохранённый план.';}});
$('clearRoute').addEventListener('click',()=>{if(!confirm('Очистить текущий маршрут?'))return;$('routeFrom').value='';$('routeTo').value='';$('routeFuel').value='';$('routeReserve').value='';$('routeTas').value='';$('routeFlow').value='';routeState.legs=[newLeg()];renderLegs();$('routeResult').className='result-card empty';$('routeResult').textContent='Маршрут очищен.';});
renderLegs();
