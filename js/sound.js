// 8-bit geluidjes, live gemaakt met de Web Audio API (geen geluidsbestanden nodig).
const Sound = {
    ctx: null,

    // Browsers staan geluid pas toe na een toetsaanslag, daarom starten we het hier
    unlock() {
        if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        if (this.ctx.state === 'suspended') this.ctx.resume();
    },

    // Eén toon die van toonhoogte 'from' naar 'to' glijdt
    tone(from, to, duration, type = 'square', volume = 0.1) {
        volume *= Settings.data.volume / 10; // volume uit OPTIONS
        if (!this.ctx || volume <= 0) return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(from, t);
        osc.frequency.exponentialRampToValueAtTime(Math.max(to, 1), t + duration);
        gain.gain.setValueAtTime(volume, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
        osc.connect(gain).connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + duration);
    },

    // Ruis (voor knallen en splatters)
    noise(duration, volume = 0.15) {
        volume *= Settings.data.volume / 10;
        if (!this.ctx || volume <= 0) return;
        const length = Math.floor(this.ctx.sampleRate * duration);
        const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
            data[i] = (Math.random() * 2 - 1) * (1 - i / length); // wordt zachter
        }
        const src = this.ctx.createBufferSource();
        const gain = this.ctx.createGain();
        src.buffer = buffer;
        gain.gain.value = volume;
        src.connect(gain).connect(this.ctx.destination);
        src.start();
    },

    shoot()    { this.tone(900, 200, 0.08, 'square', 0.04); },
    shotgun()  { this.noise(0.15, 0.2); },
    hit()      { this.tone(200, 80, 0.06, 'sawtooth', 0.05); },
    splat()    { this.noise(0.25, 0.12); this.tone(150, 40, 0.25, 'sawtooth', 0.08); },
    hurt()     { this.tone(300, 60, 0.3, 'square', 0.12); },
    pickup()   { this.tone(500, 1200, 0.15, 'square', 0.08); },
    wave()     { this.tone(220, 440, 0.4, 'triangle', 0.15); },
    gameOver() { this.tone(400, 50, 1.2, 'sawtooth', 0.15); },
    select()   { this.tone(700, 700, 0.05, 'square', 0.06); },
    deny()     { this.tone(150, 100, 0.15, 'square', 0.08); },
    buy()      { this.tone(800, 1600, 0.1, 'square', 0.07); this.tone(1200, 2000, 0.15, 'square', 0.05); },
    roar()     { this.noise(0.8, 0.25); this.tone(120, 40, 0.8, 'sawtooth', 0.2); },
    warn()     { this.tone(600, 300, 0.3, 'square', 0.1); },
    charge()   { this.tone(80, 300, 0.4, 'sawtooth', 0.15); },
    spit()     { this.tone(300, 900, 0.2, 'triangle', 0.1); },
};
