/* 听晚面板窗口逻辑：投喂/状态/人设填空/AI 设置 */
const A = 'file:///E:/MUSE%20AI%E6%A1%8C%E5%AE%A0%E6%96%87%E4%BB%B6/02-%E6%88%90%E5%93%81/%E6%A1%8C%E5%AE%A0%E5%BA%94%E7%94%A8/';
const FOOD_DIR = A + 'food/';

const FOODS = [
  { name: '牛油果', img: '01-牛油果-512.png', sat: 30, exp: 10 },
  { name: '草莓蛋糕', img: '02-草莓蛋糕-512.png', sat: 40, exp: 15 },
  { name: '奶茶', img: '03-奶茶-512.png', sat: 25, exp: 8 },
  { name: '小鱼干', img: '04-小鱼干-512.png', sat: 15, exp: 5 },
  { name: '饭团', img: '05-饭团-512.png', sat: 35, exp: 10 },
  { name: '拉面', img: '06-拉面-512.png', sat: 45, exp: 12 },
  { name: '冰淇淋', img: '07-冰淇淋-512.png', sat: 10, exp: 6 },
  { name: '苹果', img: '08-苹果-512.png', sat: 20, exp: 6 },
  { name: '曲奇', img: '09-曲奇-512.png', sat: 12, exp: 4 },
];

/* ===== 本地状态（与桌宠窗口共享 localStorage，同源）===== */
const AI_KEY = 'snowyowl_ai_cfg';
const PERSONA_KEY = 'snowyowl_persona';
const PERSONA_FIELDS_KEY = 'snowyowl_persona_fields_v2';

/* ===== 投喂页 ===== */
const fPage = document.getElementById('page-feed');
fPage.innerHTML = `<div class="secTitle">投喂 <small>点击食物，桌宠立刻开吃</small></div><div class="grid" id="foodGrid"></div><div class="hint" id="feedHint"></div>`;
const foodGrid = document.getElementById('foodGrid');
FOODS.forEach((f, i) => {
  const card = document.createElement('div');
  card.className = 'foodCard';
  card.innerHTML = `<img src="${FOOD_DIR + encodeURIComponent(f.img)}"><div class="fname">${f.name}</div><div class="finfo">饱食 <b>+${f.sat}</b> · 经验 <b>+${f.exp}</b></div>`;
  card.onclick = () => {
    window.petAPI.feedPet(i);
    const h = document.getElementById('feedHint');
    h.textContent = `已投喂「${f.name}」，听晚开始吃啦～`;
    h.style.color = 'var(--accent)';
  };
  foodGrid.appendChild(card);
});

/* ===== 状态页 ===== */
const sPage = document.getElementById('page-status');
sPage.innerHTML = `
  <div class="statHero">
    <div class="lvBadge"><span class="k">LV</span><span class="v" id="sLv">1</span></div>
    <div class="info"><div class="nm" id="sName">听晚</div><div class="tip" id="sTip">-</div></div>
  </div>
  <div class="card">
    <div class="meter">
      <div class="row"><span class="lb">饱食度</span><span class="vl" id="sSat">-</span></div>
      <div class="stbar"><i id="sBar"></i></div>
    </div>
    <div class="meter">
      <div class="row"><span class="lb">经验值</span><span class="vl" id="sExp">-</span></div>
      <div class="stbar"><i id="sXpBar" class="xp"></i></div>
    </div>
  </div>
  <div class="stnote">投喂和聊天都能涨经验；饱食度每分钟下降 1%，饿了记得投喂。5 分钟没互动她会自己睡觉。</div>`;
function renderStats(s) {
  if (!s) return;
  document.getElementById('sLv').textContent = s.level;
  document.getElementById('sSat').textContent = Math.round(s.satiety) + '%';
  const bar = document.getElementById('sBar');
  bar.style.width = Math.round(s.satiety) + '%';
  bar.classList.toggle('low', s.satiety < 30);
  document.getElementById('sExp').textContent = s.exp + ' / ' + s.expNeed;
  document.getElementById('sXpBar').style.width = Math.min(100, Math.round(s.exp / s.expNeed * 100)) + '%';
  const tip = document.getElementById('sTip');
  tip.textContent = s.satiety < 20 ? '咕咕……好饿，快投喂！' : s.satiety < 50 ? '有点饿了，来点吃的？' : '吃得好饱，精神满满！';
  tip.style.color = s.satiety < 20 ? 'var(--danger)' : s.satiety < 50 ? 'var(--warn)' : 'var(--ok)';
  // 名字来自人设填空（与桌宠共享 localStorage）
  try {
    const pf = JSON.parse(localStorage.getItem(PERSONA_FIELDS_KEY));
    if (pf && pf.name) document.getElementById('sName').textContent = pf.name.trim();
  } catch {}
}
window.petAPI.onStats(renderStats);
window.petAPI.requestStats();

