import { contextBridge, ipcRenderer } from 'electron';
import { AppSettings, MediaCommand, ThemeName, TrackInfo } from './types';

contextBridge.exposeInMainWorld('ytmDesktop', {
  // Window controls
  minimize: () => ipcRenderer.send('win:minimize'),
  maximizeToggle: () => ipcRenderer.send('win:maximize-toggle'),
  close: () => ipcRenderer.send('win:close'),
  openMiniPlayer: () => ipcRenderer.send('mini:open'),
  closeMiniPlayer: () => ipcRenderer.send('mini:close'),
  restoreFromMiniPlayer: () => ipcRenderer.send('mini:restore-main'),
  openSettings: () => ipcRenderer.send('settings:open'),
  closeSettings: () => ipcRenderer.send('settings:close'),

  // Media controls
  sendMediaCommand: (cmd: MediaCommand) => ipcRenderer.send('media:command', cmd),

  // Settings & themes
  getSettings: (): Promise<AppSettings> => ipcRenderer.invoke('settings:get'),
  updateSettings: (partial: Partial<AppSettings>): Promise<AppSettings> =>
    ipcRenderer.invoke('settings:update', partial),
  setTheme: (theme: ThemeName) => ipcRenderer.send('theme:set', theme),
  getCurrentTrack: (): Promise<TrackInfo | null> => ipcRenderer.invoke('track:get'),

  // Listeners
  onTrackUpdate: (cb: (track: TrackInfo) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, track: TrackInfo) => cb(track);
    ipcRenderer.on('track:updated', listener);
    return () => ipcRenderer.removeListener('track:updated', listener);
  },
  onSettingsUpdated: (cb: (settings: AppSettings) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, settings: AppSettings) => cb(settings);
    ipcRenderer.on('settings:updated', listener);
    return () => ipcRenderer.removeListener('settings:updated', listener);
  },
  onWindowState: (cb: (state: { isMaximized: boolean }) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, state: { isMaximized: boolean }) => cb(state);
    ipcRenderer.on('win:state', listener);
    return () => ipcRenderer.removeListener('win:state', listener);
  },
});
