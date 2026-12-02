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

  /* ---------- статичное содержимое из content.js ---------- */
    $('#evList').innerHTML = S.events.map((e, i) => `<div class="card ev e${i % 3 + 1}"><div class="dt">${esc(e.date)}</div><h3>${esc(e.title)}</h3><p class="mut">${esc(e.text)}</p></div>`).join('');
  $('#streams').innerHTML = S.streams.map(s => `<a class="sr" href="${esc(s.url)}" target="_blank" rel="noopener"><span class="pl"></span>${esc(s.name)}<small>смотреть</small></a>`).join('');
  $('#partnersList').innerHTML = S.partners.map(p => `<div class="card pt"><img class="pimg" src="${esc(p.image)}" alt=""><div style="flex:1"><h3>${esc(p.name)}</h3><p class="mut">${esc(p.text)}</p></div><a class="btn btn2" href="${esc(p.url)}" target="_blank" rel="noopener">Заглянуть</a></div>`).join('');

  /* ---------- бегущая лента: повторяем набор, пока не перекроет экран, и сдвигаем ровно на одну ширину ---------- */
  (function ticker() {
    const trk = $('#trk');
    if (!S.ticker || !S.ticker.length) return;
    const unit = '<div class="grp">' + S.ticker.map(t => `<span>${esc(t)}</span><i class="sp"></i>`).join('') + '</div>';
    const build = () => {
      trk.innerHTML = unit;
      const w = trk.firstElementChild.getBoundingClientRect().width;
      if (!w) return;
      trk.innerHTML = unit.repeat(Math.ceil(innerWidth / w) + 2);
      trk.style.setProperty('--gw', w + 'px');
      trk.style.animationDuration = Math.max(10, w / 70) + 's';
    };
    build();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(build);
    let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(build, 200); });
  })();

  /* ---------- живой фон: листья, светлячки, искры ---------- */
  (function fx() {
    const box = $('#fx');
    const r = (a, b) => a + Math.random() * (b - a);
    const I = (c, st) => { const i = document.createElement('i'); i.className = c; i.style.cssText = st; box.appendChild(i); };
    const pal = [['#FFC66B', '#E07B1F'], ['#F2A33A', '#B8520C'], ['#C9DDB9', '#6E9A68'], ['#A8C49A', '#4F7A4B'], ['#FFD9A0', '#E58C3A']];
    [[-6, -4, 520, 'rgba(242,163,58,.30)', 20, 140, 90], [70, 22, 480, 'rgba(168,196,154,.20)', 24, -130, 110], [22, 74, 560, 'rgba(190,50,50,.26)', 18, 120, -100]]
      .forEach(([x, y, w, c, t, dx, dy]) => I('bl', `left:${x}%;top:${y}%;width:${w}px;height:${w}px;background:${c};--t:${t}s;--x:${dx}px;--y:${dy}px`));
    const small = innerWidth < 700;
    for (let i = 0; i < (small ? 14 : 28); i++) {
      const t = Math.round(r(14, 26)); const [c1, c2] = pal[i % pal.length];
      I('lf', `--l:${Math.round(r(1, 97))}%;--s:${Math.round(r(14, 34))}px;--t:${t}s;--d:-${Math.round(r(0, t))}s;--w:${Math.round(r(3, 6))}s;--c1:${c1};--c2:${c2}`);
    }
    for (let i = 0; i < (small ? 6 : 12); i++) I('ff', `left:${r(3, 95).toFixed(1)}%;top:${r(5, 95).toFixed(1)}vh;animation-delay:-${r(0, 5).toFixed(1)}s`);
    for (let i = 0; i < (small ? 5 : 10); i++) {
      const t = Math.round(r(7, 12));
      I('em', `--l:${Math.round(r(3, 95))}%;--t:${t}s;--d:-${Math.round(r(0, t))}s;--x:${Math.round(r(-50, 50))}px`);
    }
  })();

  /* ---------- вход через Discord ---------- */
  async function auth() {
    const box = $('#auth');
    const me = await api('/api/auth/me');
    if (me && me.loggedIn && me.user) {
      const u = me.user;
      box.innerHTML = `<span class="who">${u.avatar ? `<img src="${esc(u.avatar)}" alt="">` : ''}<span>${esc(clean(u.name || u.username))}</span></span><a class="btn btn2" href="/api/auth/logout">Выйти</a>`;
    } else {
      box.innerHTML = '<a class="btn btn2" href="/api/auth/login"><i class="dsc"></i>Войти через Discord</a>';
    }
  }

  /* ---------- сервер и администрация ---------- */
  const textOn = c => { const h = (c || '').replace('#', ''); if (h.length !== 6) return '#1F1612'; const [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? '#1F1612' : '#fff'; };
  async function server() {
    const d = await api('/api/server');
    if (!d) return;
    if (d.server) {
      if (d.server.icon) { $$('.js-icon').forEach(i => { i.src = d.server.icon; }); $('#fav').href = d.server.icon; }
      if (d.server.name) $('#srvName').textContent = d.server.name;
    }
    const team = d.team || [];
    $('#team').hidden = !team.length;
    $('#teamList').innerHTML = team.map(m => {
      const name = clean(m.name) || m.username || '';
      const pill = m.color ? `style="background:${esc(m.color)};color:${textOn(m.color)}"` : '';
      return `<div class="lc"><img src="${esc(m.avatar)}" alt="" loading="lazy"><b title="${esc(name)}">${esc(name)}</b><span class="rl ${m.color ? '' : 'r3'}" ${pill}>${esc(m.roleLabel || '')}</span></div>`;
    }).join('');
    $('#avs').innerHTML = team.slice(0, 4).map(m => `<img src="${esc(m.avatar)}" alt="">`).join('');
  }

  /* ---------- пульс сервера ---------- */
  let act = null, per = 'today';
  function drawPulse() {
    if (!act) return;
    const n = act.now || {}, p = act[per] || {};
    $('#pMembers').textContent = fmt(n.members);
    $('#pVoice').textContent = fmt(n.voice && n.voice.count);
    $('#pMsgs').textContent = fmt(act.today && act.today.messages);
    const hasOnline = n.online != null;
    $('#tileOnline').hidden = !hasOnline; $('#lnOnline').hidden = !hasOnline;
    if (hasOnline) { $('#pOnline').textContent = fmt(n.online); $('#vOnline').textContent = fmt(n.online); }
    $('#lnMembers').hidden = n.members == null; $('#vMembers').textContent = fmt(n.members);
    $('#mJoins').textContent = fmt(p.joins); $('#mLeaves').textContent = fmt(p.leaves); $('#mMsgs').textContent = fmt(p.messages);
    const mins = p.voiceMinutes || 0;
    $('#mVoice').textContent = mins >= 120 ? Math.round(mins / 60) + ' ч' : mins ? mins + ' мин' : (p.voiceJoins ? p.voiceJoins + ' вх.' : '0');
    const ch = (n.voice && n.voice.channels) || [];
    $('#voice').innerHTML = ch.length ? ch.map(c => `<div class="sr"><span class="pl"></span>${esc(c.name)}<small>${fmt(c.count)}</small></div>`).join('') : '<p class="mut">Сейчас в голосовых тихо</p>';
    drawChart();
  }
  let metric = 'messages', cDays = [], cVals = [], cDefault = '';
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
      + cDays.map((d, i) => `<button class="cb${i === cDays.length - 1 ? ' now' : ''}${max && i === rec ? ' rec' : ''}" data-i="${i}" style="height:${Math.max(cVals[i] / top * 100, 2)}%" aria-label="${esc(dlong(d.date))}: ${fv(cVals[i])}">${n === 7 ? `<span class="cv">${fv(cVals[i])}</span>` : ''}</button>`).join('');
    $('#axis').innerHTML = cDays.map((d, i) => {
      const dt = new Date(d.date + 'T12:00:00'), first = i === 0 || dt.getDate() === 1;
      const txt = n === 7 ? WD[dt.getDay()] + ' ' + dt.getDate() : (i % 5 === 0 || i === cDays.length - 1 ? (first ? dt.getDate() + ' ' + dt.toLocaleDateString('ru-RU', { month: 'short' }).replace('.', '') : dt.getDate()) : '');
      return `<span><u>${txt}</u></span>`;
    }).join('');
    cDefault = max ? `Всего: ${fv(total)}. Рекорд: ${dlong(cDays[rec].date)}, ${fv(max)}. Сегодня обведён рамкой.` : 'За этот период данных пока нет.';
    $('#chartInfo').textContent = cDefault;
  }
  const hint = e => { const b = e.target.closest && e.target.closest('.cb'); $('#chartInfo').textContent = b ? dlong(cDays[+b.dataset.i].date) + ': ' + fv(cVals[+b.dataset.i]) + (metric === 'messages' ? ' сообщ.' : ' в голосовых') : cDefault; };
  ['mouseover', 'focusin'].forEach(t => $('#plot').addEventListener(t, hint));
  ['mouseleave', 'focusout'].forEach(t => $('#plot').addEventListener(t, () => { $('#chartInfo').textContent = cDefault; }));
  $$('.segm button').forEach(b => b.addEventListener('click', () => { metric = b.dataset.m; $$('.segm button').forEach(x => x.classList.toggle('on', x === b)); drawChart(); }));
  async function activity() { const d = await api('/api/activity'); if (d) { act = d; drawPulse(); } }
  $$('.segp button').forEach(b => b.addEventListener('click', () => { per = b.dataset.p; $$('.segp button').forEach(x => x.classList.toggle('on', x === b)); drawPulse(); }));

  /* ---------- сейчас играет ---------- */
  let np = null;
  function drawMusic() {
    const t = np && np.t;
    $('#npEq').hidden = !t; $('#npTimes').hidden = !t;
    $('#npCover').style.backgroundImage = t && t.cover ? `url("${String(t.cover).replace(/"/g, '%22')}")` : '';
    $('#npTitle').textContent = t ? t.title : 'Тишина в чайной';
    if (t && t.trackUrl) $('#npTitle').href = t.trackUrl; else $('#npTitle').removeAttribute('href');
    $('#npArtists').textContent = t ? (t.artists || []).join(', ') : 'Включите музыку в голосовом канале';
    $('#npAlbum').textContent = t && t.album ? t.album : '';
    const src = t ? (t.source === 'spotify' ? 'Spotify' : 'ВКонтакте') : '';
    $('#npMeta').textContent = t ? src + (t.queue ? ', в очереди: ' + t.queue : '') : '';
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
  const media = (m, full) => {
    if (!m) return '';
    const wh = m.width && m.height ? ` width="${m.width}" height="${m.height}"` : '';
    return m.kind === 'video' ? `<video src="${esc(m.url)}"${wh} autoplay loop muted playsinline></video>` : `<img src="${esc(m.url)}"${wh} alt="" ${full ? '' : 'loading="lazy"'}>`;
  };
  const badge = m => !m ? '' : m.kind === 'video' ? 'ВИДЕО' : /\.gif(\?|$)/i.test(m.url) ? 'GIF' : '';
  function drawMyth() {
    const n = myths.length, main = $('#mythMain');
    $('#stage').hidden = !n; $('#arch').hidden = !n;
    $$('.arw').forEach(b => { b.hidden = n < 2; });
    if (!n) { $('#stage').hidden = false; $('#sdL').hidden = $('#sdR').hidden = true; main.innerHTML = '<p class="empty">Мифов пока нет. Новые появляются редко.</p>'; $('#mythText').textContent = ''; $('#mythDate').textContent = ''; return; }
    const my = myths[cur], first = (my.media || [])[0], b = badge(first);
    main.innerHTML = (b ? `<span class="gif">${b}</span>` : '') + (my.media || []).map(m => media(m, true)).join('');
    const L = myths[(cur - 1 + n) % n], R = myths[(cur + 1) % n];
    $('#sdL').hidden = $('#sdR').hidden = n < 2;
    $('#sdL').innerHTML = media((L.media || [])[0]); $('#sdR').innerHTML = media((R.media || [])[0]);
    $('#mythText').textContent = my.text || '';
    $('#mythDate').textContent = 'добавлен ' + date(my.createdAt);
    $('#arch').innerHTML = '<span class="mut">Архив:</span>' + myths.slice(0, 12).map((m, i) => { const f = (m.media || [])[0]; const bg = f && f.kind === 'image' ? ` style="background-image:url('${esc(f.url)}')"` : ''; return `<button class="th${i === cur ? ' on' : ''}" data-i="${i}" aria-label="Миф ${i + 1}"${bg}></button>`; }).join('') + `<span class="mut">всего ${myths.length}</span>`;
  }
  const go = d => { if (myths.length) { cur = (cur + d + myths.length) % myths.length; drawMyth(); } };
  $('#prev').onclick = $('#sdL').onclick = () => go(-1);
  $('#next').onclick = $('#sdR').onclick = () => go(1);
  $('#stage').addEventListener('keydown', e => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); });
  $('#arch').addEventListener('click', e => { const b = e.target.closest('.th'); if (b) { cur = +b.dataset.i; drawMyth(); } });
  async function loadMyths() {
    // ссылки на картинки временные, поэтому мифы запрашиваем заново при каждой загрузке и нигде не храним
    const d = await api('/api/myths?limit=30');
    myths = d && d.enabled && d.myths ? d.myths.filter(m => (m.media || []).length) : [];
    cur = 0; drawMyth();
  }

  /* ---------- cookies ---------- */
  (function cookies() {
    const ck = $('#ck'); let c = null;
    try { c = localStorage.getItem('cookies'); } catch (e) { /* нет доступа к хранилищу */ }
    if (!c) ck.hidden = false;
    $$('[data-ck]', ck).forEach(b => b.addEventListener('click', e => { e.preventDefault(); try { localStorage.setItem('cookies', b.dataset.ck); } catch (x) { /* ничего */ } ck.hidden = true; }));
  })();

  /* ---------- запуск и обновление ---------- */
  auth(); server(); activity(); music(); loadMyths();
  setInterval(() => { if (!document.hidden) music(); }, 7000);
  setInterval(() => { if (!document.hidden) activity(); }, 60000);
  setInterval(() => { if (!document.hidden) server(); }, 300000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { music(); activity(); } });
})();
