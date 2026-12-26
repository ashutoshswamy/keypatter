import { clipFor } from "./keys";

const CLIP = 6000;
let ctx: AudioContext | undefined;
let volume: GainNode;
const banks = new Map<string, Promise<AudioBuffer[]>>();

function context() {
  if (!ctx) {
    ctx = new AudioContext({ latencyHint: "interactive" });
    volume = ctx.createGain();
    volume.gain.value = 0.8;
    volume.connect(ctx.destination);
  }
  return ctx;
}

/** Loads one switch: 12 clips of 6000 samples, mono 16-bit at 44.1 kHz, the same file the app ships. */
export function load(id: string) {
  let bank = banks.get(id);
  if (!bank) {
    bank = fetch(`/sounds/${id}.pcm`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`${id}: ${r.status}`))))
      .then((data) => {
        const pcm = new Int16Array(data);
        return Array.from({ length: 12 }, (_, i) => {
          const buffer = context().createBuffer(1, CLIP, 44100);
          const out = buffer.getChannelData(0);
          for (let n = 0; n < CLIP; n++) out[n] = pcm[i * CLIP + n] / 32768;
          return buffer;
        });
      });
    bank.catch(() => banks.delete(id)); // let the next press try again
    banks.set(id, bank);
  }
  return bank;
}

export async function play(id: string, code: string, down: boolean) {
  const audio = context();
  if (audio.state === "suspended") void audio.resume(); // browsers wait for a first press or tap
  const bank = await load(id).catch(() => null);
  if (!bank) return;
  const source = audio.createBufferSource();
  source.buffer = bank[clipFor(code, down)];
  source.connect(volume);
  source.start();
}
