// Concatenates src/ parts into one static index.html (dev-time only; the output has no runtime dependencies).
const fs = require('fs'), path = require('path');
const r = f => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const js = ['data.js', 'meals.js', 'app1.js', 'train.js', 'plan.js', 'synccore.js', 'app2.js', 'planner.js', 'sync.js', 'app3.js'].map(r).join('\n');
if (/<\/script/i.test(js)) throw new Error('script terminator inside JS');
const out = r('template.html').replace('/*CSS*/', () => r('style.css')).replace('/*JS*/', () => js);
fs.writeFileSync(path.join(__dirname, '..', 'index.html'), out);
console.log('index.html', out.length, 'bytes');
