import { WebcastPushConnection } from 'tiktok-live-connector';

export type TikTokEvent = { type: string; username?: string; message?: string; data: unknown };

/** Direct connector pinned to tiktok-live-connector 2.1.1. */
export class TikTokService {
  private connection: WebcastPushConnection | null = null;
  private listener: ((event: TikTokEvent) => void) | null = null;
  private username: string | null = null;

  onEvent(listener: (event: TikTokEvent) => void) { this.listener = listener; }
  isConnected() { return this.connection !== null; }

  async connect(username: string) {
    this.disconnect();
    this.username = username.replace(/^@/, '');
    const connection = new WebcastPushConnection(this.username);
    const emit = (type: string, data: any) => this.listener?.({ type, username: data?.user?.uniqueId || data?.uniqueId, message: data?.comment, data });
    connection.on('chat', data => emit('chat', data));
    connection.on('gift', data => emit('gift', data));
    connection.on('member', data => emit('follow', data));
    connection.on('like', data => emit('like', data));
    connection.on('share', data => emit('share', data));
    connection.on('social', data => emit('social', data));
    connection.on('streamEnd', data => emit('stream_end', data));
    connection.on('error', error => emit('error', { message: error.message }));
    await connection.connect();
    this.connection = connection;
  }

  disconnect() { this.connection?.disconnect(); this.connection = null; this.username = null; }
  getStatus() { return { connected: this.isConnected(), username: this.username }; }
}
