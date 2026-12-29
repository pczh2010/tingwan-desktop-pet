const { app, BrowserWindow, screen, ipcMain, dialog, Tray, Menu, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');

let win = null;          // 桌宠本体窗口
let panelWin = null;     // 面板子窗口（投喂/状态/人设/AI 设置，独立于桌宠窗口）
let tray = null;         // 通知区域（托盘）图标
let soundOn = true;      // 托盘菜单显示用（渲染层切换时同步）
const PET_SIZE = 300;    // 桌宠显示尺寸 px

// ===== GPU 合成开关（软件渲染下透明窗口移动会拖影，需要 in-process-gpu）=====
app.commandLine.appendSwitch('in-process-gpu');
app.commandLine.appendSwitch('no-sandbox');

// ===== 单实例：重复启动时把已有窗口前置并直接退出 =====
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (panelWin && panelWin.isVisible()) { panelWin.showInactive(); panelWin.focus(); }
    else if (win) { win.showInactive(); win.moveTop(); }
  });
}

// ===== 通知区域（托盘）图标：右键菜单可控制桌宠，关闭桌宠窗口不退出 =====
function createTray() {
  const iconPath = path.join(__dirname, 'tray_icon.png');
  const img = nativeImage.createFromPath(iconPath);
  tray = new Tray(img.isEmpty() ? path.join(__dirname, 'icon.png') : iconPath);
  tray.setToolTip('听晚桌宠');
  tray.on('click', () => { if (win) { win.showInactive(); win.moveTop(); } });
  rebuildTrayMenu();
}

function rebuildTrayMenu() {
  const menu = Menu.buildFromTemplate([
    { label: '🐾 显示桌宠', click: () => { if (win) { win.showInactive(); win.moveTop(); } } },
    { label: '📊 状态', click: () => openPanelTab('status') },
    { label: '🍚 投喂', click: () => openPanelTab('feed') },
    { label: '📖 人设', click: () => openPanelTab('persona') },
    { label: '⚙ AI 设置', click: () => openPanelTab('ai') },
    { type: 'separator' },
    { label: soundOn ? '🔊 声音：开' : '🔇 声音：关',
      click: () => { if (win) win.webContents.send('tray-toggle-sound'); } },
    { label: '😴 睡觉/叫醒', click: () => { if (win) win.webContents.send('tray-sleep-toggle'); } },
    { type: 'separator' },
    { label: '❌ 退出', click: () => { app.isQuitting = true; app.quit(); } },
  ]);
  tray.setContextMenu(menu);
}

// 打开面板并切到指定页签（托盘菜单用）
function openPanelTab(tab) {
  if (!panelWin) createPanelWindow();
  panelTab = tab;
  positionPanelNearPet();
  panelWin.showInactive();
  panelWin.focus();
  panelWin.webContents.send('panel-switch-tab', panelTab);
}

