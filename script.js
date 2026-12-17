(() => {
  'use strict';
  const TARGET_DATE = new Date(2026, 11, 25, 0, 0, 0);
  const STORAGE_KEY = 'arseny-bday-progress-v1';
  const NICKNAMES = [
    'Держатель курток','Начальник видеокамеры','Заместитель рядового',
    'Ответственный за пакеты','Смотритель пустых тарелок','Главный по розеткам',
    'Директор по случайным тостам','Хранитель чужих телефонов','Старший по открыванию окон',
    'Комиссар по потерянным носкам','Начальник отдела странных вопросов','Заместитель по танцам',
    'Куратор праздничного хаоса','Инспектор по салатам','Почётный вызыватель такси'
  ];
  const INTRO_TEXTS = [
    { text: 'ИВАН ВОЗДУХ\nпредставляет', delay: 3000, brand: true },
    { text: 'Подготовка к 25 декабря\nофициально начинается.', delay: 3300 },
    { text: 'Впереди событие,\nк которому лучше подготовиться заранее.', delay: 3900 },
    { text: 'Главный герой этой истории — Арсений.', delay: 3300, grand: true, strikeHero: true },
    { text: 'Сначала проверим ваши документы.\nПотом — осведомлённость.\nИ только после этого откроем хронику.', delay: 4300 },
    { text: 'Не торопитесь.\nДо главного дня ещё нужно дожить.', delay: 3400, grand: true }
  ];
  const QUESTIONS = [
    { key:'invitedBy', text:'Кто вас пригласил?', placeholder:'Наверное Ара бля' },
    { key:'knowsArseniy', text:'Вы знаете Арсения?', placeholder:'Ну, расскажите' },
    { key:'name', text:'Как вас зовут?', placeholder:'Шеф или Лиза?' },
    { key:'reason', text:'Назовите одну причину, почему вы должны находиться там?', placeholder:'Возможно потому никак что' }
  ];
  const QUIZ = [
    { q:'Какой некролог напечатали бы об Арсении в газете?', a:['«Ушёл, но вопросов осталось больше, чем ответов».','«Его понимали немногие. И правильно делали».','«Эпоха сомнительных решений подошла к концу».','«Наконец-то наступила тишина».'] },
    { q:'Какую почётную награду заслужил Арсений за вклад в общество?', a:['Диплом о высшем непонимании.','Орден печально известного гражданина.','Премия имени самого себя за сомнительные достижения.','Почётное звание «Разочарование года».'] },
    { q:'Что произойдёт, если Арсений начнёт вести мотивационный блог?', a:['Подписчики начнут демотивироваться.','Его заблокируют за распространение антисоветов.','Он сам поверит в свою хуйню.','Через неделю будет продавать марафон желаний.'] },
    { q:'Что Арсений скажет инопланетянам при первом контакте?', a:['«Вы откуда будете?»','«А чё такие серьёзные?»','«У вас закурить есть?»','«Бля, пацаны, я тоже не местный».'] }
  ];
  const REACTIONS = ['Ответ принят. Комиссия делает вид, что удивлена.','Очень достойная версия событий.','Записано в официальный архив сомнительных решений.','На этом моменте инопланетяне бы уже улетели.'];
  const $ = id => document.getElementById(id);
  const screens = {
    disclaimer:$('screen-disclaimer'), intro:$('screen-intro'), auth:$('screen-auth'), quizIntro:$('screen-quiz-intro'),
    quiz:$('screen-quiz'), continue:$('screen-continue'), storyIntro:$('screen-story-intro'),
    story:$('screen-story'), timer:$('screen-timer'), rules:$('screen-rules'), pass:$('screen-pass')
  };
  const introText=$('intro-text'), introBurst=$('intro-burst'), questionText=$('question-text'), answerInput=$('answer-input'), nextButton=$('auth-next-btn');
  const progressDots=[...document.querySelectorAll('#screen-auth .progress-dot')], storyWrapper=$('story-wrapper'), toTimerButton=$('to-timer-btn');
  const timerBackButton=$('timer-back-btn'), revealBlocks=[...document.querySelectorAll('.story-reveal-block')];
  let currentIntro=0,currentQuestion=0,currentQuiz=0,selectedQuiz=-1,answers={},profile=null,introTimer=null,questionTimer=null,timerInterval=null,lastHapticAt=0,storyOpenIndex=0,rulesReturn='pass',draftAnswer='',restoring=false;
  const tg=window.Telegram?.WebApp;
  function createProfile(){
    const nickname=NICKNAMES[Math.floor(Math.random()*NICKNAMES.length)];
    const number=String(Math.floor(1000000+Math.random()*9000000));
    profile={name:answers.name?.trim()||'Гость',nickname,number,answers,createdAt:Date.now()};
  }
  function haptic(type='light'){
    const now=Date.now();if(now-lastHapticAt<55)return;lastHapticAt=now;
    try{if(tg?.HapticFeedback){if(type==='success')tg.HapticFeedback.notificationOccurred('success');else if(type==='error')tg.HapticFeedback.notificationOccurred('error');else tg.HapticFeedback.impactOccurred(type);}else if(navigator.vibrate)navigator.vibrate(type==='success'?[14,45,22]:8);}catch(_){}
  }
  function launchStarBurst(){
    introBurst.replaceChildren();introBurst.classList.add('star-burst');
    for(let i=0;i<36;i++){const star=document.createElement('span'),angle=Math.PI*2*i/36+(Math.random()-.5)*.24,distance=100+Math.random()*240;star.className='burst-star';star.style.setProperty('--dx',`${Math.cos(angle)*distance}px`);star.style.setProperty('--dy',`${Math.sin(angle)*distance}px`);star.style.setProperty('--delay',`${Math.random()*260}ms`);star.style.setProperty('--size',`${2+Math.random()*3}px`);introBurst.appendChild(star);}
    setTimeout(()=>{introBurst.classList.remove('star-burst');introBurst.replaceChildren();},1900);
  }
  function clearTimer(id){if(id!==null)clearTimeout(id);}
  function saveState(){
    if(restoring)return;
    try{
      const active=Object.keys(screens).find(key=>screens[key].classList.contains('active'))||'disclaimer';
      const state={version:1,screen:active,currentQuestion,currentQuiz,answers,profile,draftAnswer,storyOpenIndex,rulesReturn,updatedAt:Date.now()};
      localStorage.setItem(STORAGE_KEY,JSON.stringify(state));
    }catch(_){}
  }
  function showScreen(name){
    Object.entries(screens).forEach(([key,el])=>{el.classList.toggle('active',key===name);el.setAttribute('aria-hidden',key===name?'false':'true');});
    if(name!=='timer'&&timerInterval!==null){clearInterval(timerInterval);timerInterval=null;}
    syncTelegramBackButton();
    saveState();
  }
  function startDisclaimer(){clearTimer(introTimer);clearTimer(questionTimer);showScreen('disclaimer');}
  function startIntro(){clearTimer(introTimer);clearTimer(questionTimer);showScreen('intro');currentIntro=0;showNextIntroText();}
  $('disclaimer-continue-btn').addEventListener('click',()=>{haptic('light');startIntro();});
  function showNextIntroText(){
    clearTimer(introTimer);
    if(currentIntro>=INTRO_TEXTS.length){introText.classList.remove('visible');introTimer=setTimeout(startAuth,1250);return;}
    const item=INTRO_TEXTS[currentIntro];introText.classList.remove('visible','grand','brand');
    introTimer=setTimeout(()=>{if(currentIntro===1){launchStarBurst();haptic('success');}introText.innerHTML=item.strikeHero?'Главный <del>Герой</del> Гей этой истории — Арсений.':item.text;introText.classList.toggle('brand',!!item.brand);introText.classList.toggle('grand',!!item.grand);requestAnimationFrame(()=>introText.classList.add('visible'));introTimer=setTimeout(()=>{introText.classList.remove('visible');introTimer=setTimeout(()=>{currentIntro++;showNextIntroText();},1050);},item.delay);},650);
  }
  function startAuth(){showScreen('auth');currentQuestion=0;answers={};answerInput.value='';showQuestion();}
  function showQuestion(){
    clearTimer(questionTimer);const q=QUESTIONS[currentQuestion];questionText.classList.remove('visible');nextButton.classList.remove('visible');nextButton.disabled=true;answerInput.disabled=true;
    questionTimer=setTimeout(()=>{questionText.textContent=q.text;answerInput.placeholder=q.placeholder;answerInput.value='';answerInput.disabled=false;progressDots.forEach((d,i)=>{d.classList.toggle('done',i<currentQuestion);d.classList.toggle('active',i===currentQuestion);});$('auth-step').textContent=`ВОПРОС ${currentQuestion+1} ИЗ ${QUESTIONS.length}`;$('question-index').textContent=`${String(currentQuestion+1).padStart(2,'0')} / ${String(QUESTIONS.length).padStart(2,'0')}`;requestAnimationFrame(()=>questionText.classList.add('visible'));questionTimer=setTimeout(()=>nextButton.classList.add('visible'),650);},550);
  }
  answerInput.addEventListener('input',()=>{draftAnswer=answerInput.value;nextButton.disabled=!answerInput.value.trim();saveState();});
  answerInput.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();if(!nextButton.disabled)submitAnswer();}});
  nextButton.addEventListener('click',submitAnswer);
  function submitAnswer(){
    const val=answerInput.value.trim();if(!val){haptic('error');answerInput.focus({preventScroll:true});return;}
    answers[QUESTIONS[currentQuestion].key]=val;draftAnswer='';haptic('light');currentQuestion++;saveState();
    if(currentQuestion<QUESTIONS.length)showQuestion();else{showScreen('quizIntro');}
  }
  $('start-quiz-btn').addEventListener('click',()=>{haptic('light');startQuiz();});
  function startQuiz(){showScreen('quiz');currentQuiz=0;renderQuiz();}
  function renderQuiz(){
    selectedQuiz=-1;$('quiz-question').textContent=QUIZ[currentQuiz].q;$('quiz-step').textContent=`ВОПРОС ${currentQuiz+1} ИЗ ${QUIZ.length}`;
    $('quiz-reaction').textContent='';$('quiz-reaction').classList.remove('visible');$('quiz-next-btn').disabled=true;$('quiz-next-btn').classList.remove('visible');
    [...$('quiz-progress').children].forEach((d,i)=>{d.classList.toggle('done',i<currentQuiz);d.classList.toggle('active',i===currentQuiz);});
    const area=$('quiz-options');area.replaceChildren();
    QUIZ[currentQuiz].a.forEach(answer=>{
      const b=document.createElement('button');b.type='button';b.className='quiz-option';b.textContent=answer;
      b.addEventListener('click',()=>{if(selectedQuiz!==-1)return;selectedQuiz=1;b.classList.add('selected');[...area.children].forEach(x=>x.disabled=true);$('quiz-reaction').textContent=REACTIONS[currentQuiz];$('quiz-reaction').classList.add('visible');$('quiz-next-btn').disabled=false;$('quiz-next-btn').classList.add('visible');haptic('light');saveState();});
      area.appendChild(b);
    });
  }
  $('quiz-next-btn').addEventListener('click',()=>{
    haptic('light');currentQuiz++;saveState();
    if(currentQuiz<QUIZ.length)renderQuiz();
    else{createProfile();showScreen('storyIntro');}
  });
  $('open-story-btn').addEventListener('click',()=>{haptic('light');startStory();});
  $('rules-open-btn').addEventListener('click',()=>{haptic('light');rulesReturn='continue';showScreen('rules');});
  $('rules-continue-btn').addEventListener('click',()=>{
    haptic('success');
    if(rulesReturn==='timer'){startTimer();return;}
    if(rulesReturn==='story'){renderPass();showScreen('pass');return;}
    showScreen('continue');
  });
  $('timer-rules-btn').addEventListener('click',()=>{haptic('light');rulesReturn='timer';showScreen('rules');});
  $('timer-pass-btn').addEventListener('click',()=>{haptic('light');renderPass();showScreen('pass');});
  $('pass-back-btn').addEventListener('click',()=>{haptic('light');startTimer();});
  function renderPass(){
    if(!profile){profile={name:'Гость',nickname:'Допущен условно',number:'0000000'};}
    $('pass-name').textContent=profile.name||'Гость';
    $('pass-nickname').textContent=profile.nickname||'Допущен условно';
    $('pass-number').textContent=profile.number||'0000000';
  }
  function startStory(){
    showScreen('story');storyWrapper.scrollTop=0;storyOpenIndex=0;saveState();
    revealBlocks.forEach((b,i)=>{b.classList.toggle('revealed',i===0);b.classList.remove('open');});
    requestAnimationFrame(()=>revealBlocks[0]?.classList.add('open'));
    $('story-reveal-btn').style.display='flex';toTimerButton.classList.remove('visible');
  }
  $('story-reveal-btn').addEventListener('click',()=>{
    haptic('light');storyOpenIndex++;
    if(storyOpenIndex<revealBlocks.length){const block=revealBlocks[storyOpenIndex];block.classList.add('revealed');requestAnimationFrame(()=>requestAnimationFrame(()=>block.classList.add('open')));setTimeout(()=>block.scrollIntoView({behavior:'smooth',block:'center'}),700);}
    saveState();
    if(storyOpenIndex>=revealBlocks.length){$('story-reveal-btn').style.display='none';toTimerButton.classList.add('visible');setTimeout(()=>toTimerButton.scrollIntoView({behavior:'smooth',block:'center'}),500);}
  });
  toTimerButton.addEventListener('click',()=>{haptic('light');rulesReturn='story';showScreen('rules');});
  timerBackButton.addEventListener('click',()=>{haptic('light');showScreen('story');toTimerButton.classList.add('visible');});
  function updateTimer(){
    let diff=Math.max(0,TARGET_DATE.getTime()-Date.now());
    [['days',86400000],['hours',3600000],['minutes',60000],['seconds',1000]].forEach(([id,size])=>{const v=Math.floor(diff/size);$(id).textContent=String(v).padStart(2,'0');diff%=size;});
  }
  function startTimer(){
    showScreen('timer');$('user-greeting').textContent=profile?.name?`Привет, ${profile.name}`:'';
    updateTimer();if(timerInterval!==null)clearInterval(timerInterval);timerInterval=setInterval(updateTimer,1000);
  }
  function handleTelegramBack(){
    if(screens.pass.classList.contains('active'))startTimer();
    else if(screens.rules.classList.contains('active')){if(rulesReturn==='timer')startTimer();else if(rulesReturn==='story')showScreen('story');else showScreen('continue');}
    else if(screens.timer.classList.contains('active'))showScreen('story');
    else if(screens.story.classList.contains('active'))showScreen('storyIntro');
    else if(screens.storyIntro.classList.contains('active'))showScreen('quiz');
    else if(screens.quiz.classList.contains('active'))showScreen('quizIntro');
    else if(screens.quizIntro.classList.contains('active'))showScreen('auth');
    else if(screens.auth.classList.contains('active'))startIntro();
    else if(screens.intro.classList.contains('active'))startDisclaimer();
    else if(screens.disclaimer.classList.contains('active'))tg?.close?.();
    else tg?.close?.();
    haptic('light');
  }
  function syncTelegramBackButton(){if(!tg?.BackButton)return;if(screens.disclaimer.classList.contains('active'))tg.BackButton.hide();else tg.BackButton.show();}
  function initTelegram(){if(!tg)return;try{tg.ready();tg.expand();tg.setHeaderColor?.('#030305');tg.setBackgroundColor?.('#030305');tg.disableVerticalSwipes?.();tg.BackButton?.onClick(handleTelegramBack);if(tg.isVersionAtLeast?.('6.1'))tg.enableClosingConfirmation?.();}catch(_){}}
  function restoreSavedState(){
    let state=null;
    try{state=JSON.parse(localStorage.getItem(STORAGE_KEY)||'null');}catch(_){}
    if(!state||state.version!==1)return false;
    restoring=true;
    answers=state.answers&&typeof state.answers==='object'?state.answers:{};
    profile=state.profile&&typeof state.profile==='object'?state.profile:null;
    currentQuestion=Math.max(0,Math.min(QUESTIONS.length-1,Number(state.currentQuestion)||0));
    currentQuiz=Math.max(0,Math.min(QUIZ.length-1,Number(state.currentQuiz)||0));
    draftAnswer=typeof state.draftAnswer==='string'?state.draftAnswer:'';
    storyOpenIndex=Math.max(0,Math.min(revealBlocks.length,Number(state.storyOpenIndex)||0));
    rulesReturn=['timer','story','continue','pass'].includes(state.rulesReturn)?state.rulesReturn:'pass';
    const screen=state.screen;
    if(screen==='auth'){
      showScreen('auth');showQuestion();
      questionTimer=setTimeout(()=>{answerInput.value=draftAnswer;nextButton.disabled=!draftAnswer.trim();},580);
    }else if(screen==='quizIntro')showScreen('quizIntro');
    else if(screen==='quiz'){showScreen('quiz');renderQuiz();}
    else if(screen==='storyIntro')showScreen('storyIntro');
    else if(screen==='continue')showScreen('continue');
    else if(screen==='story'){
      showScreen('story');storyWrapper.scrollTop=0;
      revealBlocks.forEach((b,i)=>{b.classList.toggle('revealed',i<=storyOpenIndex);b.classList.remove('open');});
      if(storyOpenIndex>0)requestAnimationFrame(()=>revealBlocks[storyOpenIndex-1]?.classList.add('open'));
      $('story-reveal-btn').style.display=storyOpenIndex>=revealBlocks.length?'none':'flex';
      toTimerButton.classList.toggle('visible',storyOpenIndex>=revealBlocks.length);
    }else if(screen==='rules')showScreen('rules');
    else if(screen==='timer')startTimer();
    else if(screen==='pass'){renderPass();showScreen('pass');}
    else{restoring=false;return false;}
    restoring=false;saveState();return true;
  }
  function init(){
    initTelegram();
    if(window.visualViewport)window.visualViewport.addEventListener('resize',()=>document.documentElement.style.setProperty('--visual-height',`${window.visualViewport.height}px`),{passive:true});
    if(!restoreSavedState())startDisclaimer();
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&timerInterval!==null){clearInterval(timerInterval);timerInterval=null;}else if(!document.hidden&&screens.timer.classList.contains('active')&&timerInterval===null){updateTimer();timerInterval=setInterval(updateTimer,1000);}});
  init();
})();