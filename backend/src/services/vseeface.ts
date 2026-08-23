import osc from 'osc';

export class VSeeFaceService {
  private host = process.env.VSEEFACE_HOST || '127.0.0.1';
  private port = Number(process.env.VSEEFACE_PORT || 39539);
  private udp = new osc.UDPPort({ localAddress: '0.0.0.0', localPort: 0, remoteAddress: this.host, remotePort: this.port, metadata: true });
  private opened = false;
  configure(settings: { host?: string; port?: number }) { this.host = settings.host || this.host; this.port = settings.port || this.port; }
  private ensureOpen() { if (!this.opened) { this.udp.open(); this.opened = true; } }
  expression(name: string, value = 1) { this.ensureOpen(); this.udp.send({ address: `/VMC/Ext/Blend/Val`, args: [{ type: 's', value: name }, { type: 'f', value }] }); this.udp.send({ address: '/VMC/Ext/Blend/Apply', args: [] }); }
  mouthOpen(value: number) { this.expression('A', Math.max(0, Math.min(1, value))); }
  getStatus() { return { host: this.host, port: this.port, active: this.opened }; }
}
