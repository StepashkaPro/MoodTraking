// ============================================================
// 1. ДАННЫЕ ОПРОСА
// ============================================================
const questions = [
  { id:'q1', text:'Как настроение сегодня?', options:[
    {label:'Отлично',   score:+2},
    {label:'Хорошо',    score:+1},
    {label:'Нормально', score: 0},
    {label:'Плохо',     score:-1},
    {label:'Ужасно',    score:-2}
  ]},
  { id:'q2', text:'Как вы сегодня спали?', options:[
    {label:'Отлично',   score:+2},
    {label:'Хорошо',    score:+1},
    {label:'Нормально', score: 0},
    {label:'Плохо',     score:-1},
    {label:'Ужасно',    score:-2}
  ]},
  { id:'q3', text:'Как прошёл ваш день?', options:[
    {label:'Отлично',   score:+2},
    {label:'Хорошо',    score:+1},
    {label:'Нормально', score: 0},
    {label:'Плохо',     score:-1},
    {label:'Ужасно',    score:-2}
  ]},
  { id:'q3', text:'Как вы себя чувствуете?', options:[
    {label:'Отлично',   score:+2},
    {label:'Хорошо',    score:+1},
    {label:'Нормально', score: 0},
    {label:'Плохо',     score:-1},
    {label:'Ужасно',    score:-2}
  ]}
];

// ============================================================
// 2. СОСТОЯНИЕ
// ============================================================
let answers      = {};
let currentIndex = 0;
let moodCounter  = 0;

// ============================================================
// 3. ЭЛЕМЕНТЫ
// ============================================================
const $ = (id) => document.getElementById(id)

const authDialog = $('authDialog');
const authForm = $('authForm');
const authError = $('authError');
const surveyDialog = $('surveyDialog');
const survey = $('survey');
const progressText = $('progressText');
const resultDialog = $('resultDialog');
const resultText = $('resultText');
const resultDetails = $('resultDetails');
const resultClose = $('resultCloseBtn');
const app = $('app');
const logoutBtn = $('logoutBtn');
const retakeSurveyBtn = $('retakeSurveyBtn');

// ============================================================
// 4. СТАРТ
// ============================================================
const savedUserId = localStorage.getItem('userId');

if (savedUserId) {
  // Пользователь уже входил. Проверяем, проходил ли он опрос сегодня.
  fetch(`http://localhost:3000/api/check/${savedUserId}`)
    .then(res => res.json())
    .then(data => {
      if (data.completed) {
        app.classList.remove('hidden');
        initSiteData();
      } else {
        startSurvey();
      }
    })
    .catch(err => {
      console.error('Ошибка проверки статуса:', err);
      startSurvey();
    });
} else {
  authDialog.showModal();
}

// ============================================================
// 5. ВХОД
// ============================================================
authForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const login    = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value;

  if (!login || password.length < 4) {
    authError.textContent = 'Введите логин и пароль (мин. 4 символа)';
    return;
  }

  localStorage.setItem('userId', login);
  authError.textContent = '';
  authDialog.close();

  // Спрашиваем у сервера, пройден ли опрос сегодня
  try {
    const res = await fetch(`http://localhost:3000/api/check/${login}`);
    const data = await res.json();

    if (data.completed) {
      // Опрос уже пройден сегодня — сразу показываем сайт
      app.classList.remove('hidden');
      initSiteData();
    } else {
      // Опроса нет — запускаем его
      startSurvey();
    }
  } catch (err) {
    console.error('Не удалось проверить статус:', err);
    startSurvey(); // На случай ошибки сети — просто запускаем опрос
  }
});

// ============================================================
// 6. ОПРОС
// ============================================================
function startSurvey() {
  currentIndex = 0;
  moodCounter  = 0;
  answers      = {};
  if (!surveyDialog.open) surveyDialog.showModal();
  renderQuestion();
}

function renderQuestion() {
  survey.innerHTML = '';
  progressText.textContent = `Вопрос ${currentIndex + 1} из ${questions.length}`;

  if (currentIndex >= questions.length) {
    showResult();
    return;
  }

  const q = questions[currentIndex];
  const block = document.createElement('div');
  block.className = 'question';

  const title = document.createElement('h3');
  title.textContent = q.text;
  block.appendChild(title);

  q.options.forEach(option => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = option.label;

    if (option.score > 0)      btn.classList.add('score-positive');
    else if (option.score < 0) btn.classList.add('score-negative');
    else                       btn.classList.add('score-neutral');

    btn.addEventListener('click', () => {
      answers[q.id] = { label: option.label, score: option.score };
      moodCounter  += option.score;
      currentIndex++;
      renderQuestion();
    });

    block.appendChild(btn);
  });

  survey.appendChild(block);
}

