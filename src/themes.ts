import { ThemeName } from './types';

export interface ThemeMeta {
  id: ThemeName;
  label: string;
  accent: string;
  titlebarBg: string;
}

export const THEMES: Record<ThemeName, ThemeMeta> = {
  'spotify-dark': {
    id: 'spotify-dark',
    label: 'Spotify Dark',
    accent: '#1db954',
    titlebarBg: '#0b0b0b',
  },
  default: {
    id: 'default',
    label: 'YouTube Music Padrão',
    accent: '#ff0033',
    titlebarBg: '#030303',
  },
  'amoled-black': {
    id: 'amoled-black',
    label: 'AMOLED Preto Puro',
    accent: '#ff2e55',
    titlebarBg: '#000000',
  },
  'midnight-blue': {
    id: 'midnight-blue',
    label: 'Midnight Blue',
    accent: '#38bdf8',
    titlebarBg: '#0b1120',
  },
};

const BASE_SCROLLBAR_AND_POLISH_CSS = `
  ::-webkit-scrollbar {
    width: 8px;
    height: 8px;
  }
  ::-webkit-scrollbar-track {
    background: transparent;
  }
  ::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.18);
    border-radius: 4px;
  }
  ::-webkit-scrollbar-thumb:hover {
    background: rgba(255, 255, 255, 0.32);
  }
`;

export function getThemeCss(theme: ThemeName): string {
  switch (theme) {
    case 'spotify-dark':
      return `
        ${BASE_SCROLLBAR_AND_POLISH_CSS}
        :root {
          --ytmusic-desktop-accent: #1db954;
        }
        body, ytmusic-app, ytmusic-app-layout {
          background-color: #121212 !important;
        }
        ytmusic-nav-bar, #nav-bar-background {
          background-color: #0b0b0b !important;
        }
        ytmusic-guide-renderer, #guide-wrapper {
          background-color: #000000 !important;
        }
        ytmusic-player-bar {
          background-color: #181818 !important;
          border-top: 1px solid rgba(255, 255, 255, 0.08) !important;
        }
        #progress-bar.ytmusic-player-bar {
          --paper-slider-active-color: #1db954 !important;
          --paper-slider-knob-color: #1db954 !important;
          --paper-slider-knob-start-color: #1db954 !important;
          --paper-slider-knob-end-color: #1db954 !important;
        }
        tp-yt-paper-slider#volume-slider {
          --paper-slider-active-color: #1db954 !important;
          --paper-slider-knob-color: #ffffff !important;
        }
        ytmusic-chip-cloud-chip-renderer[is-selected] a.ytmusic-chip-cloud-chip-renderer {
          background-color: #1db954 !important;
          color: #000000 !important;
          font-weight: 600 !important;
        }
      `;
    case 'amoled-black':
      return `
        ${BASE_SCROLLBAR_AND_POLISH_CSS}
        body, ytmusic-app, ytmusic-app-layout, ytmusic-nav-bar, #nav-bar-background, ytmusic-guide-renderer, #guide-wrapper {
          background-color: #000000 !important;
        }
        ytmusic-player-bar {
          background-color: #070707 !important;
          border-top: 1px solid rgba(255, 255, 255, 0.07) !important;
        }
      `;
    case 'midnight-blue':
      return `
        ${BASE_SCROLLBAR_AND_POLISH_CSS}
        body, ytmusic-app, ytmusic-app-layout {
          background-color: #0f172a !important;
        }
        ytmusic-nav-bar, #nav-bar-background {
          background-color: #0b1120 !important;
        }
        ytmusic-guide-renderer, #guide-wrapper {
          background-color: #090e1a !important;
        }
        ytmusic-player-bar {
          background-color: #131c31 !important;
          border-top: 1px solid rgba(56, 189, 248, 0.14) !important;
        }
        #progress-bar.ytmusic-player-bar {
          --paper-slider-active-color: #38bdf8 !important;
          --paper-slider-knob-color: #38bdf8 !important;
        }
      `;
    case 'default':
    default:
      return BASE_SCROLLBAR_AND_POLISH_CSS;
  }
}
