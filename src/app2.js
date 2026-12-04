/* =====================================================================
   UI primitives + TODAY + MEALS
   ===================================================================== */
/* ---------- feedback ---------- */
let audioCtx = null;
function unlockAudio() { try { if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)(); if (audioCtx.state === 'suspended') audioCtx.resume(); } catch (e) { } }
function vibe(p) { try { if (S.settings.haptics && navigator.vibrate) navigator.vibrate(p); } catch (e) { } }
function beep(n = 3) {
  if (!S.settings.sound) return;
  try { unlockAudio(); if (!audioCtx) return; for (let i = 0; i < n; i++) { const o = audioCtx.createOscillator(), g = audioCtx.createGain(), t = audioCtx.currentTime + i * .28; o.frequency.value = 880; o.connect(g); g.connect(audioCtx.destination); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.25, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .22); o.start(t); o.stop(t + .24); } } catch (e) { }
}
function toast(msg, action) {
  const box = $('#toasts'), el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status');
  el.innerHTML = `<span>${esc(msg)}</span>`;
  let timer;
  if (action) { const b = document.createElement('button'); b.type = 'button'; b.textContent = action.label; b.addEventListener('click', () => { clearTimeout(timer); el.remove(); action.fn(); }); el.appendChild(b); }
  box.appendChild(el); timer = setTimeout(() => el.remove(), action ? 9000 : 2800);
}
let lastFocus = null;
function openSheet(html, opts = {}) {
  closeSheet(true); lastFocus = document.activeElement;
  const s = document.createElement('div'); s.className = 'scrim'; s.id = 'scrim';
  s.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(opts.label || 'نافذة')}" tabindex="-1">${html}</div>`;
  s.addEventListener('click', e => { if (e.target === s) closeSheet(); });
  document.body.appendChild(s);
  const f = $('.sheet', s); const first = $('[autofocus],button,input,select', f); (first || f).focus();
}
function closeSheet(keep) { const s = $('#scrim'); if (s) s.remove(); if (!keep && lastFocus && document.contains(lastFocus)) { try { lastFocus.focus(); } catch (e) { } } }
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('#scrim')) closeSheet();
  if (e.key === 'Tab' && $('#scrim')) { const f = $$('button:not([disabled]),input,select,textarea,a[href]', $('#scrim .sheet')); if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { z.focus(); e.preventDefault(); } else if (!e.shiftKey && document.activeElement === z) { a.focus(); e.preventDefault(); } }
});
function confirmSheet({ title, body, ok = 'تأكيد', danger = false, onOk }) {
  openSheet(`<h3>${esc(title)}</h3><p class="muted" style="margin-bottom:14px">${body}</p><div class="row"><button class="btn ${danger ? 'bad' : 'pri'} sp" data-a="sheetOk" autofocus>${esc(ok)}</button><button class="btn sp" data-a="sheetClose">إلغاء</button></div>`, { label: title });
  confirmSheet.fn = onOk;
}

const macroRow = (l, v, t, u) => { const rem = t - v; return `<div class="cap row sm" style="margin-top:8px"><b>${l}</b><span class="sp"></span><bdi class="ltr">${v} / ${t}${u}</bdi></div>${bar(v, t)}<div class="xs muted">${rem >= 0 ? 'المتبقي: ' + rem + u : 'تجاوز بـ ' + (-rem) + u}</div>`; };
const bar = (v, t, extra = '') => `<div class="bar ${v > t * 1.1 ? 'over' : ''} ${extra}" role="progressbar" aria-valuemin="0" aria-valuemax="${Math.round(t)}" aria-valuenow="${Math.round(v)}"><i style="width:${clamp(v / (t || 1) * 100, 0, 100)}%"></i></div>`;
const ring = (pct, label) => { const r = 56, c = 2 * Math.PI * r; return `<div class="ringbox" role="img" aria-label="${esc(label)} ${pct}%"><svg viewBox="0 0 132 132"><circle class="ring-track" cx="66" cy="66" r="${r}" fill="none" stroke-width="12"/><circle class="ring-fill" cx="66" cy="66" r="${r}" fill="none" stroke-width="12" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct / 100)}"/></svg><div class="tx"><div><b>${pct}%</b><br><span>${esc(label)}</span></div></div></div>`; };
const slotNameOf = s => s === 'w' ? 'سناك حول التمرين' : SLOTS.find(x => x.id === s).name;
const srcBadge = o => o.src === 'added' ? '<span class="badge">مُضاف</span>' : o.src === 'custom' ? '<span class="badge acc">وجبتي</span>' : '';
const macroPills = o => `<div class="macros"><span class="badge warn">${o.kcal} سعرة</span><span class="badge ok">${o.p} جم بروتين</span><span class="badge">${o.c} كارب</span><span class="badge">${o.f} دهون</span></div>`;
const tagBadges = o => (o.tag === 'emergency' ? '<span class="badge acc">بدون طبخ</span>' : '') + (o.tag === 'weekly' ? '<span class="badge warn">مرة أسبوعياً</span>' : '') + (o.tag === 'liver' ? '<span class="badge bad">كبدة: أكّد التكرار</span>' : '') + (o.adj ? '<span class="badge bad">معدّل</span>' : '') + (o.tag === 'pre' ? '<span class="badge acc">قبل التمرين</span>' : '') + (o.tag === 'post' ? '<span class="badge acc">بعد التمرين</span>' : '') + srcBadge(o);

