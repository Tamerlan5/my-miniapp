(() => {
  'use strict';

  const TARGET_DATE = new Date(2026, 11, 25, 0, 0, 0);
  const INTRO_TEXTS = [
    { text: 'ИВАН ВОЗДУХ\nпредставляет', delay: 2100, brand: true },
    { text: 'Сегодня не обычный день рождения.', delay: 2500 },
    { text: 'Сегодня мы отмечаем 18 лет человека,\nкоторый умудрился стать отдельным\nисторическим событием.', delay: 3600 },
    { text: 'Его зовут Арсений.', delay: 2600, grand: true },
    { text: 'Впереди — короткая история,\nнесколько важных вопросов\nи официальное признание заслуг.', delay: 3300 },
    { text: 'Устраивайся поудобнее.\nНачинаем.', delay: 2600, grand: true }
  ];

  const QUESTIONS = [
    { key: 'invitedBy', text: 'Кто вас пригласил?', placeholder: 'Наверное Ара бля', hint: '' },
    { key: 'knowsArseniy', text: 'Вы знаете Арсения?', placeholder: 'Ну, расскажите', hint: '' },
    { key: 'name', text: 'Как вас зовут?', placeholder: 'Шеф или Лиза?', hint: '' },
    { key: 'reason', text: 'Назовите одну причину, почему вы должны находиться там?', placeholder: 'Возможно потому никак что', hint: '' }
  ];

  const $ = (id) => document.getElementById(id);
  const screens = {
    intro: $('screen-intro'), auth: $('screen-auth'), continue: $('screen-continue'),
    story: $('screen-story'), timer: $('screen-timer')
  };
  const introText = $('intro-text');
  const introBurst = $('intro-burst');
  const questionText = $('question-text');
  const answerInput = $('answer-input');
  const nextButton = $('auth-next-btn');
  const inputHint = $('input-hint');
  const charCount = $('char-count');
  const progressDots = [...document.querySelectorAll('.progress-dot')];
  const storyWrapper = $('story-wrapper');
  const toStoryButton = $('to-story-btn');
  const toTimerButton = $('to-timer-btn');
  const timerBackButton = $('timer-back-btn');
  const timerRestartButton = $('timer-restart-btn');

  let currentIntro = 0;
  let currentQuestion = 0;
  let answers = {};
  let introTimer = null;
  let questionTimer = null;
  let timerInterval = null;
  let storyFrame = null;
  let storyStartTimeout = null;
  let autoScroll = false;
  let lastHapticAt = 0;

  const tg = window.Telegram?.WebApp;

  function haptic(type = 'light') {
    const now = Date.now();
    if (now - lastHapticAt < 45) return;
    lastHapticAt = now;
    try {
      if (tg?.HapticFeedback) {
        if (type === 'success') tg.HapticFeedback.notificationOccurred('success');
        else if (type === 'error') tg.HapticFeedback.notificationOccurred('error');
        else tg.HapticFeedback.impactOccurred(type);
      } else if (navigator.vibrate) {
        navigator.vibrate(type === 'success' ? [12, 35, 18] : type === 'error' ? [25, 35, 25] : 8);
      }
    } catch (_) { /* haptics are optional and device-dependent */ }
  }

  function launchStarBurst() {
    introBurst.replaceChildren();
    introBurst.classList.add('star-burst');
    const count = 34;
    for (let i = 0; i < count; i += 1) {
      const star = document.createElement('span');
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.22;
      const distance = 90 + Math.random() * 210;
      star.className = 'burst-star';
      star.style.setProperty('--dx', `${Math.cos(angle) * distance}px`);
      star.style.setProperty('--dy', `${Math.sin(angle) * distance}px`);
      star.style.setProperty('--delay', `${Math.random() * 140}ms`);
      star.style.setProperty('--size', `${2 + Math.random() * 3}px`);
      introBurst.appendChild(star);
    }
    window.setTimeout(() => {
      introBurst.classList.remove('star-burst');
      introBurst.replaceChildren();
    }, 1500);
  }

  function clearTimer(id) {
    if (id !== null) window.clearTimeout(id);
  }
  function stopStoryMotion() {
    autoScroll = false;
    if (storyFrame !== null) cancelAnimationFrame(storyFrame);
    storyFrame = null;
    clearTimer(storyStartTimeout);
    storyStartTimeout = null;
  }
  function showScreen(name) {
    stopStoryMotion();
    Object.entries(screens).forEach(([key, screen]) => {
      screen.classList.toggle('active', key === name);
      screen.setAttribute('aria-hidden', key === name ? 'false' : 'true');
    });
    if (name !== 'timer' && timerInterval !== null) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
    syncTelegramBackButton();
  }

  function startIntro() {
    showScreen('intro');
    currentIntro = 0;
    introBurst.classList.remove('burst');
    introText.classList.remove('brand');
    showNextIntroText();
  }

  function showNextIntroText() {
    clearTimer(introTimer);
    if (currentIntro >= INTRO_TEXTS.length) {
      introText.classList.remove('visible');
      introTimer = setTimeout(startAuth, 850);
      return;
    }
    const item = INTRO_TEXTS[currentIntro];
    introText.classList.remove('visible', 'grand', 'brand');
    introTimer = setTimeout(() => {
      if (currentIntro === 1) {
        launchStarBurst();
        haptic('success');
      }
      introText.textContent = item.text;
      introText.classList.toggle('brand', Boolean(item.brand));
      introText.classList.toggle('grand', Boolean(item.grand));
      requestAnimationFrame(() => introText.classList.add('visible'));
      introTimer = setTimeout(() => {
        introText.classList.remove('visible');
        introTimer = setTimeout(() => {
          currentIntro += 1;
          showNextIntroText();
        }, 720);
      }, item.delay);
    }, 420);
  }

  function startAuth() {
    clearTimer(questionTimer);
    showScreen('auth');
    currentQuestion = 0;
    answers = {};
    answerInput.value = '';
    updateCharCount();
    showQuestion();
  }

  function showQuestion() {
    clearTimer(questionTimer);
    const question = QUESTIONS[currentQuestion];
    questionText.classList.remove('visible');
    nextButton.classList.remove('visible');
    nextButton.disabled = true;
    answerInput.disabled = true;

    questionTimer = setTimeout(() => {
      questionText.textContent = question.text;
      answerInput.placeholder = question.placeholder;
      answerInput.value = '';
      answerInput.disabled = false;
      if (inputHint) inputHint.textContent = question.hint || '';
      updateCharCount();
      progressDots.forEach((dot, index) => {
        dot.classList.toggle('done', index < currentQuestion);
        dot.classList.toggle('active', index === currentQuestion);
      });
      const stepLabel = $('auth-step');
      if (stepLabel) stepLabel.textContent = `ВОПРОС ${currentQuestion + 1} ИЗ ${QUESTIONS.length}`;
      requestAnimationFrame(() => questionText.classList.add('visible'));
      questionTimer = setTimeout(() => {
        nextButton.classList.add('visible');
        // Не открываем клавиатуру автоматически: на телефоне это перекрывает экран.
      }, 260);
    }, 220);
  }

  function updateCharCount() {
    if (charCount) charCount.textContent = `${answerInput.value.length} / 180`;
  }
  function submitAnswer() {
    const value = answerInput.value.trim();
    if (!value || nextButton.disabled) {
      haptic('error');
      answerInput.focus({ preventScroll: true });
      return;
    }
    answers[QUESTIONS[currentQuestion].key] = value;
    haptic('light');
    currentQuestion += 1;
    if (currentQuestion >= QUESTIONS.length) {
      haptic('success');
      questionText.classList.remove('visible');
      nextButton.classList.remove('visible');
      setTimeout(startContinue, 520);
    } else {
      showQuestion();
    }
  }

  answerInput.addEventListener('input', () => {
    nextButton.disabled = answerInput.value.trim().length === 0;
    updateCharCount();
  });
  answerInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (!nextButton.disabled) submitAnswer();
    }
  });
  nextButton.addEventListener('click', submitAnswer);

  function startContinue() {
    showScreen('continue');
    const softText = document.querySelector('.soft-text');
    softText.classList.remove('visible');
    toStoryButton.classList.remove('visible');
    setTimeout(() => {
      softText.classList.add('visible');
      setTimeout(() => toStoryButton.classList.add('visible'), 420);
    }, 180);
  }
  toStoryButton.addEventListener('click', () => {
    haptic('light');
    startStory();
  });

  function onManualStoryScroll() {
    if (!autoScroll) return;
    stopStoryMotion();
    toTimerButton.classList.add('visible');
    haptic('light');
  }
  storyWrapper.addEventListener('wheel', onManualStoryScroll, { passive: true });
  storyWrapper.addEventListener('touchstart', onManualStoryScroll, { passive: true });
  storyWrapper.addEventListener('pointerdown', onManualStoryScroll, { passive: true });

  function startStory() {
    showScreen('story');
    storyWrapper.scrollTop = 0;
    toTimerButton.classList.remove('visible');
    autoScroll = true;
    let previousTime = 0;
    const speed = 17; // px/sec, плавно и одинаково на разных частотах экрана
    function animate(time) {
      if (!autoScroll || !screens.story.classList.contains('active')) return;
      if (previousTime) storyWrapper.scrollTop += Math.min((time - previousTime) / 1000, 0.05) * speed;
      previousTime = time;
      const maxScroll = storyWrapper.scrollHeight - storyWrapper.clientHeight;
      if (storyWrapper.scrollTop >= maxScroll - 3) {
        stopStoryMotion();
        toTimerButton.classList.add('visible');
        return;
      }
      storyFrame = requestAnimationFrame(animate);
    }
    storyStartTimeout = setTimeout(() => { storyFrame = requestAnimationFrame(animate); }, 900);
  }

  toTimerButton.addEventListener('click', () => {
    haptic('light');
    startTimer();
  });

  // Навигация с экрана таймера: назад к истории или полный перезапуск.
  timerBackButton.addEventListener('click', () => {
    haptic('light');
    showScreen('story');
    toTimerButton.classList.add('visible');
  });

  timerRestartButton.addEventListener('click', () => {
    haptic('light');
    clearTimer(introTimer);
    clearTimer(questionTimer);
    startIntro();
  });

  function updateTimer() {
    let diff = Math.max(0, TARGET_DATE.getTime() - Date.now());
    const units = [
      ['days', 86400000], ['hours', 3600000], ['minutes', 60000], ['seconds', 1000]
    ];
    units.forEach(([id, size]) => {
      const value = Math.floor(diff / size);
      $(id).textContent = String(value).padStart(2, '0');
      diff %= size;
    });
  }
  function startTimer() {
    showScreen('timer');
    const name = answers.name || '';
    $('user-greeting').textContent = name ? `Привет, ${name}` : '';
    updateTimer();
    if (timerInterval !== null) clearInterval(timerInterval);
    timerInterval = setInterval(updateTimer, 1000);
  }

  function handleTelegramBack() {
    if (screens.timer.classList.contains('active')) {
      haptic('light');
      showScreen('story');
      toTimerButton.classList.add('visible');
      syncTelegramBackButton();
    } else if (screens.story.classList.contains('active')) {
      haptic('light');
      showScreen('continue');
      syncTelegramBackButton();
    } else if (screens.continue.classList.contains('active')) {
      haptic('light');
      startAuth();
      syncTelegramBackButton();
    } else if (screens.auth.classList.contains('active')) {
      haptic('light');
      startIntro();
      syncTelegramBackButton();
    } else {
      tg?.close?.();
    }
  }

  function syncTelegramBackButton() {
    if (!tg?.BackButton) return;
    const isIntro = screens.intro.classList.contains('active');
    if (isIntro) tg.BackButton.hide();
    else tg.BackButton.show();
  }

  function initTelegram() {
    if (!tg) return;
    try {
      tg.ready();
      tg.expand();
      tg.setHeaderColor?.('#030305');
      tg.setBackgroundColor?.('#030305');
      tg.disableVerticalSwipes?.();
      tg.BackButton?.onClick(handleTelegramBack);
      if (tg.isVersionAtLeast?.('6.1')) tg.enableClosingConfirmation?.();
    } catch (_) { /* gracefully fall back to browser mode */ }
  }

  function init() {
    initTelegram();
    // Telegram can restore a webview with the keyboard visible; keep layout stable.
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', () => {
        document.documentElement.style.setProperty('--visual-height', `${window.visualViewport.height}px`);
      }, { passive: true });
    }
    // Для тестирования каждый новый запуск начинает сценарий сначала.
    // Ответы существуют только в памяти текущей сессии и не записываются в localStorage.
    startIntro();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && timerInterval !== null) {
      clearInterval(timerInterval);
      timerInterval = null;
    } else if (!document.hidden && screens.timer.classList.contains('active') && timerInterval === null) {
      updateTimer();
      timerInterval = setInterval(updateTimer, 1000);
    }
  });

  init();
})();
