/* =====================================================================
   TRAINING CONTENT: clear cues (English + one line of Egyptian Arabic), target muscles, cardio plan, weekly volume.
   The exercise list/sets/reps/rest come from the coach's PDF (data.js). Anything added here is labelled "Added".
   ===================================================================== */
/* g = main muscle group (direct set), s = secondary groups (counted 0.5 per set, fractional method) */
const CUES = {
  A1: { mu: 'Quads, Glutes', ar: 'مقدمة الفخذ والمؤخرة', g: 'quads', s: ['glutes'], c: [['Feet shoulder-width, mid-platform', 'رجليك بعرض كتفك في نص المنصة'], ['Lower to about 90° knees, never lock out', 'نزّل لحد ما ركبتك تبقى حوالي 90 درجة وما تقفلهاش فوق']] },
  A2: { mu: 'Chest, Front delts, Triceps', ar: 'الصدر والكتف الأمامي والترايسبس', g: 'chest', s: ['triceps', 'delts'], c: [['Handles at mid-chest, shoulder blades back', 'المقابض في نص صدرك وكتفك لورا'], ['Press without shrugging', 'ادفع من غير ما ترفع كتفك لودنك']] },
  A3: { mu: 'Lats, Biceps', ar: 'الظهر العريض والباي', g: 'back', s: ['biceps'], c: [['Pull the bar to upper chest', 'اسحب البار لأعلى صدرك'], ['Lead with the elbows, don\'t swing', 'قود الحركة بكوعك وما تتمايلش بجسمك']] },
  A4: { mu: 'Shoulders, Triceps', ar: 'الكتف والترايسبس', g: 'delts', s: ['triceps'], c: [['Back flat on the pad', 'ضهرك ملزّق في المسند'], ['Press up, stop before locking elbows', 'ارفع لفوق وقف قبل ما تقفل كوعك']] },
  A5: { mu: 'Rear delts, Upper back', ar: 'الكتف الخلفي وأعلى الظهر', g: 'rear', s: [], c: [['Pull the rope to your forehead, hands apart', 'اسحب الحبل ناحية جبهتك وافتح إيدك'], ['Squeeze shoulder blades', 'اضغط لوحي كتفك ناحية بعض']] },
  A6: { mu: 'Abs', ar: 'البطن', g: 'abs', s: [], c: [['Curl the spine down, hips stay still', 'لفّ عمودك لقدّام وحوضك ثابت'], ['Breathe out at the bottom', 'طلّع نَفَسك وانت نازل']] },
  A7: { mu: 'Hamstrings, Glutes, Lower back', ar: 'الفخذ الخلفي والمؤخرة وأسفل الضهر', g: 'hams', s: ['glutes'], c: [['Hips back, back flat, soft knees', 'ادفع حوضك لورا وضهرك مفرود وركبتك مرنة'], ['Lower to mid-shin, stand up by squeezing glutes', 'نزّل الدمبل لنص الساق وقوم وانت بتعصر المؤخرة']] },
  B1: { mu: 'Hamstrings', ar: 'الفخذ الخلفي', g: 'hams', s: [], c: [['Hips pinned to the pad', 'حوضك ثابت على المسند'], ['Squeeze 1 second, lower slowly', 'اعصر ثانية وانزل ببطء']] },
  B2: { mu: 'Lats, Mid-back, Biceps', ar: 'الظهر ومنتصفه والباي', g: 'back', s: ['biceps', 'rear'], c: [['Chest tall, pull to belly', 'صدرك طالع واسحب ناحية بطنك'], ['Squeeze shoulder blades together', 'ضم لوحي كتفك']] },
  B3: { mu: 'Upper chest, Front delts, Triceps', ar: 'أعلى الصدر والكتف الأمامي', g: 'chest', s: ['triceps', 'delts'], c: [['Bench at about 30°', 'البنش مايل حوالي 30 درجة'], ['Lower with control to chest level', 'نزّل بتحكم لحد مستوى صدرك']] },
  B4: { mu: 'Side delts', ar: 'الكتف الجانبي', g: 'delts', s: [], c: [['Slight elbow bend, raise to shoulder height', 'كوعك مثني شوية وارفع لمستوى كتفك'], ['Light weight, no swinging', 'وزن خفيف ومن غير تأرجح']] },
  B5: { mu: 'Biceps', ar: 'الباي', g: 'biceps', s: [], c: [['Elbows pinned to your sides', 'كوعك ثابت جنب جسمك'], ['Lower slowly', 'انزل ببطء']] },
  B6: { mu: 'Triceps', ar: 'الترايسبس', g: 'triceps', s: [], c: [['Elbows fixed at your sides', 'كوعك ثابت جنبك'], ['Spread the rope at the bottom', 'افتح الحبل تحت وافرد دراعك']] },
  B7: { mu: 'Calves', ar: 'السمانة', g: 'calves', s: [], c: [['Full stretch at the bottom, 1 second', 'اتمدد لآخره تحت لمدة ثانية'], ['Rise to a full squeeze', 'اطلع لأعلى نقطة واعصر']] },
  C1: { mu: 'Quads', ar: 'مقدمة الفخذ', g: 'quads', s: [], c: [['Pause 1 second at the top', 'ثبّت ثانية فوق'], ['Lower slowly', 'انزل ببطء']] },
  C2: { mu: 'Chest', ar: 'الصدر', g: 'chest', s: [], c: [['Slight elbow bend, hug the machine', 'كوعك مثني شوية وكأنك بتحضن'], ['Squeeze in the middle', 'اعصر صدرك في النص']] },
  C3: { mu: 'Upper back, Lats', ar: 'أعلى الظهر والظهر العريض', g: 'back', s: ['biceps', 'rear'], c: [['Chest on the pad', 'صدرك على المسند'], ['Pull elbows back', 'اسحب كوعك لورا']] },
  C4: { mu: 'Calves', ar: 'السمانة', g: 'calves', s: [], c: [['Full stretch at the bottom, 1 second', 'اتمدد لآخره تحت لمدة ثانية'], ['Rise to a full squeeze', 'اطلع لأعلى نقطة واعصر']] },
  C5: { mu: 'Rear delts, Upper back', ar: 'الكتف الخلفي وأعلى الظهر', g: 'rear', s: [], c: [['Lead with elbows, arms wide', 'قود بكوعك وإيدك واسعة'], ['Don\'t shrug', 'ما تشدّش كتفك لفوق']] },
  C6: { mu: 'Core', ar: 'الجذع والبطن', g: 'abs', s: [], c: [['Ribs down, glutes tight', 'ضلوعك لتحت والمؤخرة مشدودة'], ['Breathe, don\'t hold your breath', 'اتنفس وما تحبسش نَفَسك']] },
  C7: { mu: 'Side delts', ar: 'الكتف الجانبي', g: 'delts', s: [], c: [['Slight elbow bend, raise to shoulder height', 'كوعك مثني شوية وارفع لمستوى كتفك'], ['Light weight, no swinging', 'وزن خفيف ومن غير تأرجح']] }
};
const GROUPS = { quads: 'مقدمة الفخذ', hams: 'الفخذ الخلفي', glutes: 'المؤخرة', chest: 'الصدر', back: 'الظهر', delts: 'الكتف (أمامي/جانبي)', rear: 'الكتف الخلفي', biceps: 'الباي', triceps: 'الترايسبس', calves: 'السمانة', abs: 'البطن' };
DAYS.C.ex.push({ id: 'C7', en: 'Dumbbell Lateral Raise', ar: 'كتف جانبي', sets: 3, lo: 12, hi: 15, rest: 60, alt: 'Cable Lateral Raise أو Lateral Raise Machine', tip: 'ارفع للجانب حتى مستوى الكتف بوزن خفيف متحكم به.', inc: 1, added: true,
  why: 'الكتف الجانبي يأخذ تمريناً مباشراً مرة واحدة فقط أسبوعياً (يوم B). المراجعة تفضّل تدريب كل عضلة مرتين أسبوعياً على الأقل، فأُضيفت 3 مجموعات خفيفة في يوم C (7 دقائق تقريباً).' });
