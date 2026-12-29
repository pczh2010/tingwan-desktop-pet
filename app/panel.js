/* 听晚面板窗口逻辑：投喂/状态/人设填空/AI 设置 */
const A = '';          // 相对 panel.html（打包后与 food/ 同目录）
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
fPage.innerHTML = `<h3>投喂 <small>点击食物，桌宠立刻开吃</small></h3><div class="grid" id="foodGrid"></div><div class="hint" id="feedHint"></div>`;
const foodGrid = document.getElementById('foodGrid');
FOODS.forEach((f, i) => {
  const card = document.createElement('div');
  card.className = 'foodCard';
  card.innerHTML = `<img src="${FOOD_DIR + encodeURIComponent(f.img)}"><div class="fname">${f.name}</div><div class="finfo">饱食+${f.sat} 经验+${f.exp}</div>`;
  card.onclick = () => {
    window.petAPI.feedPet(i);
    document.getElementById('feedHint').textContent = `已投喂「${f.name}」，听晚开始吃啦～`;
  };
  foodGrid.appendChild(card);
});

/* ===== 状态页 ===== */
const sPage = document.getElementById('page-status');
sPage.innerHTML = `
  <h3>当前状态</h3>
  <div class="strow"><span>等级</span><b id="sLv">-</b></div>
  <div class="strow"><span>饱食度</span><b id="sSat">-</b></div>
  <div class="stbar"><i id="sBar" style="width:0%"></i></div>
  <div class="strow"><span>经验</span><b id="sExp">-</b></div>
  <div class="stbar"><i id="sXpBar" style="width:0%"></i></div>
  <div class="strow"><span>提示</span><b id="sTip">-</b></div>
  <div class="stnote">投喂和聊天都能涨经验；饱食度每分钟下降 1%，饿了记得投喂。5 分钟没互动她会自己睡觉。</div>`;
function renderStats(s) {
  if (!s) return;
  document.getElementById('sLv').textContent = 'Lv.' + s.level;
  document.getElementById('sSat').textContent = s.satiety + '%';
  document.getElementById('sBar').style.width = Math.round(s.satiety) + '%';
  document.getElementById('sExp').textContent = s.exp + ' / ' + s.expNeed;
  document.getElementById('sXpBar').style.width = Math.min(100, Math.round(s.exp / s.expNeed * 100)) + '%';
  document.getElementById('sTip').textContent = s.satiety < 20 ? '咕咕……好饿，快投喂！' : s.satiety < 50 ? '有点饿了，来点吃的？' : '吃得好饱，精神满满！';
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
  <h3>人设 <small>填空生成，保存后立刻生效</small></h3>
  <div class="hint">逐项填写即可；留空的项目不会写入。数据只存本机。</div>
  <div id="pFields"></div>
  <div class="btnRow">
    <button class="btn" id="pImport">导入人设文件</button>
    <button class="btn" id="pSave">保存</button>
    <button class="btn warn" id="pClear">清空</button>
  </div>
  <div class="hint" id="pMsg"></div>`;
const pWrap = document.getElementById('pFields');
P_FIELDS.forEach(f => {
  const row = document.createElement('div');
  row.className = 'prow';
  row.innerHTML = `<label>${f.label}${f.span ? ` <span>（${f.span}）</span>` : ''}</label>
    <textarea data-k="${f.k}" placeholder="${f.ph}"></textarea>`;
  pWrap.appendChild(row);
});
const pInputs = {};
pWrap.querySelectorAll('textarea').forEach(t => { pInputs[t.dataset.k] = t; });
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
loadPersonaFields();
document.getElementById('pSave').onclick = () => {
  const obj = {};
  P_FIELDS.forEach(f => { obj[f.k] = pInputs[f.k].value.trim(); });
  localStorage.setItem(PERSONA_FIELDS_KEY, JSON.stringify(obj));
  localStorage.setItem(PERSONA_KEY, composePersonaText(obj));
  document.getElementById('pMsg').textContent = '已保存，听晚的聊天人设已更新 ✓';
  setTimeout(() => { document.getElementById('pMsg').textContent = ''; }, 4000);
};
document.getElementById('pClear').onclick = () => {
  P_FIELDS.forEach(f => { pInputs[f.k].value = ''; });
  localStorage.removeItem(PERSONA_FIELDS_KEY);
  localStorage.removeItem(PERSONA_KEY);
  document.getElementById('pMsg').textContent = '已清空人设。';
  setTimeout(() => { document.getElementById('pMsg').textContent = ''; }, 4000);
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
      document.getElementById('pMsg').textContent = `已读入 ${r.file}，请核对后点保存`;
    }
  } catch (err) { document.getElementById('pMsg').textContent = '导入失败：' + err.message; }
};

/* ===== AI 设置页 ===== */
const aPage = document.getElementById('page-ai');
aPage.innerHTML = `
  <h3>AI 接入 <small>OpenAI 兼容格式，无默认值</small></h3>
  <div class="airow"><label>API 地址（baseURL）</label><input id="aURL" placeholder="如 https://api.openai.com/v1"></div>
  <div class="airow"><label>API Key</label><input id="aKey" type="password" placeholder="sk-...（仅存本机）"></div>
  <div class="airow"><label>模型名</label><input id="aModel" placeholder="如 gpt-4o-mini"></div>
  <div class="btnRow">
    <button class="btn" id="aSave">保存</button>
    <button class="btn warn" id="aClear">清除配置</button>
  </div>
  <div class="snote">保存后即可右键桌宠 → 💬 聊天。配置只保存在本机浏览器存储，不上传。</div>
  <div class="hint" id="aMsg"></div>`;
const aURL = document.getElementById('aURL'), aKey = document.getElementById('aKey'), aModel = document.getElementById('aModel');
(function loadAI() {
  try { const c = JSON.parse(localStorage.getItem(AI_KEY)) || {}; aURL.value = c.baseURL || ''; aKey.value = c.apiKey || ''; aModel.value = c.model || ''; } catch {}
})();
document.getElementById('aSave').onclick = () => {
  localStorage.setItem(AI_KEY, JSON.stringify({ baseURL: aURL.value.trim(), apiKey: aKey.value.trim(), model: aModel.value.trim() }));
  document.getElementById('aMsg').textContent = '已保存 ✓';
  setTimeout(() => { document.getElementById('aMsg').textContent = ''; }, 3000);
};
document.getElementById('aClear').onclick = () => {
  localStorage.removeItem(AI_KEY);
  aURL.value = aKey.value = aModel.value = '';
  document.getElementById('aMsg').textContent = '已清除 AI 配置。';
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
