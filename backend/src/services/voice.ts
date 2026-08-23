import { spawn } from 'child_process';
import { mkdir } from 'fs/promises';
import { join } from 'path';
import { randomUUID } from 'crypto';

export type VoiceSettings = {
  provider: 'browser' | 'piper';
  piperExecutable?: string;
  piperModel?: string;
};

/** Runs Piper locally. Browser remains a safe default for the existing web UI. */
export class VoiceService {
  private settings: VoiceSettings;
  private readonly audioDirectory = join(process.cwd(), 'runtime', 'audio');

  constructor() {
    this.settings = {
      provider: process.env.TTS_PROVIDER === 'piper' ? 'piper' : 'browser',
      piperExecutable: process.env.PIPER_EXECUTABLE,
      piperModel: process.env.PIPER_MODEL
    };
  }

  configure(settings: Partial<VoiceSettings>) {
    this.settings = { ...this.settings, ...settings };
  }

  getSettings() { return { ...this.settings, configured: this.isConfigured() }; }
  isConfigured() { return this.settings.provider !== 'piper' || Boolean(this.settings.piperExecutable && this.settings.piperModel); }

  async synthesize(text: string): Promise<string | null> {
    if (this.settings.provider !== 'piper') return null;
    if (!this.settings.piperExecutable || !this.settings.piperModel) throw new Error('Piper executable and model paths are required');
    await mkdir(this.audioDirectory, { recursive: true });
    const output = join(this.audioDirectory, `piper-${Date.now()}-${randomUUID()}.wav`);
    await new Promise<void>((resolve, reject) => {
      const child = spawn(this.settings.piperExecutable!, ['--model', this.settings.piperModel!, '--output_file', output], { stdio: ['pipe', 'ignore', 'pipe'] });
      child.stdin.write(text);
      child.stdin.end();
      let error = '';
      child.stderr.on('data', chunk => { error += chunk.toString(); });
      child.once('error', reject);
      child.once('close', code => code === 0 ? resolve() : reject(new Error(error || `Piper exited with code ${code}`)));
    });
    // The backend exposes runtime/audio under /audio so the browser can play it.
    return output;
  }
}
