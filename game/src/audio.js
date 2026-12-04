// Synthesized sound effects with WebAudio. No audio files, no network.
// The context is created on the first user gesture; everything is
// guarded so a browser without audio still plays silently.
export function createAudio() {
  const audio = {
    ctx: null,
    muted: false,
    ensure() {
      if (!this.ctx) {
        try {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) this.ctx = new AC();
        } catch (err) {
          this.ctx = null;
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    },
    blip(freq, seconds) {
      if (this.muted) return;
      this.ensure();
      if (!this.ctx) return;
      try {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + seconds);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + seconds);
      } catch (err) {
        // Sound is decoration; a failure here never breaks the game.
      }
    },
    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    },
  };
  return audio;
}
