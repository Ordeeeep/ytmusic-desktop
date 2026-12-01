import {
  app,
  BrowserWindow,
  ipcMain,
  Menu,
  nativeImage,
  session,
  shell,
  Tray,
  WebContentsView,
} from 'electron';
import * as path from 'path';
import { DiscordManager } from './discord';
import { SettingsManager } from './settings';
import { getThemeCss } from './themes';
import { AppSettings, MediaCommand, ThemeName, TrackInfo } from './types';

const TITLEBAR_HEIGHT = 38;
const YTMUSIC_URL = 'https://music.youtube.com';

const CHROME_UA = `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${process.versions.chrome} Safari/537.36`;

let mainWindow: BrowserWindow | null = null;
let titlebarView: WebContentsView | null = null;
let musicView: WebContentsView | null = null;
let miniPlayerWindow: BrowserWindow | null = null;
let settingsWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let isQuitting = false;

let settingsManager: SettingsManager;
const discordManager = new DiscordManager();
let currentTrack: TrackInfo | null = null;

function assetPath(filename: string): string {
  return path.join(__dirname, '..', 'assets', filename);
}

function rendererPath(filename: string): string {
  return path.join(__dirname, '..', 'renderer', filename);
}

function isAllowedAuthUrl(rawUrl: string): boolean {
  try {
    const u = new URL(rawUrl);
    return (
      u.hostname === 'accounts.google.com' ||
      u.hostname === 'accounts.youtube.com' ||
      u.hostname === 'myaccount.google.com' ||
      u.hostname.endsWith('.google.com')
    );
  } catch {
    return false;
  }
}

function updateLayout(): void {
  if (!mainWindow || !titlebarView || !musicView) return;
  const [width, height] = mainWindow.getContentSize();
  titlebarView.setBounds({ x: 0, y: 0, width, height: TITLEBAR_HEIGHT });
  musicView.setBounds({
    x: 0,
    y: TITLEBAR_HEIGHT,
    width,
    height: Math.max(0, height - TITLEBAR_HEIGHT),
  });
}

function applyThemeToMusicView(theme: ThemeName): void {
  if (!musicView) return;
  musicView.webContents.send('music:apply-theme', getThemeCss(theme));
}

function broadcastTrack(track: TrackInfo): void {
  currentTrack = track;
  titlebarView?.webContents.send('track:updated', track);
  miniPlayerWindow?.webContents.send('track:updated', track);
  updateThumbarButtons(track.isPlaying);
  updateTrayMenu();
  discordManager.updateActivity(track);
}

function broadcastSettings(settings: AppSettings): void {
  titlebarView?.webContents.send('settings:updated', settings);
  miniPlayerWindow?.webContents.send('settings:updated', settings);
  settingsWindow?.webContents.send('settings:updated', settings);
}

function sendMediaCommand(cmd: MediaCommand): void {
  musicView?.webContents.send('music:command', cmd);
}

function updateThumbarButtons(isPlaying: boolean): void {
  if (!mainWindow || process.platform !== 'win32') return;
  try {
    mainWindow.setThumbarButtons([
      {
        tooltip: 'Anterior',
        icon: nativeImage.createFromPath(assetPath('prev.png')),
        click: () => sendMediaCommand({ type: 'previous' }),
      },
      {
        tooltip: isPlaying ? 'Pausar' : 'Reproduzir',
        icon: nativeImage.createFromPath(assetPath(isPlaying ? 'pause.png' : 'play.png')),
        click: () => sendMediaCommand({ type: 'play-pause' }),
      },
      {
        tooltip: 'Próxima',
        icon: nativeImage.createFromPath(assetPath('next.png')),
        click: () => sendMediaCommand({ type: 'next' }),
      },
    ]);
  } catch {
    // Ignore if window is not ready
  }
}

function showMainWindow(): void {
  if (!mainWindow) return;
  if (!mainWindow.isVisible()) mainWindow.show();
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.focus();
}

