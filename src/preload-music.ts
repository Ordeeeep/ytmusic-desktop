import { ipcRenderer } from 'electron';
import { MediaCommand, TrackInfo } from './types';

let themeStyleEl: HTMLStyleElement | null = null;
let lastSerializedTrack = '';

function applyThemeCss(css: string): void {
  const attach = () => {
    if (!document.head) return;
    if (!themeStyleEl) {
      themeStyleEl = document.createElement('style');
      themeStyleEl.id = 'ytmusic-desktop-theme';
      document.head.appendChild(themeStyleEl);
    }
    themeStyleEl.textContent = css;
  };

  if (document.head) {
    attach();
  } else {
    window.addEventListener('DOMContentLoaded', attach, { once: true });
  }
}

function getBestArtworkUrl(): string {
  const meta = navigator.mediaSession?.metadata;
  if (meta?.artwork && meta.artwork.length > 0) {
    return meta.artwork[meta.artwork.length - 1].src;
  }
  const img = document.querySelector<HTMLImageElement>('ytmusic-player-bar img.image');
  return img?.src || '';
}

function extractTrackInfo(): TrackInfo {
  const meta = navigator.mediaSession?.metadata;
  const video = document.querySelector<HTMLVideoElement>('video');

  const titleEl = document.querySelector<HTMLElement>('ytmusic-player-bar .title');
  const bylineEl = document.querySelector<HTMLElement>('ytmusic-player-bar .byline');

  const title = meta?.title || titleEl?.textContent?.trim() || '';
  let artist = meta?.artist || '';
  const album = meta?.album || '';

  if (!artist && bylineEl) {
    const rawByline = bylineEl.textContent?.trim() || '';
    artist = rawByline.split('•')[0]?.trim() || rawByline;
  }

  const isPlaying = video ? !video.paused && !video.ended : navigator.mediaSession?.playbackState === 'playing';
  const currentTime = video && Number.isFinite(video.currentTime) ? video.currentTime : 0;
  const duration = video && Number.isFinite(video.duration) ? video.duration : 0;

  return {
    title,
    artist,
    album,
    artworkUrl: getBestArtworkUrl(),
    isPlaying,
    currentTime,
    duration,
    url: window.location.href,
  };
}

function emitTrackInfo(force = false): void {
  const info = extractTrackInfo();
  const serialized = JSON.stringify({
    title: info.title,
    artist: info.artist,
    isPlaying: info.isPlaying,
    artworkUrl: info.artworkUrl,
    sec: Math.floor(info.currentTime),
    dur: Math.floor(info.duration),
  });

  if (force || serialized !== lastSerializedTrack) {
    lastSerializedTrack = serialized;
    ipcRenderer.send('music:track-update', info);
  }
}

function handleMediaCommand(cmd: MediaCommand): void {
  const video = document.querySelector<HTMLVideoElement>('video');

  switch (cmd.type) {
    case 'play-pause': {
      const btn = document.querySelector<HTMLElement>('#play-pause-button');
      if (btn) {
        btn.click();
      } else if (video) {
        if (video.paused) video.play().catch(() => {});
        else video.pause();
      }
      setTimeout(() => emitTrackInfo(true), 120);
      break;
    }
    case 'next': {
      const btn = document.querySelector<HTMLElement>('.next-button');
      btn?.click();
      setTimeout(() => emitTrackInfo(true), 250);
      break;
    }
    case 'previous': {
      const btn = document.querySelector<HTMLElement>('.previous-button');
      btn?.click();
      setTimeout(() => emitTrackInfo(true), 250);
      break;
    }
    case 'seek': {
      if (video && Number.isFinite(cmd.time)) {
        video.currentTime = Math.max(0, Math.min(cmd.time, video.duration || cmd.time));
        emitTrackInfo(true);
      }
      break;
    }
    case 'toggle-like': {
      const likeBtn = document.querySelector<HTMLElement>('ytmusic-player-bar #like-button-renderer yt-button-shape button');
      likeBtn?.click();
      break;
    }
  }
}

ipcRenderer.on('music:apply-theme', (_event, css: string) => {
  applyThemeCss(css);
});

ipcRenderer.on('music:command', (_event, cmd: MediaCommand) => {
  handleMediaCommand(cmd);
});

window.addEventListener('DOMContentLoaded', () => {
  ipcRenderer.send('music:ready');

  const observer = new MutationObserver(() => {
    emitTrackInfo(false);
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });

  setInterval(() => {
    emitTrackInfo(false);
  }, 1000);
});
