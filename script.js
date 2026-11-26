// ---------- Данные ----------
const questions = [
  { id:'q1', text:'Как настроение сегодня?', options:[
    {label:'Отлично',   score:+2},
    {label:'Хорошо',    score:+1},
    {label:'Нормально', score: 0},
    {label:'Плохо',     score:-1},
    {label:'Ужасно',    score:-2}
  ]},
  { id:'q2', text:'Как спали?', options:[
    {label:'Выспался',  score:+2},
    {label:'Нормально', score: 0},
    {label:'Мало спал', score:-2}
  ]},
  { id:'q3', text:'Уровень энергии?', options:[
    {label:'Высокий', score:+2},
    {label:'Средний', score: 0},
    {label:'Низкий',  score:-2}
  ]}
];

// ---------- Состояние ----------
let answers      = {};
let currentIndex = 0;
let moodCounter  = 0;

// ---------- Элементы ----------
const authDialog = document.getElementById('authDialog');
const authForm = document.getElementById('authForm');
const authError = document.getElementById('authError');
const surveyDialog = document.getElementById('surveyDialog');
const survey = document.getElementById('survey');
const progressText = document.getElementById('progressText');
const resultDialog = document.getElementById('resultDialog');
const resultText = document.getElementById('resultText');
const resultDetails= document.getElementById('resultDetails');
const resultClose = document.getElementById('resultCloseBtn');
const app = document.getElementById('app');
const logoutBtn = document.getElementById('logoutBtn');

// ---------- Старт ----------
authDialog.showModal();

// ---------- Вход (имитация) ----------
authForm.addEventListener('submit', (e) => {
  e.preventDefault();

  const login    = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value;

  if (!login || password.length < 4) {
    authError.textContent = 'Введите логин и пароль (мин. 4 символа)';
    return;
  }

  authError.textContent = '';
  authDialog.close();
  startSurvey();
});

// ---------- Опрос ----------
function startSurvey() {
  currentIndex = 0;
  moodCounter  = 0;
  answers      = {};
  if (!surveyDialog.open) surveyDialog.showModal();
  renderQuestion();
}

function renderQuestion() {
  survey.innerHTML = '';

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

// ---------- Результат ----------
function showResult() {
  const m = moodLabel(moodCounter);

  resultText.innerHTML =
    `<span style="color:${m.color}">${m.text}</span><br>`

  surveyDialog.close();
  if (!resultDialog.open) resultDialog.showModal();
}

function moodLabel(value) {
  if (value >= 4)  return { text: 'Отличное настроение 🌟', color: '#2ecc71' };
  if (value >= 1)  return { text: 'Хорошее настроение 🙂',   color: '#27ae60' };
  if (value === 0) return { text: 'Нейтрально 😐',           color: '#7f8c8d' };
  if (value >= -3) return { text: 'Так себе 😕',             color: '#e67e22' };
  return              { text: 'Плохое настроение 😢',        color: '#e74c3c' };
}

// ---------- Закрытие результата → показ сайта ----------
resultClose.addEventListener('click', () => {
  resultDialog.close();
});

resultDialog.addEventListener('close', () => {
  app.classList.remove('hidden');
});

// ---------- Выход ----------
logoutBtn.addEventListener('click', () => {
  app.classList.add('hidden');
  survey.innerHTML = '';
  answers      = {};
  currentIndex = 0;
  moodCounter  = 0;

  document.getElementById('username').value = '';
  document.getElementById('password').value = '';
  authError.textContent = '';

  if (!authDialog.open) authDialog.showModal();
});