/* ---------- Setup ---------- */
function renderSetup() {
  const P = S.profile;
  const el = document.createElement('div'); el.className = 'setup'; el.id = 'setup';
  el.innerHTML = `<div class="box card"><h2 style="font-size:1.3rem">${ic('shield')} أهلاً بك. خطوة واحدة صغيرة</h2>
  <p class="muted" style="margin-bottom:12px">بياناتك تُحفظ في متصفحك فقط ولا تُرسل لأي مكان. نستخدمها لحساب احتياجك من الطاقة ولتنبيهك لو الأهداف غير آمنة.</p>
  <form id="setupForm" class="fields" novalidate>
    <label class="f">الاسم (اختياري)<input type="text" name="name" maxlength="40" autocomplete="off" value="${esc(P.name)}"></label>
    <label class="f">الجنس<select name="sex"><option value="m">ذكر</option><option value="f">أنثى</option></select></label>
    <label class="f">العمر (سنة)<input type="number" name="age" inputmode="numeric" min="14" max="90" required></label>
    <label class="f">الطول (سم)<input type="number" name="height" inputmode="decimal" min="120" max="230" required></label>
    <label class="f">الوزن الحالي (كجم)<input type="number" name="weight" inputmode="decimal" step="0.1" min="35" max="250" required></label>
    <label class="f">وزن الهدف (كجم) - اختياري<input type="number" name="goal" inputmode="decimal" step="0.1" min="35" max="250"></label>
    <label class="f" style="grid-column:1/-1">مستوى النشاط
      <select name="activity"><option value="1.2">خامل (جلوس طول اليوم)</option><option value="1.375">خفيف</option><option value="1.4" selected>خفيف + 3 أيام جيم</option><option value="1.55">متوسط</option><option value="1.725">عالٍ</option></select></label>
    <p id="setupErr" class="note bad" style="grid-column:1/-1" hidden></p>
    <button class="btn pri big" type="submit" style="grid-column:1/-1">ابدأ</button>
  </form><button class="btn ghost" type="button" data-a="setupSignIn" style="margin-top:8px;width:100%">عندي حساب؟ سجّل الدخول لاسترجاع بياناتي</button></div>`;
  document.body.appendChild(el);
  $('#setupForm input[name=age]').focus();
}
function submitSetup(f) {
  const v = n => f.elements[n].value, age = num(v('age')), h = num(v('height')), w = num(v('weight')), g = num(v('goal'));
  const err = $('#setupErr');
  const bad = (m) => { err.hidden = false; err.textContent = m; };
  if (age < 14 || age > 90) return bad('اكتب عمراً بين 14 و90.');
  if (h < 120 || h > 230) return bad('اكتب طولاً بين 120 و230 سم.');
  if (w < 35 || w > 250) return bad('اكتب وزناً بين 35 و250 كجم.');
  if (g && (g < 35 || g > 250)) return bad('وزن الهدف غير منطقي.');
  Object.assign(S.profile, { done: true, name: v('name').trim().slice(0, 40), sex: v('sex') === 'f' ? 'f' : 'm', age, height: h, weight: w, goal: g || 0, activity: num(v('activity')) || 1.4, start: today() });
  S.body.push({ date: today(), weight: w, waist: 0, chest: 0, arm: 0, thigh: 0 });
  save(); $('#setup').remove(); toast('تم الحفظ. خليك على أول خطوة فقط.'); render();
}

