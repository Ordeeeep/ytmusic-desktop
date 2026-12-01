import { app } from 'electron';
import * as fs from 'fs';
import * as path from 'path';
import { AppSettings } from './types';

const DEFAULT_SETTINGS: AppSettings = {
  minimizeToTray: true,
  startMinimized: false,
  theme: 'spotify-dark',
  discordRpcEnabled: false,
  discordClientId: '',
  alwaysOnTopMini: true,
  windowBounds: {
    width: 1280,
    height: 820,
    isMaximized: false,
  },
  miniPlayerBounds: {
    width: 350,
    height: 152,
  },
};

export class SettingsManager {
  private filePath: string;
  private data: AppSettings;

  constructor() {
    const userDataDir = app.getPath('userData');
    this.filePath = path.join(userDataDir, 'settings.json');
    this.data = this.load();
  }

  private load(): AppSettings {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf-8');
        const parsed = JSON.parse(raw) as Partial<AppSettings>;
        return {
          ...DEFAULT_SETTINGS,
          ...parsed,
          windowBounds: {
            ...DEFAULT_SETTINGS.windowBounds,
            ...(parsed.windowBounds ?? {}),
          },
          miniPlayerBounds: {
            ...DEFAULT_SETTINGS.miniPlayerBounds,
            ...(parsed.miniPlayerBounds ?? {}),
          },
        };
      }
    } catch (err) {
      console.error('Erro ao carregar configurações:', err);
    }
    return { ...DEFAULT_SETTINGS };
  }

  private save(): void {
    try {
      const dir = path.dirname(this.filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (err) {
      console.error('Erro ao salvar configurações:', err);
    }
  }

  public getAll(): AppSettings {
    return { ...this.data };
  }

  public update(partial: Partial<AppSettings>): AppSettings {
    this.data = {
      ...this.data,
      ...partial,
      windowBounds: {
        ...this.data.windowBounds,
        ...(partial.windowBounds ?? {}),
      },
      miniPlayerBounds: {
        ...this.data.miniPlayerBounds,
        ...(partial.miniPlayerBounds ?? {}),
      },
    };
    this.save();
    return this.getAll();
  }
}
