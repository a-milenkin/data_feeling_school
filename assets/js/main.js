(function () {
  var burger = document.querySelector('.burger');
  var nav = document.querySelector('.nav');
  if (burger && nav) {
    burger.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      burger.setAttribute('aria-expanded', open);
    });
  }

  // подсветка текущего раздела
  var path = location.pathname;
  document.querySelectorAll('.nav a[data-section]').forEach(function (a) {
    var s = a.getAttribute('data-section');
    if (s === '/' ? path === '/' : path.indexOf(s) === 0) a.classList.add('active');
  });

  // плавное появление блоков
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  // фильтр статей в блоге (поддерживает ?course=n8n)
  var chips = document.querySelectorAll('[data-filter]');
  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      chips.forEach(function (x) { x.classList.remove('on'); });
      c.classList.add('on');
      var f = c.getAttribute('data-filter');
      document.querySelectorAll('.post-card').forEach(function (p) {
        p.style.display = (f === 'all' || p.getAttribute('data-course') === f) ? '' : 'none';
      });
    });
  });
  function applyBlogFilter() {
    var want = new URLSearchParams(location.hash.slice(1)).get('course') ||
      new URLSearchParams(location.search).get('course') || 'all';
    chips.forEach(function (c) { if (c.getAttribute('data-filter') === want) c.click(); });
  }
  if (chips.length) {
    applyBlogFilter();
    window.addEventListener('hashchange', applyBlogFilter);
  }

  // потоки практикума: старт 1-го числа каждого месяца в 00:00 МСК, 1 ноября 2026 — поток №3.
  // Первые три недели месяца к оплате на сайте добавляется ещё −5%; бонус сгорает,
  // когда до старта следующего потока остаётся BONUS_CLOSE_DAYS дней или меньше.
  // Те же правила на сервере: src/static/pay/lib.php (цену в итоге считает он).
  var STREAM = { year: 2026, month: 10, number: 3 }; // month с нуля: 10 = ноябрь
  var STEPIK_PRICE = 48500, SITE_OFF = 7, BONUS_OFF = 5, BONUS_CLOSE_DAYS = 7;
  var MSK = 3 * 3600 * 1000;
  var MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  var plural = function (n, forms) {
    var a = n % 100, b = n % 10;
    return forms[a > 10 && a < 20 ? 2 : b === 1 ? 0 : b > 1 && b < 5 ? 1 : 2];
  };
  var rub = function (n) { return String(n).replace(/\B(?=(\d{3})+$)/g, ' ') + ' ₽'; };
  var streamAt = function (y, m) { // поток, стартующий 1-го числа месяца m года y
    var months = (y - STREAM.year) * 12 + m - STREAM.month;
    return { number: STREAM.number + months, start: Date.UTC(y, m, 1) - MSK, day: '1 ' + MONTHS[m], year: y };
  };
  var nextStream = function () {
    var msk = new Date(Date.now() + MSK);
    return streamAt(msk.getUTCFullYear() + (msk.getUTCMonth() === 11 ? 1 : 0), (msk.getUTCMonth() + 1) % 12);
  };
  var timers = document.querySelectorAll('[data-stream-timer]');
  if (timers.length) {
    var st = nextStream();
    var bonusEnd = st.start - BONUS_CLOSE_DAYS * 86400000;
    var bonus = Date.now() < bonusEnd;
    var off = SITE_OFF + (bonus ? BONUS_OFF : 0);
    var setAll = function (sel, fn) { document.querySelectorAll(sel).forEach(fn); };
    setAll('[data-stream-tag]', function (el) { el.textContent = 'Поток №' + st.number + ' · старт ' + st.day; });
    setAll('[data-stream-name]', function (el) { el.textContent = 'потока №' + st.number; });
    setAll('[data-stream-date]', function (el) { el.textContent = st.day; });
    setAll('[data-stream-number]', function (el) { el.textContent = ' №' + st.number; });
    // бронь места: личка Алерона с номером потока (tracking.py подставляет общий текст, здесь — точный)
    setAll('[data-book]', function (el) {
      el.href = 'https://t.me/Aleron_df?text=' + encodeURIComponent('Привет! Хочу забронировать место в потоке №' + st.number +
        ' практикума по пет-проектам (старт ' + st.day + '). Есть пара вопросов — подойдёт ли курс под мою ситуацию?');
    });
    // под таймером: в декабре — «последний поток года», в остальные месяцы — про ограниченные места
    setAll('[data-stream-note]', function (el) {
      if (new Date(st.start + MSK).getUTCMonth() === 11) el.textContent = '🔥 Последний поток в ' + st.year + ' году';
    });
    setAll('[data-site-price]', function (el) { el.textContent = rub(Math.round(STEPIK_PRICE * (100 - off) / 100)); });
    setAll('[data-site-off]', function (el) { el.textContent = '−' + off + '%'; });
    setAll('[data-bonus-date]', function (el) { // последний день бонуса по Москве
      var d = new Date(bonusEnd - 1 + MSK);
      el.textContent = d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()];
    });
    setAll('[data-bonus-deal]', function (el) {
      var pay = document.querySelector('[data-pay]'); // скидка видна, только когда видна кнопка оплаты на сайте
      el.hidden = !(bonus && pay && (!pay.hidden || new URLSearchParams(location.search).get('pay_test')));
    });
    setAll('[data-stream-schedule]', function (ol) {
      var html = '';
      for (var i = 0; i < 12; i++) {
        var m = (new Date(st.start + MSK).getUTCMonth() + i) % 12;
        var y = st.year + Math.floor((new Date(st.start + MSK).getUTCMonth() + i) / 12);
        var s = streamAt(y, m);
        html += '<li><b>Поток №' + s.number + '</b><span>' + s.day + ' ' + s.year + '</span></li>';
      }
      ol.innerHTML = html;
    });
    var LABELS = { d: ['день', 'дня', 'дней'], h: ['час', 'часа', 'часов'], m: ['минута', 'минуты', 'минут'], s: ['секунда', 'секунды', 'секунд'] };
    var tick = function () {
      var left = Math.max(0, st.start - Date.now());
      if (!left) { location.reload(); return; } // поток стартовал — пересчитываем следующий
      var v = { d: Math.floor(left / 86400000), h: Math.floor(left / 3600000) % 24, m: Math.floor(left / 60000) % 60, s: Math.floor(left / 1000) % 60 };
      timers.forEach(function (t) {
        Object.keys(v).forEach(function (k) {
          t.querySelector('[data-t="' + k + '"]').textContent = (v[k] < 10 ? '0' : '') + v[k];
          t.querySelector('[data-l="' + k + '"]').textContent = plural(v[k], LABELS[k]);
        });
      });
    };
    tick();
    setInterval(tick, 1000);
  }

  // оплата на сайте (ЮKassa): форма → /pay/create.php → страница оплаты
  // ?pay_test=<код> показывает скрытую кнопку и включает тестовую цену 1 ₽
  var modal = document.getElementById('pay-modal');
  if (modal) {
    var test = new URLSearchParams(location.search).get('pay_test');
    var form = modal.querySelector('form');
    var err = modal.querySelector('.pay-error');
    var submit = modal.querySelector('[data-pay-submit]');
    if (test) modal.querySelector('[data-pay-price]').textContent = 'ТЕСТ · 1 ₽';
    document.querySelectorAll('[data-pay]').forEach(function (b) {
      if (test) b.hidden = false;
      b.addEventListener('click', function () { modal.showModal(); });
    });
    modal.querySelector('[data-pay-close]').addEventListener('click', function () { modal.close(); });
    modal.addEventListener('click', function (e) { if (e.target === modal) modal.close(); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = function (n) { return form.elements.namedItem(n); }; // form.name занят именем самой формы
      var d = {
        name: f('name').value, email: f('email').value, tg: f('tg').value,
        website: f('website').value, consent: f('consent').checked, test: test || ''
      };
      var miss = !d.name.trim() ? 'Укажите имя' : !f('email').checkValidity() || !d.email ? 'Проверьте почту'
        : !d.tg.trim() ? 'Укажите ник в Telegram' : !d.consent ? 'Нужно согласие с офертой и политикой' : '';
      if (miss) { err.textContent = miss; err.hidden = false; return; }
      err.hidden = true;
      submit.disabled = true;
      submit.textContent = 'Создаём платёж…';
      fetch('/pay/create.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) })
        .then(function (r) { return r.json(); })
        .then(function (r) {
          if (r.url) { location.href = r.url; return; }
          throw new Error(r.error);
        })
        .catch(function (x) {
          err.textContent = (x && x.message) || 'Не получилось создать платёж. Попробуйте ещё раз.';
          err.hidden = false;
          submit.disabled = false;
          submit.textContent = 'Перейти к оплате';
        });
    });
  }

  // пасхалка: клик по Claude Коту (игра слов с Claude Code) открывает классическую 2048
  var g2048 = document.getElementById('g2048');
  if (g2048) {
    var board = g2048.querySelector('[data-g-board]');
    var scoreEl = g2048.querySelector('[data-g-score]');
    var bestEl = g2048.querySelector('[data-g-best]');
    var msg = g2048.querySelector('[data-g-msg]');
    var win = g2048.querySelector('[data-g-win]');
    // ссылка в личку с готовым текстом (собираем в JS: tracking.py переписывает только ссылки из HTML)
    g2048.querySelector('[data-g-claim]').href = 'https://t.me/Aleron_df?text=' +
      encodeURIComponent('Привет! Я собрал 256 в игре 2048 на сайте datafeelingschool.ru — хочу особые условия на практикум 🏆');
    var grid, score, won;
    var PRIZE_TILE = 256; // плитка, за которую даём особые условия
    var best = 0;
    try { best = +localStorage.getItem('g2048best') || 0; } catch (e) {}
    var LINES = { // индексы клеток в порядке сдвига для каждого направления
      left: [[0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11], [12, 13, 14, 15]],
      up: [[0, 4, 8, 12], [1, 5, 9, 13], [2, 6, 10, 14], [3, 7, 11, 15]]
    };
    LINES.right = LINES.left.map(function (l) { return l.slice().reverse(); });
    LINES.down = LINES.up.map(function (l) { return l.slice().reverse(); });
    var addTile = function () {
      var empty = [];
      grid.forEach(function (v, i) { if (!v) empty.push(i); });
      if (empty.length) grid[empty[Math.floor(Math.random() * empty.length)]] = Math.random() < 0.9 ? 2 : 4;
    };
    var canMove = function () {
      if (grid.indexOf(0) !== -1) return true;
      return LINES.left.concat(LINES.up).some(function (l) {
        return l.some(function (idx, k) { return k < 3 && grid[idx] === grid[l[k + 1]]; });
      });
    };
    var render = function () {
      board.innerHTML = grid.map(function (v) {
        return '<div class="g-cell' + (v ? ' t' + Math.min(v, 4096) : '') + '">' + (v || '') + '</div>';
      }).join('');
      scoreEl.textContent = score;
      if (score > best) { best = score; try { localStorage.setItem('g2048best', best); } catch (e) {} }
      bestEl.textContent = best;
    };
    var say = function (text) { msg.textContent = text; msg.hidden = !text; };
    var newGame = function () {
      grid = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
      score = 0; won = false;
      addTile(); addTile(); say(''); win.hidden = true; render();
    };
    var move = function (dir) {
      var moved = false;
      LINES[dir].forEach(function (l) {
        var vals = l.map(function (i) { return grid[i]; }).filter(Boolean);
        var out = [];
        for (var k = 0; k < vals.length; k++) {
          if (vals[k] === vals[k + 1]) { out.push(vals[k] * 2); score += vals[k] * 2; k++; } else out.push(vals[k]);
        }
        l.forEach(function (i, k) {
          var v = out[k] || 0;
          if (grid[i] !== v) moved = true;
          grid[i] = v;
        });
      });
      if (!moved) return;
      addTile(); render();
      if (!won && grid.some(function (v) { return v >= PRIZE_TILE; })) { won = true; say(''); win.hidden = false; g2048.scrollTop = g2048.scrollHeight; /* на узком экране кнопка приза ниже поля */ }
      else if (!canMove()) say('Ходов нет. Кот вздыхает. Жми «Заново».');
    };
    document.querySelectorAll('[data-2048]').forEach(function (el) {
      var open = function () { if (!grid) newGame(); g2048.showModal(); };
      el.addEventListener('click', open);
      el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });
    g2048.querySelector('[data-g-close]').addEventListener('click', function () { g2048.close(); });
    g2048.querySelector('[data-g-new]').addEventListener('click', newGame);
    g2048.addEventListener('click', function (e) { if (e.target === g2048) g2048.close(); });
    var KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
    document.addEventListener('keydown', function (e) {
      if (g2048.open && KEYS[e.key]) { e.preventDefault(); move(KEYS[e.key]); }
    });
    var tx, ty;
    board.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
    board.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
      move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
    });
  }

  // страница после оплаты: ждём подтверждения от ЮKassa
  var box = document.querySelector('[data-pay-status]');
  if (box) {
    var order = new URLSearchParams(location.search).get('order');
    var tries = 0;
    var show = function (s) {
      box.querySelectorAll('[data-state]').forEach(function (el) { el.hidden = el.getAttribute('data-state') !== s; });
    };
    var poll = function () {
      fetch('/pay/status.php?order=' + encodeURIComponent(order || ''))
        .then(function (r) { return r.json(); })
        .then(function (r) {
          if (r.status === 'succeeded' || r.status === 'canceled' || r.status === 'not_found') return show(r.status === 'not_found' ? 'canceled' : r.status);
          if (++tries < 40) setTimeout(poll, 3000); else show('slow');
        })
        .catch(function () { if (++tries < 40) setTimeout(poll, 3000); else show('slow'); });
    };
    poll();
  }
})();