(() => { const a = DAYS.A.ex, i = a.findIndex(x => x.id === 'A7'); if (i > 1) a.splice(1, 0, a.splice(i, 1)[0]); })(); // heavy lower-body hinge early, while fresh
for (const k of DAY_KEYS) for (const e of DAYS[k].ex) { const c = CUES[e.id]; e.mu = c.mu; e.muAr = c.ar; e.cues = c.c; e.grp = c.g; e.sec = c.s; e.q = e.en.replace(/ or | \/ /g, ' ').split(' أو ')[0] + ' form tutorial'; }
/* weekly hard sets per muscle: direct sets, plus fractional (0.5 per secondary set) */
function weeklySets(showAdded) {
  const r = {}; for (const g in GROUPS) r[g] = { d: 0, f: 0 };
  for (const k of DAY_KEYS) for (const e of DAYS[k].ex) { if (e.added && !showAdded) continue; r[e.grp].d += e.sets; r[e.grp].f += e.sets; for (const s of e.sec) r[s].f += e.sets * 0.5; }
  return r;
}
const CARDIO = {
  coach: ['مشي سريع 5 دقائق كتسخين قبل كل تمرين (PDF).', '15 دقيقة مشي سريع بميل خفيف بعد التمرين (PDF).'],
  added: [
    { id: 'z2', t: 'Zone 2 (مشي سريع أو دراجة)', mins: '30-40 دقيقة', rpe: 'RPE 3-4 من 10. اختبار الكلام: تقدر تقول جملة كاملة بسهولة.', freq: 'مرتين أسبوعياً', when: 'في أيام بدون أوزان: الأحد والخميس' },
    { id: 'hiit', t: 'Intervals قصيرة (اختياري)', mins: '15-20 دقيقة بالتسخين', rpe: 'دقيقة بجهد RPE 7-8 ثم دقيقتان سهلتان × 6 مرات.', freq: 'مرة واحدة أسبوعياً بحد أقصى', when: 'الثلاثاء (بعيد عن أيام الأرجل). ابدأ بـ 4 جولات.' },
    { id: 'steps', t: 'الخطوات اليومية', mins: '-', rpe: 'مشي عادي على مدار اليوم', freq: 'يومياً', when: '8,000 خطوة أو أكثر' }],
  rules: ['الأوزان أولاً ثم الكارديو لو في نفس اليوم (الكارديو الخفيف 10-15 دقيقة فقط بعد الأوزان).', 'فاصل 6 ساعات على الأقل بين تمرين الأرجل والـ Intervals لو أمكن.', 'لو عندك مشكلة قلب أو ضغط أو دوخة استشر الطبيب قبل الـ Intervals.', 'لو تعافيك سيئ (نوم قليل، شد عضلي مستمر): ألغِ الـ Intervals وأبقِ على Zone 2 والمشي.']
};
const DELOAD = { every: 'كل 6 أسابيع تقريباً، أو لو الأوزان وقفت جلستين ورا بعض مع نوم سيئ أو شد مستمر', how: 'أسبوع واحد: نفس التمارين، نص عدد المجموعات (مجموعتان بدل 3)، نفس الأوزان أو أخف بحوالي 10%، وكل مجموعة بعيدة عن الفشل 3-4 تكرارات.' };