/* ---------- TODAY ---------- */
function nextAction(list) {
  const t = list.find(i => !i.done); if (!t) return null; return t;
}
function actionBtn(i) {
  if (i.id.startsWith('meal:')) return `<button class="btn big" data-a="toggle" data-id="${i.id}">${ic('check')} تناولت ${esc(slotNameOf(i.id.slice(5)))}</button><button class="btn ghost sm" style="color:var(--on-accent)" data-a="pick" data-id="${i.id.slice(5)}">غيّر الخيار</button>`;
  if (i.id === 'water') return `<button class="btn big" data-a="water" data-n="250">${ic('drop')} +250 مل ماء</button>`;
  if (i.id === 'workout') return `<button class="btn big" data-a="startWorkout">${ic('play')} ابدأ تمريني</button>`;
  if (i.id === 'posture') return `<button class="btn big" data-a="posture">${ic('heart')} ابدأ روتين الوضعية</button>`;
  return `<button class="btn big" data-a="toggle" data-id="${i.id}">${ic('check')} تم</button>`;
}
function renderToday() {
  const k = today(), d = dayOf(k), all = items(k), act = activeItems(k), pct = pctOf(k), tt = totals(k), st = S.settings;
  const nx = nextAction(act), si = streakInfo(), E = energy();
  const doneN = act.filter(i => i.done).length;
  const groups = {}; act.forEach(i => (groups[i.group] = groups[i.group] || []).push(i));
  const gapP = Math.max(0, st.protein - tt.planP);
  const sched = [...act].sort((a, b) => tmin(a.time) - tmin(b.time));
  const name = S.profile.name ? ' يا ' + esc(S.profile.name) : '';
  $('#view').innerHTML = `
  <div class="row" style="margin-bottom:12px;align-items:center">
    <div class="sp"><div class="muted xs">${fmtDate(k)}</div><h1 class="title" style="margin:0">أهلاً${name}</h1></div>
    ${ring(pct, d.mvd ? 'يوم هادئ' : 'اليوم')}
  </div>
  ${backupDue() ? backupBanner() : ''}
  ${nx ? `<section class="next" aria-label="الخطوة التالية"><small>الخطوة التالية${nx.time ? ' - ' + nx.time : ''}</small><h2>${esc(nx.t)}</h2><div class="muted" style="color:var(--on-accent);opacity:.9">${esc(nx.sub)}</div>${actionBtn(nx)}</section>`
    : `<section class="next"><small>خلصت اليوم</small><h2>أحسنت. كل المطلوب تم</h2><div>${doneN} من ${act.length}. ارتاح، وبكرة يوم جديد.</div></section>`}
  <div class="card"><h2>${ic('check')} قائمة اليوم</h2>
    ${Object.keys(groups).map(g => `<div class="group-title">${g}</div>${groups[g].map(itemRow).join('')}`).join('')}
  </div>
  <div class="card"><div class="row"><div class="sp"><b>${ic('flame')} السلسلة: ${si.n} ${si.n === 1 ? 'يوم' : 'أيام'}</b>
    <div class="muted sm">${si.frozen ? 'استخدمنا تجميد السلسلة لحمايتك من يوم صعب. ' : ''}${si.free ? 'لديك ' + si.free + ' تجميد متاح.' : ''} اليوم الجيد = 70% أو أكثر.</div></div>
    <button class="btn ${d.mvd ? 'pri' : ''}" data-a="mvd" aria-pressed="${d.mvd}">${ic('moon')} ${d.mvd ? 'يوم هادئ: 3 أساسيات' : 'تفعيل اليوم الهادئ'}</button></div>
    ${d.mvd ? '<div class="note" style="margin:10px 0 0">اليوم الهادئ: الغداء + الماء + الكرياتين فقط. نفس الإنجاز يحافظ على السلسلة.</div>' : ''}</div>
  <div class="grid2">
    <div class="card"><h3>${ic('utensils')} التغذية اليوم</h3>
      ${macroRow('السعرات', tt.eatenK, st.kcal, '')}${macroRow('البروتين', tt.eatenP, st.protein, ' جم')}${macroRow('الكارب', tt.eatenC, st.carb, ' جم')}${macroRow('الدهون', tt.eatenF, st.fat, ' جم')}
      ${gapP > 8 ? `<p class="sm muted" style="margin-top:8px">لو أكلت المقترح كاملاً ينقصك ~${gapP} جم بروتين. جرّب إضافة بيضة أو 100 جم قريش.</p>` : ''}
      <button class="btn sm" style="margin-top:10px" data-a="goMeals">${ic('plus')} سجّل أكل آخر</button></div>
    <div class="card"><h3>${ic('drop')} الماء</h3>
      <div class="row"><b style="font-size:1.4rem"><bdi class="ltr">${d.water} / ${st.water}</bdi> مل</b></div>${bar(d.water, st.water)}
      <div class="glasses" aria-hidden="true">${Array.from({ length: Math.ceil(st.water / 250) }, (_, i) => `<span class="glass ${d.water >= (i + 1) * 250 ? 'f' : ''}"></span>`).join('')}</div>
      <div class="row"><button class="btn" data-a="water" data-n="250">${ic('plus')} 250</button><button class="btn" data-a="water" data-n="500">${ic('plus')} 500</button><button class="btn ghost" data-a="water" data-n="-250" aria-label="تراجع 250 مل">${ic('minus')} 250</button></div></div>
  </div>
  <div class="card"><h3>${ic('flame')} الخطوات والنوم</h3><div class="fields">
    <label class="f">خطوات اليوم (الهدف ${st.steps.toLocaleString('en')}+)<input type="number" id="stepsIn" inputmode="numeric" min="0" max="100000" step="500" value="${d.steps || ''}" placeholder="مثال: 8500"></label>
    <label class="f">ساعات نوم الليلة الماضية (الهدف 7.5+)<input type="number" id="sleepIn" inputmode="decimal" min="0" max="24" step="0.5" value="${d.sleepH || ''}" placeholder="مثال: 7.5"></label></div></div>
  <details class="dt"><summary>${ic('cal')} جدول اليوم بالساعة</summary><div class="in">${sched.map(i => `<div class="row sm" style="padding:6px 0;border-bottom:1px solid var(--border);${i.done ? 'opacity:.6;text-decoration:line-through' : ''}"><b class="ltr" style="min-width:54px">${i.time}</b><span>${esc(i.t)}</span></div>`).join('')}</div></details>
  <div class="card"><h3>${ic('edit')} ملاحظة اليوم</h3><textarea id="dayNote" rows="2" maxlength="2000" placeholder="كيف كان يومك؟ أي ملاحظة عن الأكل أو الطاقة أو التمرين..." aria-label="ملاحظة اليوم">${esc(d.notes)}</textarea></div>
  <div class="row"><button class="btn pri" data-a="archiveNow">${ic('cal')} إنهاء اليوم وحفظه في الأرشيف</button><button class="btn bad" data-a="resetToday">${ic('undo')} إعادة ضبط اليوم</button></div>
  <p class="foot">${E ? '' : 'أضف بياناتك من الإعدادات لحساب احتياجك.'}</p>`;
}
function itemRow(i) {
  const pop = pendingPop === i.id ? ' pop' : '';
  return `<div class="item ${i.done ? 'is-done' : ''}${pop}${i.ess ? '' : ' optional'}" data-item="${i.id}">
    <button class="cb" role="checkbox" aria-checked="${i.done}" aria-label="تم: ${esc(i.t)}" data-a="toggle" data-id="${i.id}">${ic('check')}</button>
    <button class="body" data-a="open" data-id="${i.id}"><b>${esc(i.t)}</b><span>${esc(i.sub)}</span></button>
    ${i.id.startsWith('meal:') ? `<span class="muted">${ic('chevron')}</span>` : ''}</div>`;
}
let pendingPop = null;
function toggleItem(id) {
  const k = today(), d = D(k);
  if (id.startsWith('meal:')) { const s = id.slice(5); if (!d.sel[s]) d.sel[s] = chosen(s, k).id; d.eaten[s] = !d.eaten[s]; }
  else if (id === 'water') { d.water = d.water >= S.settings.water ? 0 : S.settings.water; }
  else if (id === 'creatine' || id === 'omega' || id === 'coffee') d.supp[id] = !d.supp[id];
  else if (id === 'walk') d.walk = !d.walk;
  else if (id === 'sleep') { if (d.sleepH >= 7.5) { d.sleepH = 0; d.sleep = false; } else d.sleep = !d.sleep; }
  else if (id === 'steps') d.steps = d.steps >= S.settings.steps ? 0 : S.settings.steps;
  else if (id === 'posture') { const all = POSTURE.every(p => d.posture[p.id]); POSTURE.forEach(p => d.posture[p.id] = !all); }
  else if (id === 'workout') { if (d.workout && d.workout.done) d.workout = null; else { startWorkout(); return; } }
  const done = items(k).find(i => i.id === id)?.done; pendingPop = done ? id : null;
  if (done) vibe(15);
  save(); render(); pendingPop = null;
}
function addWater(n) { const d = D(); const before = d.water; d.water = clamp(d.water + n, 0, 20000); if (before < S.settings.water && d.water >= S.settings.water) { toast('وصلت هدف الماء'); vibe([20, 40, 20]); } else if (n > 0) vibe(10); save(); render(); }
function postureSheet() {
  const d = dayOf(today());
  openSheet(`<h3>${ic('heart')} روتين الوضعية (5 دقائق)</h3><p class="muted sm" style="margin-bottom:10px">لعلاج الجلوس الطويل (شد الصدر والورك وضعف أعلى الظهر).</p>
  ${POSTURE.map(p => `<div class="item ${d.posture[p.id] ? 'is-done' : ''}"><button class="cb" role="checkbox" aria-checked="${!!d.posture[p.id]}" aria-label="${esc(p.t)}" data-a="postureTick" data-id="${p.id}">${ic('check')}</button><div class="body" style="cursor:default"><b>${esc(p.t)}</b><span>${p.d}</span></div></div>`).join('')}
  <button class="btn pri big" data-a="sheetClose" style="margin-top:8px">تمام</button>`, { label: 'روتين الوضعية' });
}
function mealSheet(slot, k) {
  k = k || today(); const d = dayOf(k), isW = slot === 'w', cur = isW ? OPT[d.sel.w] : chosen(slot, k), sl = isW ? { name: 'سناك حول التمرين', icon: 'cup' } : SLOTS.find(s => s.id === slot);
  const opts = slotOptions(isW ? 's' : slot).filter(o => !isW || o.tag === 'pre' || o.tag === 'post');
  const grp = (title, list) => list.length ? `<div class="group-title">${title}</div>` + list.map(o => { const ru = o.tag === 'weekly' ? recentUse(o.id, k) : 0; return `<button class="opt" data-a="choose" data-slot="${slot}" data-day="${k}" data-id="${o.id}" aria-pressed="${!!cur && cur.id === o.id}"><div class="row"><b class="sp">${esc(o.name)}</b>${tagBadges(o)}</div>${macroPills(o)}${ru ? `<div class="note warn" style="margin:8px 0 0">آخر مرة منذ ${ru} أيام. الحد الأقصى مرة أسبوعياً.</div>` : ''}</button>`; }).join('') : '';
  openSheet(`<h3>${ic(sl.icon)} اختر ${sl.name} - ${fmtDate(k)}</h3><p class="muted sm" style="margin-bottom:6px">خيارات الكوتش بدون أي تغيير، وبعدها البدائل المُضافة (محسوبة بالسكربت).</p>
  ${grp('من خطة الكوتش (PDF)', opts.filter(o => o.src === 'coach'))}${grp('بدائل مُضافة', opts.filter(o => o.src === 'added'))}${grp('وجباتي', opts.filter(o => o.src === 'custom'))}
  ${isW && d.sel.w ? `<button class="btn bad big" data-a="clearW" data-day="${k}" style="margin-top:8px">إزالة هذه الوجبة</button>` : ''}
  <button class="btn big" style="margin-top:8px" data-a="sheetClose">إغلاق</button>`, { label: 'اختيار الوجبة' });
}
function openItem(id) {
  if (id.startsWith('meal:')) return mealSheet(id.slice(5));
  if (id === 'posture') return postureSheet();
  if (id === 'workout') { const d = dayOf(today()); if (d.workout && d.workout.done) return toggleItem(id); return startWorkout(); }
  if (id === 'water') return addWater(250);
  if (id === 'steps') { const el = $('#stepsIn'); if (el) { el.scrollIntoView({ block: 'center' }); el.focus(); return; } }
  toggleItem(id);
}

