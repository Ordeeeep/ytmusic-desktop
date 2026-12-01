declare module 'discord-rpc' {
  export interface Presence {
    state?: string;
    details?: string;
    startTimestamp?: number;
    endTimestamp?: number;
    largeImageKey?: string;
    largeImageText?: string;
    smallImageKey?: string;
    smallImageText?: string;
    instance?: boolean;
  }

  export class Client {
    constructor(options: { transport: 'ipc' | 'websocket' });
    on(event: 'ready' | 'disconnected', listener: () => void): this;
    login(options: { clientId: string }): Promise<this>;
    setActivity(args: Presence, pid?: number): Promise<void>;
    clearActivity(pid?: number): Promise<void>;
    destroy(): Promise<void>;
  }
}
