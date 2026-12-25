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