function createWindow() {
  const { workArea } = screen.getPrimaryDisplay();
  win = new BrowserWindow({
    title: '听晚桌宠',
    width: PET_SIZE + 40,
    height: PET_SIZE + 180,  // 底部 360px 是角色区，上部是气泡延伸区（透明+鼠标穿透）
    x: workArea.x + 100,
    // 窗口总高 PET_SIZE+180（底部 360 角色区 + 上部 120 气泡延伸区），
    // 让角色脚底落在工作区底边（任务栏上沿）：窗口底 = workArea 底 + 2
    y: workArea.y + workArea.height - (PET_SIZE + 180) + 2,
    transparent: true,
    frame: false,
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: false,
    focusable: true,          // 可聚焦（聊天输入需要键盘），但启动不抢焦点
    show: false,              // 先隐藏，ready-to-show 后无焦点显示（后台静默启动）
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  win.setAlwaysOnTop(true, 'screen-saver');
  win.loadFile('index.html');
  win.once('ready-to-show', () => {
    win.showInactive();   // 不抢焦点，不影响当前工作窗口
    win.moveTop();        // 仅保证桌宠置顶可见
  });
  // 桌宠本体窗口被关闭（Alt+F4 等）→ 最小化到托盘（真正退出走托盘菜单或右键菜单退出）
  win.on('close', (e) => {
    if (!app.isQuitting) { e.preventDefault(); win.hide(); }
  });
}

// ===== 面板子窗口：容纳投喂/状态/人设/AI 设置等大面板，不局限桌宠窗口尺寸 =====
const PANEL_W = 460, PANEL_H = 600;
function createPanelWindow() {
  panelWin = new BrowserWindow({
    title: '听晚面板',
    width: PANEL_W,
    height: PANEL_H,
    minWidth: 360,
    minHeight: 420,
    transparent: false,
    frame: false,
    resizable: true,
    alwaysOnTop: false,
    skipTaskbar: true,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: '#0d1220',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  panelWin.loadFile('panel.html');
  // 关闭面板窗口 = 隐藏（复用），真正退出走 window-all-closed 之外的生命周期
  panelWin.on('close', (e) => {
    if (!app.isQuitingPanel && !app.isQuitting) { e.preventDefault(); panelWin.hide(); }
  });
}

// 面板窗口定位：默认出现在桌宠旁边，不遮挡桌宠本体
function positionPanelNearPet() {
  if (!panelWin || !win) return;
  const [px, py] = win.getPosition();
  const [pw] = win.getSize();
  const { workArea } = screen.getPrimaryDisplay();
  const [panelW, panelH] = panelWin.getSize();   // 用实际尺寸（窗口可调大小），不再硬编码
  let x = px + pw + 12;                       // 先试桌宠右侧
  if (x + panelW > workArea.x + workArea.width) {
    x = px - panelW - 12;                     // 放不下换左侧
  }
  if (x < workArea.x) x = workArea.x + 8;     // 再兜底贴工作区左侧
  const y = Math.max(workArea.y + 8,
    Math.min(py - 120, workArea.y + workArea.height - panelH - 8));
  panelWin.setPosition(Math.round(x), Math.round(y));
}

ipcMain.on('pet-move', (_e, x, y) => {
  if (win) win.setPosition(Math.round(x), Math.round(y));
});

// 透明区域鼠标穿透（forward: 穿透时仍能收到 mousemove，供渲染层动态切换）
ipcMain.on('pet-ignore-mouse', (_e, ignore) => {
  if (win) win.setIgnoreMouseEvents(!!ignore, { forward: true });
});

ipcMain.handle('pet-get-screen', () => screen.getPrimaryDisplay().workArea);

ipcMain.handle('pet-get-pos', () => (win ? win.getPosition() : [0, 0]));

// ===== 面板窗口控制 =====
ipcMain.handle('panel-open', (_e, opts) => {
  if (!panelWin) createPanelWindow();
  if (opts && opts.tab) panelTab = opts.tab;
  if (opts && opts.size) panelWin.setContentSize(opts.size[0], opts.size[1]);
  positionPanelNearPet();
  panelWin.showInactive();
  panelWin.focus();
  panelWin.webContents.send('panel-switch-tab', panelTab);
  return panelTab;
});

ipcMain.on('panel-close', () => { if (panelWin) panelWin.hide(); });

ipcMain.handle('panel-is-open', () => !!(panelWin && panelWin.isVisible()));

ipcMain.on('panel-resize', (_e, w, h) => {
  if (!panelWin) return;
  panelWin.setContentSize(Math.round(w), Math.round(h));
  positionPanelNearPet();
});

ipcMain.on('panel-set-tab', (_e, tab) => { panelTab = tab; });

// 渲染层请求：光标是否在面板窗口范围内（用于穿透判定，防止光标在面板上时点击穿透）
ipcMain.handle('panel-bounds', () => {
  if (!panelWin || !panelWin.isVisible()) return null;
  const b = panelWin.getBounds();
  return { x: b.x, y: b.y, w: b.width, h: b.height };
});

// ===== 桌宠 ⇄ 面板 事件路由（同源 localStorage 共享数据，事件走主进程转发）=====
let panelTab = 'feed';       // 面板当前页签
ipcMain.on('pet-feed', (_e, i) => { if (win) win.webContents.send('pet-feed', i); });
ipcMain.on('pet-stats', (_e, s) => { if (panelWin) panelWin.webContents.send('pet-stats', s); });
ipcMain.on('pet-request-stats', () => { if (win) win.webContents.send('pet-request-stats'); });

// 右键菜单「退出」：整个应用退出
ipcMain.on('app-quit', () => { app.isQuitting = true; app.quit(); });

// 渲染层声音开关状态同步（托盘菜单刷新显示）
ipcMain.on('sound-state', (_e, on) => {
  soundOn = !!on;
  if (tray) rebuildTrayMenu();
});

// 托盘菜单动作 → 渲染层
ipcMain.on('tray-sound-state', (e) => { e.sender.send('tray-toggle-sound'); });

// ===== AI 请求走主进程（绕开渲染进程 CORS 限制）=====
// 配置完全由用户在设置面板填写，无任何默认值
const { net } = require('electron');
ipcMain.handle('ai-chat', async (_e, cfg) => {
  const { baseURL, apiKey, model, messages, timeoutMs = 30000 } = cfg;
  if (!baseURL || !apiKey || !model) {
    throw new Error('AI 未配置：请在设置中填写 API 地址、Key 和模型名');
  }
  const url = baseURL.replace(/\/+$/, '') + '/chat/completions';
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const resp = await net.fetch(url, {
      method: 'POST',
      signal: ctrl.signal,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ model, messages, temperature: 0.9, max_tokens: 200 }),
    });
    if (!resp.ok) {
      const t = await resp.text().catch(() => '');
      throw new Error(`API ${resp.status}: ${t.slice(0, 200)}`);
    }
    const data = await resp.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) throw new Error('API 返回为空');
    return content.trim();
  } finally {
    clearTimeout(timer);
  }
});

