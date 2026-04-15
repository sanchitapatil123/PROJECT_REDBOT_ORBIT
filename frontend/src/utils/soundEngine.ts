/**
 * RedBot Orbit Sound Engine
 * Provides auditory feedback for system events.
 */

const BEEP_SOUND = "data:audio/wav;base64,UklGRl9vT19XQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YTv9vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19vT19";

class SoundEngine {
  private config = {
    volume: 0.3
  };

  playBeep() {
    try {
      const audio = new Audio(BEEP_SOUND);
      audio.volume = this.config.volume;
      audio.play().catch(e => console.warn("Audio playback blocked by browser/user", e));
    } catch (err) {
      console.error("SoundEngine Error:", err);
    }
  }

  playSuccess() {
    this.playBeep();
  }

  playNotification() {
    this.playBeep();
  }
}

export const soundEngine = new SoundEngine();
