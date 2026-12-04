/* =====================================================================
   TRAIN (plan + focus mode) · PROGRESS · REVIEW · SETTINGS · EVENTS · INIT
   ===================================================================== */
const KG2LB = 2.20462;
const toU = kg => S.settings.units === 'lb' ? rnd(kg * KG2LB, 1) : rnd(kg, 1);
const fromU = v => S.settings.units === 'lb' ? v / KG2LB : v;
const uW = () => S.settings.units === 'lb' ? 'رطل' : 'كجم';
const uL = () => S.settings.units === 'lb' ? 'بوصة' : 'سم';
const toL = cm => S.settings.units === 'lb' ? rnd(cm / 2.54, 1) : rnd(cm, 1);
const fromL = v => S.settings.units === 'lb' ? v * 2.54 : v;
const e1rm = (w, r) => (w > 0 && r > 0 && r <= 20) ? w * (1 + r / 30) : 0;
const exList = day => DAYS[day].ex.filter(e => !e.added || S.settings.showAdded);
const findEx = id => { for (const k of DAY_KEYS) { const e = DAYS[k].ex.find(x => x.id === id); if (e) return e; } return null; };
const lastEntry = id => { for (let i = S.history.length - 1; i >= 0; i--) { const e = S.history[i].ex.find(x => x.id === id); if (e && e.sets.length) return { date: S.history[i].date, sets: e.sets }; } return null; };
function suggestW(ex) {
  const l = lastEntry(ex.id); if (!l) return 0;
  const mx = Math.max(...l.sets.map(s => s.w)); if (!(mx > 0)) return 0;
  const up = l.sets.length >= ex.sets && l.sets.every(s => s.r >= ex.hi);
  return up ? mx + ex.inc : mx;
}
let trainView = null;

