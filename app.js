// Координаты по умолчанию (Набережные Челны) или сохранённые координаты посетителя
let COORDS = JSON.parse(localStorage.getItem('cal_coords')) || { lat: 55.7436, lon: 52.3958 };

const FIXED_HOLIDAYS = {
  "01-01": "Новый год",
  "01-07": "Рождество Христово",
  "01-14": "Старый Новый год • Обрезание Господне",
  "01-19": "Крещение Господне (Богоявление)",
  "01-25": "Татьянин день (День студента)",
  "02-15": "Сретение Господне",
  "02-23": "День защитника Отечества",
  "03-08": "Международный женский день",
  "04-07": "Благовещение Пресвятой Богородицы",
  "04-12": "День космонавтики",
  "05-01": "Праздник Весны и Труда",
  "05-09": "День Победы",
  "06-01": "День защиты детей",
  "06-12": "День России",
  "06-22": "День памяти и скорби",
  "07-07": "Рождество Иоанна Предтечи (Иван Купала)",
  "07-08": "День семьи, любви и верности",
  "07-12": "День святых апостолов Петра и Павла",
  "07-28": "День Крещения Руси",
  "08-02": "Ильин день • День ВДВ",
  "08-14": "Медовый Спас (Происхождение Честных Древ)",
  "08-19": "Преображение Господне (Яблочный Спас)",
  "08-22": "День Государственного флага РФ",
  "08-28": "Успение Пресвятой Богородицы",
  "08-29": "Ореховый Спас",
  "09-01": "День знаний",
  "09-11": "Усекновение главы Иоанна Предтечи",
  "09-21": "Рождество Пресвятой Богородицы",
  "09-27": "Воздвижение Креста Господня",
  "10-05": "День учителя",
  "10-14": "Покров Пресвятой Богородицы",
  "11-04": "День народного единства • Казанской иконы Божией Матери",
  "12-04": "Введение во храм Пресвятой Богородицы",
  "12-19": "День святителя Николая Чудотворца",
  "12-31": "Канун Нового года"
};

function getHolidaysForDate(date) {
  const k = keyOf(date);
  const list = [];
  if (FIXED_HOLIDAYS[k]) list.push(FIXED_HOLIDAYS[k]);

  const y = date.getFullYear();
  const a = y % 19, b = y % 4, c = y % 7;
  const d = (19 * a + 15) % 30;
  const e = (2 * b + 4 * c + 6 * d + 6) % 7;
  const easter = new Date(y, 2, 22 + d + e + 13);

  const diffDays = Math.round((new Date(y, date.getMonth(), date.getDate()) - easter) / 86400000);
  if (diffDays === -7) list.push("Вход Господень в Иерусалим (Вербное воскресенье)");
  if (diffDays === 0)  list.push("Светлое Христово Воскресение (Пасха)");
  if (diffDays === 39) list.push("Вознесение Господне");
  if (diffDays === 49) list.push("День Святой Троицы (Пятидесятница)");

  return list.join(" • ");
}

function parseRawOmens(rawText) {
  const db = {};
  if (!rawText) return db;
  const monthMap = {
    'января':'01','февраля':'02','марта':'03','апреля':'04','мая':'05','июня':'06',
    'июля':'07','августа':'08','сентября':'09','октября':'10','ноября':'11','декабря':'12'
  };
  let currentKey = null;
  for (let line of rawText.split(/\r?\n/)) {
    line = line.trim();
    if (!line) continue;
    const match = line.match(/^(\d{1,2})\s+(января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)\.\s*(.*)$/i);
    if (match) {
      currentKey = `${monthMap[match[2].toLowerCase()]}-${match[1].padStart(2, '0')}`;
      db[currentKey] = match[3];
    } else if (currentKey) {
      db[currentKey] += '\n' + line;
    }
  }
  return db;
}