// ===== 人设导入：文件对话框，默认定位到统一素材目录 =====
// 把 JSON/MD/TXT 人设读成文本，JSON 自动拼成可读描述
ipcMain.handle('pet-import-persona', async () => {
  const r = await dialog.showOpenDialog(panelWin || win, {
    title: '导入人设（JSON / MD / TXT）',
    defaultPath: path.join(__dirname),   // 默认定位到应用目录（人设文件由用户自选）
    filters: [{ name: '人设文件', extensions: ['json', 'md', 'txt'] }],
    properties: ['openFile'],
  });
  if (r.canceled || !r.filePaths[0]) return null;
  const p = r.filePaths[0];
  let raw;
  try { raw = fs.readFileSync(p, 'utf8'); } catch (e) { throw new Error('读取失败: ' + e.message); }
  if (p.toLowerCase().endsWith('.json')) {
    try {
      const j = JSON.parse(raw);
      const parts = [];
      if (j.name) parts.push(`名字：${j.name}${j.name_en ? `（${j.name_en}）` : ''}${j.emoji || ''}`);
      if (j.identity) parts.push(`身份：${j.identity}`);
      if (j.relationship) parts.push(`关系：${j.relationship}`);
      if (j.personality?.length) parts.push(`性格：${j.personality.join('；')}`);
      if (j.voice) parts.push(`声音：${j.voice}`);
      if (j.likes?.length) parts.push(`喜好：${j.likes.join('、')}`);
      const a = j.appearance;
      if (a) {
        const adesc = [a.form, a.hair, a.eyes, a.face, a.ears, a.outfit, a.accessories?.join('、'), a.style].filter(Boolean).join('；');
        if (adesc) parts.push(`形象：${adesc}`);
      }
      if (j.actions?.length) parts.push(`动作：${j.actions.join('、')}`);
      return { text: parts.join('\n') || raw, file: path.basename(p) };
    } catch { return { text: raw, file: path.basename(p) }; }
  }
  return { text: raw, file: path.basename(p) };
});

app.whenReady().then(() => {
  createWindow();
  createPanelWindow();   // 预建面板窗口（隐藏），打开时秒开
  createTray();          // 通知区域图标
});

app.on('window-all-closed', () => {
  // 托盘常驻：只有真正退出（isQuitting）才结束进程
  if (app.isQuitting) app.quit();
});
app.on('before-quit', () => { app.isQuitting = true; });
