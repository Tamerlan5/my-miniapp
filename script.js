// ===== Config =====
const TARGET_DATE = new Date('2026-12-25T00:00:00');

const INTRO_TEXTS = [
  { text: 'Ты здесь.', delay: 2200 },
  { text: 'Не случайно.', delay: 2400 },
  { text: '18 лет назад в этом мире\nпоявился человек,\nс которым человечеству\nдо сих пор приходится считаться.', delay: 4200 },
  { text: 'Его зовут Арсений.', delay: 2800, grand: true },
  { text: 'И сегодня мы собрались\nне просто так.', delay: 2800 },
  { text: 'Чтобы зафиксировать факт:\nон всё ещё с нами.', delay: 3200 },
  { text: 'И это… достижение.', delay: 2600, grand: true }
];

const QUESTIONS = [
  {
    text: 'Кто вас пригласил?',
    placeholder: 'Имя или ник',
    hint: ''
  },
  {
    text: 'Вы знаете Арсения?',
    placeholder: 'Да / Нет / Сложно сказать',
    hint: ''
  },
  {
    text: 'Как вас зовут?',
    placeholder: 'Ваше имя',
    hint: ''
  },
  {
    text: 'Назовите одну причину,\nпочему вы должны находиться здесь?',
    placeholder: 'Любая причина',
    hint: 'Можно шутить'
  }
];

// ===== State =====
let currentIntro = 0;
let currentQuestion = 0;
const answers = {};

// ===== DOM =====
const screens = {
  intro: document.getElementById('screen-intro'),
  auth: document.getElementById('screen-auth'),
  continue: document.getElementById('screen-continue'),
  story: document.getElementById('screen-story'),
  timer: document.getElementById('screen-timer')
};

const introTextEl = document.getElementById('intro-text');
const questionTextEl = document.getElementById('question-text');
const answerInput = document.getElementById('answer-input');
const authNextBtn = document.getElementById('auth-next-btn');
const inputHint = document.getElementById('input-hint');
const progressDots = document.querySelectorAll('.progress-dot');
const toStoryBtn = document.getElementById('to-story-btn');
const toTimerBtn = document.getElementById('to-timer-btn');
const storyWrapper = document.getElementById('story-wrapper');
const userGreeting = document.getElementById('user-greeting');

// ===== Helpers =====
function showScreen(name) {
  Object.values(screens).forEach(s => s.classList.remove('active'));
  screens[name].classList.add('active');
}

function isRegistered() {
  return !!localStorage.getItem('arseny_registered');
}

function saveRegistration() {
  localStorage.setItem('arseny_registered', '1');
  localStorage.setItem('arseny_answers', JSON.stringify(answers));
  localStorage.setItem('arseny_name', answers.name || '');
}

function getSavedName() {
  return localStorage.getItem('arseny_name') || '';
}

// ===== Intro Sequence =====
function startIntro() {
  showScreen('intro');
  currentIntro = 0;
  showNextIntroText();
}

function showNextIntroText() {
  if (currentIntro >= INTRO_TEXTS.length) {
    // After last text — go to auth
    setTimeout(() => {
      introTextEl.classList.remove('visible');
      setTimeout(startAuth, 700);
    }, 900);
    return;
  }

  const item = INTRO_TEXTS[currentIntro];
  introTextEl.classList.remove('visible', 'grand');
  
  setTimeout(() => {
    introTextEl.textContent = item.text;
    if (item.grand) introTextEl.classList.add('grand');
    
    // force reflow
    void introTextEl.offsetWidth;
    introTextEl.classList.add('visible');

    setTimeout(() => {
      introTextEl.classList.remove('visible');
      setTimeout(() => {
        currentIntro++;
        showNextIntroText();
      }, 700);
    }, item.delay);
  }, 400);
}

// ===== Auth =====
function startAuth() {
  showScreen('auth');
  currentQuestion = 0;
  answerInput.value = '';
  showQuestion();
}

function showQuestion() {
  const q = QUESTIONS[currentQuestion];
  
  questionTextEl.classList.remove('visible');
  authNextBtn.classList.remove('visible');
  authNextBtn.disabled = true;

  setTimeout(() => {
    questionTextEl.textContent = q.text;
    answerInput.placeholder = q.placeholder;
    inputHint.textContent = q.hint || '';
    answerInput.value = '';
    
    // Update progress
    progressDots.forEach((dot, i) => {
      dot.classList.remove('active', 'done');
      if (i < currentQuestion) dot.classList.add('done');
      if (i === currentQuestion) dot.classList.add('active');
    });

    void questionTextEl.offsetWidth;
    questionTextEl.classList.add('visible');
    
    setTimeout(() => {
      authNextBtn.classList.add('visible');
      answerInput.focus();
    }, 300);
  }, 250);
}

