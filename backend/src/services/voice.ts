import { spawn } from 'child_process';
import { mkdtemp, rm, writeFile } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';

export type VoiceSettings = {
  provider: 'browser' | 'piper';
  piperExecutable?: string;
  piperModel?: string;
};

/** Runs Piper locally. Browser remains a safe default for the existing web UI. */
export class VoiceService {
  private settings: VoiceSettings;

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
    const dir = await mkdtemp(join(tmpdir(), 'liveai-piper-'));
    const input = join(dir, 'speech.txt');
    const output = join(dir, 'speech.wav');
    await writeFile(input, text, 'utf8');
    await new Promise<void>((resolve, reject) => {
      const child = spawn(this.settings.piperExecutable!, ['--model', this.settings.piperModel!, '--output_file', output], { stdio: ['pipe', 'ignore', 'pipe'] });
      child.stdin.write(text);
      child.stdin.end();
      let error = '';
      child.stderr.on('data', chunk => { error += chunk.toString(); });
      child.once('error', reject);
      child.once('close', code => code === 0 ? resolve() : reject(new Error(error || `Piper exited with code ${code}`)));
    });
    // The caller can serve or play this local WAV. Cleanup is deliberately delayed by the caller.
    return output;
  }

  async cleanup(file: string) { await rm(join(file, '..'), { recursive: true, force: true }); }
}
