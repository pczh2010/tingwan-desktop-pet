const { contextBridge, ipcRenderer } = require('electron');

// ===== 桌宠窗口专用 API =====
contextBridge.exposeInMainWorld('petAPI', {
  move: (x, y) => ipcRenderer.send('pet-move', x, y),
  setIgnoreMouse: (ignore) => ipcRenderer.send('pet-ignore-mouse', ignore),
  getScreen: () => ipcRenderer.invoke('pet-get-screen'),
  getPos: () => ipcRenderer.invoke('pet-get-pos'),
  // 面板窗口：打开(可带页签)/关闭/查询是否打开/查询屏幕范围
  openPanel: (opts) => ipcRenderer.invoke('panel-open', opts),
  closePanel: () => ipcRenderer.send('panel-close'),
  isPanelOpen: () => ipcRenderer.invoke('panel-is-open'),
  panelBounds: () => ipcRenderer.invoke('panel-bounds'),
  setPanelTab: (tab) => ipcRenderer.send('panel-set-tab', tab),
  // 面板 → 桌宠：投喂
  feedPet: (idx) => ipcRenderer.send('pet-feed', idx),
  // 退出整个应用
  quitApp: () => ipcRenderer.send('app-quit'),
  // 声音开关状态同步到主进程（刷新托盘菜单文案）
  syncSound: (on) => ipcRenderer.send('sound-state', on),
  // 托盘菜单 → 渲染层：声音开关、睡觉/叫醒
  onTrayToggleSound: (cb) => ipcRenderer.on('tray-toggle-sound', () => cb()),
  onTraySleepToggle: (cb) => ipcRenderer.on('tray-sleep-toggle', () => cb()),
  // 桌宠 → 面板：状态推送
  sendStats: (s) => ipcRenderer.send('pet-stats', s),
  onRequestStats: (cb) => ipcRenderer.on('pet-request-stats', () => cb()),
  // 面板接收：页签切换、投喂
  onSwitchTab: (cb) => ipcRenderer.on('panel-switch-tab', (_e, t) => cb(t)),
  onFeed: (cb) => ipcRenderer.on('pet-feed', (_e, i) => cb(i)),
  onStats: (cb) => ipcRenderer.on('pet-stats', (_e, s) => cb(s)),
  requestStats: () => ipcRenderer.send('pet-request-stats'),
  // AI：配置由用户自填，无默认
  aiChat: (cfg) => ipcRenderer.invoke('ai-chat', cfg),
  // 人设导入：弹文件对话框读取
  importPersona: () => ipcRenderer.invoke('pet-import-persona'),
});
