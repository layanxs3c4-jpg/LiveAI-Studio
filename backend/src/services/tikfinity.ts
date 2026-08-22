import WebSocket from 'ws';

export class TikFinityService {
  private socket: WebSocket | null = null;
  private listener: ((event: any) => void) | null = null;
  private url: string;
  constructor() { this.url = process.env.TIKFINITY_WS_URL || 'ws://127.0.0.1:21213'; }
  onEvent(listener: (event: any) => void) { this.listener = listener; }
  isConnected() { return this.socket?.readyState === WebSocket.OPEN; }
  connect(url?: string) {
    this.disconnect();
    this.url = url || this.url;
    this.socket = new WebSocket(this.url);
    this.socket.on('message', raw => {
      try { this.listener?.(JSON.parse(raw.toString())); } catch { this.listener?.({ type: 'raw', data: raw.toString() }); }
    });
    this.socket.on('error', error => this.listener?.({ type: 'error', data: { message: error.message } }));
  }
  disconnect() { this.socket?.close(); this.socket = null; }
  getStatus() { return { connected: this.isConnected(), url: this.url }; }
}
