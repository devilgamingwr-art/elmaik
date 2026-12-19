/* المايك — استوديو السمع · محرك اللعبة */
(function () {
  'use strict';

  var SFX = window.MAIK_SFX;
  var SP = window.MAIK_SPEECH;
  var C = window.MAIK_CONTENT;
  var app = document.getElementById('app');

  var KEY = 'maik.v1';

  var LEVELS = {
    l1: { key: 'l1', title: 'كلمة واحدة', sub: 'تسمع كلمة وتختار المكتوب الصح', n: 10, time: 16, icon: 'head' },
    l2: { key: 'l2', title: 'جملة زي جملة', sub: 'تسمع جملة وتختار نفس الجملة من ٣', n: 10, time: 20, icon: 'mic' },
    l3: { key: 'l3', title: 'فهم اللي سمعته', sub: 'تسمع جملة وتجاوب على سؤال عنها', n: 10, time: 24, icon: 'ask' },
    mix: { key: 'mix', title: 'الاستوديو الكامل', sub: 'التلاتة مع بعض في جولة واحدة', n: 12, time: 20, icon: 'sliders' }
  };

  /* ================= أيقونات (SVG، من غير إيموجي) ================= */

  var IC = {
    sound: '<path d="M11 5 6.5 9H3v6h3.5L11 19z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>',
    mute: '<path d="M11 5 6.5 9H3v6h3.5L11 19z"/><line x1="16" y1="9" x2="21" y2="15"/><line x1="21" y1="9" x2="16" y2="15"/>',
    replay: '<path d="M4 12a8 8 0 0 1 13.6-5.7l2.4 2.3"/><polyline points="20.2 3.6 20.2 8.8 15 8.8"/><path d="M20 12a8 8 0 0 1-13.6 5.7L4 15.3"/><polyline points="3.8 20.4 3.8 15.2 9 15.2"/>',
    slow: '<circle cx="12" cy="12" r="8.4"/><polyline points="12 7.4 12 12 15.6 14"/>',
    bolt: '<path fill="currentColor" stroke="none" d="M13.2 2 4.6 13.6h6.2l-.9 8.4 8.7-11.6h-6.2z"/>',
    star: '<path fill="currentColor" stroke="none" d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.2 6.1L12 16.9 6.5 19.9l1.2-6.1-4.5-4.2 6.1-.8z"/>',
    head: '<path d="M4 14.5v-2.2a8 8 0 0 1 16 0v2.2"/><rect x="2.4" y="13" width="4.2" height="7.4" rx="2.1"/><rect x="17.4" y="13" width="4.2" height="7.4" rx="2.1"/>',
    mic: '<rect x="9" y="2.4" width="6" height="11" rx="3"/><path d="M5.6 11a6.4 6.4 0 0 0 12.8 0"/><line x1="12" y1="17.4" x2="12" y2="21.2"/>',
    ask: '<path d="M20.6 11.6a8 8 0 0 1-11.4 7.2L4 20.4l1.7-5a8 8 0 1 1 14.9-3.8z"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.3c-.6.3-.9.8-.9 1.5"/><circle cx="12" cy="16.6" r=".9" fill="currentColor" stroke="none"/>',
    sliders: '<line x1="4" y1="8.2" x2="20" y2="8.2"/><line x1="4" y1="15.8" x2="20" y2="15.8"/><circle cx="9" cy="8.2" r="2.3"/><circle cx="15" cy="15.8" r="2.3"/>',
    medal: '<circle cx="12" cy="9" r="6.2"/><path d="M8.6 14.4 7 22l5-2.6L17 22l-1.6-7.6"/>',
    close: '<line x1="6.5" y1="6.5" x2="17.5" y2="17.5"/><line x1="17.5" y1="6.5" x2="6.5" y2="17.5"/>'
  };

  function ic(name, size) {
    var s = size || 20;
    return '<svg class="ic" viewBox="0 0 24 24" width="' + s + '" height="' + s +
      '" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      IC[name] + '</svg>';
  }

  /* ================= الحفظ ================= */

  function defaults() {
    return {
      name: '',
      best: { l1: 0, l2: 0, l3: 0, mix: 0 },
      plays: 0,
      answered: 0,
      correct: 0,
      mute: false,
      readMode: false,
      rounds: []
    };
  }

  function load() {
    var s = defaults();
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && typeof o === 'object') {
          if (typeof o.name === 'string') s.name = o.name;
          if (o.best && typeof o.best === 'object') {
            ['l1', 'l2', 'l3', 'mix'].forEach(function (k) {
              s.best[k] = Number(o.best[k]) || 0;
            });
          }
          s.plays = Number(o.plays) || 0;
          s.answered = Number(o.answered) || 0;
          s.correct = Number(o.correct) || 0;
          s.mute = !!o.mute;
          s.readMode = !!o.readMode;
          if (Array.isArray(o.rounds)) s.rounds = o.rounds.slice(-20);
        }
      }
    } catch (e) {}
    return s;
  }

  var state = load();
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }

  /* ================= أدوات ================= */

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function ar(n) { return String(n); }

  var round = null;
  var tickTimer = null;
  var speakSeq = 0;

  /* ================= الشاشة الرئيسية ================= */

  function screenHome() {
    stopTimer();
    SP.stop();
    var total = state.answered || 0;
    var acc = total ? Math.round((state.correct / total) * 100) : 0;
    var bestAll = Math.max(state.best.l1, state.best.l2, state.best.l3, state.best.mix);
    var name = state.name || 'لاعب جديد';
    var initial = name.trim().charAt(0) || 'م';

    var levelCards = ['l1', 'l2', 'l3', 'mix'].map(function (k) {
      var L = LEVELS[k];
      var b = state.best[k] || 0;
      return '<button class="level-card" data-level="' + k + '">' +
        '<span class="lv-icon" aria-hidden="true">' + ic(L.icon, 24) + '</span>' +
        '<span class="lv-body">' +
        '<span class="lv-title">' + esc(L.title) + '</span>' +
        '<span class="lv-sub">' + esc(k === 'l2' && readingMode() ? 'محتاج تسمع · في وضع القراءة بيبقى أسئلة فهم' : L.sub) + '</span>' +
        '<span class="lv-meta">' + (b ? 'أفضل نتيجة <b class="num">' + b + '</b>' : 'لسه مجربتهاش') + '</span>' +
        '</span>' +
        '<span class="lv-go" aria-hidden="true">▶</span>' +
        '</button>';
    }).join('');

    var lastRounds = state.rounds.slice(-6).reverse();
    var hist = lastRounds.length ? '<div class="hist">' + lastRounds.map(function (r) {
      var L = LEVELS[r.level] || LEVELS.mix;
      return '<div class="hist-row"><span class="hist-name">' + esc(L.title) + '</span>' +
        '<span class="hist-bar"><i style="width:' + Math.min(100, Math.round((r.score / 1600) * 100)) + '%"></i></span>' +
        '<span class="hist-score num">' + r.score + '</span></div>';
    }).join('') + '</div>' : '<p class="muted small">أول جولة ليك هتظهر هنا.</p>';

    app.innerHTML =
      '<div class="screen home">' +
      '<header class="brand">' +
      '<div class="logo"><span class="logo-mark" aria-hidden="true"><i></i><i></i><i></i><i></i></span>' +
      '<span class="logo-text"><b>المايك</b><small>استوديو السمع</small></span></div>' +
      '<button class="icon-btn" id="btn-mute" aria-label="' + (state.mute ? 'تشغيل الصوت' : 'كتم الصوت') + '">' + ic(state.mute ? 'mute' : 'sound') + '</button>' +
      '</header>' +

      '<section class="card profile">' +
      '<div class="avatar" aria-hidden="true">' + (state.name.trim() ? esc(initial) : ic('mic', 22)) + '</div>' +
      '<div class="profile-main">' +
      '<label class="name-label" for="name">اسمك</label>' +
      '<input id="name" class="name-input" type="text" maxlength="18" value="' + esc(state.name) + '" placeholder="اكتب اسمك" autocomplete="off">' +
      '</div>' +
      '<div class="profile-stats">' +
      '<div><b class="num">' + bestAll + '</b><small>أعلى نتيجة</small></div>' +
      '<div><b class="num">' + state.plays + '</b><small>جولات</small></div>' +
      '<div><b class="num">' + acc + '%</b><small>دقة</small></div>' +
      '</div>' +
      '</section>' +

      '<section class="levels">' + levelCards + '</section>' +

      '<section class="card how">' +
      '<h2>إزاي بتتلعب</h2>' +
      '<p>الصوت هو السؤال. هتسمع كلمة أو جملة إنجليزي، وتختار الصح من اللي مكتوب. مش لازم تستعجل، وعندك زرار <b>اسمع تاني</b> و<b>ببطء</b> في أي وقت.</p>' +
      '</section>' +

      '<section class="card hist-card">' +
      '<h2>آخر جولاتك</h2>' + hist +
      '</section>' +

      '<section class="card settings">' +
      '<label class="switch-row"><span>العب بالقراءة بدل الصوت</span>' +
      '<input type="checkbox" id="chk-read"' + (state.readMode ? ' checked' : '') + '><i class="sw"></i></label>' +
      '<p class="muted small">شغّلها لو الجهاز مش فيه صوت إنجليزي، أو لو عايز تلعب في مكان هادي من غير سماعات.</p>' +
      '</section>' +

      '<footer class="foot">المايك · لعبة استماع للإنجليزي — كل حاجة محفوظة على الجهاز ده.</footer>' +
      '</div>';

    app.querySelectorAll('.level-card').forEach(function (b) {
      b.addEventListener('click', function () {
        SFX.unlock();
        SFX.play('start');
        startRound(b.getAttribute('data-level'));
      });
    });

    document.getElementById('btn-mute').addEventListener('click', function () {
      state.mute = !state.mute;
      SFX.unlock();
      SFX.setMuted(state.mute);
      if (!state.mute) SFX.play('tap');
      save();
      screenHome();
    });

    var nameEl = document.getElementById('name');
    function saveName() {
      state.name = nameEl.value.trim().slice(0, 18);
      save();
      var av = document.querySelector('.avatar');
      if (av) av.innerHTML = state.name ? esc(state.name.charAt(0)) : ic('mic', 22);
    }
    nameEl.addEventListener('change', saveName);
    nameEl.addEventListener('blur', saveName);
    nameEl.addEventListener('input', function () {
      var av = document.querySelector('.avatar');
      var v = nameEl.value.trim();
      if (av) av.innerHTML = v ? esc(v.charAt(0)) : ic('mic', 22);
    });

    document.getElementById('chk-read').addEventListener('change', function (e) {
      state.readMode = e.target.checked;
      save();
      SFX.play('flip');
      var sub = document.querySelector('.level-card[data-level="l2"] .lv-sub');
      if (sub) {
        sub.textContent = state.readMode ? 'محتاج تسمع · في وضع القراءة بيبقى أسئلة فهم' : LEVELS.l2.sub;
      }
    });
  }

  /* ================= بناء الجولة ================= */

  function pickItems(levelKey) {
    var L = LEVELS[levelKey];
    var out = [];
    if (levelKey === 'mix') {
      var per = Math.floor(L.n / 3);
      ['l1', 'l2', 'l3'].forEach(function (k) {
        shuffle(C[k]).slice(0, per).forEach(function (it) { out.push({ type: k, item: it }); });
      });
      while (out.length < L.n) {
        var k2 = ['l1', 'l2', 'l3'][Math.floor(Math.random() * 3)];
        var it2 = shuffle(C[k2])[0];
        out.push({ type: k2, item: it2 });
      }
      return shuffle(out);
    }
    return shuffle(C[levelKey]).slice(0, L.n).map(function (it) {
      return { type: levelKey, item: it };
    });
  }

  /* وضع القراءة: مفيش صوت متاح أو مقفول، أو الطالب اختار يقرا */
  function readingMode() {
    return !!(state.mute || state.readMode || SP.broken);
  }

  /* في وضع القراءة بنستبدل أسئلة "اختار الجملة" بأسئلة فهم،
     عشان الجملة المكتوبة تبقى هي السؤال مش هي نفسها الإجابة */
  function l3For(usedIds) {
    usedIds = usedIds || {};
    var pool = C.l3.filter(function (it) { return !usedIds[it.id]; });
    if (!pool.length) pool = C.l3;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function readingSafeItems(items) {
    var used = {};
    var out = [];
    items.forEach(function (e) {
      if (e.type === 'l2') {
        var it = l3For(used);
        used[it.id] = true;
        out.push({ type: 'l3', item: it });
      } else {
        out.push(e);
      }
    });
    return out;
  }

  function buildQuestion(entry) {
    var it = entry.item;
    var q = { type: entry.type, item: it, audio: it.audio, answered: false, picked: -1 };
    if (entry.type === 'l1') {
      var choices = shuffle(it.choices.map(function (c) { return { text: c, ok: c === it.answer }; }));
      q.choices = choices;
      q.answerIndex = choices.findIndex(function (c) { return c.ok; });
      q.prompt = 'اسمع الكلمة واختار المكتوب الصح';
      q.promptAr = '';
    } else if (entry.type === 'l2') {
      var order = shuffle([0, 1, 2]);
      q.choices = order.map(function (idx) { return { text: it.choices[idx], ok: idx === it.answer }; });
      q.answerIndex = q.choices.findIndex(function (c) { return c.ok; });
      q.prompt = 'اسمع الجملة واختار اللي سمعته بالظبط';
      q.promptAr = '';
    } else {
      var ch = shuffle(it.choices.map(function (c, i) { return { text: c, ok: i === it.answer }; }));
      q.choices = ch;
      q.answerIndex = ch.findIndex(function (c) { return c.ok; });
      q.prompt = it.q;
      q.promptAr = it.qAr || '';
    }
    q.answerText = q.choices[q.answerIndex].text;
    return q;
  }

  function startRound(levelKey) {
    var L = LEVELS[levelKey];
    var items = pickItems(levelKey);
    var converted = false;
    if (readingMode()) {
      var safe = readingSafeItems(items);
      converted = safe.some(function (e, i) { return e.type !== items[i].type; });
      items = safe;
    }
    round = {
      converted: converted,
      level: levelKey,
      items: items,
      index: 0,
      score: 0,
      combo: 0,
      bestCombo: 0,
      correct: 0,
      limit: L.time,
      timeLeft: L.time,
      misses: [],
      q: null,
      started: false
    };
    SP.init();
    screenPlay();
    loadQuestion();
  }

  /* ================= شاشة اللعب ================= */

  function screenPlay() {
    app.innerHTML =
      '<div class="screen play">' +
      '<header class="bar">' +
      '<button class="icon-btn" id="btn-quit" aria-label="خروج">' + ic('close') + '</button>' +
      '<div class="bar-mid">' +
      '<div class="qline"><span>سؤال <b class="num" id="qnum">1</b> من <b class="num" id="qtotal">10</b></span>' +
      '<span class="hud-score">النقط <b class="num" id="score">0</b></span></div>' +
      '<div class="bar-track"><div class="bar-fill" id="tbar"></div></div>' +
      '</div>' +
      '<button class="icon-btn" id="btn-mute2" aria-label="الصوت">' + ic(state.mute ? 'mute' : 'sound') + '</button>' +
      '</header>' +

      '<div class="stage">' +
      '<div class="speaker" id="speaker">' +
      '<div class="wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
      '<button class="play-big" id="btn-play" aria-label="اسمع السؤال">▶</button>' +
      '</div>' +
      '<div class="speaker-cap" id="speaker-cap">دوس عشان تسمع السؤال</div>' +
      '<div class="readbox" id="readbox" hidden></div>' +
      '</div>' +

      '<div class="banner" id="banner" hidden></div>' +

      '<div class="ask" id="ask"></div>' +
      '<div class="choices" id="choices"></div>' +
      '<p class="hintline" id="hintline">مش لازم تستعجل — اسمع زي ما تحب.</p>' +
      '<div class="feedback" id="feedback" hidden></div>' +

      '<div class="controls" id="controls">' +
      '<button class="ctl" id="btn-replay">' + ic('replay', 17) + '<span>اسمع تاني</span></button>' +
      '<button class="ctl" id="btn-slow">' + ic('slow', 17) + '<span>ببطء</span></button>' +
      '<button class="ctl" id="btn-combo" hidden></button>' +
      '</div>' +
      '</div>';

    document.getElementById('btn-quit').addEventListener('click', function () {
      SFX.play('tap');
      stopTimer(); SP.stop(); screenHome();
    });
    document.getElementById('btn-mute2').addEventListener('click', function () {
      state.mute = !state.mute;
      SFX.setMuted(state.mute);
      if (!state.mute) SFX.play('tap');
      save();
      document.getElementById('btn-mute2').innerHTML = ic(state.mute ? 'mute' : 'sound');
      if (state.mute) SP.stop();
      renderQuestionChrome();
    });
    document.getElementById('btn-play').addEventListener('click', function () {
      SFX.unlock();
      speakCurrent(1);
    });
    document.getElementById('btn-replay').addEventListener('click', function () {
      SFX.play('replay');
      speakCurrent(1);
    });
    document.getElementById('btn-slow').addEventListener('click', function () {
      SFX.play('slow');
      speakCurrent(0.55);
    });
  }

  function renderAsk() {
    var ask = document.getElementById('ask');
    if (!ask || !round || !round.q) return;
    if (round.q.type === 'l3') {
      ask.innerHTML = '<div class="q-en" dir="ltr">' + esc(round.q.prompt) + '</div>' +
        '<div class="q-ar">' + esc(round.q.promptAr) + '</div>';
    } else if (round.q.type === 'l1' && readingMode()) {
      ask.innerHTML = '<div class="q-ar">اختار الكلمة اللي معناها كده</div>';
    } else {
      ask.innerHTML = '<div class="q-ar">' + esc(round.q.prompt) + '</div>';
    }

    var ch = document.getElementById('choices');
    ch.innerHTML = round.q.choices.map(function (c, i) {
      return '<button class="choice" data-i="' + i + '" dir="ltr">' + esc(c.text) + '</button>';
    }).join('');
    ch.querySelectorAll('.choice').forEach(function (b) {
      b.addEventListener('click', function () {
        answer(Number(b.getAttribute('data-i')), 'pick');
      });
    });
    syncHint();
  }

  /* نص التلميح بيتغيّر لو الصوت مقفول */
  function syncHint() {
    var hintEl = document.getElementById('hintline');
    if (!hintEl) return;
    hintEl.hidden = false;
    hintEl.textContent = readingMode()
      ? 'مش لازم تستعجل — اقرا زي ما تحب.'
      : 'مش لازم تستعجل — اسمع زي ما تحب.';
  }

  /* في وضع القراءة: سؤال "اختار الجملة" بيتحوّل فورًا لسؤال فهم
     لو الصوت اتقفل أو اتكسر في نص السؤال */
  function convertL2(render) {
    if (!round || !round.q || round.q.type !== 'l2' || !readingMode()) return false;
    var used = {};
    round.items.forEach(function (e) { if (e.item && e.item.id) used[e.item.id] = true; });
    round.q = buildQuestion({ type: 'l3', item: l3For(used) });
    round.converted = true;
    if (render) renderAsk();
    return true;
  }

  function loadQuestion() {
    stopTimer();
    round.started = false;
    round.timeLeft = round.limit;
    round.q = buildQuestion(round.items[round.index]);

    /* لو الصوت اتفصل في نص الجولة، بنحوّل أي سؤال جملة لسؤال فهم في نفس اللحظة */
    convertL2(false);

    document.getElementById('qnum').textContent = round.index + 1;
    document.getElementById('qtotal').textContent = round.items.length;
    document.getElementById('score').textContent = round.score;
    document.getElementById('feedback').hidden = true;
    document.getElementById('feedback').innerHTML = '';
    document.getElementById('banner').hidden = true;
    document.getElementById('banner').innerHTML = '';
    document.getElementById('readbox').hidden = true;
    document.getElementById('readbox').innerHTML = '';

    renderAsk();

    var playBtn = document.getElementById('btn-play');
    playBtn.hidden = false;
    playBtn.textContent = '▶';
    var cap = document.getElementById('speaker-cap');
    if (cap) cap.hidden = false;
    document.getElementById('speaker').classList.remove('speaking');
    document.getElementById('speaker').classList.remove('idle');

    document.getElementById('btn-combo').hidden = round.combo < 2;
    document.getElementById('btn-combo').innerHTML = ic('bolt', 15) + '<span>' + round.combo + ' ورا بعض</span>';

    updateTimerBar();

    var noAudio = state.mute || SP.broken || (SP.initDone && !SP.ready());
    ['btn-replay', 'btn-slow'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.disabled = noAudio;
    });
    if (!noAudio) {
      setTimeout(function () {
        if (!SP.ready() && round && round.q && !round.q.answered) {
          ['btn-replay', 'btn-slow'].forEach(function (id) {
            var el = document.getElementById(id);
            if (el) el.disabled = true;
          });
        }
      }, 1700);
    }

    /* لو الصوت مقفول أو الجهاز مفيهوش صوت، نعرض النص على طول */
    var first = round.index === 0;
    if (state.mute) {
      if (first) showBanner('الصوت مقفول. شغّل الصوت من الزرار اللي فوق عشان تلعب بالسمع، أو اقرا السؤال هنا.', false);
      renderReadBox();
      startTimer();
    } else if (SP.broken) {
      speechUnavailable(!first);
    } else if (state.readMode) {
      if (first) showBanner('وضع القراءة شغّال: بنقرا بدل ما نسمع، وأسئلة الجمل بقت أسئلة فهم.', false);
      renderReadBox();
      startTimer();
    }
  }

  function renderQuestionChrome() {
    /* بعد تغيير حالة الكتم: نظهر أو نخفي النص */
    convertL2(true);
    syncHint();
    if (state.mute) {
      showBanner('الصوت مقفول. شغّل الصوت من الزرار اللي فوق عشان تلعب بالسمع، أو اقرا السؤال هنا.', false);
      renderReadBox();
    } else {
      var b = document.getElementById('banner');
      if (b && !SP.broken) { b.hidden = true; b.innerHTML = ''; }
      if (!SP.broken) document.getElementById('readbox').hidden = true;
    }
  }

  function showBanner(html, withButton) {
    var b = document.getElementById('banner');
    if (!b) return;
    b.hidden = false;
    b.innerHTML = '<span>' + esc(html) + '</span>';
    if (withButton) {
      var btn = document.createElement('button');
      btn.className = 'banner-btn';
      btn.textContent = 'العب بالقراءة';
      btn.addEventListener('click', function () {
        state.readMode = true;
        save();
        SFX.play('flip');
        renderReadBox();
      });
      b.appendChild(btn);
    }
  }

  function renderReadBox() {
    var box = document.getElementById('readbox');
    if (!box || !round || !round.q) return;
    var q = round.q;
    var sp = document.getElementById('speaker');
    if (sp) sp.hidden = true;
    var capEl = document.getElementById('speaker-cap');
    if (capEl) capEl.hidden = true;
    box.hidden = false;
    if (q.type === 'l1') {
      box.innerHTML = '<div class="read-label">معنى الكلمة</div>' +
        '<div class="read-ar">' + esc(q.item.ar || '') + '</div>';
    } else {
      box.innerHTML = '<div class="read-label">السؤال مكتوب</div>' +
        '<div class="read-en" dir="ltr">' + esc(q.audio) + '</div>';
    }
  }

  /* ================= الكلام ================= */

  function speakCurrent(rate) {
    if (!round || !round.q) return;
    if (state.mute) {
      showBanner('الصوت مقفول. شغّل الصوت من الزرار اللي فوق عشان تلعب بالسمع، أو اقرا السؤال هنا.', false);
      renderReadBox();
      startTimer();
      return;
    }
    var my = ++speakSeq;
    var sp = document.getElementById('speaker');
    var btn = document.getElementById('btn-play');
    var q = round.q;
    sp.hidden = false;
    sp.classList.add('speaking');
    if (btn) btn.hidden = true;
    var capEl = document.getElementById('speaker-cap');
    if (capEl) capEl.hidden = true;
    startTimer();
    SP.whenReady().then(function (ok) {
      if (my !== speakSeq) return;
      if (!ok) { SP.broken = true; speechUnavailable(); return; }
      return SP.speak(q.audio, rate).then(function (spoke) {
        if (my !== speakSeq) return;
        sp.classList.remove('speaking');
        if (!spoke) { speechUnavailable(); return; }
        if (!q.answered && btn) btn.hidden = false;
        if (!q.answered && capEl) capEl.hidden = false;
      });
    });
  }

  function speechUnavailable(quiet) {
    convertL2(true);
    var sp = document.getElementById('speaker');
    if (sp) sp.classList.remove('speaking');
    ['btn-replay', 'btn-slow'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.disabled = true;
    });
    var btn = document.getElementById('btn-play');
    if (btn) btn.hidden = true;
    if (!quiet) showBanner('مفيش صوت إنجليزي على الجهاز ده، فبنلعب بالقراءة. اللعبة شغالة عادي — السؤال مكتوب تحت.', true);
    renderReadBox();
    startTimer();
  }

  /* ================= المؤقت ================= */

  function startTimer() {
    if (round.started) return;
    round.started = true;
    var lastTick = -1;
    tickTimer = setInterval(function () {
      if (!round || !round.q || round.q.answered) return;
      round.timeLeft -= 0.1;
      if (round.timeLeft <= 0) {
        round.timeLeft = 0;
        updateTimerBar();

    var noAudio = state.mute || SP.broken || (SP.initDone && !SP.ready());
    ['btn-replay', 'btn-slow'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.disabled = noAudio;
    });
    if (!noAudio) {
      setTimeout(function () {
        if (!SP.ready() && round && round.q && !round.q.answered) {
          ['btn-replay', 'btn-slow'].forEach(function (id) {
            var el = document.getElementById(id);
            if (el) el.disabled = true;
          });
        }
      }, 1700);
    }
        answer(-1, 'timeout');
        return;
      }
      var secs = Math.ceil(round.timeLeft);
      if (secs <= 3 && secs !== lastTick) {
        lastTick = secs;
        SFX.play('tick');
      }
      updateTimerBar();

    var noAudio = state.mute || SP.broken || (SP.initDone && !SP.ready());
    ['btn-replay', 'btn-slow'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.disabled = noAudio;
    });
    if (!noAudio) {
      setTimeout(function () {
        if (!SP.ready() && round && round.q && !round.q.answered) {
          ['btn-replay', 'btn-slow'].forEach(function (id) {
            var el = document.getElementById(id);
            if (el) el.disabled = true;
          });
        }
      }, 1700);
    }
    }, 100);
  }

  function stopTimer() {
    if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
  }

  function updateTimerBar() {
    var bar = document.getElementById('tbar');
    if (!bar || !round) return;
    var pct = Math.max(0, Math.min(1, round.timeLeft / round.limit));
    bar.style.width = (pct * 100).toFixed(1) + '%';
    bar.classList.toggle('low', pct < 0.25);
  }

  /* ================= الإجابة ================= */

  function answer(i, how) {
    if (!round || !round.q || round.q.answered) return;
    var q = round.q;
    q.answered = true;
    q.picked = i;
    stopTimer();
    SP.stop();

    var ok = i === q.answerIndex && how !== 'timeout';
    var buttons = document.querySelectorAll('.choice');
    buttons.forEach(function (b, idx) {
      b.disabled = true;
      if (idx === q.answerIndex) b.classList.add('ok');
      if (idx === i && !ok) b.classList.add('bad');
    });

    var playBtnAfter = document.getElementById('btn-play');
    if (playBtnAfter) playBtnAfter.hidden = true;
    var spAfter = document.getElementById('speaker');
    if (spAfter) { spAfter.classList.remove('speaking'); spAfter.classList.add('idle'); }
    var capAfter = document.getElementById('speaker-cap');
    if (capAfter) capAfter.hidden = true;

    if (ok) {
      round.combo += 1;
      round.correct += 1;
      round.bestCombo = Math.max(round.bestCombo, round.combo);
      var timeBonus = Math.round((round.timeLeft / round.limit) * 50);
      var comboBonus = Math.min(round.combo, 5) * 20;
      var gain = 100 + comboBonus + timeBonus;
      round.score += gain;
      SFX.play('correct');
      if (round.combo >= 2) {
        setTimeout(function () { SFX.play('combo', { combo: round.combo }); }, 190);
      }
    } else {
      if (how === 'timeout') SFX.play('timeup');
      else SFX.play('wrong');
      round.combo = 0;
      round.misses.push({ type: q.type, item: q.item, audio: q.audio, answerText: q.answerText, picked: i >= 0 ? q.choices[i].text : '' });
    }

    state.answered += 1;
    if (ok) state.correct += 1;
    save();

    document.getElementById('score').textContent = round.score;
    var comboBtn = document.getElementById('btn-combo');
    comboBtn.hidden = round.combo < 2;
    comboBtn.innerHTML = ic('bolt', 15) + '<span>' + round.combo + ' ورا بعض</span>';

    var hintEl = document.getElementById('hintline');
    if (hintEl) hintEl.hidden = true;
    var fb = document.getElementById('feedback');
    fb.hidden = false;
    var hint = q.item.hint ? '<div class="fb-hint">' + esc(q.item.hint) + '</div>' : '';
    var head = ok
      ? '<div class="fb-head ok">صح' + (round.combo >= 2 ? ' <span class="fb-combo">' + ic('bolt', 13) + ' ' + round.combo + ' ورا بعض</span>' : '') + '</div>'
      : '<div class="fb-head bad">' + (how === 'timeout' ? 'الوقت خلص' : 'غلط') + '</div>' +
        '<div class="fb-line">الإجابة الصح: <b dir="ltr" class="num">' + esc(q.answerText) + '</b></div>';
    fb.innerHTML = head +
      '<div class="fb-audio"><span dir="ltr">' + esc(q.audio) + '</span></div>' +
      hint +
      '<div class="fb-actions">' +
      ((state.mute || !SP.ready()) ? '' : '<button class="mini" id="fb-hear">' + ic('sound', 15) + '<span>اسمع الصح</span></button>') +
      '<button class="mini primary" id="fb-next">' + (round.index + 1 >= round.items.length ? 'النتيجة' : 'اللي بعده') + ' ←</button>' +
      '</div>';

    var fbHear = document.getElementById('fb-hear');
    if (fbHear) fbHear.addEventListener('click', function () {
      SFX.play('replay');
      if (state.mute) return;
      SP.speak(q.audio, 0.9);
    });
    document.getElementById('fb-next').addEventListener('click', function () {
      SFX.play('tap');
      nextQuestion();
    });

    /* نسمّع الإجابة الصح بعد لحظة */
    if (!state.mute && SP.ready()) {
      setTimeout(function () {
        if (round && round.q === q && !state.mute && SP.ready()) SP.speak(q.audio, 0.95);
      }, 520);
    }

    fb.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function nextQuestion() {
    round.index += 1;
    if (round.index >= round.items.length) {
      finishRound();
      return;
    }
    screenPlay();
    loadQuestion();
    /* من تاني سؤال، بنشغّل تلقائي بعد ما الطالب ادّى أول لمسة */
    if (!state.mute && SP.ready() && !state.readMode) {
      setTimeout(function () { speakCurrent(1); }, 120);
    }
  }

  /* ================= النتيجة ================= */

  function finishRound() {
    stopTimer();
    SP.stop();
    var L = LEVELS[round.level];
    var total = round.items.length;
    var acc = Math.round((round.correct / total) * 100);
    var prevBest = state.best[round.level] || 0;
    var isBest = round.score > prevBest;
    if (isBest) state.best[round.level] = round.score;
    state.plays += 1;
    state.rounds.push({ ts: Date.now(), level: round.level, score: round.score, acc: acc });
    state.rounds = state.rounds.slice(-20);
    save();

    SFX.play('end');
    if (isBest) setTimeout(function () { SFX.play('best'); }, 900);

    var title = acc === 100 ? 'جولة كاملة صح' : acc >= 70 ? 'شغل حلو' : acc >= 40 ? 'محتاج تسمع تاني' : 'لسه بدري';
    var badgeIcon = acc === 100 ? 'medal' : acc >= 70 ? 'head' : acc >= 40 ? 'sliders' : 'sound';
    var badgeTone = acc >= 70 ? 'good' : acc >= 40 ? 'mid' : 'low';

    var misses = round.misses.length
      ? '<div class="misses"><h3>حاجات تراجعها</h3>' + round.misses.map(function (m, i) {
        return '<div class="miss"><div class="miss-top"><span class="miss-en" dir="ltr">' + esc(m.answerText) + '</span>' +
          '<button class="mini hear" data-hear="' + i + '">' + ic('sound', 16) + '</button></div>' +
          (m.picked ? '<div class="miss-sub">انت اخترت: <span dir="ltr">' + esc(m.picked) + '</span></div>' : '<div class="miss-sub">الوقت خلص قبل ما تجاوب</div>') +
          '</div>';
      }).join('') + '</div>'
      : '<p class="perfect">مفيش ولا غلطة. كل حاجة سمعتها صح.</p>';

    app.innerHTML =
      '<div class="screen result">' +
      '<div class="res-top">' +
      '<div class="res-badge ' + badgeTone + '" aria-hidden="true">' + ic(badgeIcon, 34) + '</div>' +
      '<h1>' + esc(title) + '</h1>' +
      '<div class="res-level">' + esc(L.title) + '</div>' +
      '</div>' +
      '<div class="card res-score">' +
      '<div class="score-big num">' + round.score + '</div>' +
      (isBest ? '<div class="newbest">' + ic('star', 13) + '<span>رقم قياسي جديد</span></div>' : '<div class="bestline">أفضل نتيجة: <b class="num">' + state.best[round.level] + '</b></div>') +
      '<div class="res-stats">' +
      '<div><b class="num">' + round.correct + '/' + total + '</b><small>صح</small></div>' +
      '<div><b class="num">' + acc + '%</b><small>دقة</small></div>' +
      '<div><b class="num">' + round.bestCombo + '</b><small>أطول سلسلة</small></div>' +
      '</div>' +
      '</div>' +
      misses +
      '<div class="res-actions">' +
      '<button class="big-btn primary" id="again">العب تاني</button>' +
      '<button class="big-btn" id="home">الرئيسية</button>' +
      '</div>' +
      '</div>';

    document.getElementById('again').addEventListener('click', function () {
      SFX.play('start');
      startRound(round.level);
    });
    document.getElementById('home').addEventListener('click', function () {
      SFX.play('tap');
      screenHome();
    });
    app.querySelectorAll('[data-hear]').forEach(function (b) {
      b.addEventListener('click', function () {
        var m = round.misses[Number(b.getAttribute('data-hear'))];
        SFX.play('replay');
        if (!state.mute) SP.speak(m.audio, 0.9);
      });
    });
  }

  /* ================= البداية ================= */

  function boot() {
    SFX.setMuted(state.mute);
    SP.init();
    screenHome();
    /* أول لمسة في أي مكان: نشغّل الصوت ونحمّل الأصوات */
    var once = function () {
      SFX.unlock();
      SP.init();
      document.removeEventListener('pointerdown', once);
    };
    document.addEventListener('pointerdown', once);
  }

  boot();

  /* واجهة للاختبار الآلي فقط */
  window.MAIK_DEBUG = {
    state: function () { return state; },
    round: function () { return round; },
    start: startRound,
    answer: answer,
    next: nextQuestion,
    home: screenHome,
    speech: function () { return { supported: SP.supported, ready: SP.ready(), broken: SP.broken, voice: SP.voice ? SP.voice.name : null }; },
    log: function () { return window.__maikLog || []; }
  };
})();
