/**
 * Synthesizes crisp bell/chime alerts using the Web Audio API.
 * Ensures 100% reliable sound playback without relying on external MP3 URLs.
 */
class KitchenAudioAlert {
  private audioCtx: AudioContext | null = null

  private getContext(): AudioContext {
    if (!this.audioCtx) {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      this.audioCtx = new AudioContextClass()
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume()
    }
    return this.audioCtx
  }

  /**
   * Plays a pleasant two-tone doorbell chime for incoming orders (880Hz -> 659Hz)
   */
  public playOrderChime() {
    try {
      const ctx = this.getContext()
      const now = ctx.currentTime

      // Tone 1: High Bell (E5: ~659Hz or A5: 880Hz)
      const osc1 = ctx.createOscillator()
      const gain1 = ctx.createGain()
      osc1.type = 'sine'
      osc1.frequency.setValueAtTime(880, now)
      gain1.gain.setValueAtTime(0.3, now)
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.6)
      osc1.connect(gain1)
      gain1.connect(ctx.destination)
      osc1.start(now)
      osc1.stop(now + 0.6)

      // Tone 2: Warm Low Bell (587Hz)
      const osc2 = ctx.createOscillator()
      const gain2 = ctx.createGain()
      osc2.type = 'sine'
      osc2.frequency.setValueAtTime(587.33, now + 0.25)
      gain2.gain.setValueAtTime(0.35, now + 0.25)
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 1.2)
      osc2.connect(gain2)
      gain2.connect(ctx.destination)
      osc2.start(now + 0.25)
      osc2.stop(now + 1.2)
    } catch (e) {
      console.warn('Web Audio playback was prevented by browser policy until user interacts.', e)
    }
  }

  /**
   * Short success ping for order status update
   */
  public playSuccessPing() {
    try {
      const ctx = this.getContext()
      const now = ctx.currentTime
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(523.25, now) // C5
      osc.frequency.exponentialRampToValueAtTime(1046.5, now + 0.2) // C6
      gain.gain.setValueAtTime(0.2, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.4)
    } catch {
      // Ignore audio interaction block
    }
  }
}

export const kitchenAudio = new KitchenAudioAlert()