/* ---------- MEALS ---------- */
function renderMeals() {
  const sub = S.ui.mealsSub;
  $('#view').innerHTML = `<h1 class="title">${ic('utensils')} الوجبات</h1>
  <div class="seg" role="group" aria-label="أقسام الوجبات">${[['today', 'اليوم'], ['planner', 'مخطط الوجبات'], ['recipes', 'الوصفات'], ['shop', 'المشتريات']].map(x => `<button data-a="msub" data-id="${x[0]}" aria-pressed="${sub === x[0]}">${x[1]}</button>`).join('')}</div>
  <div id="msub"></div>`;
  ({ today: mealsPlan, planner: mealsPlanner, recipes: mealsRecipes, shop: mealsShop })[sub]();
}
function mealCard(sl, k, d) {
  const o = sl.id === 'w' ? OPT[d.sel.w] : chosen(sl.id, k), eaten = !!d.eaten[sl.id], isSel = !!d.sel[sl.id]; if (!o) return '';
  return `<div class="card"><div class="row"><h3 class="sp" style="margin:0">${ic(sl.icon)} ${sl.name}</h3><span class="muted xs ltr">${sl.id === 'w' ? S.settings.times.workout : S.settings.times[sl.id]}</span></div>
      <div class="item ${eaten ? 'is-done' : ''}" style="margin-top:8px"><button class="cb" role="checkbox" aria-checked="${eaten}" aria-label="تناولت ${sl.name}" data-a="toggle" data-id="meal:${sl.id}">${ic('check')}</button>
      <button class="body" data-a="pick" data-id="${sl.id}"><b>${esc(o.name)}</b><span>${isSel ? 'اخترت' : 'مقترح'}: ${o.kcal} سعرة - ${o.p} جم بروتين</span></button><span class="muted">${ic('chevron')}</span></div>
      ${macroPills(o)}<div class="row" style="margin-top:4px">${tagBadges(o)}</div>
      <details class="dt" style="margin-top:6px"><summary>المكونات والطريقة</summary><div class="in"><p><b>المكونات:</b> ${esc(o.ing)}</p><p style="margin-top:6px"><b>الطريقة:</b> ${esc(o.how)}</p>
      ${o.orig ? `<div class="orig"><b>تعديل:</b> ${esc(o.reason)}<br><b>الأصل عند الكوتش:</b> ${esc(o.orig.ing)} (${o.orig.kcal} سعرة | ${o.orig.p} ب | ${o.orig.c} ك | ${o.orig.f} د)</div>` : ''}</div></details></div>`;
}
function mealsPlan() {
  const k = today(), d = dayOf(k), t = totals(k), st = S.settings, gapP = Math.max(0, st.protein - t.planP), gapK = Math.max(0, st.kcal - t.planK);
  const tops = (gapP > 8 || gapK > 150) ? topUp({ k: gapK, p: gapP }, QUICK.map(q => ({ n: q.n, k: q.k, p: q.p, c: q.c, f: q.f }))) : [];
  $('#msub').innerHTML = `
  <div class="totals" role="group" aria-label="مجموع اليوم"><div class="cols">
    ${[['سعرات', t.eatenK, st.kcal], ['بروتين', t.eatenP, st.protein], ['كارب', t.eatenC, st.carb], ['دهون', t.eatenF, st.fat]].map(x => `<div><div class="cap"><span>${x[0]}</span><bdi class="ltr">${x[1]}/${x[2]}</bdi></div>${bar(x[1], x[2])}</div>`).join('')}</div>
    <div class="xs muted" style="margin-top:6px">المخطط (لو أكلت كل المقترح): <bdi class="ltr">${t.planK}</bdi> سعرة | <bdi class="ltr">${t.planP}</bdi> بروتين | <bdi class="ltr">${t.planC}</bdi> كارب | <bdi class="ltr">${t.planF}</bdi> دهون</div>
    ${tops.length ? `<div class="note warn" style="margin:8px 0 0">لو التزمت بالمخطط ينقصك ${gapK > 0 ? '~' + gapK + ' سعرة ' : ''}${gapP > 0 ? 'و~' + gapP + ' جم بروتين' : ''}. جرّب إضافة: ${tops.map(x => esc(x.n) + ' (' + x.k + ' سعرة، ' + x.p + ' ب)').join(' أو ')}.</div>` : ''}</div>
  ${SLOTS.map(sl => mealCard(sl, k, d)).join('')}${d.sel.w ? mealCard({ id: 'w', name: 'سناك حول التمرين', icon: 'cup' }, k, d) : `<button class="btn" data-a="pickW" data-day="${k}" style="margin-bottom:10px">${ic('plus')} أضف سناك قبل/بعد التمرين</button>`}
  <div class="card"><h3>${ic('plus')} أكلت شيئاً آخر؟</h3>
    <div class="seg" style="flex-wrap:wrap">${QUICK.map((q, i) => `<button data-a="quick" data-id="${i}">${esc(q.n)} (${q.k})</button>`).join('')}</div>
    <details class="dt"><summary>من قاعدة الأطعمة أو إدخال يدوي</summary><div class="in">
    <div class="group-title">من قاعدة الأطعمة (القيم لكل 100 جم)</div>
    <form id="foodForm" class="fields" novalidate><label class="f">الصنف<select name="food">${FOODS.map((f, i) => `<option value="${i}">${esc(f.n)}</option>`).join('')}</select></label><label class="f">الوزن (جم)<input type="number" name="g" inputmode="decimal" min="1" max="2000" step="5" value="${FOODS[0].g}"></label><button class="btn pri" type="submit" style="align-self:end">إضافة</button></form>
    <div class="group-title">أو أدخل يدوياً</div>
    <form id="extraForm" class="fields" novalidate><label class="f">الاسم (اختياري)<input type="text" name="n" maxlength="60" autocomplete="off"></label><label class="f">سعرات<input type="number" name="k" inputmode="numeric" min="0" max="5000"></label><label class="f">بروتين (جم)<input type="number" name="p" inputmode="decimal" min="0" max="300" step="0.5"></label><label class="f">كارب (جم)<input type="number" name="c" inputmode="decimal" min="0" max="800" step="0.5"></label><label class="f">دهون (جم)<input type="number" name="f" inputmode="decimal" min="0" max="400" step="0.5"></label><button class="btn pri" type="submit" style="align-self:end">إضافة</button></form></div></details>
    ${d.extras.map(e => `<div class="item" style="margin-top:6px"><div class="body" style="cursor:default;padding-inline-start:10px"><b>${esc(e.n)}</b><span>${e.k} سعرة - ${e.p} بروتين - ${e.c || 0} كارب - ${e.f || 0} دهون</span></div><button class="btn sm ghost" data-a="delExtra" data-id="${e.id}" aria-label="حذف ${esc(e.n)}">${ic('trash')}</button></div>`).join('')}</div>
  <div class="card"><h3>${ic('drop')} الماء</h3><div class="row"><b><bdi class="ltr">${d.water}/${st.water}</bdi> مل</b><span class="sp"></span><button class="btn" data-a="water" data-n="250">${ic('plus')} 250</button></div>${bar(d.water, st.water)}</div>`;
}
function mealsRecipes() {
  const f = recipeFilter;
  const list = OPTIONS.filter(o => f === 'all' || (f === 'emergency' ? o.tag === 'emergency' : f === 'added' ? o.src !== 'coach' : f === 'coach' ? o.src === 'coach' : o.slot === f));
  $('#msub').innerHTML = `<div class="seg" role="group" aria-label="تصفية">${[['all', 'الكل'], ['coach', 'خطة الكوتش'], ['added', 'مُضاف'], ['b', 'فطار'], ['l', 'غداء'], ['d', 'عشاء'], ['s', 'سناك'], ['emergency', 'بدون طبخ']].map(x => `<button data-a="rfilter" data-id="${x[0]}" aria-pressed="${f === x[0]}">${x[1]}</button>`).join('')}</div>
  <p class="muted xs" style="margin-bottom:8px">${list.length} وصفة. الأرقام المُضافة محسوبة من الجرامات بسكربت، وأرقام الكوتش كما هي في الـ PDF.</p>
  ${list.map(o => `<details class="dt"><summary><span class="sp">${esc(o.name)}</span>${tagBadges(o)}<span class="badge warn">${o.kcal}</span></summary><div class="in">${macroPills(o)}
    <p style="margin-top:8px"><b>المكونات:</b> ${esc(o.ing)}</p><p style="margin-top:6px"><b>الطريقة:</b> ${esc(o.how)}</p>
    ${o.orig ? `<div class="orig"><b>معدّل:</b> ${esc(o.reason)}<br><b>الأصل:</b> ${esc(o.orig.ing)} (${o.orig.kcal} سعرة | ${o.orig.p} ب | ${o.orig.c} ك | ${o.orig.f} د)</div><div class="note bad" style="margin-top:8px">أكّد مع الكوتش أو الطبيب (فيتامين A).</div>` : ''}
    <button class="btn pri" style="margin-top:10px" data-a="choose" data-slot="${o.slot}" data-id="${o.id}" data-go="1">${ic('plus')} اجعلها وجبة ${SLOTS.find(s => s.id === o.slot).short} اليوم</button></div></details>`).join('')}`;
}
let recipeFilter = 'all';
function groceryPrice(g) { const p = S.grocery.prices[g.id]; return p === undefined ? g.price : p; }
function mealsShop() {
  const cats = [...new Set(GROCERIES.map(g => g.cat))];
  const tot = (pred) => GROCERIES.filter(pred).reduce((a, g) => a + num(groceryPrice(g)), 0);
  const bought = tot(g => S.grocery.checked[g.id]), planned = tot(g => !g.added), withAdded = tot(() => true);
  $('#msub').innerHTML = `<div class="grid2" style="margin-bottom:14px"><div class="card" style="margin:0"><div class="muted sm">التكلفة المخططة (قائمة الكوتش)</div><b style="font-size:1.5rem" id="gPlan">${planned} ج</b><div class="xs muted">إجمالي الـ PDF: ${PDF_GROCERY_TOTAL} ج</div></div>
    <div class="card" style="margin:0"><div class="muted sm">اشتريت حتى الآن</div><b style="font-size:1.5rem" id="gBought">${bought} ج</b><div class="xs muted">الإجمالي مع البنود المُضافة: <span id="gAll">${withAdded}</span> ج</div></div></div>
  <div class="note">الأسعار تقريبية من الـ PDF وتتغير. عدّل أي سعر ليصبح حسابك صحيحاً.</div>
  ${cats.map(c => `<div class="group-title">${esc(c)}</div>${GROCERIES.filter(g => g.cat === c).map(g => { const on = !!S.grocery.checked[g.id]; return `<div class="item ${on ? 'is-done' : ''}" data-g="${g.id}"><button class="cb" role="checkbox" aria-checked="${on}" aria-label="اشتريت ${esc(g.n)}" data-a="gToggle" data-id="${g.id}">${ic('check')}</button><div class="body" style="cursor:default"><b>${esc(g.n)}${g.added ? ' <span class="badge bad">مُضاف</span>' : ''}</b><span>${esc(g.q)}</span></div><input type="number" inputmode="numeric" min="0" style="width:84px" value="${groceryPrice(g)}" data-price="${g.id}" aria-label="سعر ${esc(g.n)}"></div>`; }).join('')}`).join('')}
  <div class="row" style="margin-top:10px"><button class="btn" data-a="gReset">${ic('undo')} صفّر علامات الشراء</button></div>`;
}
function updateGroceryTotals() {
  const tot = (pred) => GROCERIES.filter(pred).reduce((a, g) => a + num(groceryPrice(g)), 0);
  const a = $('#gPlan'), b = $('#gBought'), c = $('#gAll'); if (a) a.textContent = tot(g => !g.added) + ' ج'; if (b) b.textContent = tot(g => S.grocery.checked[g.id]) + ' ج'; if (c) c.textContent = tot(() => true);
}
