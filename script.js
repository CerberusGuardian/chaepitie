(() => {
  'use strict';
  const S = window.SITE;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => Number(n || 0).toLocaleString('ru-RU');
  const mmss = s => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const clean = n => String(n || '').replace(/[\u5350\u534D]/g, '').replace(/\s+/g, ' ').trim();
  const api = async p => { try { const r = await fetch(p, { cache: 'no-store' }); return r.ok ? await r.json() : null; } catch { return null; } };
  const date = (iso, o) => new Date(iso).toLocaleDateString('ru-RU', o || { day: 'numeric', month: 'long', year: 'numeric' });
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const getC = () => { try { return localStorage.getItem('cookies'); } catch (e) { return null; } };
  const setC = v => { try { localStorage.setItem('cookies', v); } catch (e) { /* нет доступа к хранилищу */ } };

  // число плавно «докручивается» до значения
  const num = (el, n) => {
    n = Math.round(+n || 0);
    const from = +el.dataset.v || 0;
    if (reduce || from === n) { el.textContent = fmt(n); el.dataset.v = n; return; }
    el.dataset.v = n;
    const t0 = performance.now();
    const step = t => { const k = Math.min(1, (t - t0) / 900); el.textContent = fmt(Math.round(from + (n - from) * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  const textOn = c => { const h = (c || '').replace('#', ''); if (h.length !== 6) return '#1a0f08'; const [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? '#1a0f08' : '#fff'; };
  const lift = c => { // тёмные цвета ролей осветляем, чтобы ник читался на тёмном фоне
    const h = (c || '').replace('#', ''); if (h.length !== 6) return '';
    let [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
    if (Math.max(r, g, b) - Math.min(r, g, b) < 40) return '';
    if (0.299 * r + 0.587 * g + 0.114 * b < 130) { r += (255 - r) * 0.5; g += (255 - g) * 0.5; b += (255 - b) * 0.5; }
    return `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
  };

  /* ---------- содержимое из content.js ---------- */
  $('#evList').innerHTML = S.events.map(e => `<div class="ev"><span class="d">${esc(e.date)}</span><div><b>${esc(e.title)}</b><span class="mut">${esc(e.text)}</span></div></div>`).join('');
  $('#randomQuote').textContent = S.quotes[Math.floor(Math.random() * S.quotes.length)];
  $('#partnersList').innerHTML = S.partners.map(p => `<div class="pr"><img class="pimg" src="${esc(p.image)}" alt=""><div style="flex:1"><b>${esc(p.name)}</b><p class="mut">${esc(p.text)}</p></div><a class="btn ghost" href="${esc(p.url)}" target="_blank" rel="noopener">Заглянуть</a></div>`).join('');

  /* ---------- живой фон: лепестки, светлячки, мягкое свечение позади содержимого ---------- */
  (function fx() {
    const r = (a, b) => a + Math.random() * (b - a);
    const I = (box, c, st) => { const i = document.createElement('i'); i.className = c; i.style.cssText = st; $(box).appendChild(i); };
    const small = innerWidth < 700;
    [[-6, -4, 520, 'rgba(162,29,33,.20)', 20, 140, 90], [22, 74, 560, 'rgba(162,29,33,.20)', 18, 120, -100]]
      .forEach(([x, y, w, c, t, dx, dy]) => I('#fxb', 'bl', `left:${x}%;top:${y}%;width:${w}px;height:${w}px;background:${c};--t:${t}s;--x:${dx}px;--y:${dy}px`));
    for (let i = 0; i < (small ? 12 : 26); i++) {
      const t = Math.round(r(16, 30));
      I('#fx', 'pt', `--l:${Math.round(r(1, 97))}%;--w:${Math.round(r(14, 26))}px;--t:${t}s;--d:-${Math.round(r(0, t))}s;--s:${Math.round(r(3, 6))}s`);
    }
    for (let i = 0; i < (small ? 4 : 8); i++) I('#fx', 'ff', `left:${r(3, 96).toFixed(1)}%;top:${r(5, 95).toFixed(1)}vh;animation-delay:-${r(0, 6).toFixed(1)}s`);
  })();

  /* ---------- блоки появляются при прокрутке ---------- */
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.06 });
    $$('.card').forEach(c => { c.classList.add('rv'); io.observe(c); });
  }

  /* ---------- вход через Discord ---------- */
  let isMember = false;
  async function auth() {
    const box = $('#auth');
    const me = await api('/api/auth/me');
    if (me && me.loggedIn && me.user) {
      const u = me.user; isMember = !!u.member;
      box.innerHTML = `<span class="who">${u.avatar ? `<img src="${esc(u.avatar)}" alt="">` : ''}<span>${esc(clean(u.name || u.username))}</span></span><a class="btn ghost" href="/api/auth/logout">Выйти</a>`;
      drawVoice();
    } else {
      box.innerHTML = '<a class="btn ghost" href="/api/auth/login"><i class="dsc"></i>Войти через Discord</a>';
    }
  }

  /* ---------- сервер и администрация ---------- */
  async function server() {
    const d = await api('/api/server');
    if (!d) return;
    if (d.server && d.server.icon) { $$('.js-icon').forEach(i => { i.src = d.server.icon; }); $('#fav').href = d.server.icon; }
    lastTeam = d.team || [];
    renderTeam();
  }

  /* ---------- пасхалка: у GAZIROVKA кнопка «Не писать» убегает от курсора ---------- */
  let lastTeam = [], gzDone = false, gzFly = null, gzTimer;
  const toast = t => { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(gzTimer); gzTimer = setTimeout(() => el.classList.remove('on'), 3800); };
  const isGaz = m => (S.gazirovkaId && String(m.id) === String(S.gazirovkaId)) || /gazirovka|газировка/i.test(`${m.name || ''} ${m.username || ''}`);
  function renderTeam() {
    if (gzFly) { gzFly.remove(); gzFly = null; }
    const team = lastTeam;
    $('#team').hidden = !team.length;
    $('#teamList').innerHTML = team.map(m => {
      const name = clean(m.name) || m.username || '';
      const col = lift(m.color);
      const link = m.id ? `https://discord.com/users/${encodeURIComponent(m.id)}` : null; // профиль в Discord, откуда можно написать
      const body = `<img src="${esc(m.avatar)}" alt="" loading="lazy"><div><b${col ? ` style="color:${col}"` : ''}>${esc(name)}</b><span class="rl" style="background:${esc(m.color || '#8DB8E8')};color:${textOn(m.color || '#8DB8E8')}">${esc(m.roleLabel || '')}</span></div>`;
      if (isGaz(m) && !gzDone) return `<div class="ld gz">${body}<span class="gz-slot"><button type="button" class="gz-btn" id="gzBtn">Не писать</button></span></div>`;
      return link ? `<a class="ld" href="${link}" target="_blank" rel="noopener" title="Открыть профиль ${esc(name)} в Discord">${body}<span class="dm">Написать</span></a>` : `<div class="ld">${body}</div>`;
    }).join('');
    initGaz();
  }
  function initGaz() {
    const b = $('#gzBtn'); if (!b) return;
    const slot = b.parentNode; slot.style.minWidth = b.offsetWidth + 'px'; slot.style.minHeight = b.offsetHeight + 'px';
    let jumps = 0;
    const finish = msg => { gzDone = true; toast(msg); renderTeam(); };
    b.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse') return; // на телефоне убегать некуда, там работает нажатие
      if (++jumps > 14) { finish('Устала бегать. Ладно, пиши.'); return; }
      if (b.parentNode !== document.body) { gzFly = b; document.body.appendChild(b); } // переносим в body, иначе fixed считается от карточки
      b.classList.add('fly');
      b.style.left = Math.round(8 + Math.random() * (innerWidth - b.offsetWidth - 16)) + 'px';
      b.style.top = Math.round(8 + Math.random() * (innerHeight - b.offsetHeight - 16)) + 'px';
    });
    b.addEventListener('click', () => finish('КАК?! Ладно, ты победил.'));
  }

  /* ---------- актив сервера ---------- */
  let act = null, per = 'today', metric = 'messages', cDays = [], cVals = [], cDefault = '';
  const WD = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
  const fv = v => metric === 'messages' ? fmt(Math.round(v)) : (v === 0 ? '0' : (v < 10 ? Math.round(v * 10) / 10 : Math.round(v)).toLocaleString('ru-RU')) + ' ч';
  const dlong = d => date(d, { day: 'numeric', month: 'long' });
  function drawChart() {
    if (!act) return;
    const n = per === 'last30days' ? 30 : 7;
    cDays = (act.daily || []).slice(-n);
    cVals = cDays.map(d => metric === 'messages' ? (d.messages || 0) : (d.voiceMinutes || 0) / 60);
    const max = Math.max(0, ...cVals), top = max || 1, total = cVals.reduce((a, b) => a + b, 0), avg = total / (cVals.length || 1), rec = cVals.indexOf(max);
    $('#chartTitle').textContent = (metric === 'messages' ? 'Сообщения' : 'Часы в голосовых') + ' по дням, последние ' + n + ' дн.';
    $('#plot').innerHTML = `<span class="gl" style="bottom:100%"><em>${fv(top)}</em></span><span class="gl" style="bottom:50%"><em>${fv(top / 2)}</em></span>`
      + (max ? `<span class="avg" style="bottom:${avg / top * 100}%"><em>в среднем ${fv(avg)}</em></span>` : '')
      + cDays.map((d, i) => `<i class="${max && i === rec ? 'rec' : ''}" data-i="${i}" tabindex="0" role="img" aria-label="${esc(dlong(d.date))}: ${fv(cVals[i])}" style="height:${Math.max(cVals[i] / top * 100, 2)}%;animation-delay:${(i * 0.04).toFixed(2)}s">${n === 7 ? `<span class="cv">${fv(cVals[i])}</span>` : ''}</i>`).join('');
    $('#axis').innerHTML = cDays.map((d, i) => {
      const dt = new Date(d.date + 'T12:00:00'), first = i === 0 || dt.getDate() === 1;
      const txt = n === 7 ? WD[dt.getDay()] + ' ' + dt.getDate() : (i % 5 === 0 || i === cDays.length - 1 ? (first ? dt.getDate() + ' ' + dt.toLocaleDateString('ru-RU', { month: 'short' }).replace('.', '') : dt.getDate()) : '');
      return `<span><u>${txt}</u></span>`;
    }).join('');
    cDefault = max ? `Всего: ${fv(total)}. Рекорд: ${dlong(cDays[rec].date)}, ${fv(max)}. Сегодня обведён рамкой.` : 'За этот период данных пока нет.';
    $('#chartInfo').textContent = cDefault;
  }
  function drawVoice() {
    if (!act) return;
    const ch = (act.now && act.now.voice && act.now.voice.channels) || [];
    const url = c => isMember && c.id ? `https://discord.com/channels/${S.guildId}/${encodeURIComponent(c.id)}` : S.invite; // участнику открываем сам канал, остальным приглашение
    $('#voice').innerHTML = ch.length ? ch.map(c => `<a class="vr" href="${esc(url(c))}" target="_blank" rel="noopener" title="Присоединиться к каналу">${esc(c.name)}<em class="jn">Присоединиться</em><small>${fmt(c.count)}</small></a>`).join('') : '<p class="mut" style="margin-bottom:8px">Сейчас в голосовых тихо</p>';
  }
  function drawPulse() {
    if (!act) return;
    const n = act.now || {}, p = act[per] || {};
    num($('#pMembers'), n.members); num($('#pVoice'), n.voice && n.voice.count); num($('#pMsgs'), act.today && act.today.messages);
    const hasOnline = n.online != null;
    $('#tileOnline').hidden = !hasOnline; $('#chipOnline').hidden = !hasOnline;
    if (hasOnline) { num($('#pOnline'), n.online); num($('#vOnline'), n.online); }
    $('#chipMembers').hidden = n.members == null; num($('#vMembers'), n.members);
    $('#miniCap').textContent = per === 'today' ? 'За сегодня' : per === 'last7days' ? 'За 7 дней' : 'За 30 дней';
    num($('#mJoins'), p.joins); num($('#mLeaves'), p.leaves); num($('#mMsgs'), p.messages);
    const mins = p.voiceMinutes || 0;
    $('#mVoice').textContent = mins >= 120 ? Math.round(mins / 60) + ' ч' : mins ? mins + ' мин' : (p.voiceJoins ? p.voiceJoins + ' вх.' : '0');
    drawVoice();
    drawChart();
  }
  async function activity() { const d = await api('/api/activity'); if (d) { act = d; drawPulse(); } }
  $$('.segp button').forEach(b => b.addEventListener('click', () => { per = b.dataset.p; $$('.segp button').forEach(x => x.classList.toggle('on', x === b)); drawPulse(); }));
  $$('.segm button').forEach(b => b.addEventListener('click', () => { metric = b.dataset.m; $$('.segm button').forEach(x => x.classList.toggle('on', x === b)); drawChart(); }));
  const hint = e => { const b = e.target.closest && e.target.closest('#plot i'); $('#chartInfo').textContent = b ? dlong(cDays[+b.dataset.i].date) + ': ' + fv(cVals[+b.dataset.i]) + (metric === 'messages' ? ' сообщ.' : ' в голосовых') : cDefault; };
  ['mouseover', 'focusin'].forEach(t => $('#plot').addEventListener(t, hint));
  ['mouseleave', 'focusout'].forEach(t => $('#plot').addEventListener(t, () => { $('#chartInfo').textContent = cDefault; }));

  /* ---------- сейчас играет ---------- */
  let np = null;
  function drawMusic() {
    const t = np && np.t;
    $('#npEq').hidden = !t; $('#npTimes').hidden = !t;
    if (t && t.cover) $('#npCover').style.setProperty('--cv', `url("${String(t.cover).replace(/"/g, '%22')}")`); else $('#npCover').style.removeProperty('--cv');
    $('#npTitle').textContent = t ? t.title : 'Тишина в чайной';
    if (t && t.trackUrl) $('#npTitle').href = t.trackUrl; else $('#npTitle').removeAttribute('href');
    $('#npArtists').textContent = t ? (t.artists || []).join(', ') : 'Включите музыку в голосовом канале';
    $('#npAlbum').textContent = t && t.album ? t.album : '';
    $('#npMeta').textContent = t ? (t.source === 'spotify' ? 'Spotify' : 'ВКонтакте') + (t.queue ? ', в очереди: ' + t.queue : '') : '';
    if (!t) $('#npBar').style.width = '0';
  }
  async function music() {
    const d = await api('/api/now-playing');
    if (d && d.playing && d.track) {
      // сдвиг часов у посетителя не должен ломать полоску, поэтому поправку ограничиваем
      const age = Math.min(20, Math.max(0, (Date.now() - Date.parse(d.updatedAt)) / 1000 || 0));
      np = { t: d.track, elapsed: (d.track.elapsedSec || 0) + age, at: Date.now() };
    } else np = null;
    drawMusic();
  }
  setInterval(() => {
    if (!np) return;
    const dur = np.t.durationSec || 0;
    const e = Math.min(dur || Infinity, np.elapsed + (Date.now() - np.at) / 1000);
    $('#npBar').style.width = (dur ? e / dur * 100 : 0) + '%';
    $('#npT1').textContent = mmss(e); $('#npT2').textContent = dur ? mmss(dur) : '';
  }, 500);

  /* ---------- мифы ---------- */
  let myths = [], cur = 0;
  const media = m => m.kind === 'video' ? `<video src="${esc(m.url)}" autoplay loop muted playsinline></video>` : `<img src="${esc(m.url)}" alt="">`;
  function drawMyth() {
    const n = myths.length, st = $('#stage');
    $$('.arw').forEach(b => { b.hidden = n < 2; });
    if (!n) {
      $('#mythMain').innerHTML = '<p class="empty">Мифов пока нет. Новые появляются редко.</p>';
      $('#mythBadge').hidden = true; $('#mythText').textContent = ''; $('#mythDate').textContent = ''; $('#dots').innerHTML = '';
      st.style.removeProperty('--bgimg'); return;
    }
    const my = myths[cur], f = (my.media || [])[0];
    $('#mythMain').innerHTML = (my.media || []).map(media).join('');
    const b = !f ? '' : f.kind === 'video' ? 'ВИДЕО' : /\.gif(\?|$)/i.test(f.url) ? 'GIF' : '';
    $('#mythBadge').hidden = !b; $('#mythBadge').textContent = b;
    if (f && f.kind === 'image') st.style.setProperty('--bgimg', `url("${String(f.url).replace(/"/g, '%22')}")`); else st.style.removeProperty('--bgimg');
    $('#mythText').textContent = my.text || '';
    $('#mythDate').textContent = 'добавлен ' + date(my.createdAt);
    $('#dots').innerHTML = myths.slice(0, 15).map((m, i) => `<i class="${i === cur ? 'on' : ''}" data-i="${i}" role="button" tabindex="0" aria-label="Миф ${i + 1}"></i>`).join('');
  }
  const go = d => { if (myths.length > 1) { cur = (cur + d + myths.length) % myths.length; drawMyth(); } };
  $('#prev').onclick = () => go(-1);
  $('#next').onclick = () => go(1);
  $('#stage').addEventListener('keydown', e => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); });
  const pick = e => { const d = e.target.closest('#dots i'); if (d) { cur = +d.dataset.i; drawMyth(); } };
  $('#dots').addEventListener('click', pick);
  $('#dots').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(e); } });
  async function loadMyths() {
    // ссылки на картинки временные, поэтому мифы запрашиваем заново при каждой загрузке и нигде не храним
    const d = await api('/api/myths?limit=30');
    myths = d && d.enabled && d.myths ? d.myths.filter(m => (m.media || []).length) : [];
    cur = 0; drawMyth();
  }

  /* ---------- трансляции: плееры только после согласия на cookies ---------- */
  function streams() {
    const ok = getC() === 'all', tw = $('#embTw'), yt = $('#embYt');
    if (ok) {
      tw.className = 'emb tw live'; yt.className = 'emb yt live';
      tw.innerHTML = `<iframe src="https://player.twitch.tv/?channel=${encodeURIComponent(S.twitchChannel)}&parent=${encodeURIComponent(location.hostname)}&muted=true&autoplay=false" allowfullscreen title="Twitch"></iframe>`;
      yt.innerHTML = `<iframe src="https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(S.youtubePlaylist)}" allowfullscreen loading="lazy" title="YouTube"></iframe>`;
      $('#embNote').textContent = '';
    } else {
      tw.className = 'emb tw'; yt.className = 'emb yt';
      tw.innerHTML = 'Twitch<small>нажмите, чтобы включить плеер</small>';
      yt.innerHTML = 'YouTube<small>нажмите, чтобы включить плеер</small>';
      $('#embNote').textContent = 'Плееры загрузятся после согласия на cookies. Нажмите на плеер или «Принять все» в плашке.';
    }
  }
  ['#embTw', '#embYt'].forEach(id => {
    const e = $(id), on = () => { if (getC() !== 'all') { setC('all'); $('#ck').hidden = true; streams(); } };
    e.addEventListener('click', on);
    e.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); on(); } });
  });

  /* ---------- cookies ---------- */
  (function cookies() {
    const ck = $('#ck');
    if (!getC()) ck.hidden = false;
    $$('[data-ck]', ck).forEach(b => b.addEventListener('click', e => { e.preventDefault(); setC(b.dataset.ck); ck.hidden = true; streams(); }));
  })();

  /* ---------- пасхалка: 7 кликов по логотипу открывают комнату секретов ---------- */
  (function egg() {
    const logo = $('.lg img'), sec = $('#secret'); let clicks = 0, tm;
    const close = () => { sec.classList.remove('on'); sec.setAttribute('aria-hidden', 'true'); };
    logo.addEventListener('click', () => {
      clicks++; clearTimeout(tm);
      logo.style.transform = `rotate(${clicks * 15}deg) scale(${1 + clicks * 0.1})`;
      if (clicks >= 7) { sec.classList.add('on'); sec.setAttribute('aria-hidden', 'false'); clicks = 0; logo.style.transform = ''; }
      tm = setTimeout(() => { clicks = 0; logo.style.transform = ''; }, 2000);
    });
    $('#secretClose').addEventListener('click', close);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  })();

  /* ---------- запуск и обновление ---------- */
  streams(); auth(); server(); activity(); music(); loadMyths();
  setInterval(() => { if (!document.hidden) music(); }, 7000);
  setInterval(() => { if (!document.hidden) activity(); }, 60000);
  setInterval(() => { if (!document.hidden) server(); }, 300000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { music(); activity(); } });
})();