// ============================================================
// 7. РЕЗУЛЬТАТ (и сохранение на сервер)
// ============================================================
async function showResult() {
  console.log('userId:', localStorage.getItem('userId'));
  // Отправка на сервер
  try {
    await fetch('http://localhost:3000/api/results', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId:  localStorage.getItem('userId'),
        score:   moodCounter,
        answers: answers
      })
    });
  } catch (err) {
    console.error('Не удалось сохранить результат:', err);
  }

  const m = moodLabel(moodCounter);

  if (resultText) {
    resultText.innerHTML =
      `<span style="color:${m.color}">${m.text}</span><br>` +
      `Счётчик настроения: <strong>${moodCounter}</strong>`;
  }
  

  // Переключаем диалоги
  surveyDialog.addEventListener('close', function onClosed() {
    surveyDialog.removeEventListener('close', onClosed);
    if (resultDialog && !resultDialog.open) resultDialog.showModal();
  });
  surveyDialog.close();
}

function moodLabel(value) {
  if (value >= 4)  return { text: 'Отличное настроение 🌟', color: '#2ecc71' };
  if (value >= 1)  return { text: 'Хорошее настроение 🙂',   color: '#27ae60' };
  if (value === 0) return { text: 'Нейтрально 😐',           color: '#7f8c8d' };
  if (value >= -3) return { text: 'Так себе 😕',             color: '#e67e22' };
  return              { text: 'Плохое настроение 😢',        color: '#e74c3c' };
}

// ============================================================
// 8. ЗАКРЫТИЕ РЕЗУЛЬТАТА → показ сайта + загрузка данных
// ============================================================
if (resultClose) {
  resultClose.addEventListener('click', () => resultDialog.close());
}

if (resultDialog) {
  resultDialog.addEventListener('close', () => {
    app.classList.remove('hidden');
    initSiteData();
  });
}

// ============================================================
// 9. ДАННЫЕ САЙТА (график + календарь)
// ============================================================
let calendarInstance = null;
let chartInstance    = null;

async function initSiteData() {
  const userId = localStorage.getItem('userId');
  if (!userId) return;

  const monthInput = $('statsMonth');
  if (monthInput && !monthInput.value) {
    const now = new Date();
    monthInput.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }

  if (monthInput) monthInput.onchange = () => loadStats(monthInput.value);

  await loadStats(monthInput.value);
  
  // Ждем загрузки истории и передаем её в блок "Сегодня"
  const history = await loadCalendar(); 
  updateTodayMood(history);
}

// ---------- Статистика + график ----------
const MOOD_GROUPS = [
  { key: 'excellent', label: 'Отлично',   color: '#2ecc71' },
  { key: 'good',      label: 'Хорошо',    color: '#27ae60' },
  { key: 'normal',    label: 'Нормально', color: '#7f8c8d' },
  { key: 'bad',       label: 'Плохо',     color: '#e67e22' },
  { key: 'terrible',  label: 'Ужасно',    color: '#e74c3c' }
];

async function loadStats(month) {
  const userId = localStorage.getItem('userId');
  if (!userId || !month) return;

  let data;
  try {
    const res = await fetch(`http://localhost:3000/api/stats/${userId}?month=${month}`);
    data = await res.json();
  } catch (err) {
    console.error('Не удалось загрузить статистику:', err);
    return;
  }

  const { groups, total } = data;

  // Список
  const list = $('statsList');
  list.innerHTML = '';
  MOOD_GROUPS.forEach(g => {
    const li = document.createElement('li');
    li.style.setProperty('--dot-color', g.color);
    li.textContent = `${g.label}: ${groups[g.key] || 0}`;
    list.appendChild(li);
  });
  if (total === 0) {
    const li = document.createElement('li');
    li.style.color = '#888';
    li.textContent = 'Нет записей за этот месяц';
    list.appendChild(li);
  }

  // Диаграмма
  const ctx = $('moodChart').getContext('2d');

  if (chartInstance) {
    chartInstance.data.datasets[0].data = MOOD_GROUPS.map(g => groups[g.key] || 0);
    chartInstance.update();
    return;
  }

  chartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: MOOD_GROUPS.map(g => g.label),
      datasets: [{
        data: MOOD_GROUPS.map(g => groups[g.key] || 0),
        backgroundColor: MOOD_GROUPS.map(g => g.color),
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '65%',
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: { label: (c) => ` ${c.label}: ${c.parsed}` }
        }
      }
    }
  });
}

