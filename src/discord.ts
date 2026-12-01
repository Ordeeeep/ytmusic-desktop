import * as DiscordRPC from 'discord-rpc';
import { TrackInfo } from './types';

export class DiscordManager {
  private client: DiscordRPC.Client | null = null;
  private clientId = '';
  private enabled = false;
  private connected = false;
  private connecting = false;
  private lastTrack: TrackInfo | null = null;
  private retryTimer: NodeJS.Timeout | null = null;

  public configure(enabled: boolean, clientId: string): void {
    const trimmedId = clientId.trim();
    const configChanged = this.enabled !== enabled || this.clientId !== trimmedId;

    this.enabled = enabled;
    this.clientId = trimmedId;

    if (!this.enabled || !this.clientId) {
      this.disconnect();
      return;
    }

    if (configChanged || !this.connected) {
      this.disconnect();
      this.connect();
    }
  }

  private connect(): void {
    if (!this.enabled || !this.clientId || this.connecting || this.connected) {
      return;
    }

    this.connecting = true;
    const client = new DiscordRPC.Client({ transport: 'ipc' });
    this.client = client;

    client.on('ready', () => {
      this.connected = true;
      this.connecting = false;
      if (this.lastTrack) {
        this.updateActivity(this.lastTrack);
      }
    });

    client.on('disconnected', () => {
      this.connected = false;
      this.connecting = false;
      this.scheduleReconnect();
    });

    client.login({ clientId: this.clientId }).catch(() => {
      this.connected = false;
      this.connecting = false;
      this.scheduleReconnect();
    });
  }

  private scheduleReconnect(): void {
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    if (!this.enabled || !this.clientId) {
      return;
    }
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      this.connect();
    }, 15000);
  }

  public updateActivity(track: TrackInfo): void {
    this.lastTrack = track;
    if (!this.enabled || !this.connected || !this.client || !track.title) {
      return;
    }

    const details = track.title.slice(0, 128);
    const state = (track.artist || 'YouTube Music').slice(0, 128);

    const activity: DiscordRPC.Presence = {
      details,
      state,
      largeImageKey: track.artworkUrl || 'ytmusic',
      largeImageText: track.album || 'YouTube Music Desktop',
      instance: false,
    };

    if (track.isPlaying && track.duration > 0) {
      const now = Math.floor(Date.now() / 1000);
      const remaining = Math.max(0, Math.floor(track.duration - track.currentTime));
      activity.startTimestamp = now - Math.floor(track.currentTime);
      activity.endTimestamp = now + remaining;
    } else if (!track.isPlaying) {
      activity.smallImageKey = 'pause';
      activity.smallImageText = 'Pausado';
    }

    this.client.setActivity(activity).catch(() => {
      // Ignore transient RPC errors when Discord closes
    });
  }

  public clearActivity(): void {
    if (this.client && this.connected) {
      this.client.clearActivity().catch(() => {});
    }
  }

  public disconnect(): void {
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    this.connected = false;
    this.connecting = false;
    if (this.client) {
      try {
        this.client.clearActivity().catch(() => {});
        this.client.destroy().catch(() => {});
      } catch {
        // Ignore cleanup errors
      }
      this.client = null;
    }
  }
}