function renderTrain() {
  const nd = nextDay(), view = trainView || (S.session ? S.session.day : nd), day = DAYS[view], sess = S.session;
  const hist = [...S.history].reverse().slice(0, 12), d = dayOf(today());
  const volume = (h) => h.volume;
  $('#view').innerHTML = `<h1 class="title">${ic('dumbbell')} التمرين</h1>
  <section class="next" aria-label="تمرين اليوم"><small>${sess ? 'جلسة مفتوحة' : 'التمرين القادم'}</small><h2>${DAYS[sess ? sess.day : nd].name} - ${DAYS[sess ? sess.day : nd].weekday}</h2>
    <div style="opacity:.9">${sess ? 'كمّل من حيث توقفت بالضبط.' : 'جسم كامل - 3 مجموعات لكل تمرين. أيام مقترحة: السبت / الاثنين / الأربعاء.'}</div>
    <button class="btn big" data-a="startWorkout" data-day="${sess ? sess.day : nd}">${ic('play')} ${sess ? 'كمّل تمريني' : 'ابدأ تمريني'}</button></section>
  <div class="seg" role="group" aria-label="اختيار اليوم">${DAY_KEYS.map(k => `<button data-a="tview" data-id="${k}" aria-pressed="${view === k}">${DAYS[k].name} (${DAYS[k].weekday})${k === nd ? ' - القادم' : ''}</button>`).join('')}</div>
  ${weekCard()}
  <div class="card"><h3>${ic('list')} خطة ${day.name}</h3>
    <p class="muted sm" style="margin-bottom:10px">RIR 1-2: أنهِ المجموعة وفي خزانك تكرار أو اثنان. أول أسبوعين: RIR 3 لتتعلم الحركة. الزيادة: ${toU(5)} ${uW()} للأرجل و${toU(2.5)} ${uW()} للآلات.</p>
    ${exList(view).map((e, i) => { const l = lastEntry(e.id), sg = suggestW(e);
      return `<details class="dt"><summary><span class="sp">${i + 1}. ${ltr(e.en)} <span class="muted sm">${esc(e.ar)}</span></span>${e.posture ? '<span class="badge acc">قوام</span>' : ''}${e.added ? '<span class="badge bad">مُضاف</span>' : ''}<span class="badge warn">${e.sets}×${e.lo}-${e.hi}</span></summary><div class="in">
        <div class="macros"><span class="badge">راحة ${e.rest >= 120 ? '2 دقيقة' : e.rest + ' ث'}</span><span class="badge ok">زيادة ${toU(e.inc)} ${uW()}</span><span class="badge acc">${ltr(e.mu)}</span></div>
        <div class="cue">${e.cues.map(c => `<div><b>${esc(c[0])}</b><br><span class="muted">${esc(c[1])}</span></div>`).join('<div style="height:6px"></div>')}</div>
        <p><b>العضلات:</b> ${esc(e.muAr)}</p><p><b>البديل:</b> ${esc(e.alt)}</p>
        ${l ? `<p class="sm muted">آخر مرة (${l.date}): ${l.sets.map(s => toU(s.w) + '×' + s.r).join(' ، ')}${sg ? ' - المقترح الآن: ' + toU(sg) + ' ' + uW() : ''}</p>` : '<p class="sm muted">لم تسجل هذا التمرين بعد. ابدأ بوزن خفيف.</p>'}
        ${e.why ? `<div class="orig"><b>تعديل:</b> ${esc(e.why)}</div>` : ''}
        <a class="btn sm" style="margin-top:8px" target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/results?search_query=${encodeURIComponent(e.q)}">${ic('yt')} Search on YouTube</a></div></details>`; }).join('')}
  </div>
  ${cardioCard()}
  <div class="grid2"><div class="card"><h3>${ic('flame')} تسخين 7 دقائق</h3><ul class="sm" style="padding-inline-start:20px;margin:0">${WARMUP.map(w => `<li>${w}</li>`).join('')}</ul><p class="sm muted" style="margin-top:8px">بعد التمرين: 15 دقيقة مشي سريع بميل خفيف.</p></div>
  <div class="card"><h3>${ic('heart')} روتين الوضعية (5 دقائق)</h3>${POSTURE.map(p => `<div class="item ${d.posture[p.id] ? 'is-done' : ''}"><button class="cb" role="checkbox" aria-checked="${!!d.posture[p.id]}" aria-label="${esc(p.t)}" data-a="postureTick" data-id="${p.id}" data-keep="1">${ic('check')}</button><div class="body" style="cursor:default"><b>${esc(p.t)}</b><span>${p.d}</span></div></div>`).join('')}</div></div>
  <div class="card"><h3>${ic('trophy')} السجل والأرقام القياسية</h3>
    ${hist.length ? `<div class="tw"><table><thead><tr><th>التاريخ</th><th>اليوم</th><th>مجموعات</th><th>الحجم (${uW()})</th><th>PR</th><th></th></tr></thead><tbody>${hist.map(h => `<tr><td>${h.date}</td><td>${h.day}</td><td>${h.sets}</td><td>${Math.round(toU(volume(h)))}</td><td>${h.prs.length ? '<span class="badge ok">' + h.prs.length + '</span>' : '-'}</td><td><button class="btn sm ghost" data-a="delHist" data-id="${h.id}" aria-label="حذف الجلسة">${ic('trash')}</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">لا جلسات بعد. أول جلسة هي الأهم.</div>'}
  </div>`;
}

function weekCard() {
  const td = [...S.settings.trainDays].sort((a, b) => ((a + 1) % 7) - ((b + 1) % 7)), order = [6, 0, 1, 2, 3, 4, 5], nd = nextDay(), start = DAY_KEYS.indexOf(nd);
  const cell = wd => { const i = td.indexOf(wd); if (i >= 0) { const L = DAY_KEYS[(start + i) % 3]; return `<div class="t"><b>${DAYNAMES[wd].replace('ال', '')}</b>${L}<br>${ic('dumbbell')}</div>`; } const z = wd === 0 || wd === 4; return `<div class="${z ? 'c' : ''}"><b>${DAYNAMES[wd].replace('ال', '')}</b>${z ? 'Zone 2' : wd === 5 ? 'راحة' : 'خطوات'}</div>`; };
  return `<details class="dt"><summary>${ic('cal')} الأسبوع بنظرة واحدة</summary><div class="in"><div class="week" aria-label="جدول الأسبوع">${order.map(cell).join('')}</div><p class="muted xs">الأزرق: تمرين أوزان (A/B/C بالتناوب). الأخضر: Zone 2 مقترح (مُضاف). غيّر أيام الأوزان من الإعدادات.</p></div></details>`;
}
function cardioCard() {
  return `<details class="dt"><summary>${ic('flame')} الكارديو والخطوات</summary><div class="in">
    <div class="group-title">من الكوتش (PDF)</div><ul class="sm" style="padding-inline-start:20px;margin:0">${CARDIO.coach.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    <div class="group-title">اقتراحات مُضافة (Added) - اختيارية</div>
    ${CARDIO.added.map(c => `<div class="orig" style="margin-top:6px"><b>${esc(c.t)}</b> <span class="badge">مُضاف</span><br>المدة: ${esc(c.mins)} · ${esc(c.freq)}<br>الشدة: ${esc(c.rpe)}<br>متى: ${esc(c.when)}</div>`).join('')}
    <ul class="sm muted" style="padding-inline-start:20px;margin:8px 0 0">${CARDIO.rules.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></details>`;
}
function nextTarget(ex) {
  const l = lastEntry(ex.id); if (!l) return `ابدأ بوزن خفيف: ${ex.sets}×${ex.lo}-${ex.hi} وأنت تحس أن عندك 2-3 تكرارات احتياطية.`;
  const sg = suggestW(ex), mx = Math.max(...l.sets.map(s => s.w));
  if (!(mx > 0)) return `الهدف: ${ex.sets}×${ex.hi} تكرار بأداء نظيف.`;
  return sg > mx ? `الهدف الآن: ${toU(sg)} ${uW()} × ${ex.lo}+ (وصلت للحد الأعلى المرة الماضية، فزوّد ${toU(ex.inc)} ${uW()}).` : `الهدف الآن: ${toU(mx)} ${uW()} × حاول تضيف تكراراً في كل مجموعة حتى ${ex.hi}.`;
}
/* ---------- Focus mode ---------- */
let restTick = 0, restFired = false;
function startWorkout(day) {
  if (S.session) S.session.paused = false;
  if (!S.session) {
    const dk = DAY_KEYS.includes(day) ? day : nextDay();
    S.session = { id: uid(), date: today(), day: dk, idx: 0, set: 0, phase: 'warm', log: {}, alt: {}, cur: { w: 0, r: 0 }, rest: null, prs: [], started: Date.now(), warm: [false, false, false, false] };
    prepSet(); save();
  }
  openFocus();
}
function curEx() { const s = S.session; return exList(s.day)[s.idx]; }
function prepSet() { const s = S.session, ex = curEx(); if (!ex) return; const sg = suggestW(ex); const prev = (s.log[ex.id] || []).slice(-1)[0]; s.cur = { w: prev ? prev.w : sg, r: prev ? prev.r : ex.lo }; }
function openFocus() {
  closeFocus(); const el = document.createElement('div'); el.className = 'focus'; el.id = 'focus'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'وضع التمرين');
  document.body.appendChild(el); document.body.style.overflow = 'hidden'; paintFocus();
  clearInterval(restTick); restTick = setInterval(tickRest, 250);
}
function closeFocus() { const f = $('#focus'); if (f) f.remove(); document.body.style.overflow = ''; clearInterval(restTick); }
function tickRest() {
  const s = S.session; if (!s || s.phase !== 'rest' || !s.rest) return;
  const left = Math.max(0, Math.ceil((s.rest.end - Date.now()) / 1000)), t = $('#restT'); if (t) t.textContent = fmtT(left);
  const b = $('#restBar'); if (b) b.firstElementChild.style.width = clamp((1 - left / s.rest.total) * 100, 0, 100) + '%';
  if (left <= 0 && !restFired) { restFired = true; beep(3); vibe([200, 100, 200, 100, 300]); const g = $('#restGo'); if (g) { g.classList.add('pri'); g.focus(); } const h = $('#restHint'); if (h) h.textContent = 'جاهز. ابدأ المجموعة التالية.'; }
}
const fmtT = s => p2(Math.floor(s / 60)) + ':' + p2(s % 60);
function paintFocus() {
  const f = $('#focus'); if (!f) return; const s = S.session; if (!s) { closeFocus(); return; }
  const list = exList(s.day), ex = list[s.idx], head = `<div class="head"><button class="btn" data-a="fPause">${ic('pause')} إيقاف مؤقت</button><span class="sp"></span><span class="badge acc">${DAYS[s.day].name}</span>${ex ? `<span class="badge">${s.idx + 1} / ${list.length}</span>` : ''}</div>`;
  let body = '';
  if (s.phase === 'warm') {
    body = `<h2>${ic('flame')} تسخين 7 دقائق</h2>${WARMUP.map((w, i) => `<div class="item ${s.warm[i] ? 'is-done' : ''}"><button class="cb" role="checkbox" aria-checked="${!!s.warm[i]}" aria-label="${esc(w)}" data-a="fWarm" data-id="${i}">${ic('check')}</button><div class="body" style="cursor:default"><b>${w}</b></div></div>`).join('')}
    <button class="btn pri big" data-a="fWarmGo">${ic('play')} ابدأ أول تمرين</button><button class="btn ghost" data-a="fWarmGo">تخطي التسخين</button>`;
  } else if (s.phase === 'work' && ex) {
    const log = s.log[ex.id] || [], altOn = !!s.alt[ex.id], l = lastEntry(ex.id), sg = suggestW(ex), inc = ex.inc;
    body = `<h2>${ltr(altOn ? ex.alt : ex.en)}</h2><div class="center muted sm" style="text-align:center">${ltr(ex.mu)} · ${esc(ex.muAr)}${ex.posture ? ' - تمرين قوام' : ''}${ex.added ? ' - مُضاف' : ''}</div>
    <div class="cue">${ex.cues.map(c => `<div><b>${esc(c[0])}</b><br><span class="muted">${esc(c[1])}</span></div>`).join('<div style="height:6px"></div>')}</div>
    <div class="dots" aria-label="المجموعة ${s.set + 1} من ${ex.sets}">${Array.from({ length: ex.sets }, (_, i) => `<i class="${i < log.length ? 'd' : i === s.set ? 'c' : ''}"></i>`).join('')}</div>
    <div style="text-align:center"><b>مجموعة ${s.set + 1} من ${ex.sets}</b> <span class="muted">- الهدف ${ex.lo}-${ex.hi} تكرار</span></div>
    ${l ? `<div class="note" style="text-align:center">آخر مرة: ${l.sets.map(x => toU(x.w) + '×' + x.r).join(' ، ')}<br>${nextTarget(ex)}</div>` : `<div class="note warn" style="text-align:center">${nextTarget(ex)}</div>`}
    <div><div class="center xs muted" style="text-align:center">الوزن (${uW()})</div><div class="stepper"><button class="btn" data-a="fStep" data-k="w" data-d="-1" aria-label="أنقص الوزن">-</button><input type="number" id="fW" inputmode="decimal" step="0.5" min="0" value="${toU(s.cur.w) || ''}" aria-label="الوزن"><button class="btn" data-a="fStep" data-k="w" data-d="1" aria-label="زوّد الوزن">+</button></div></div>
    <div><div class="center xs muted" style="text-align:center">التكرارات</div><div class="stepper"><button class="btn" data-a="fStep" data-k="r" data-d="-1" aria-label="أنقص التكرارات">-</button><input type="number" id="fR" inputmode="numeric" step="1" min="0" value="${s.cur.r || ''}" aria-label="التكرارات"><button class="btn" data-a="fStep" data-k="r" data-d="1" aria-label="زوّد التكرارات">+</button></div></div>
    ${s.lastPR ? `<div class="pr">${ic('trophy')} رقم قياسي جديد في ${esc(s.lastPR)}</div>` : ''}
    <button class="btn pri big" data-a="fDone">${ic('check')} تمت المجموعة</button>
    <div class="row" style="justify-content:center"><button class="btn sm" data-a="fAlt">${altOn ? 'ارجع للتمرين الأصلي' : 'استخدم البديل'}</button><a class="btn sm" target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/results?search_query=${encodeURIComponent(ex.q)}">${ic('yt')} Search on YouTube</a><button class="btn sm ghost" data-a="fSkipEx">تخطي التمرين</button></div>
    `;
  } else if (s.phase === 'rest') {
    const nxt = restNext(); const left = s.rest ? Math.max(0, Math.ceil((s.rest.end - Date.now()) / 1000)) : 0;
    body = `<h2>ارتاح</h2><div class="bigtime" id="restT" role="timer" aria-live="off">${fmtT(left)}</div><div class="bar" id="restBar"><i style="width:${s.rest ? clamp((1 - left / s.rest.total) * 100, 0, 100) : 100}%"></i></div>
    <div class="center" id="restHint" style="text-align:center">${left <= 0 ? 'جاهز. ابدأ المجموعة التالية.' : 'تنفّس واشرب ماء.'}</div><div class="note" style="text-align:center">التالي: ${nxt}</div>
    <div class="row" style="justify-content:center"><button class="btn" data-a="fRestAdd">+15 ث</button></div>
    <button class="btn ${left <= 0 ? 'pri' : ''} big" id="restGo" data-a="fRestSkip">${left <= 0 ? 'ابدأ' : 'تخطي الراحة'}</button>`;
  } else if (s.phase === 'summary') {
    const st = sessionStats(s);
    body = `<h2>${ic('trophy')} أحسنت. خلصت التمرين</h2><div class="macros" style="justify-content:center"><span class="badge ok">${st.sets} مجموعة</span><span class="badge">الحجم ${Math.round(toU(st.vol))} ${uW()}</span><span class="badge warn">${st.mins} دقيقة</span></div>
    ${s.prs.length ? `<div class="pr">${ic('trophy')} أرقام قياسية: ${s.prs.map(esc).join('، ')}</div>` : ''}
    <div class="note">${nextDay() ? 'التمرين القادم: ' + DAYS[DAY_KEYS[(DAY_KEYS.indexOf(s.day) + 1) % 3]].name + '. بعد التمرين: 15 دقيقة مشي سريع + 30-40 جم بروتين مع كارب خلال ساعتين.' : ''}</div>
    <button class="btn pri big" data-a="fFinish">${ic('check')} حفظ وإنهاء</button><button class="btn ghost" data-a="fBack">رجوع للتعديل</button>`;
  } else body = `<div class="empty">لا يوجد تمارين.</div><button class="btn big" data-a="fPause">إغلاق</button>`;
  f.innerHTML = head + `<div class="stage">${body}</div>`;
  const first = $('[data-a="fWarmGo"],[data-a="fDone"],#restGo,[data-a="fFinish"]', f); if (first && document.activeElement === document.body) first.focus();
}
function restNext() { const s = S.session, ex = curEx(); if (!ex) return 'الملخص'; const log = s.log[ex.id] || []; return log.length < ex.sets ? `${ex.en} - مجموعة ${log.length + 1}` : (exList(s.day)[s.idx + 1] ? exList(s.day)[s.idx + 1].en : 'الملخص'); }
function sessionStats(s) { let vol = 0, sets = 0; Object.values(s.log).forEach(a => a.forEach(x => { vol += x.w * x.r; sets++; })); return { vol, sets, mins: Math.max(1, Math.round((Date.now() - s.started) / 60000)) }; }
function advance() { // after rest / skip: move to next set or exercise
  const s = S.session, ex = curEx(); const log = s.log[ex.id] || [];
  if (log.length >= ex.sets) { s.idx++; s.set = 0; if (!exList(s.day)[s.idx]) { s.phase = 'summary'; s.rest = null; return; } } else s.set = log.length;
  s.phase = 'work'; s.rest = null; s.lastPR = ''; prepSet();
}
function fDone() {
  const s = S.session, ex = curEx(); let w = fromU(num($('#fW').value)), r = Math.round(num($('#fR').value));
  if (r < 1) { toast('اكتب عدد التكرارات أولاً'); return; }
  s.log[ex.id] = s.log[ex.id] || []; s.log[ex.id].push({ w: rnd(w, 2), r });
  const e = e1rm(w, r), prev = (S.prs[ex.id] || {}).e1 || 0; s.lastPR = '';
  if (e > 0 && prev > 0 && e > prev + 0.01 && e > (s.best?.[ex.id] || 0)) { s.lastPR = ex.en; if (!s.prs.includes(ex.en)) s.prs.push(ex.en); vibe([30, 40, 30]); }
  s.best = s.best || {}; s.best[ex.id] = Math.max(s.best[ex.id] || 0, e);
  vibe(20); unlockAudio();
  const done = s.log[ex.id].length >= ex.sets, last = done && !exList(s.day)[s.idx + 1];
  if (last) { s.idx++; s.phase = 'summary'; s.rest = null; }
  else { s.phase = 'rest'; s.rest = { end: Date.now() + ex.rest * 1000, total: ex.rest }; restFired = false; }
  save(); paintFocus();
}
function finishSession() {
  const s = S.session, st = sessionStats(s), list = exList(s.day);
  const ex = list.map(e => ({ id: e.id, en: e.en, alt: !!s.alt[e.id], sets: s.log[e.id] || [] })).filter(e => e.sets.length);
  S.history.push({ id: s.id, date: s.date, day: s.day, volume: Math.round(st.vol), sets: st.sets, mins: st.mins, prs: s.prs, ex });
  for (const e of ex) { const b = Math.max(...e.sets.map(x => e1rm(x.w, x.r))); const p = S.prs[e.id]; if (b > 0 && (!p || b > p.e1)) { const best = e.sets.find(x => e1rm(x.w, x.r) === b); S.prs[e.id] = { e1: rnd(b, 1), w: best.w, r: best.r, date: s.date }; } }
  const d = D(s.date); d.workout = { done: true, day: s.day }; S.session = null; trainView = null; save(); closeFocus(); toast('تم حفظ التمرين. جسمك يبني العضل الآن.'); vibe([30, 50, 30]); render();
}

/* ---------- PROGRESS ---------- */
function weeklyStats(ws) { // ws = week start key; returns avg of days up to today
  const t = today(); let n = 0, pct = 0, p = 0, pn = 0, w = 0, wk = 0;
  for (let i = 0; i < 7; i++) { const k = addDays(ws, i); if (k > t) break; const sum = k === t ? summarize(k) : (S.archive[k] || (S.days[k] ? summarize(k) : null)); n++; if (sum) { pct += sum.pct; if (sum.p) { p += sum.p; pn++; } w += sum.water; if (sum.workout) wk++; } }
  return { days: n, pct: n ? Math.round(pct / n) : 0, protein: pn ? Math.round(p / pn) : 0, water: n ? Math.round(w / n) : 0, workouts: wk };
}
function barChart(vals, labels, max = 100, h = 140) {
  const w = 320, bw = w / (vals.length || 1);
  return `<svg class="chart" viewBox="0 0 ${w} ${h + 22}" role="img" aria-label="رسم بياني أعمدة"><line class="ax" x1="0" y1="${h}" x2="${w}" y2="${h}"/>${vals.map((v, i) => { const bh = clamp(v / (max || 1), 0, 1) * (h - 10); return `<rect class="bar1" x="${i * bw + bw * .2}" y="${h - bh}" width="${bw * .6}" height="${bh}" rx="4"/><text x="${i * bw + bw / 2}" y="${h + 14}" text-anchor="middle">${esc(labels[i])}</text><text x="${i * bw + bw / 2}" y="${h - bh - 3}" text-anchor="middle">${Math.round(v)}</text>`; }).join('')}</svg>`;
}
function lineChart(pts, goal, unit) {
  if (pts.length < 1) return '<div class="empty">سجّل وزنك لرؤية المنحنى.</div>';
  const w = 320, h = 160, pad = 28, ys = pts.map(p => p.y).concat(goal ? [goal] : []), mn = Math.min(...ys) - 1, mx = Math.max(...ys) + 1;
  const x0 = pts[0].x, x1 = pts[pts.length - 1].x || 1, sx = x => pad + (x1 === x0 ? (w - pad * 2) / 2 : (x - x0) / (x1 - x0) * (w - pad * 2)), sy = y => h - pad - (y - mn) / (mx - mn) * (h - pad * 2);
  const path = pts.map((p, i) => (i ? 'L' : 'M') + sx(p.x).toFixed(1) + ' ' + sy(p.y).toFixed(1)).join(' ');
  return `<svg class="chart" viewBox="0 0 ${w} ${h + 6}" role="img" aria-label="منحنى الوزن"><line class="ax" x1="${pad}" y1="${h - pad}" x2="${w - 6}" y2="${h - pad}"/><line class="ax" x1="${pad}" y1="${pad - 6}" x2="${pad}" y2="${h - pad}"/>
    ${goal ? `<line class="tg" x1="${pad}" y1="${sy(goal)}" x2="${w - 6}" y2="${sy(goal)}"/><text x="${w - 8}" y="${sy(goal) - 4}" text-anchor="end">الهدف ${toU(goal)}</text>` : ''}
    <path class="ln" d="${path}"/>${pts.map(p => `<circle class="pt" cx="${sx(p.x)}" cy="${sy(p.y)}" r="3.5"/>`).join('')}
    <text x="${pad - 4}" y="${sy(mx - 1) + 4}" text-anchor="end">${toU(mx - 1)}</text><text x="${pad - 4}" y="${sy(mn + 1) + 4}" text-anchor="end">${toU(mn + 1)}</text>
    <text x="${pad}" y="${h - 8}">${pts[0].d.slice(5)}</text><text x="${w - 6}" y="${h - 8}" text-anchor="end">${pts[pts.length - 1].d.slice(5)}</text></svg>`;
}
function renderProgress() {
  const sub = S.ui.progSub;
  $('#view').innerHTML = `<h1 class="title">${ic('chart')} التقدم</h1><div class="seg" role="group" aria-label="أقسام التقدم">${[['overview', 'نظرة عامة'], ['body', 'الجسم']].map(x => `<button data-a="psub" data-id="${x[0]}" aria-pressed="${sub === x[0]}">${x[1]}</button>`).join('')}</div><div id="psub"></div>`;
  ({ overview: progOverview, body: progBody })[sub]();
}
function progOverview() {
  const t = today(), ws = weekStart(t), cur = weeklyStats(ws), si = streakInfo();
  const weeks = []; for (let i = 7; i >= 0; i--) weeks.push(addDays(ws, -7 * i));
  const first = Object.keys(S.days).concat(Object.keys(S.archive)).sort()[0] || t;
  const wk = weeks.filter(w => addDays(w, 6) >= first).map(w => ({ w, s: weeklyStats(w) }));
  const vols = S.history.slice(-8);
  $('#psub').innerHTML = `<div class="grid2"><div class="card"><h3>${ic('cal')} ملخص هذا الأسبوع</h3><div class="kv"><dt>التزام الأيام</dt><dd><b>${cur.pct}%</b> (متوسط ${cur.days} ${cur.days === 1 ? 'يوم' : 'أيام'})</dd><dt>التمارين</dt><dd><b>${cur.workouts}</b> من 3</dd><dt>متوسط البروتين</dt><dd><b>${cur.protein}</b> جم</dd><dt>متوسط الماء</dt><dd><b>${cur.water}</b> مل</dd></div></div>
  <div class="card"><h3>${ic('flame')} السلسلة</h3><b style="font-size:1.8rem">${si.n}</b> ${si.n === 1 ? 'يوم' : 'أيام'}<p class="muted sm">اليوم الجيد 70%+. تجميد متاح: ${si.free}. ${si.frozen ? 'استُخدم تجميد ' + si.frozen + ' مرة.' : ''}</p></div></div>
  <div class="card"><h3>${ic('chart')} الالتزام الأسبوعي %</h3>${wk.length ? barChart(wk.map(x => x.s.pct), wk.map(x => x.w.slice(5))) : '<div class="empty">ابدأ اليوم وستظهر البيانات.</div>'}</div>
  <div class="card"><h3>${ic('dumbbell')} حجم التمرين لآخر الجلسات (${uW()})</h3>${vols.length ? barChart(vols.map(v => toU(v.volume)), vols.map(v => v.day + ' ' + v.date.slice(5)), Math.max(...vols.map(v => toU(v.volume))) || 1) : '<div class="empty">لا جلسات بعد.</div>'}</div>
  <div class="card"><h3>${ic('trophy')} أرقام قياسية (E1RM)</h3>${Object.keys(S.prs).length ? `<div class="tw"><table><tbody>${Object.entries(S.prs).map(([id, p]) => `<tr><td>${ltr((findEx(id) || { en: id }).en)}</td><td>${toU(p.w)}×${p.r}</td><td><b>${toU(p.e1)}</b> ${uW()}</td><td class="muted">${p.date}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">ستظهر هنا بعد أول جلسة.</div>'}</div>`;
}
function progBody() {
  const b = [...S.body].sort((a, c) => a.date.localeCompare(c.date)), last = b[b.length - 1], P = S.profile;
  const pts = b.filter(e => e.weight > 0).map(e => ({ x: diffDays(b[0].date, e.date), y: e.weight, d: e.date }));
  const bf = (e) => { if (!e || !e.waist || !e.neck || e.waist <= e.neck || !P.height) return null; const v = P.sex === 'f' ? null : 495 / (1.0324 - 0.19077 * Math.log10(e.waist - e.neck) + 0.15456 * Math.log10(P.height)) - 450; return v ? rnd(clamp(v, 3, 60), 1) : null; };
  const f0 = b.find(e => e.weight > 0), l0 = [...b].reverse().find(e => e.weight > 0);
  $('#psub').innerHTML = `<div class="card"><h3>${ic('scale')} قياس جديد</h3><form id="bodyForm" class="fields" novalidate>
    <label class="f">الوزن (${uW()})<input type="number" name="weight" inputmode="decimal" step="0.1" min="0"></label>
    <label class="f">الخصر (${uL()})<input type="number" name="waist" inputmode="decimal" step="0.5" min="0"></label>
    <label class="f">الرقبة (${uL()})<input type="number" name="neck" inputmode="decimal" step="0.5" min="0"></label>
    <label class="f">الصدر (${uL()})<input type="number" name="chest" inputmode="decimal" step="0.5" min="0"></label>
    <label class="f">الذراع (${uL()})<input type="number" name="arm" inputmode="decimal" step="0.5" min="0"></label>
    <label class="f">الفخذ (${uL()})<input type="number" name="thigh" inputmode="decimal" step="0.5" min="0"></label>
    <button class="btn pri" type="submit" style="align-self:end">حفظ القياس</button></form><p class="muted xs">اترك الخانات الفارغة لما لا تريد قياسه. وزّن نفسك صباحاً بعد الحمام وبنفس الظروف.</p></div>
  <div class="card"><h3>${ic('chart')} منحنى الوزن</h3>${lineChart(pts, P.goal || 0)}${f0 && l0 && f0 !== l0 ? `<div class="note ok" style="margin-top:8px">من ${toU(f0.weight)} إلى ${toU(l0.weight)} ${uW()} (${l0.weight - f0.weight > 0 ? '+' : ''}${toU(Math.abs(l0.weight - f0.weight)) * (l0.weight < f0.weight ? -1 : 1)}).</div>` : ''}</div>
  <div class="card"><h3>${ic('list')} القياسات</h3>${b.length ? `<div class="tw"><table><thead><tr><th>التاريخ</th><th>وزن</th><th>خصر</th><th>رقبة</th><th>دهون %</th><th></th></tr></thead><tbody>${[...b].reverse().map(e => `<tr><td>${e.date}</td><td>${e.weight ? toU(e.weight) : '-'}</td><td>${e.waist ? toL(e.waist) : '-'}</td><td>${e.neck ? toL(e.neck) : '-'}</td><td>${bf(e) ?? '-'}</td><td><button class="btn sm ghost" data-a="delBody" data-id="${e.date}|${e.weight}" aria-label="حذف القياس">${ic('trash')}</button></td></tr>`).join('')}</tbody></table></div><p class="muted xs">نسبة الدهون بمعادلة US Navy (للذكور) تقدير تقريبي.</p>` : '<div class="empty">لا قياسات.</div>'}</div>`;
}
function progArchive() {
  const f = S.ui.archFilter, t = today();
  const keys = [...new Set(Object.keys(S.archive).concat(Object.keys(S.days).filter(k => k <= t)))].sort().reverse();
  const inRange = k => f === 'all' || (f === 'week' ? k >= weekStart(t) : k.slice(0, 7) === (archMonth || t.slice(0, 7)));
  const list = keys.filter(inRange);
  $('#psub').innerHTML = `<div class="row" style="margin-bottom:10px"><div class="seg" style="margin:0" role="group" aria-label="تصفية الأرشيف">${[['week', 'هذا الأسبوع'], ['month', 'شهر'], ['all', 'الكل']].map(x => `<button data-a="afilter" data-id="${x[0]}" aria-pressed="${f === x[0]}">${x[1]}</button>`).join('')}</div>
    ${f === 'month' ? `<input type="month" id="archMonth" aria-label="اختر الشهر" value="${archMonth || t.slice(0, 7)}" style="width:auto">` : ''}</div>
  ${list.length ? `<div class="tw"><table><thead><tr><th>اليوم</th><th>التزام</th><th>سعرات</th><th>بروتين</th><th>ماء</th><th>خطوات</th><th>نوم</th><th>تمرين</th></tr></thead><tbody>${list.map(k => { const s = k === t ? summarize(k) : (S.archive[k] || summarize(k)); return `<tr><td><button class="btn sm ghost" data-a="dayDetail" data-id="${k}">${fmtDate(k)}</button></td><td><b>${s.pct}%</b></td><td>${s.kcal}</td><td>${s.p}</td><td>${s.water}</td><td>${s.steps || '-'}</td><td>${s.sleepH || '-'}</td><td>${s.workout ? '<span class="badge ok">تم</span>' : '-'}</td></tr>`; }).join('')}</tbody></table></div>` : '<div class="empty">لا أيام مؤرشفة في هذه الفترة. كل يوم يُؤرشف تلقائياً عند منتصف الليل.</div>'}`;
}
let archMonth = '';
function dayDetail(k) {
  const d = dayOf(k), s = k === today() ? summarize(k) : (S.archive[k] || summarize(k)), t = totals(k), hs = S.history.filter(h => h.date === k);
  openSheet(`<h3>${fmtDate(k)} - ${s.pct}%</h3><div class="macros"><span class="badge warn">${t.eatenK} سعرة</span><span class="badge ok">${t.eatenP} بروتين</span><span class="badge">${t.eatenC} كارب</span><span class="badge">${t.eatenF} دهون</span><span class="badge">${d.water} مل ماء</span></div>
  <div class="group-title">الوجبات</div>${SLOTS.map(sl => { const o = d.sel[sl.id] ? OPT[d.sel[sl.id]] : null; return `<div class="item ${d.eaten[sl.id] ? 'is-done' : ''}"><div class="body" style="cursor:default"><b>${sl.name}: ${o ? esc(o.name) : 'لم تُختر'}</b><span>${d.eaten[sl.id] ? 'تم تناولها' : 'لم تُسجَّل كمُتناوَلة'}</span></div></div>`; }).join('')}
  ${d.extras.length ? `<div class="group-title">أكل إضافي</div>${d.extras.map(e => `<div class="item"><div class="body" style="cursor:default"><b>${esc(e.n)}</b><span>${e.k} سعرة - ${e.p} بروتين</span></div></div>`).join('')}` : ''}
  <div class="group-title">التمرين</div>${hs.length ? hs.map(h => `<div class="item is-done"><div class="body" style="cursor:default"><b>${DAYS[h.day].name} - ${h.sets} مجموعة</b><span>الحجم ${Math.round(toU(h.volume))} ${uW()}${h.prs.length ? ' - PR: ' + h.prs.join('، ') : ''}</span></div></div>`).join('') : '<div class="muted sm">لا تمرين.</div>'}
  <label class="f" style="margin-top:12px">ملاحظة<textarea id="detailNote" data-day="${k}" rows="3" maxlength="2000">${esc(d.notes)}</textarea></label>
  <button class="btn pri big" style="margin-top:12px" data-a="sheetClose">تم</button>`, { label: 'تفاصيل اليوم' });
}

/* ---------- REVIEW ---------- */
const ST = { adjusted: ['معدّل (Adjusted)', 'bad'], confirm: ['أكّد مع الكوتش/الطبيب', 'bad'], ok: ['سليم', 'ok'], note: ['ملاحظة', ''] };
function renderReview() {
  const sub = S.ui.reviewSub || 'review', E = energy(), P = E, flt = S.ui.revFilter, sf = safety();
  const counts = k => REVIEW.filter(r => r.st === k).length;
  let body;
  if (sub === 'guide') body = `<div class="card"><input type="search" id="guideQ" placeholder="ابحث في الدليل..." aria-label="بحث في الدليل" autocomplete="off"></div><div id="guideList">${GUIDE.map(g => `<details class="dt" data-t="${esc(g.t + ' ' + g.b.join(' '))}"><summary>${esc(g.t)}</summary><div class="in"><ul style="padding-inline-start:20px;margin:0">${g.b.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></details>`).join('')}</div>`;
  else body = `
  <div class="note bad"><b>للتأكيد مع الكوتش أو الطبيب:</b><ul style="margin:6px 0 0;padding-inline-start:20px">${MED_FLAGS.map(m => `<li>${esc(m)}</li>`).join('')}</ul></div>
  ${sf.map(x => `<div class="note ${x.lvl === 'bad' ? 'bad' : x.lvl === 'warn' ? 'warn' : ''}">${esc(x.t)}</div>`).join('')}
  <p class="muted sm" style="margin-bottom:10px">راجعت كل أرقام وتمارين الكوتش. لا شيء تغيّر بصمت: كل بند معدّل يعرض قيمة الكوتش الأصلية والسبب.</p>
  <div class="seg" role="group" aria-label="تصفية">${[['all', 'الكل (' + REVIEW.length + ')'], ['adjusted', 'معدّل (' + counts('adjusted') + ')'], ['confirm', 'للتأكيد (' + counts('confirm') + ')'], ['ok', 'سليم (' + counts('ok') + ')'], ['note', 'ملاحظات (' + counts('note') + ')']].map(x => `<button data-a="rfilt" data-id="${x[0]}" aria-pressed="${flt === x[0]}">${x[1]}</button>`).join('')}</div>
  ${REVIEW.filter(r => flt === 'all' || r.st === flt).map(r => `<details class="dt"><summary><span class="sp">${esc(r.title)}</span><span class="badge ${ST[r.st][1]}">${ST[r.st][0]}</span></summary><div class="in">
    <dl class="kv"><dt>الكوتش</dt><dd>${esc(r.coach)}</dd><dt>التطبيق</dt><dd>${esc(typeof r.app === 'function' ? r.app(P) : r.app)}</dd><dt>السبب</dt><dd>${esc(r.why)}</dd><dt>المصدر</dt><dd>${esc(r.src)}</dd>${r.verify ? `<dt>تحقق</dt><dd>${esc(r.verify)}</dd>` : ''}</dl></div></details>`).join('')}`;
  $('#view').innerHTML = `<h1 class="title">${ic('shield')} المراجعة العلمية</h1><div class="seg" role="group" aria-label="أقسام المراجعة">${[['review', 'مراجعة خطة الكوتش'], ['guide', 'الدليل السريع']].map(x => `<button data-a="rsub" data-id="${x[0]}" aria-pressed="${sub === x[0]}">${x[1]}</button>`).join('')}</div>${body}
  <p class="foot">هذه أداة تنظيم وليست استشارة طبية.</p>`;
}

/* ---------- SETTINGS ---------- */
function renderSettings() {
  const P = S.profile, s = S.settings, E = energy(), sf = safety(), T = s.times;
  $('#view').innerHTML = `<h1 class="title">${ic('gear')} الإعدادات</h1>
  ${sf.map(x => `<div class="note ${x.lvl === 'bad' ? 'bad' : x.lvl === 'warn' ? 'warn' : ''}">${esc(x.t)}</div>`).join('')}
  <div class="card"><h3>${ic('user')} بياناتك</h3><div class="fields">
    <label class="f">الاسم<input type="text" data-p="name" maxlength="40" value="${esc(P.name)}"></label>
    <label class="f">الجنس<select data-p="sex"><option value="m" ${P.sex === 'm' ? 'selected' : ''}>ذكر</option><option value="f" ${P.sex === 'f' ? 'selected' : ''}>أنثى</option></select></label>
    <label class="f">العمر<input type="number" data-p="age" min="14" max="90" value="${P.age || ''}"></label>
    <label class="f">الطول (سم)<input type="number" data-p="height" min="120" max="230" value="${P.height || ''}"></label>
    <label class="f">وزن الهدف (${uW()})<input type="number" data-p="goal" step="0.1" value="${P.goal ? toU(P.goal) : ''}"></label>
    <label class="f">النشاط<select data-p="activity">${[[1.2, 'خامل'], [1.375, 'خفيف'], [1.4, 'خفيف + 3 أيام جيم'], [1.55, 'متوسط'], [1.725, 'عالٍ']].map(a => `<option value="${a[0]}" ${+P.activity === a[0] ? 'selected' : ''}>${a[1]}</option>`).join('')}</select></label></div>
    ${E ? `<div class="note" style="margin-top:10px">وزنك الحالي ${toU(E.w)} ${uW()} | BMR ${E.bmr} | الحرق التقديري ${E.tdee} | العجز عند ${s.kcal} سعرة: ${E.def} (${E.pct}%) ≈ ${E.rate} كجم/أسبوع</div>` : '<div class="note warn" style="margin-top:10px">أكمل بياناتك لحساب الاحتياج.</div>'}</div>
  <div class="card"><h3>${ic('target')} الأهداف اليومية</h3><div class="fields">
    ${[['kcal', 'السعرات'], ['protein', 'البروتين (جم)'], ['carb', 'الكارب (جم)'], ['fat', 'الدهون (جم)'], ['water', 'الماء (مل)'], ['steps', 'الخطوات']].map(x => `<label class="f">${x[1]}<input type="number" data-s="${x[0]}" value="${s[x[0]]}"></label>`).join('')}</div>
    <p class="muted xs">أهداف الكوتش: 2,050 سعرة و160 جم بروتين. غيّرها فقط بموافقة الكوتش.</p><button class="btn sm" data-a="resetTargets">إرجاع أهداف الكوتش</button></div>
  <div class="card"><h3>${ic('cal')} المواعيد والأيام</h3><div class="fields">${[['b', 'الفطار'], ['l', 'الغداء'], ['s', 'السناك'], ['d', 'العشاء'], ['workout', 'التمرين']].map(x => `<label class="f">${x[1]}<input type="time" data-t="${x[0]}" value="${T[x[0]]}"></label>`).join('')}</div>
    <div class="group-title">أيام التمرين</div><div class="seg" role="group" aria-label="أيام التمرين">${[6, 0, 1, 2, 3, 4, 5].map(i => `<button data-a="trainDay" data-id="${i}" aria-pressed="${s.trainDays.includes(i)}">${DAYNAMES[i]}</button>`).join('')}</div></div>
  <div class="card"><h3>${ic('sun')} المظهر والتنبيهات</h3><div class="fields">
    <label class="f">الثيم<select data-s="theme"><option value="system" ${s.theme === 'system' ? 'selected' : ''}>تلقائي (حسب الجهاز)</option><option value="light" ${s.theme === 'light' ? 'selected' : ''}>نهاري</option><option value="dark" ${s.theme === 'dark' ? 'selected' : ''}>ليلي</option></select></label>
    <label class="f">اللون المميز<select data-s="accent">${Object.entries(ACCENTS).map(([k, v]) => `<option value="${k}" ${s.accent === k ? 'selected' : ''}>${v[2]}</option>`).join('')}</select></label>
    <label class="f">الوحدات<select data-s="units"><option value="kg" ${s.units === 'kg' ? 'selected' : ''}>كجم / سم</option><option value="lb" ${s.units === 'lb' ? 'selected' : ''}>رطل / بوصة</option></select></label></div>
    ${[['haptics', 'اهتزاز عند الإنجاز'], ['sound', 'صوت نهاية الراحة'], ['showAdded', 'إظهار التمارين المُضافة في المراجعة (RDL والسمانة)']].map(x => `<label class="row" style="margin-top:10px;min-height:44px"><input type="checkbox" data-c="${x[0]}" ${s[x[0]] ? 'checked' : ''} style="width:24px;height:24px"> ${x[1]}</label>`).join('')}</div>
  <p class="foot">GYM OS - الإصدار 2.0 - ${storageErr ? 'التخزين: مشكلة' : 'التخزين: يعمل'}</p>`;
}

/* ---------- Router / render ---------- */
const TABS = [['today', 'اليوم', 'home'], ['train', 'التمرين', 'dumbbell'], ['meals', 'الوجبات', 'utensils'], ['progress', 'التقدم', 'chart'], ['more', 'المزيد', 'menu']];
const VIEWS = { today: renderToday, meals: renderMeals, train: renderTrain, progress: renderProgress, more: renderMore };
const MORE_ITEMS = [['review', 'shield', 'المراجعة العلمية', 'ما تم فحصه وتعديله في خطة الكوتش + الدليل'], ['archive', 'cal', 'الأرشيف', 'أيامك السابقة وملاحظاتك'], ['settings', 'gear', 'الإعدادات', 'الأهداف والمظهر والوحدات والمواعيد'], ['account', 'user', 'الحساب والمزامنة', 'سجّل الدخول لتجد بياناتك على أي جهاز'], ['data', 'download', 'النسخ الاحتياطي والبيانات', 'تصدير واستيراد ومسح']];
function renderMore() {
  const sub = S.ui.moreSub, back = `<button class="btn sm" data-a="moreBack" style="margin-bottom:8px">${ic('chevron')} المزيد</button>`;
  if (sub === 'hub') {
    const bk = backupDue();
    $('#view').innerHTML = `<h1 class="title">${ic('menu')} المزيد</h1>${bk ? backupBanner() : ''}<div class="hub">${MORE_ITEMS.map(m => `<button data-a="moreGo" data-id="${m[0]}">${ic(m[1])}<span class="t"><b>${m[2]}</b><span class="d">${m[3]}</span></span>${ic('chevron')}</button>`).join('')}</div><p class="foot">GYM OS - الإصدار 2.0</p>`; return;
  }
  ({ review: renderReview, settings: renderSettings, account: renderAccount, data: renderData, archive: () => { $('#view').innerHTML = `<h1 class="title">${ic('cal')} الأرشيف</h1><div id="psub"></div>`; progArchive(); } })[sub]();
  $('#view').insertAdjacentHTML('afterbegin', back);
}
/* ---------- weekly backup reminder ---------- */
function backupDue() { const n = Object.keys(S.days).length + Object.keys(S.archive).length; return S.profile.done && n >= 3 && Date.now() - (S.backup.last || 0) > 7 * 864e5 && Date.now() > (S.backup.snooze || 0); }
const backupBanner = () => `<div class="note warn" role="region" aria-label="تذكير النسخ الاحتياطي"><b>مرّ أسبوع على آخر نسخة احتياطية.</b> بياناتك في متصفحك${signedIn() ? ' (ومزامَنة مع حسابك)' : ''}. صدّر نسخة سريعة لتكون مطمئناً.<div class="row" style="margin-top:8px"><button class="btn sm pri" data-a="export">${ic('download')} صدّر الآن</button><button class="btn sm" data-a="backupLater">ذكّرني بعد 3 أيام</button></div></div>`;
/* ---------- account / sync ---------- */
function accountFormHTML() {
  if (signedIn()) return `<div class="kv"><dt>الحساب</dt><dd><bdi class="ltr">${esc(auth.user.email)}</bdi></dd></div>
    <div class="row" style="margin-top:10px"><button class="btn pri" data-a="syncNow">${ic('undo')} زامن الآن</button><button class="btn" data-a="signOut">تسجيل الخروج</button></div>`;
  if (sync.otpSent) return `<p class="sm">أرسلنا كوداً إلى <bdi class="ltr">${esc(sync.otpSent)}</bdi>. اكتبه هنا (6 إلى 10 أرقام). أو اضغط الرابط في الرسالة من نفس المتصفح.</p>
    <form id="codeForm" class="fields" novalidate><label class="f">الكود<input type="text" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="12" dir="ltr"></label><button class="btn pri" type="submit" style="align-self:end">تأكيد</button></form>
    <p id="authMsg" class="note bad" hidden></p><button class="btn sm ghost" data-a="authReset">استخدم بريداً آخر</button>`;
  return `<p class="sm">بدون كلمة مرور: نرسل لك كوداً على بريدك. لو فتحت التطبيق على جهاز آخر وسجّلت بنفس البريد ترجع كل بياناتك.</p>
    <form id="authForm" class="fields" novalidate><label class="f">البريد الإلكتروني<input type="email" name="email" autocomplete="email" inputmode="email" dir="ltr"></label><button class="btn pri" type="submit" style="align-self:end">أرسل الكود</button></form><p id="authMsg" class="note bad" hidden></p>`;
}
function renderAccount() {
  $('#view').innerHTML = `<h1 class="title">${ic('user')} الحساب والمزامنة</h1><div id="syncBox">${syncStatusHTML()}</div>
  <div class="card">${accountFormHTML()}</div>
  ${signedIn() && S.conflicts.length ? `<div class="card"><h3>${ic('alert')} نسخ مختلفة حُفظت (${S.conflicts.length})</h3><p class="muted sm">عند تعديل نفس السجل على جهازين، نحتفظ بالأحدث ونحفظ لك الآخر هنا حتى لا تضيع أي بيانات.</p>${S.conflicts.map((c, i) => `<div class="item"><div class="body" style="cursor:default;padding-inline-start:10px"><b>${esc(c.key)}</b><span>${new Date(c.at).toLocaleString('en-GB')}</span></div><button class="btn sm" data-a="restoreConflict" data-id="${i}">استرجع هذه النسخة</button><button class="btn sm ghost" data-a="dropConflict" data-id="${i}" aria-label="تجاهل">${ic('x')}</button></div>`).join('')}</div>` : ''}
  <details class="dt"><summary>${ic('shield')} الخصوصية: ماذا يُخزَّن وأين؟</summary><div class="in"><ul class="sm" style="padding-inline-start:20px;margin:0">
    <li>بياناتك (الأيام، التمارين، القياسات، الإعدادات، بياناتك الشخصية التي كتبتها) تبقى في متصفحك دائماً، ولا يعمل التطبيق بدون إنترنت أبداً.</li>
    <li>عند تسجيل الدخول تُنسخ نفس البيانات إلى قاعدة بيانات Supabase الخاصة بك، ولا يقرؤها أحد غيرك (Row Level Security).</li>
    <li>لا نجمع أي تحليلات ولا إعلانات. لا نخزّن كلمة مرور.</li>
    <li>"حذف بياناتي من السحابة" يمسح كل سجلاتك هناك ويفصل هذا الجهاز عن الحساب، وتبقى نسختك المحلية. لحذف الحساب نفسه راسل صاحب المشروع.</li></ul></div></details>
  ${signedIn() ? `<div class="card"><h3>${ic('trash')} منطقة الخطر</h3><button class="btn bad" data-a="deleteCloud">حذف بياناتي من السحابة</button></div>` : ''}`;
}
function renderData() {
  const last = S.backup.last ? new Date(S.backup.last).toLocaleDateString('en-GB') : 'لم تُصدّر بعد';
  $('#view').innerHTML = `<h1 class="title">${ic('download')} النسخ الاحتياطي والبيانات</h1>
  ${backupDue() ? backupBanner() : ''}
  <div class="card"><h3>${ic('download')} نسخة احتياطية</h3><p class="muted sm">بياناتك تُحفظ في متصفحك${signedIn() ? ' وفي حسابك' : ''}. آخر تصدير: ${last}.</p>
    <div class="row"><button class="btn pri" data-a="export">${ic('download')} تصدير JSON</button><button class="btn" data-a="import">${ic('upload')} استيراد JSON</button></div></div>
  <div class="card"><h3>${ic('alert')} منطقة الخطر</h3><div class="row"><button class="btn bad" data-a="resetToday">${ic('undo')} إعادة ضبط اليوم فقط</button><button class="btn bad" data-a="clearAll">${ic('trash')} مسح كل البيانات</button></div>
    <p class="muted xs" style="margin-top:6px">يمكنك التراجع بعد المسح لثوانٍ قليلة.</p></div>`;
}
let focusSel = null;
function render(resetScroll) {
  const y = window.scrollY; const tab = S.ui.tab;
  $$('[data-nav]').forEach(b => { if (b.dataset.nav === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  VIEWS[tab](); paintSaved(); paintWarn();
  const f = $('#focus'); if (f && !S.session) closeFocus();
  window.scrollTo(0, resetScroll ? 0 : y);
  if (focusSel) { const el = $(focusSel); if (el) el.focus({ preventScroll: true }); focusSel = null; }
}
function setTab(t) { S.ui.tab = t; if (t === 'more') S.ui.moreSub = 'hub'; save(); render(true); }
function applyTheme() {
  const st = S.settings, dark = st.theme === 'dark' || (st.theme === 'system' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  const root = document.documentElement; root.setAttribute('data-theme', dark ? 'dark' : 'light');
  const a = ACCENTS[st.accent] || ACCENTS.navy; root.style.setProperty('--accent', dark ? a[1] : a[0]); root.style.setProperty('--on-accent', dark ? '#06182e' : '#ffffff');
  const m = $('#metaTheme'); if (m) m.content = dark ? '#0b1120' : '#f4f7fa';
  const b = $('#themeBtn'); if (b) { b.innerHTML = ic(dark ? 'sun' : 'moon'); b.setAttribute('aria-label', dark ? 'التحويل للوضع النهاري' : 'التحويل للوضع الليلي'); }
}

/* ---------- data actions ---------- */
function snapshot() { undoSnap = JSON.stringify(S); }
function undoAction(label) { toast(label, { label: 'تراجع', fn: () => { try { const n = normalize(JSON.parse(undoSnap)); if (n) { S = n; save(); applyTheme(); const su = $('#setup'); if (su) su.remove(); render(); toast('تم التراجع'); } } catch (e) { toast('تعذّر التراجع'); } } }); }
function doClearAll() { snapshot(); S = blank(); try { localStorage.removeItem(KEY); } catch (e) { } IDB.del(); applyTheme(); closeFocus(); save(); render(true); renderSetup(); undoAction('تم مسح كل البيانات'); }
function doResetToday() { snapshot(); S.days[today()] = newDay(); delete S.archive[today()]; save(); render(); undoAction('تمت إعادة ضبط اليوم'); }
function exportData() {
  const blob = new Blob([JSON.stringify({ app: 'gym-os', schema: SCHEMA, exportedAt: new Date().toISOString(), data: S }, null, 1)], { type: 'application/json' });
  const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = 'gym-os-backup-' + today() + '.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 1500); S.backup.last = Date.now(); save(); toast('تم تصدير النسخة الاحتياطية'); if (S.ui.tab === 'more') render();
}
function importData(file) {
  if (!file) return; if (file.size > 8 * 1024 * 1024) { toast('الملف كبير جداً'); return; }
  const rd = new FileReader(); rd.onerror = () => toast('تعذّرت قراءة الملف');
  rd.onload = () => {
    let o; try { o = JSON.parse(rd.result); } catch (e) { toast('الملف ليس JSON صالحاً'); return; }
    if (!isObj(o) || o.app !== 'gym-os' || !isObj(o.data)) { toast('هذا الملف ليس نسخة GYM OS'); return; }
    const n = normalize(o.data); if (!n) { toast('إصدار الملف غير مدعوم'); return; }
    const nd = Object.keys(n.days).length, nh = n.history.length;
    confirmSheet({ title: 'استيراد النسخة؟', body: `سيتم استبدال بياناتك الحالية بنسخة فيها ${nd} يوم و${nh} جلسة تمرين. يمكنك التراجع بعدها.`, ok: 'استورد', onOk() { snapshot(); S = n; save(); applyTheme(); const su = $('#setup'); if (su) su.remove(); render(true); undoAction('تم الاستيراد'); } });
  };
  rd.readAsText(file);
}

/* ---------- events ---------- */
document.addEventListener('click', e => {
  unlockAudio();
  const nav = e.target.closest('[data-nav]'); if (nav) { setTab(nav.dataset.nav); return; }
  const b = e.target.closest('[data-a]'); if (!b) return;
  const a = b.dataset.a, id = b.dataset.id, k = today();
  const keep = () => { if (b.dataset.id) focusSel = `[data-a="${a}"][data-id="${id}"]`; };
  const A = {
    sheetClose: () => closeSheet(), sheetOk: () => { const f = confirmSheet.fn; closeSheet(); if (f) f(); },
    toggle: () => { keep(); toggleItem(id); }, open: () => openItem(id), pick: () => mealSheet(id, b.dataset.day),
    choose: () => { const dk = b.dataset.day || k, d = D(dk), sl = b.dataset.slot; if (sl === 'w') { d.sel.w = id; } else d.sel[sl] = id; if (d.eaten[sl] && !b.dataset.day) { /* keep eaten flag */ } if (b.dataset.go) toast('تم اختيارها لليوم'); closeSheet(); save(); render(); },
    water: () => addWater(num(b.dataset.n)), posture: () => postureSheet(),
    postureTick: () => { const d = D(k); d.posture[id] = !d.posture[id]; if (POSTURE.every(p => d.posture[p.id])) toast('أكملت روتين الوضعية'); vibe(10); save(); if ($('#scrim')) { postureSheet(); } else { keep(); render(); } },
    mvd: () => { const d = D(k); d.mvd = !d.mvd; save(); render(); toast(d.mvd ? 'يوم هادئ: 3 أساسيات فقط. كفاية.' : 'رجعنا للقائمة الكاملة'); },
    goMeals: () => { S.ui.tab = 'meals'; S.ui.mealsSub = 'today'; save(); render(true); },
    setupSignIn: () => { const e = $('#setup'); if (e) e.remove(); S.ui.tab = 'more'; S.ui.moreSub = 'account'; render(true); },
    moreGo: () => { S.ui.moreSub = id; save(); render(true); }, moreBack: () => { S.ui.moreSub = 'hub'; save(); render(true); },
    backupLater: () => { S.backup.snooze = Date.now() + 3 * 864e5; save(); render(); },
    signinSheet: () => signinSheet(), authReset: () => { sync.otpSent = ''; refreshAccount(); },
    syncNow: () => { syncOnce({ force: true }); },
    signOut: () => confirmSheet({ title: 'تسجيل الخروج؟', body: 'تبقى بياناتك على هذا الجهاز، لكنها لن تُزامَن حتى تسجّل الدخول من جديد.', ok: 'خروج', onOk: async () => { await signOut(); refreshAccount(); toast('تم تسجيل الخروج'); } }),
    deleteCloud: () => confirmSheet({ title: 'حذف بياناتك من السحابة؟', body: 'سيتم مسح كل سجلاتك في Supabase وفصل هذا الجهاز عن الحساب. تبقى نسختك المحلية. لا يمكن التراجع عن الحذف السحابي.', ok: 'احذف من السحابة', danger: true, onOk: async () => { try { await deleteCloud(); await signOut(); toast('تم حذف بياناتك من السحابة'); } catch (e) { toast('تعذّر الحذف. تأكد من الاتصال.'); } refreshAccount(); } }),
    restoreConflict: () => { const c = S.conflicts[+id]; try { const v = JSON.parse(c.loser); const recs = recordsOf(S); recs[c.key] = v; const n = normalize(stateFromRecords(recs, Object.assign({}, S, { schema: SCHEMA }))); if (n) { n.session = S.session; n.ui = S.ui; n.lastDate = S.lastDate; n.meta = S.meta; n.backup = S.backup; n.conflicts = S.conflicts.filter((_, i) => i !== +id); S = n; save(); render(); toast('تم استرجاع النسخة'); } } catch (e) { toast('تعذّر الاسترجاع'); } },
    dropConflict: () => { S.conflicts.splice(+id, 1); save(); render(); },
    resetToday: () => confirmSheet({ title: 'إعادة ضبط اليوم؟', body: 'سيتم مسح تأشيرات وسجلات اليوم فقط (يمكنك التراجع بعدها).', ok: 'إعادة ضبط', danger: true, onOk: doResetToday }),
    archiveNow: () => { const sum = summarize(k); S.archive[k] = sum; save(); toast('تم حفظ اليوم في الأرشيف (' + sum.pct + '%)'); render(); },
    quick: () => { const q = QUICK[+id]; D(k).extras.push({ id: uid(), n: q.n, k: q.k, p: q.p, c: q.c, f: q.f }); toast('تمت الإضافة: ' + q.n); save(); render(); },
    delExtra: () => { const d = D(k); d.extras = d.extras.filter(x => x.id !== id); save(); render(); },
    msub: () => { S.ui.mealsSub = id; save(); render(true); }, rfilter: () => { recipeFilter = id; render(); },
    gToggle: () => { keep(); S.grocery.checked[id] = !S.grocery.checked[id]; save(); render(); },
    gReset: () => { S.grocery.checked = {}; save(); render(); toast('تم تصفير علامات الشراء'); },
    startWorkout: () => startWorkout(b.dataset.day), tview: () => { trainView = id; render(); },
    delHist: () => { S.history = S.history.filter(h => h.id !== id); save(); render(); toast('تم حذف الجلسة'); },
    fPause: () => { if (S.session) S.session.paused = true; save(); closeFocus(); render(); toast('الجلسة محفوظة. ارجع لها في أي وقت.'); },
    fWarm: () => { const s = S.session; s.warm[+id] = !s.warm[+id]; save(); paintFocus(); }, fWarmGo: () => { const s = S.session; s.phase = 'work'; prepSet(); save(); paintFocus(); },
    fStep: () => { const s = S.session, ex = curEx(), d = +b.dataset.d; if (b.dataset.k === 'w') { const cur = num($('#fW').value) || 0, st = S.settings.units === 'lb' ? Math.max(1, toU(ex.inc)) : Math.max(0.5, ex.inc >= 2.5 ? 2.5 : ex.inc); s.cur.w = Math.max(0, fromU(cur + d * st)); } else s.cur.r = Math.max(0, (Math.round(num($('#fR').value)) || 0) + d); save(); paintFocus(); },
    fDone: () => { const s = S.session; s.cur.w = fromU(num($('#fW').value)); s.cur.r = Math.round(num($('#fR').value)); fDone(); },
    fAlt: () => { const s = S.session, ex = curEx(); s.alt[ex.id] = !s.alt[ex.id]; save(); paintFocus(); },
    fSkipEx: () => { const s = S.session; s.idx++; s.set = 0; if (!exList(s.day)[s.idx]) { s.phase = 'summary'; } else { s.phase = 'work'; prepSet(); } save(); paintFocus(); },
    fRestAdd: () => { const s = S.session; s.rest.end += 15000; s.rest.total += 15; restFired = false; save(); paintFocus(); }, fRestSkip: () => { advance(); save(); paintFocus(); },
    fBack: () => { const s = S.session; s.idx = Math.max(0, exList(s.day).length - 1); s.phase = 'work'; const ex = curEx(); s.set = Math.min((s.log[ex.id] || []).length, ex.sets - 1); if ((s.log[ex.id] || []).length >= ex.sets) { s.log[ex.id].pop(); } prepSet(); save(); paintFocus(); },
    fFinish: () => finishSession(),
    psub: () => { S.ui.progSub = id; save(); render(true); }, afilter: () => { S.ui.archFilter = id; save(); render(); }, dayDetail: () => dayDetail(id),
    delBody: () => { const [dt, w] = id.split('|'); const i = S.body.findIndex(x => x.date === dt && String(x.weight) === w); if (i >= 0) { snapshot(); S.body.splice(i, 1); save(); render(); undoAction('تم حذف القياس'); } },
    rsub: () => { S.ui.reviewSub = id; save(); render(true); }, rfilt: () => { S.ui.revFilter = id; save(); render(); },
    trainDay: () => { const n = +id, i = S.settings.trainDays.indexOf(n); if (i >= 0) S.settings.trainDays.splice(i, 1); else S.settings.trainDays.push(n); save(); render(); },
    resetTargets: () => { Object.assign(S.settings, { kcal: 2050, protein: 160, carb: 218, fat: 60 }); save(); render(); toast('رجعت أهداف الكوتش'); },
    export: () => exportData(), import: () => $('#importFile').click(),
    clearAll: () => confirmSheet({ title: 'مسح كل البيانات؟', body: 'سيتم حذف كل شيء (الأيام، التمارين، القياسات، الإعدادات). يمكنك التراجع خلال ثوانٍ بعدها، لكن يفضّل تصدير نسخة أولاً.', ok: 'امسح كل شيء', danger: true, onOk: doClearAll })
  };
  Object.assign(A, planActions(b));
  if (A[a]) A[a]();
});
document.addEventListener('submit', e => {
  const f = e.target; e.preventDefault();
  if (f.id === 'setupForm') return submitSetup(f);
  if (f.id === 'customForm' || f.id === 'customBulk') return submitCustom(f);
  if (f.id === 'authForm') { const msg = $('#authMsg'); sendCode(f.elements.email.value).then(r => { if (r.ok) { refreshAccount(); toast('تم إرسال الكود'); } else if (msg) { msg.hidden = false; msg.textContent = r.msg; } }); return; }
  if (f.id === 'codeForm') { const msg = $('#authMsg'); verifyCode(sync.otpSent, f.elements.code.value).then(r => { if (r.ok) { closeSheet(); refreshAccount(); toast('تم تسجيل الدخول. جارٍ استعادة بياناتك...'); } else if (msg) { msg.hidden = false; msg.textContent = r.msg; } }); return; }
  if (f.id === 'extraForm') { const v = n => num(f.elements[n].value); if (v('k') <= 0 && v('p') <= 0) { toast('اكتب السعرات أو البروتين'); return; } D().extras.push({ id: uid(), n: (f.elements.n.value.trim() || 'أكل إضافي').slice(0, 60), k: clamp(v('k'), 0, 5000), p: clamp(v('p'), 0, 300), c: clamp(v('c'), 0, 800), f: clamp(v('f'), 0, 400) }); save(); render(); toast('تمت الإضافة'); return; }
  if (f.id === 'foodForm') { const fd = FOODS[+f.elements.food.value], g = num(f.elements.g.value); if (!fd || g <= 0 || g > 2000) { toast('اكتب وزناً صحيحاً'); return; } const m = g / 100; D().extras.push({ id: uid(), n: fd.n.split(' - ')[0] + ' ' + g + ' جم', k: Math.round(fd.k * m), p: rnd(fd.p * m, 1), c: rnd(fd.c * m, 1), f: rnd(fd.f * m, 1) }); save(); render(); toast('تمت الإضافة'); return; }
  if (f.id === 'bodyForm') {
    const g = n => num(f.elements[n].value), w = fromU(g('weight')), wa = fromL(g('waist')), ne = fromL(g('neck')), ch = fromL(g('chest')), ar = fromL(g('arm')), th = fromL(g('thigh'));
    if (!w && !wa && !ne && !ch && !ar && !th) { toast('اكتب قياساً واحداً على الأقل'); return; }
    if (w && (w < 30 || w > 300)) { toast('وزن غير منطقي'); return; }
    const t = today(), i = S.body.findIndex(x => x.date === t); const rec = { date: t, weight: rnd(w, 1), waist: rnd(wa, 1), neck: rnd(ne, 1), chest: rnd(ch, 1), arm: rnd(ar, 1), thigh: rnd(th, 1) };
    if (i >= 0) { const o = S.body[i]; for (const k in rec) if (k !== 'date' && !rec[k]) rec[k] = o[k] || 0; S.body[i] = rec; } else S.body.push(rec);
    save(); toast('تم حفظ القياس'); render();
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'importFile') { importData(t.files[0]); t.value = ''; return; }
  if (t.id === 'stepsIn') { D().steps = clamp(Math.round(num(t.value)), 0, 100000); save(); render(); return; }
  if (t.id === 'sleepIn') { D().sleepH = clamp(num(t.value), 0, 24); save(); render(); return; }
  if (t.id === 'archMonth') { archMonth = t.value; render(); return; }
  if (t.id === 'detailNote') { D(t.dataset.day).notes = t.value.slice(0, 2000); save(); return; }
  if (t.dataset.p !== undefined) { const k = t.dataset.p; let v = t.value; if (k === 'name') S.profile.name = v.trim().slice(0, 40); else if (k === 'sex') S.profile.sex = v === 'f' ? 'f' : 'm'; else if (k === 'goal') S.profile.goal = clamp(fromU(num(v)), 0, 400); else if (k === 'activity') S.profile.activity = num(v) || 1.4; else S.profile[k] = clamp(num(v), 0, 250); save(); render(); return; }
  if (t.dataset.s !== undefined) { const k = t.dataset.s; if (['theme', 'accent', 'units'].includes(k)) S.settings[k] = t.value; else { const lim = { kcal: [800, 6000], protein: [20, 400], carb: [20, 800], fat: [10, 300], water: [500, 8000], steps: [1000, 40000] }[k]; S.settings[k] = clamp(num(t.value) || S.settings[k], lim[0], lim[1]); } save(); applyTheme(); render(); return; }
  if (t.dataset.c !== undefined) { S.settings[t.dataset.c] = t.checked; save(); render(); return; }
  if (t.dataset.t !== undefined) { if (/^\d{2}:\d{2}$/.test(t.value)) { S.settings.times[t.dataset.t] = t.value; save(); } return; }
  if (t.name === 'food' && t.form && t.form.id === 'foodForm') { t.form.elements.g.value = FOODS[+t.value].g; }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'dayNote') { D().notes = t.value.slice(0, 2000); clearTimeout(noteT); noteT = setTimeout(save, 400); }
  else if (t.dataset.price) { const v = clamp(num(t.value), 0, 100000); S.grocery.prices[t.dataset.price] = v; save(); updateGroceryTotals(); }
  else if (t.id === 'guideQ') { const q = t.value.trim(); $$('#guideList details').forEach(d => { const m = !q || d.dataset.t.includes(q); d.style.display = m ? '' : 'none'; d.open = !!q && m; }); }
  else if (t.id === 'fW' || t.id === 'fR') { const s = S.session; if (s) { if (t.id === 'fW') s.cur.w = fromU(num(t.value)); else s.cur.r = Math.round(num(t.value)); } }
});
let noteT = 0;
/* header buttons */
document.addEventListener('click', e => {
  if (e.target.closest('#themeBtn')) { const dark = document.documentElement.getAttribute('data-theme') === 'dark'; S.settings.theme = dark ? 'light' : 'dark'; save(); applyTheme(); if (S.ui.tab === 'settings') render(); }
  if (e.target.closest('#saveBtn')) { save(); toast('تم الحفظ'); }
});
if (window.matchMedia) { try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (S.settings.theme === 'system') applyTheme(); }); } catch (e) { } }

/* ---------- day rollover ---------- */
function tickDate() {
  const t = today(); if (S.lastDate && S.lastDate !== t) { rollover(false); if (!$('#scrim') && !$('#focus')) render(); else paintSaved(); }
}
setInterval(tickDate, 15000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') tickDate(); });
window.addEventListener('focus', tickDate);
window.addEventListener('pagehide', () => { try { save(); } catch (e) { } });

function refreshAccount() { if ($('#scrim') && $('#sheetAcct')) signinSheet(); else if (S.ui.tab === 'more' && S.ui.moreSub === 'account') render(); }
function signinSheet() { openSheet(`<div id="sheetAcct"><h3>${ic('user')} تسجيل الدخول لاستعادة بياناتك</h3><div id="syncBox">${syncStatusHTML()}</div>${accountFormHTML()}<button class="btn big" style="margin-top:10px" data-a="sheetClose">إغلاق</button></div>`, { label: 'تسجيل الدخول' }); }
/* ---------- init ---------- */
function buildShell() {
  $('#nav').innerHTML = TABS.map(t => `<button type="button" data-nav="${t[0]}">${ic(t[2])}<span>${t[1]}</span></button>`).join('');
  $('#rail').innerHTML = `<div class="rb"><span class="mark">${ic('target' in ICONS ? 'target' : 'dumbbell')}</span>GYM OS</div>` + TABS.map(t => `<button type="button" data-nav="${t[0]}">${ic(t[2])}<span>${t[1]}</span></button>`).join('');
  $('#saveBtn').innerHTML = ic('check') + '<span>حفظ</span>';
}
function boot() {
  const had = (() => { try { return localStorage.getItem(KEY) !== null; } catch (e) { return false; } })();
  load(); applyTheme(); buildShell(); paintWarn(); syncInit();
  rollover(true);
  if (S.profile.done) render(); else { render(); renderSetup(); }
  if (!had) IDB.get().then(j => { if (!j) return; try { const n = normalize(JSON.parse(j)); if (n && n.profile.done && !S.profile.done) { S = n; save(); applyTheme(); const su = $('#setup'); if (su) su.remove(); rollover(true); render(); toast('تمت استعادة بياناتك من النسخة الاحتياطية الداخلية'); } } catch (e) { } });
  if (S.session && S.session.date && !S.session.paused) { /* resume exactly where left off */ if (S.profile.done) openFocus(); }
}
boot();