const OMEN_DB = parseRawOmens(typeof RAW_OMENS_TEXT !== 'undefined' ? RAW_OMENS_TEXT : '');
const keyOf = d => `${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

function getSunAstro(date) {
  const rad = Math.PI/180, deg = 180/Math.PI;
  const dayOfYear = Math.floor((date - new Date(date.getFullYear(),0,0)) / 86400000);
  const g = (2*Math.PI/365)*(dayOfYear-1);
  const eq = 229.18*(0.000075+0.001868*Math.cos(g)-0.032077*Math.sin(g)-0.014615*Math.cos(2*g)-0.040849*Math.sin(2*g));
  const decl = 0.006918-0.399912*Math.cos(g)+0.070257*Math.sin(g)-0.006758*Math.cos(2*g)+0.000907*Math.sin(2*g);
  const cosHa = (Math.cos(90.833*rad)/(Math.cos(COORDS.lat*rad)*Math.cos(decl))) - Math.tan(COORDS.lat*rad)*Math.tan(decl);
  if (cosHa >= -1 && cosHa <= 1) {
    const ha = Math.acos(cosHa)*deg, tz = -date.getTimezoneOffset()/60;
    const sRise = 720 - 4*(COORDS.lon+ha) - eq + tz*60;
    const sSet  = 720 - 4*(COORDS.lon-ha) - eq + tz*60;
    const fmt = m => { m=(m+1440)%1440; return `${String(Math.floor(m/60)).padStart(2,'0')}:${String(Math.floor(m%60)).padStart(2,'0')}`; };
    return {
      rise: fmt(sRise),
      set: fmt(sSet),
      length: `${Math.floor((sSet-sRise)/60)} ч ${Math.floor((sSet-sRise)%60)} м`
    };
  }
  return { rise:'—', set:'—', length:'—' };
}

const months = ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
function buildHTML(d) {
  const k = keyOf(d), sun = getSunAstro(d);
  const holidayText = getHolidaysForDate(d);
  const isRedDay = d.getDay() === 0 || d.getDay() === 6 || Boolean(holidayText);

  return `<div class="sheet-inner ${isRedDay ? 'weekend' : ''}">
    <div class="year">${d.getFullYear()}</div>
    <div class="omen">
      <b>НАРОДНЫЕ ПРИМЕТЫ</b>
      <textarea readonly>${OMEN_DB[k] || 'На этот день примета не записана.'}</textarea>
    </div>
    <div class="astro">
      <table>
        <caption>☀ СОЛНЦЕ</caption>
        <tr><th>Восход</th><th>Заход</th><th>Долгота дня</th></tr>
        <tr><td>${sun.rise}</td><td>${sun.set}</td><td>${sun.length}</td></tr>
      </table>
    </div>
    <div class="holiday">${holidayText}</div>
    <div class="bottom-date">
      <div class="date-block"><div class="month">${months[d.getMonth()]}</div><div class="day">${d.getDate()}</div></div>
      <div class="weekday">${d.toLocaleString('ru',{weekday:'long'})}</div>
    </div>
  </div>`;
}

let cur = new Date(), anim = false;
const calEl = document.querySelector('.calendar');
const topEl = document.getElementById('sheetTop');
const underEl = document.getElementById('sheetUnder');

function render() {
  topEl.innerHTML = buildHTML(cur);
  underEl.innerHTML = buildHTML(new Date(cur.getTime() + 86400000));
  // Чтобы прокрутка длинной приметы колёсиком мыши или пальцем не отрывала листок
  topEl.querySelector('.omen').onclick = e => e.stopPropagation();
}

function tearNext() {
  if (anim) return; anim = true;
  calEl.classList.add('is-tearing');
  topEl.classList.add('tearing');

  setTimeout(() => {
    cur = new Date(cur.getTime() + 86400000);
    topEl.style.transition = 'none';
    underEl.style.transition = 'none';
    topEl.classList.remove('tearing');
    calEl.classList.remove('is-tearing');
    render();
    void topEl.offsetWidth;
    topEl.style.transition = '';
    underEl.style.transition = '';
    anim = false;
  }, 650);
}

topEl.onclick = tearNext;
document.getElementById('nextBtn')?.addEventListener('click', tearNext);
document.getElementById('prevBtn')?.addEventListener('click', () => { cur = new Date(cur.getTime() - 86400000); render(); });
document.getElementById('todayBtn')?.addEventListener('click', () => { cur = new Date(); render(); });

// Автоопределение геопозиции пользователя
const geoBtn = document.getElementById('geoBtn');
geoBtn?.addEventListener('click', () => {
  if (!navigator.geolocation) return alert('Геолокация не поддерживается вашим браузером.');
  geoBtn.textContent = '⏳ Поиск...';
  navigator.geolocation.getCurrentPosition(
    pos => {
      COORDS = { lat: pos.coords.latitude, lon: pos.coords.longitude };
      localStorage.setItem('cal_coords', JSON.stringify(COORDS));
      geoBtn.textContent = '📍 Обновлено';
      render();
      setTimeout(() => geoBtn.textContent = '📍 Моё место', 2000);
    },
    () => {
      geoBtn.textContent = '📍 Моё место';
      alert('Не удалось определить местоположение. Проверьте разрешения браузера.');
    }
  );
});

render();

