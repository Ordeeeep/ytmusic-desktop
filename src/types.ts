export type ThemeName = 'default' | 'spotify-dark' | 'amoled-black' | 'midnight-blue';

export interface WindowBounds {
  x?: number;
  y?: number;
  width: number;
  height: number;
  isMaximized?: boolean;
}

export interface MiniPlayerBounds {
  x?: number;
  y?: number;
  width: number;
  height: number;
}

export interface AppSettings {
  minimizeToTray: boolean;
  startMinimized: boolean;
  theme: ThemeName;
  discordRpcEnabled: boolean;
  discordClientId: string;
  alwaysOnTopMini: boolean;
  windowBounds: WindowBounds;
  miniPlayerBounds: MiniPlayerBounds;
}

export interface TrackInfo {
  title: string;
  artist: string;
  album: string;
  artworkUrl: string;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  url: string;
}

export type MediaCommand =
  | { type: 'play-pause' }
  | { type: 'next' }
  | { type: 'previous' }
  | { type: 'seek'; time: number }
  | { type: 'toggle-like' };