(function(){
  var form = document.getElementById('idea-test');
  if (!form) return;
  var result = document.getElementById('idea-result');
  var advice = [
    ['Оцени стоимость проблемы', 'Попроси клиента показать, как он решал задачу в последний раз. Запиши потраченные часы, стоимость работы и частоту повторений за месяц.'],
    ['Проверь, кто ищет решение', 'Выпиши три фразы клиента. Посмотри частотность в Вордстате и найди свежие вопросы в профильном чате. Если никто не ищет решение, сравни эту задачу со следующей идеей.'],
    ['Проверь, зачем менять привычный инструмент', 'Попроси трёх пользователей показать, что они доделывают вручную. Если все трое уже довольны, выбери другую задачу.'],
    ['Найди канал первых продаж', 'Составь список из десяти потенциальных покупателей. Выбери одно сообщество или один поисковый запрос и предложи разбор конкретной задачи.'],
    ['Предложи платный пилот', 'Назови одному покупателю цену, срок и результат. Попробуй выполнить услугу вручную. Если человек согласен платить повторно, посчитай затраты и проверь оставшиеся критерии.']
  ];
  form.addEventListener('submit', function(e){
    e.preventDefault();
    var values = Array.from(new FormData(form).values());
    var idx = values.indexOf('0');
    if (idx < 0) idx = values.indexOf('1');
    if (idx < 0) idx = 4;
    document.getElementById('idea-score').textContent = 'Подтверждено ' + values.filter(function(v){return v==='2';}).length + ' из 4';
    document.getElementById('idea-next').textContent = advice[idx][0];
    document.getElementById('idea-action').textContent = advice[idx][1];
    form.hidden = true;
    result.hidden = false;
    result.focus({preventScroll:true});
    document.getElementById('test').scrollIntoView({block:'start'});
  });
  result.querySelector('.idea-edit').addEventListener('click', function(){
    result.hidden = true;
    form.hidden = false;
    form.querySelector('input:checked').focus();
  });
})();

// Оригинальные фрагменты сообщений открываются поверх страницы.
// Без поддержки dialog ссылка по-прежнему открывает сам файл.
(function () {
  var links = document.querySelectorAll('.october-grid a, .b2b-story a, .portfolio-hero figure a, .voices figure a[href^="/assets/"], .proof-grid a');
  if (!links.length || !window.HTMLDialogElement) return;
  var box = document.createElement('dialog');
  if (!box.showModal) return;
  box.className = 'proof-dialog';
  box.setAttribute('aria-label', 'Увеличенный снимок');
  var close = document.createElement('button');
  close.type = 'button';
  close.textContent = 'Закрыть ×';
  box.appendChild(close);
  document.body.appendChild(box);
  close.addEventListener('click', function () { box.close(); });
  box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
  links.forEach(function (link) {
    link.addEventListener('click', function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      box.replaceChildren(close);
      var images = link.querySelectorAll('img');
      if (!images.length) images = link.closest('figure').querySelectorAll('img');
      images.forEach(function (image) {
        var full = image.cloneNode();
        full.loading = 'eager';
        box.appendChild(full);
      });
      box.showModal();
      box.scrollTop = 0;
    });
  });
})();
