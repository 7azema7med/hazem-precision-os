/* =====================================================================
   MEAL PLANNER UI (1 / 2 / 3 / 7 days): choose or auto-fill, daily totals vs targets, shopping list, cook-once prep
   ===================================================================== */
const planDates = () => Array.from({ length: S.plan.n }, (_, i) => addDays(today(), i));
function planSel(k) { const d = dayOf(k), o = {}; for (const s of ['b', 'l', 's', 'd']) o[s] = chosen(s, k).id; if (d.sel.w && OPT[d.sel.w]) o.w = d.sel.w; return o; }
const targetsNow = () => ({ kcal: S.settings.kcal, protein: S.settings.protein, carb: S.settings.carb, fat: S.settings.fat });
function planTotals(sel, k) { const t = sumMac(Object.values(sel).map(id => OPT[id])); const ex = dayOf(k).extras; for (const x of ex) { t.k += x.k; t.p += x.p; t.c += (x.c || 0); t.f += (x.f || 0); } return t; }
let reachCache = null;
function reachability() {
  const T = targetsNow(), key = JSON.stringify([T, OPTIONS.length]);
  if (reachCache && reachCache.key === key) return reachCache.v;
  const mk = o => { const sel = bestDay(T, o); if (!sel) return null; const t = sumMac(PLAN_SLOTS.map(s => OPT[sel[s]])); return { k: Math.round(t.k), p: Math.round(t.p) }; };
  const v = { coach: mk({ allowAdded: false }), all: mk({}) }; reachCache = { key, v }; return v;
}
function mealsPlanner() {
  const dates = planDates(), T = targetsNow(), reach = reachability();
  const sels = Object.fromEntries(dates.map(k => [k, planSel(k)]));
  const shop = shoppingList(sels), prep = prepList(sels);
  $('#msub').innerHTML = `
  <div class="seg" role="group" aria-label="عدد الأيام">${[[1, 'اليوم'], [2, 'يومان'], [3, '3 أيام'], [7, 'الأسبوع']].map(x => `<button data-a="planN" data-id="${x[0]}" aria-pressed="${S.plan.n === x[0]}">${x[1]}</button>`).join('')}</div>
  <div class="row" style="margin-bottom:8px"><button class="btn pri sm" data-a="autoPlan" data-id="variety">${ic('plus')} اقترح خطة (تنوّع)</button><button class="btn sm" data-a="autoPlan" data-id="cook">${ic('plate')} اطبخ مرة واحدة</button></div>
  <p class="muted xs" style="margin-bottom:8px">الاقتراح لا يلمس الوجبات التي سجّلت أنك أكلتها، ولا يختار كبدة الفراخ، وأي وجبة "مرة أسبوعياً" تظهر مرة واحدة فقط.</p>
  ${dates.map(k => { const sel = sels[k], t = planTotals(sel, k), warns = dayStatus(t, T), gapK = Math.max(0, T.kcal - t.k), gapP = Math.max(0, T.protein - t.p);
    const tops = warns.length ? topUp({ k: gapK, p: gapP }, QUICK.map(q => ({ n: q.n, k: q.k, p: q.p, c: q.c, f: q.f }))) : [];
    return `<div class="card daycard ${warns.length ? 'low' : ''}"><div class="row"><h3 class="sp" style="margin:0">${fmtDate(k)}${k === today() ? ' (اليوم)' : ''}</h3>${warns.length ? '<span class="badge warn">يحتاج ضبط</span>' : '<span class="badge ok">قريب من الهدف</span>'}</div>
    <div class="mini"><div><b>${Math.round(t.k)}</b>سعرة / ${T.kcal}</div><div><b>${Math.round(t.p)}</b>بروتين / ${T.protein}</div><div><b>${Math.round(t.c)}</b>كارب / ${T.carb}</div><div><b>${Math.round(t.f)}</b>دهون / ${T.fat}</div></div>
    ${warns.map(w => `<div class="note warn" style="margin:4px 0">${esc(w.t)}</div>`).join('')}
    ${tops.length ? `<div class="row" style="margin:4px 0">${tops.map((x, i) => `<button class="btn sm" data-a="dayExtra" data-day="${k}" data-i="${i}" data-n="${esc(x.n)}" data-k="${x.k}" data-p="${x.p}" data-c="${x.c || 0}" data-f="${x.f || 0}">${ic('plus')} ${esc(x.n)}</button>`).join('')}</div>` : ''}
    ${[...PLAN_SLOTS, ...(sel.w ? ['w'] : [])].map(s => { const o = OPT[sel[s]], ate = !!dayOf(k).eaten[s]; return `<div class="mealrow"><div class="t"><b>${slotNameOf(s)}</b>${ate ? ' ✓' : ''}<small>${esc(o.name)} - ${o.kcal} سعرة، ${o.p} ب ${srcBadge(o) ? '· ' + (o.src === 'added' ? 'مُضاف' : 'وجبتي') : ''}</small></div><button class="btn sm" data-a="pick" data-id="${s}" data-day="${k}">بدّل</button></div>`; }).join('')}
    ${dayOf(k).extras.length ? `<div class="xs muted" style="margin-top:4px">+ ${dayOf(k).extras.length} إضافات مسجلة لهذا اليوم</div>` : ''}</div>`; }).join('')}
  <div class="card"><h3>${ic('target')} هل الخطة تقدر توصل للهدف؟</h3>
    <p class="sm">أقرب يوم ممكن من خيارات الكوتش وحدها: <b>${reach.coach ? reach.coach.k + ' سعرة / ' + reach.coach.p + ' جم بروتين' : '-'}</b>. مع البدائل المُضافة: <b>${reach.all ? reach.all.k + ' سعرة / ' + reach.all.p + ' جم بروتين' : '-'}</b> (الهدف ${T.kcal} / ${T.protein}).</p></div>
  <details class="dt" open><summary>${ic('cart')} قائمة المشتريات المجمّعة (${shop.items.length} صنف)</summary><div class="in">
    ${shop.items.length ? shopHTML(shop) : '<div class="empty">لا مكونات لعرضها.</div>'}
    ${shop.skipped.length ? `<p class="muted xs">وجبات بدون مكونات (لا تدخل القائمة): ${esc(shop.skipped.join('، '))}</p>` : ''}
    <p class="muted xs" style="margin-top:6px">الكميات للمواد النيئة أو كما تُشترى. ستُضاف بعض الأصناف (توابل، ليمون، ثوم) من عندك.</p></div></details>
  <details class="dt"><summary>${ic('plate')} تحضير مرة واحدة (Cook once)</summary><div class="in">${prepHTML(prep, dates)}</div></details>
  <div class="row" style="margin:8px 0"><button class="btn" data-a="copyPlan">${ic('download')} انسخ الخطة والقوائم كنص</button></div>
  <details class="dt"><summary>${ic('edit')} أضف وجباتي بنفسي</summary><div class="in">
    <form id="customForm" class="fields" novalidate><label class="f">اسم الوجبة<input type="text" name="n" maxlength="80" autocomplete="off"></label>
      <label class="f">الوقت<select name="slot">${SLOTS.map(s => `<option value="${s.id}">${s.name}</option>`).join('')}</select></label>
      <label class="f">سعرات<input type="number" name="k" inputmode="numeric" min="0" max="3000"></label><label class="f">بروتين (جم)<input type="number" name="p" inputmode="decimal" min="0" max="300"></label>
      <label class="f">كارب (جم)<input type="number" name="c" inputmode="decimal" min="0" max="500"></label><label class="f">دهون (جم)<input type="number" name="f" inputmode="decimal" min="0" max="300"></label>
      <label class="f" style="grid-column:1/-1">المكونات (اختياري)<input type="text" name="ing" maxlength="300"></label><button class="btn pri" type="submit">حفظ الوجبة</button></form>
    <div class="group-title">أو الصق عدة وجبات (سطر لكل وجبة: الاسم | سعرات | بروتين | كارب | دهون)</div>
    <form id="customBulk" novalidate><label class="f">الوقت للكل<select name="slot">${SLOTS.map(s => `<option value="${s.id}">${s.name}</option>`).join('')}</select></label>
      <textarea name="t" rows="4" aria-label="وجبات للصق" placeholder="أرز بالفراخ | 650 | 50 | 80 | 12"></textarea><button class="btn pri" type="submit" style="margin-top:8px">إضافة الوجبات</button></form>
    ${S.custom.length ? `<div class="group-title">وجباتي (${S.custom.length})</div>${S.custom.map(c => `<div class="item"><div class="body" style="cursor:default;padding-inline-start:10px"><b>${esc(c.name)}</b><span>${slotNameOf(c.slot)} - ${c.kcal} سعرة | ${c.p} ب | ${c.c} ك | ${c.f} د</span></div><button class="btn sm ghost" data-a="delCustom" data-id="${c.id}" aria-label="حذف ${esc(c.name)}">${ic('trash')}</button></div>`).join('')}` : ''}</div></details>`;
}
function shopHTML(shop) {
  const cats = [...new Set(shop.items.map(i => i.cat))];
  return cats.map(c => `<div class="group-title">${esc(c)}</div>${shop.items.filter(i => i.cat === c).map(i => `<div class="mealrow"><div class="t"><b>${esc(i.n)}</b><small>${esc(i.meals.slice(0, 3).join('، '))}${i.meals.length > 3 ? '...' : ''}</small></div><b><bdi class="ltr">${esc(i.qty)}</bdi></b></div>`).join('')}`).join('');
}
function prepHTML(prep, dates) {
  if (dates.length < 2) return '<div class="empty">اختر يومين أو أكثر لتظهر لك قائمة "اطبخ مرة واحدة".</div>';
  const cookTxt = prep.cook.map(c => `<div class="mealrow"><div class="t"><b>اطبخ ${esc(c.n)}: ${Math.round(c.total)} جم (نيء) مرة واحدة</b><small>${c.portions.length} حصص: ${c.portions.slice(0, 8).map(p => fmtDate(p.day).split(' ')[0] + ' ' + p.g + 'جم').join('، ')}</small></div></div>`).join('');
  const mealTxt = prep.meals.map(m => `<div class="mealrow"><div class="t"><b>${esc(m.name)} × ${m.days.length}</b><small>نفس الوجبة في ${m.days.length} أيام: اطبخها دفعة واحدة وقسّمها ${m.days.length} حصص</small></div></div>`).join('');
  return (mealTxt || cookTxt ? `${mealTxt ? '<div class="group-title">وجبات متكررة</div>' + mealTxt : ''}${cookTxt ? '<div class="group-title">أصناف تُطبخ دفعة واحدة</div>' + cookTxt : ''}` : '<div class="empty">لا يوجد تكرار بين الأيام. جرّب "اطبخ مرة واحدة" ليكرر الاقتراح نفس الوجبات.</div>')
    + '<div class="note warn" style="margin-top:8px">التخزين: الفراخ واللحم والأرز المطبوخ في الثلاجة لا يزيد عن 3 أيام. الأرز يُبرَّد بسرعة ويُسخَّن مرة واحدة. لأيام الأسبوع الأخيرة جمّد الحصص.</div>';
}
function planText() {
  const dates = planDates(), sels = Object.fromEntries(dates.map(k => [k, planSel(k)])), shop = shoppingList(sels), prep = prepList(sels);
  let s = 'خطة الوجبات - GYM OS\n';
  for (const k of dates) { const t = planTotals(sels[k], k); s += `\n${fmtDate(k)} (${Math.round(t.k)} سعرة، ${Math.round(t.p)} جم بروتين)\n`; for (const sl of Object.keys(sels[k])) s += `- ${slotNameOf(sl)}: ${OPT[sels[k][sl]].name}\n`; }
  s += '\nقائمة المشتريات:\n' + shop.items.map(i => `- ${i.n}: ${i.qty}`).join('\n');
  if (prep.cook.length) s += '\n\nاطبخ مرة واحدة:\n' + prep.cook.map(c => `- ${c.n}: ${Math.round(c.total)} جم (${c.portions.length} حصص)`).join('\n');
  return s;
}
async function copyText(txt) {
  try { await navigator.clipboard.writeText(txt); return true; } catch (e) {
    try { const ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok; } catch (e2) { return false; }
  }
}
function parseCustomLines(text, slot) {
  const out = [], bad = [];
  for (const line of String(text || '').split(/\r?\n/)) {
    const l = line.trim(); if (!l) continue;
    const p = l.split(/\s*[|\t]\s*|\s*[،,]\s*(?=\d)/).map(x => x.trim());
    const name = p[0], nums = p.slice(1, 5).map(x => parseFloat(String(x).replace(',', '.')));
    if (!name || nums.length < 2 || nums.some(n => !isFinite(n) || n < 0) || nums[0] > 3000) { bad.push(l); continue; }
    out.push({ id: 'C-' + uid(), slot, name: name.slice(0, 80), kcal: nums[0], p: nums[1] || 0, c: nums[2] || 0, f: nums[3] || 0, ing: '', how: '' });
  }
  return { out, bad };
}
function planActions(b) {
  const id = b.dataset.id;
  return {
    planN: () => { S.plan.n = +id; save(); render(); },
    autoPlan: () => {
      const dates = planDates(), res = autoPlan(dates, targetsNow(), id, { isTrain: k => isTrainDay(k) });
      let n = 0; for (const k of dates) { const d = D(k); for (const s of PLAN_SLOTS) if (!d.eaten[s] && res[k] && res[k][s]) { d.sel[s] = res[k][s]; n++; } }
      save(); render(); toast(n ? 'تم اقتراح الخطة. غيّر أي وجبة بضغطة "بدّل".' : 'لا يوجد ما يمكن تغييره (كل الوجبات مسجلة كمأكولة)');
    },
    dayExtra: () => { D(b.dataset.day).extras.push({ id: uid(), n: b.dataset.n.slice(0, 60), k: num(b.dataset.k), p: num(b.dataset.p), c: num(b.dataset.c), f: num(b.dataset.f) }); save(); render(); toast('تمت الإضافة'); },
    copyPlan: async () => { toast(await copyText(planText()) ? 'تم نسخ الخطة' : 'تعذّر النسخ'); },
    delCustom: () => { S.custom = registerCustom(S.custom.filter(c => c.id !== id)); for (const k in S.days) for (const s in S.days[k].sel) if (!OPT[S.days[k].sel[s]]) delete S.days[k].sel[s]; save(); render(); toast('تم حذف الوجبة'); },
    clearW: () => { const d = D(b.dataset.day); delete d.sel.w; delete d.eaten.w; closeSheet(); save(); render(); },
    pickW: () => mealSheet('w', b.dataset.day)
  };
}
function submitCustom(f) {
  const v = n => f.elements[n].value;
  if (f.id === 'customForm') {
    const name = v('n').trim(), k = num(v('k')); if (!name || k <= 0 || k > 3000) { toast('اكتب اسم الوجبة وسعراتها'); return; }
    S.custom = registerCustom(S.custom.concat([{ id: 'C-' + uid(), slot: v('slot'), name, kcal: k, p: num(v('p')), c: num(v('c')), f: num(v('f')), ing: v('ing'), how: '' }]));
    save(); render(); toast('تمت إضافة وجبتك. تجدها في "بدّل"');
  } else {
    const { out, bad } = parseCustomLines(v('t'), v('slot')); if (!out.length) { toast(bad.length ? 'لم أفهم الأسطر. الشكل: الاسم | سعرات | بروتين | كارب | دهون' : 'الصق وجبة واحدة على الأقل'); return; }
    S.custom = registerCustom(S.custom.concat(out)); save(); render(); toast(`تمت إضافة ${out.length} وجبة` + (bad.length ? ` وتخطيت ${bad.length} سطر غير مفهوم` : ''));
  }
}