/* ===== 人设页（填空格式）===== */
const P_FIELDS = [
  { k: 'name', label: '名字', ph: '如：听晚', span: '她的称呼' },
  { k: 'identity', label: '身份', ph: '如：住在你桌面的雪鸮娘', span: '她是什么' },
  { k: 'relationship', label: '与你的关系', ph: '如：主人与桌宠', span: '' },
  { k: 'personality', label: '性格', ph: '如：软萌、粘人、有点小骄傲，逗号分隔', span: '' },
  { k: 'voice', label: '说话风格', ph: '如：口语化、句子短、爱用语气词，偶尔喵一声', span: '' },
  { k: 'likes', label: '喜好', ph: '如：牛油果、奶茶、晒太阳，顿号分隔', span: '' },
  { k: 'appearance', label: '外形', ph: '如：白发猫耳雪鸮娘，金瞳，毛绒外套', span: '' },
  { k: 'actions', label: '常做动作', ph: '如：散步、探头偷看、盖被子睡觉，顿号分隔', span: '' },
  { k: 'extra', label: '自由补充', ph: '其他想让她知道的事，会原样写进人设', span: '可留空' },
];
const pPage = document.getElementById('page-persona');
pPage.innerHTML = `
  <div class="secTitle">人设 <small>填空生成，保存后立刻生效</small></div>
  <div class="hint">逐项填写即可；留空的项目不会写入。数据只存本机。</div>
  <div class="card" id="pFields"></div>
  <div class="btnRow">
    <button class="btn" id="pImport">导入文件</button>
    <button class="btn primary" id="pSave">保存</button>
    <button class="btn warn" id="pClear">清空</button>
  </div>
  <div class="msg" id="pMsg"></div>`;
const pWrap = document.getElementById('pFields');
P_FIELDS.forEach(f => {
  const row = document.createElement('div');
  row.className = 'prow';
  // 短字段用单行输入框，长字段（性格/风格/外形/动作/补充）用多行文本域
  const multi = ['personality', 'voice', 'appearance', 'actions', 'extra'].includes(f.k);
  row.innerHTML = `<label>${f.label}${f.span ? ` <span>（${f.span}）</span>` : ''}</label>
    <${multi ? 'textarea' : 'input'} data-k="${f.k}" placeholder="${f.ph}"></${multi ? 'textarea' : 'input'}>`;
  pWrap.appendChild(row);
});
const pInputs = {};
pWrap.querySelectorAll('textarea, input').forEach(t => { pInputs[t.dataset.k] = t; });
function loadPersonaFields() {
  let obj = null;
  try { obj = JSON.parse(localStorage.getItem(PERSONA_FIELDS_KEY)); } catch {}
  P_FIELDS.forEach(f => { pInputs[f.k].value = (obj && obj[f.k]) || ''; });
}
function composePersonaText(obj) {
  const labelMap = { name: '名字', identity: '身份', relationship: '关系', personality: '性格', voice: '说话风格', likes: '喜好', appearance: '形象', actions: '动作', extra: '补充' };
  return P_FIELDS.filter(f => (obj[f.k] || '').trim())
    .map(f => `${labelMap[f.k]}：${obj[f.k].trim()}`).join('\n');
}
const showPMsg = (t, color) => {
  const m = document.getElementById('pMsg');
  m.textContent = t; m.style.color = color || 'var(--ok)';
  clearTimeout(showPMsg._t);
  showPMsg._t = setTimeout(() => { m.textContent = ''; }, 4000);
};
loadPersonaFields();
document.getElementById('pSave').onclick = () => {
  const obj = {};
  P_FIELDS.forEach(f => { obj[f.k] = pInputs[f.k].value.trim(); });
  localStorage.setItem(PERSONA_FIELDS_KEY, JSON.stringify(obj));
  localStorage.setItem(PERSONA_KEY, composePersonaText(obj));
  showPMsg('已保存，听晚的聊天人设已更新 ✓');
  window.petAPI.requestStats();   // 刷新状态页名字显示
};
document.getElementById('pClear').onclick = () => {
  P_FIELDS.forEach(f => { pInputs[f.k].value = ''; });
  localStorage.removeItem(PERSONA_FIELDS_KEY);
  localStorage.removeItem(PERSONA_KEY);
  showPMsg('已清空人设。', 'var(--text-dim)');
  window.petAPI.requestStats();
};
document.getElementById('pImport').onclick = async (e) => {
  e.stopPropagation();
  try {
    const r = await window.petAPI.importPersona();
    if (r && r.text) {
      // 尝试按「标签：内容」回填填空
      const lines = r.text.split('\n');
      const labelMap = { '名字': 'name', '身份': 'identity', '关系': 'relationship', '性格': 'personality', '说话风格': 'voice', '喜好': 'likes', '形象': 'appearance', '动作': 'actions' };
      const back = {};
      lines.forEach(ln => {
        const m = ln.match(/^([^：:]{1,6})[：:]\s*(.+)$/);
        if (m && labelMap[m[1]]) back[labelMap[m[1]]] = m[2];
      });
      P_FIELDS.forEach(f => { if (back[f.k]) pInputs[f.k].value = back[f.k]; });
      if (!Object.keys(back).length) { pInputs.extra.value = r.text; }
      showPMsg(`已读入 ${r.file}，请核对后点保存`, 'var(--accent)');
    }
  } catch (err) { showPMsg('导入失败：' + err.message, 'var(--danger)'); }
};