// ---------- Календарь ----------
function colorByScore(score) {
  if (score >= 4)  return '#2ecc71';
  if (score >= 1)  return '#27ae60';
  if (score === 0) return '#7f8c8d';
  if (score >= -3) return '#e67e22';
  return '#e74c3c';
}

async function loadCalendar() {
  const userId = localStorage.getItem('userId');
  if (!userId) return;

  let history;
  try {
    const res = await fetch(`http://localhost:3000/api/history/${userId}`);
    history = await res.json();
  } catch (err) {
    console.error('Не удалось загрузить историю:', err);
    return [];
  }

    // Функция для получения смайлика по баллам
  const getEmojiByScore = (score) => {
    if (score >= 4)  return '😄';
    if (score >= 1)  return '🙂';
    if (score === 0) return '😐';
    if (score >= -3) return '😠';
    return '😡';
  };

  const events = history.map(r => {
    const emoji = getEmojiByScore(r.score);
    return {
      title: emoji, 
      start: r.date,
      allDay: true,
      // Оставляем цветную плашку, чтобы смайлик лучше читался на белом фоне
      backgroundColor: colorByScore(r.score),
      borderColor:     colorByScore(r.score),
      textColor:       '#ffffff',
      extendedProps: { score: r.score } 
    };
  });

  if (calendarInstance) {
    calendarInstance.removeAllEvents();
    calendarInstance.addEventSource(events);
  } else {
    calendarInstance = new FullCalendar.Calendar($('calendar'), {
      initialView: 'dayGridMonth',
      locale: 'ru',
      firstDay: 1,
      timeZone: 'local',
      headerToolbar: {
        left:   'prev,next today',
        center: 'title',
        right:  'dayGridMonth'
      },
      height: 'auto',
      events,
      eventClick: (info) => {
        alert(`Дата: ${info.event.startStr}\nСчётчик: ${info.event.title}`);
      }
    });
    calendarInstance.render();
  }

  return history; // Возвращаем историю для блока "Сегодня"
}

// ============================================================
// 10. БЛОК «СЕГОДНЯШНЕЕ НАСТРОЕНИЕ»
// ============================================================
function updateTodayMood(history) {
  const emojiEl = $('todayEmoji');
  const labelEl = $('todayLabel');
  const section = $('todayMoodSection');

  if (!emojiEl || !labelEl || !section) return;

  // Получаем сегодняшнюю дату в локальном формате YYYY-MM-DD
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  // Ищем запись за сегодня
  const todayEntry = history.find(r => r.date === todayStr);

  // Если записи нет
  if (!todayEntry) {
    emojiEl.textContent = '❓';
    labelEl.textContent = 'Опрос ещё не пройден';
    labelEl.className = '';
    return;
  }

  const score = todayEntry.score;
  
  // Определяем смайлик, текст и класс цвета
  let emoji = '😐';
  let text  = 'Нейтральное';
  let cls   = 'mood-normal';

  if (score >= 4) {
    emoji = '😄'; text = 'Отличное';  cls = 'mood-excellent';
  } else if (score >= 1) {
    emoji = '🙂'; text = 'Хорошее';   cls = 'mood-good';
  } else if (score === 0) {
    emoji = '😐'; text = 'Нейтральное'; cls = 'mood-normal';
  } else if (score >= -3) {
    emoji = '😠'; text = 'Плохое';     cls = 'mood-bad';
  } else {
    emoji = '😡'; text = 'Ужасное';    cls = 'mood-terrible';
  }

  // Обновляем DOM
  emojiEl.textContent = emoji;
  
  // Формируем текст: "Ужасное (-6)"
  labelEl.textContent = text; 
  
  // Устанавливаем класс цвета
  labelEl.className = cls;
}

// ============================================================
// 11. НОВАЯ КНОПКА «ПРОЙТИ ОПРОС ПОВТОРНО»
// ============================================================
if (retakeSurveyBtn) {
  retakeSurveyBtn.addEventListener('click', () => {
    startSurvey();
  });
}

// ============================================================
// 12. ВЫХОД
// ============================================================
logoutBtn.addEventListener('click', () => {
  localStorage.removeItem('userId');

  // Сбрасываем UI-состояние
  app.classList.add('hidden');
  survey.innerHTML = '';
  answers      = {};
  currentIndex = 0;
  moodCounter  = 0;

  // Сбрасываем визуализации
  if (chartInstance)    { chartInstance.destroy();    chartInstance = null; }
  if (calendarInstance) { calendarInstance.destroy(); calendarInstance = null; }

  // Чистим поля входа
  $('username').value = '';
  $('password').value = '';
  authError.textContent = '';

  if (!authDialog.open) authDialog.showModal();
});