answerInput.addEventListener('input', () => {
  authNextBtn.disabled = answerInput.value.trim().length === 0;
});

answerInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !authNextBtn.disabled) {
    authNextBtn.click();
  }
});

authNextBtn.addEventListener('click', () => {
  const value = answerInput.value.trim();
  if (!value) return;

  // Save answer
  if (currentQuestion === 0) answers.invitedBy = value;
  if (currentQuestion === 1) answers.knowsArseniy = value;
  if (currentQuestion === 2) answers.name = value;
  if (currentQuestion === 3) answers.reason = value;

  currentQuestion++;

  if (currentQuestion >= QUESTIONS.length) {
    // Done with auth
    saveRegistration();
    questionTextEl.classList.remove('visible');
    authNextBtn.classList.remove('visible');
    setTimeout(startContinue, 600);
  } else {
    showQuestion();
  }
});

// ===== Continue (placeholder) =====
function startContinue() {
  showScreen('continue');
  const softText = document.querySelector('.soft-text');
  softText.classList.remove('visible');
  toStoryBtn.classList.remove('visible');

  setTimeout(() => {
    softText.classList.add('visible');
    setTimeout(() => {
      toStoryBtn.classList.add('visible');
    }, 400);
  }, 200);
}

toStoryBtn.addEventListener('click', () => {
  startStory();
});

// ===== Story =====
function startStory() {
  showScreen('story');
  storyWrapper.scrollTop = 0;
  toTimerBtn.classList.remove('visible');

  // Auto-scroll slowly
  let autoScroll = true;
  const scrollSpeed = 0.35; // px per frame roughly

  function animateScroll() {
    if (!autoScroll || !screens.story.classList.contains('active')) return;
    
    const maxScroll = storyWrapper.scrollHeight - storyWrapper.clientHeight;
    if (storyWrapper.scrollTop < maxScroll - 2) {
      storyWrapper.scrollTop += scrollSpeed;
      requestAnimationFrame(animateScroll);
    } else {
      // Reached bottom
      toTimerBtn.classList.add('visible');
    }
  }

  // Start auto-scroll after short delay
  setTimeout(() => {
    requestAnimationFrame(animateScroll);
  }, 1200);

  // If user scrolls manually — stop auto
  let userScrolling = false;
  storyWrapper.addEventListener('wheel', () => {
    autoScroll = false;
    toTimerBtn.classList.add('visible');
  }, { passive: true });

  storyWrapper.addEventListener('touchstart', () => {
    autoScroll = false;
    toTimerBtn.classList.add('visible');
  }, { passive: true });
}

toTimerBtn.addEventListener('click', () => {
  startTimer();
});

// ===== Timer =====
function startTimer() {
  showScreen('timer');
  
  const name = getSavedName();
  if (name) {
    userGreeting.textContent = `Привет, ${name}`;
  }

  updateTimer();
  setInterval(updateTimer, 1000);
}

function updateTimer() {
  const now = new Date();
  let diff = TARGET_DATE - now;

  if (diff < 0) {
    document.getElementById('days').textContent = '00';
    document.getElementById('hours').textContent = '00';
    document.getElementById('minutes').textContent = '00';
    document.getElementById('seconds').textContent = '00';
    return;
  }

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  diff -= days * 1000 * 60 * 60 * 24;
  const hours = Math.floor(diff / (1000 * 60 * 60));
  diff -= hours * 1000 * 60 * 60;
  const minutes = Math.floor(diff / (1000 * 60));
  diff -= minutes * 1000 * 60;
  const seconds = Math.floor(diff / 1000);

  document.getElementById('days').textContent = String(days).padStart(2, '0');
  document.getElementById('hours').textContent = String(hours).padStart(2, '0');
  document.getElementById('minutes').textContent = String(minutes).padStart(2, '0');
  document.getElementById('seconds').textContent = String(seconds).padStart(2, '0');
}

// ===== Init =====
function init() {
  if (isRegistered()) {
    startTimer();
  } else {
    startIntro();
  }
}

// Generate more stars dynamically for depth
function generateStars() {
  const container = document.getElementById('stars');
  // Already handled by CSS, but we can enhance later if needed
}

init();