/* ===== AI 设置页 ===== */
const aPage = document.getElementById('page-ai');
aPage.innerHTML = `
  <div class="secTitle" style="justify-content:space-between">AI 接入 <span class="aiStatus no" id="aStatus"><span class="dot"></span><span id="aStatusTxt">未配置</span></span></div>
  <div class="hint">OpenAI 兼容格式，填好后右键桌宠 → 💬 聊天 即可对话。无默认值，配置只存本机。</div>
  <div class="airow"><label>API 地址（baseURL）</label><input id="aURL" placeholder="https://api.example.com/v1" spellcheck="false"></div>
  <div class="airow"><label>API Key</label><input id="aKey" type="password" placeholder="sk-..." spellcheck="false"></div>
  <div class="airow"><label>模型名</label><input id="aModel" placeholder="如 gpt-4o-mini / deepseek-chat" spellcheck="false"></div>
  <div class="btnRow">
    <button class="btn primary" id="aSave">保存配置</button>
    <button class="btn warn" id="aClear">清除配置</button>
  </div>
  <div class="msg" id="aMsg"></div>
  <div class="snote">保存后即可右键桌宠 → 💬 聊天。配置只保存在本机浏览器存储，不上传。</div>`;
const aURL = document.getElementById('aURL'), aKey = document.getElementById('aKey'), aModel = document.getElementById('aModel');
function refreshAIStatus() {
  const ok = !!(aURL.value.trim() && aKey.value.trim() && aModel.value.trim());
  const el = document.getElementById('aStatus');
  el.classList.toggle('ok', ok); el.classList.toggle('no', !ok);
  document.getElementById('aStatusTxt').textContent = ok ? '已配置' : '未配置';
}
[aURL, aKey, aModel].forEach(i => i.addEventListener('input', refreshAIStatus));
(function loadAI() {
  try { const c = JSON.parse(localStorage.getItem(AI_KEY)) || {}; aURL.value = c.baseURL || ''; aKey.value = c.apiKey || ''; aModel.value = c.model || ''; } catch {}
  refreshAIStatus();
})();
document.getElementById('aSave').onclick = () => {
  const url = aURL.value.trim(), key = aKey.value.trim(), model = aModel.value.trim();
  if (!url || !key || !model) {
    document.getElementById('aMsg').textContent = '三项都要填才能用哦';
    document.getElementById('aMsg').style.color = 'var(--warn)';
    return;
  }
  if (!/^https?:\/\//i.test(url)) {
    document.getElementById('aMsg').textContent = 'API 地址需要以 http:// 或 https:// 开头';
    document.getElementById('aMsg').style.color = 'var(--warn)';
    return;
  }
  localStorage.setItem(AI_KEY, JSON.stringify({ baseURL: url, apiKey: key, model }));
  document.getElementById('aMsg').textContent = '已保存，可以去聊天啦 ✓';
  document.getElementById('aMsg').style.color = 'var(--ok)';
  refreshAIStatus();
  setTimeout(() => { document.getElementById('aMsg').textContent = ''; }, 3000);
};
document.getElementById('aClear').onclick = () => {
  localStorage.removeItem(AI_KEY);
  aURL.value = aKey.value = aModel.value = '';
  refreshAIStatus();
  document.getElementById('aMsg').textContent = '已清除 AI 配置。';
  document.getElementById('aMsg').style.color = 'var(--text-dim)';
  setTimeout(() => { document.getElementById('aMsg').textContent = ''; }, 3000);
};

/* ===== Tab 切换 ===== */
function switchTab(t) {
  document.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x.dataset.page === t));
  document.querySelectorAll('.page').forEach(x => x.classList.toggle('on', x.id === 'page-' + t));
  window.petAPI.setPanelTab(t);
}
document.querySelectorAll('.tab').forEach(t => { t.onclick = () => switchTab(t.dataset.page); });
window.petAPI.onSwitchTab((t) => switchTab(t));
document.getElementById('pbClose').onclick = () => window.petAPI.closePanel();