function updateTrayMenu(): void {
  if (!tray) return;
  const isPlaying = currentTrack?.isPlaying ?? false;
  const trackLabel = currentTrack?.title
    ? `${currentTrack.title}${currentTrack.artist ? ' — ' + currentTrack.artist : ''}`
    : 'YouTube Music Desktop';

  const contextMenu = Menu.buildFromTemplate([
    { label: trackLabel.slice(0, 60), enabled: false },
    { type: 'separator' },
    {
      label: isPlaying ? 'Pausar' : 'Reproduzir',
      click: () => sendMediaCommand({ type: 'play-pause' }),
    },
    {
      label: 'Próxima música',
      click: () => sendMediaCommand({ type: 'next' }),
    },
    {
      label: 'Música anterior',
      click: () => sendMediaCommand({ type: 'previous' }),
    },
    { type: 'separator' },
    {
      label: 'Abrir Mini-Player',
      click: () => openMiniPlayer(),
    },
    {
      label: mainWindow?.isVisible() ? 'Ocultar janela' : 'Mostrar janela',
      click: () => {
        if (!mainWindow) return;
        if (mainWindow.isVisible()) mainWindow.hide();
        else showMainWindow();
      },
    },
    {
      label: 'Configurações',
      click: () => openSettingsWindow(),
    },
    { type: 'separator' },
    {
      label: 'Sair',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);

  tray.setToolTip(trackLabel);
  tray.setContextMenu(contextMenu);
}

function createTray(): void {
  const icon = nativeImage.createFromPath(assetPath('tray-icon.png'));
  tray = new Tray(icon);
  tray.on('click', () => {
    if (!mainWindow) return;
    if (mainWindow.isVisible() && !mainWindow.isMinimized()) {
      mainWindow.hide();
    } else {
      showMainWindow();
    }
    updateTrayMenu();
  });
  updateTrayMenu();
}

function createMainWindow(): void {
  const settings = settingsManager.getAll();
  const bounds = settings.windowBounds;

  mainWindow = new BrowserWindow({
    width: bounds.width,
    height: bounds.height,
    x: bounds.x,
    y: bounds.y,
    minWidth: 820,
    minHeight: 560,
    frame: false,
    show: !settings.startMinimized,
    backgroundColor: '#0b0b0b',
    icon: assetPath('icon.png'),
    title: 'YouTube Music Desktop',
  });

  if (bounds.isMaximized) {
    mainWindow.maximize();
  }

  titlebarView = new WebContentsView({
    webPreferences: {
      preload: path.join(__dirname, 'preload-ui.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  musicView = new WebContentsView({
    webPreferences: {
      preload: path.join(__dirname, 'preload-music.js'),
      contextIsolation: true,
      nodeIntegration: false,
      partition: 'persist:ytmusic',
    },
  });

  mainWindow.contentView.addChildView(titlebarView);
  mainWindow.contentView.addChildView(musicView);
  updateLayout();

  titlebarView.webContents.loadFile(rendererPath('titlebar.html'));

  musicView.webContents.setUserAgent(CHROME_UA);
  musicView.webContents.loadURL(YTMUSIC_URL, { userAgent: CHROME_UA });

  musicView.webContents.on('did-create-window', (popupWin) => {
    popupWin.webContents.setUserAgent(CHROME_UA);
  });

  musicView.webContents.setWindowOpenHandler(({ url }) => {
    if (isAllowedAuthUrl(url)) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 520,
          height: 680,
          autoHideMenuBar: true,
          webPreferences: {
            partition: 'persist:ytmusic',
          },
        },
      };
    }
    shell.openExternal(url);
    return { action: 'deny' };
  });

  musicView.webContents.on('did-finish-load', () => {
    applyThemeToMusicView(settingsManager.getAll().theme);
  });

  const saveBounds = () => {
    if (!mainWindow) return;
    const isMaximized = mainWindow.isMaximized();
    const current = mainWindow.getNormalBounds();
    settingsManager.update({
      windowBounds: {
        x: current.x,
        y: current.y,
        width: current.width,
        height: current.height,
        isMaximized,
      },
    });
  };

  mainWindow.on('resize', () => {
    updateLayout();
    saveBounds();
  });
  mainWindow.on('move', saveBounds);

  mainWindow.on('maximize', () => {
    updateLayout();
    titlebarView?.webContents.send('win:state', { isMaximized: true });
    saveBounds();
  });

  mainWindow.on('unmaximize', () => {
    updateLayout();
    titlebarView?.webContents.send('win:state', { isMaximized: false });
    saveBounds();
  });

  mainWindow.on('close', (event) => {
    if (!isQuitting && settingsManager.getAll().minimizeToTray) {
      event.preventDefault();
      mainWindow?.hide();
      updateTrayMenu();
      return;
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
    titlebarView = null;
    musicView = null;
  });

  mainWindow.once('ready-to-show', () => {
    updateThumbarButtons(false);
  });
}

function openMiniPlayer(): void {
  if (miniPlayerWindow) {
    miniPlayerWindow.focus();
    return;
  }

  const settings = settingsManager.getAll();
  const bounds = settings.miniPlayerBounds;

  miniPlayerWindow = new BrowserWindow({
    width: bounds.width,
    height: bounds.height,
    x: bounds.x,
    y: bounds.y,
    minWidth: 300,
    minHeight: 132,
    maxWidth: 520,
    maxHeight: 240,
    frame: false,
    resizable: true,
    alwaysOnTop: settings.alwaysOnTopMini,
    skipTaskbar: false,
    backgroundColor: '#121212',
    icon: assetPath('icon.png'),
    title: 'Mini-Player — YouTube Music',
    webPreferences: {
      preload: path.join(__dirname, 'preload-ui.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  miniPlayerWindow.loadFile(rendererPath('mini-player.html'));

  const saveMiniBounds = () => {
    if (!miniPlayerWindow) return;
    const b = miniPlayerWindow.getBounds();
    settingsManager.update({
      miniPlayerBounds: { x: b.x, y: b.y, width: b.width, height: b.height },
    });
  };

  miniPlayerWindow.on('move', saveMiniBounds);
  miniPlayerWindow.on('resize', saveMiniBounds);
  miniPlayerWindow.on('closed', () => {
    miniPlayerWindow = null;
  });
}

function openSettingsWindow(): void {
  if (settingsWindow) {
    settingsWindow.focus();
    return;
  }

  settingsWindow = new BrowserWindow({
    width: 480,
    height: 540,
    resizable: false,
    frame: false,
    parent: mainWindow ?? undefined,
    modal: false,
    backgroundColor: '#141414',
    icon: assetPath('icon.png'),
    title: 'Configurações — YouTube Music Desktop',
    webPreferences: {
      preload: path.join(__dirname, 'preload-ui.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  settingsWindow.loadFile(rendererPath('settings.html'));
  settingsWindow.on('closed', () => {
    settingsWindow = null;
  });
}

function registerIpc(): void {
  ipcMain.on('win:minimize', () => mainWindow?.minimize());
  ipcMain.on('win:maximize-toggle', () => {
    if (!mainWindow) return;
    if (mainWindow.isMaximized()) mainWindow.unmaximize();
    else mainWindow.maximize();
  });
  ipcMain.on('win:close', () => mainWindow?.close());

  ipcMain.on('mini:open', () => openMiniPlayer());
  ipcMain.on('mini:close', () => miniPlayerWindow?.close());
  ipcMain.on('mini:restore-main', () => {
    showMainWindow();
    miniPlayerWindow?.close();
  });

  ipcMain.on('settings:open', () => openSettingsWindow());
  ipcMain.on('settings:close', () => settingsWindow?.close());

  ipcMain.on('media:command', (_event, cmd: MediaCommand) => {
    sendMediaCommand(cmd);
  });

  ipcMain.on('music:ready', () => {
    applyThemeToMusicView(settingsManager.getAll().theme);
  });

  ipcMain.on('music:track-update', (_event, track: TrackInfo) => {
    broadcastTrack(track);
  });

  ipcMain.handle('track:get', () => currentTrack);
  ipcMain.handle('settings:get', () => settingsManager.getAll());

  ipcMain.handle('settings:update', (_event, partial: Partial<AppSettings>) => {
    const updated = settingsManager.update(partial);
    applyThemeToMusicView(updated.theme);
    discordManager.configure(updated.discordRpcEnabled, updated.discordClientId);
    if (miniPlayerWindow) {
      miniPlayerWindow.setAlwaysOnTop(updated.alwaysOnTopMini);
    }
    broadcastSettings(updated);
    return updated;
  });

  ipcMain.on('theme:set', (_event, theme: ThemeName) => {
    const updated = settingsManager.update({ theme });
    applyThemeToMusicView(theme);
    broadcastSettings(updated);
  });
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.commandLine.appendSwitch('disable-features', 'UserAgentClientHint');

  app.on('second-instance', () => {
    showMainWindow();
  });

  app.whenReady().then(() => {
    if (process.platform === 'win32') {
      app.setAppUserModelId('com.ytmusic.desktop');
    }
    app.userAgentFallback = CHROME_UA;
    session.fromPartition('persist:ytmusic').setUserAgent(CHROME_UA);

    settingsManager = new SettingsManager();
    const initialSettings = settingsManager.getAll();
    discordManager.configure(
      initialSettings.discordRpcEnabled,
      initialSettings.discordClientId,
    );

    registerIpc();
    createMainWindow();
    createTray();
  });

  app.on('before-quit', () => {
    isQuitting = true;
    discordManager.disconnect();
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin' && isQuitting) {
      app.quit();
    }
  });
}
