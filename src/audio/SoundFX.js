import { cgSDK } from '../sdk/crazygames.js';

class SoundFXManager {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.compressor = null;
        this.noiseBuffer = null;
        this.stepToggle = false;
    }

    syncMute() {
        if (!this.ctx || !this.masterGain) return;
        const muted = cgSDK.isMuted();
        this.masterGain.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.015);
    }

    ensureContext() {
        if (cgSDK.isMuted()) {
            this.syncMute();
            return null;
        }
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
                this.ctx = new AudioCtx();

                // Compresseur léger pour garder un mix propre et chaleureux
                this.compressor = this.ctx.createDynamicsCompressor();
                this.compressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
                this.compressor.knee.setValueAtTime(18, this.ctx.currentTime);
                this.compressor.ratio.setValueAtTime(4, this.ctx.currentTime);
                this.compressor.attack.setValueAtTime(0.004, this.ctx.currentTime);
                this.compressor.release.setValueAtTime(0.15, this.ctx.currentTime);

                this.masterGain = this.ctx.createGain();
                this.masterGain.gain.setValueAtTime(1, this.ctx.currentTime);

                this.compressor.connect(this.masterGain);
                this.masterGain.connect(this.ctx.destination);

                this.noiseBuffer = this._createNoiseBuffer();
            }
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }
        this.syncMute();
        return this.ctx;
    }

    get outputNode() {
        return this.compressor || this.masterGain || this.ctx?.destination;
    }

    // --- Outils internes de synthèse ---

    _createNoiseBuffer() {
        const duration = 1.0;
        const bufferSize = Math.floor(this.ctx.sampleRate * duration);
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        // Bruit légèrement adouci (plus naturel que du bruit blanc brut)
        let lastOut = 0;
        for (let i = 0; i < bufferSize; i++) {
            const white = Math.random() * 2 - 1;
            data[i] = (lastOut + 0.08 * white) / 1.08;
            lastOut = data[i];
            data[i] *= 2.5;
        }
        return buffer;
    }

    _vary(value, amount = 0.04) {
        return value * (1 + (Math.random() * 2 - 1) * amount);
    }

    _playTone({
                  type = 'sine',
                  freq = 440,
                  endFreq = null,
                  duration = 0.15,
                  vol = 0.1,
                  delay = 0,
                  attack = 0.006,
                  filterFreq = null
              }) {
        const ctx = this.ctx;
        const now = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(Math.max(20, freq), now);
        if (endFreq !== null) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
        }

        const safeVol = Math.max(0.0005, vol);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(safeVol, now + Math.min(attack, duration * 0.4));
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        if (filterFreq) {
            const filter = ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(filterFreq, now);
            osc.connect(filter);
            filter.connect(gain);
        } else {
            osc.connect(gain);
        }

        gain.connect(this.outputNode);
        osc.start(now);
        osc.stop(now + duration + 0.02);
    }

    _playNoise({
                   duration = 0.1,
                   vol = 0.08,
                   delay = 0,
                   filterType = 'bandpass',
                   freq = 1000,
                   endFreq = null,
                   q = 1.5,
                   attack = 0.005
               }) {
        if (!this.noiseBuffer) return;
        const ctx = this.ctx;
        const now = ctx.currentTime + delay;

        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;

        const filter = ctx.createBiquadFilter();
        filter.type = filterType;
        filter.Q.setValueAtTime(q, now);
        filter.frequency.setValueAtTime(Math.max(40, freq), now);
        if (endFreq !== null) {
            filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
        }

        const gain = ctx.createGain();
        const safeVol = Math.max(0.0005, vol);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(safeVol, now + Math.min(attack, duration * 0.4));
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.outputNode);

        // Démarre à un offset aléatoire pour éviter toute répétition mécanique
        const offset = Math.random() * 0.5;
        src.start(now, offset, duration + 0.02);
    }

    // Résonance métallique subtile typée pièce d'or / laiton
    _playCoinShimmer(baseFreq = 2200, vol = 0.025, duration = 0.14, delay = 0) {
        const ratios = [1, 1.414, 2.236]; // Partiels inharmoniques réalistes
        ratios.forEach((ratio, idx) => {
            this._playTone({
                type: 'sine',
                freq: baseFreq * ratio,
                duration: duration * (1 - idx * 0.18),
                vol: vol / (idx + 1),
                delay,
                attack: 0.002
            });
        });
    }

    // --- Sons du jeu ---

    playJump(isDouble = false) {
        const ctx = this.ensureContext();
        if (!ctx) return;

        const base = this._vary(isDouble ? 340 : 245, 0.03);

        // Impulsion organique du saut
        this._playTone({
            type: 'sine',
            freq: base,
            endFreq: base * 1.95,
            duration: 0.13,
            vol: 0.11,
            attack: 0.006
        });

        // Petit tintement de pièce léger (double tintement façon "pile ou face" sur le double saut)
        if (isDouble) {
            this._playCoinShimmer(this._vary(2450, 0.03), 0.032, 0.14, 0.01);
            this._playCoinShimmer(this._vary(3100, 0.03), 0.028, 0.16, 0.045);
        } else {
            this._playCoinShimmer(this._vary(2150, 0.04), 0.022, 0.11, 0.015);
        }
    }

    playDash() {
        const ctx = this.ensureContext();
        if (!ctx) return;

        // Glissement vif façon carte lancée par un croupier / jeton qui file sur le tapis
        this._playNoise({
            duration: 0.15,
            vol: 0.13,
            filterType: 'bandpass',
            freq: this._vary(1900, 0.05),
            endFreq: 520,
            q: 1.8,
            attack: 0.008
        });

        // Corps grave subtil pour donner du punch
        this._playTone({
            type: 'triangle',
            freq: this._vary(290, 0.04),
            endFreq: 115,
            duration: 0.12,
            vol: 0.09,
            filterFreq: 650
        });
    }

    // Optionnel : à appeler dans l'animation de course pour les petits pas de la pièce
    playStep() {
        const ctx = this.ensureContext();
        if (!ctx) return;

        this.stepToggle = !this.stepToggle;
        const pitchOffset = this.stepToggle ? 1.04 : 0.96;

        // Impact doux des pieds sur le sol
        this._playNoise({
            duration: 0.035,
            vol: 0.035,
            filterType: 'lowpass',
            freq: this._vary(680 * pitchOffset, 0.06),
            q: 0.8,
            attack: 0.003
        });

        // Micro-vibration métallique ultra discrète
        this._playTone({
            type: 'sine',
            freq: this._vary(1950 * pitchOffset, 0.05),
            duration: 0.03,
            vol: 0.009,
            attack: 0.002
        });
    }

    playLand(intensity = 1) {
        const ctx = this.ensureContext();
        if (!ctx) return;

        const clamped = Math.max(0.2, Math.min(1.5, intensity));

        // Contact des pieds amorti (feutre / parquet)
        this._playTone({
            type: 'triangle',
            freq: this._vary(135, 0.04),
            endFreq: 46,
            duration: 0.085,
            vol: Math.min(0.15, 0.06 + clamped * 0.065),
            filterFreq: 380,
            attack: 0.004
        });

        this._playNoise({
            duration: 0.065,
            vol: Math.min(0.11, 0.04 + clamped * 0.045),
            filterType: 'lowpass',
            freq: 520 + clamped * 220,
            q: 1.0,
            attack: 0.003
        });

        // Léger "tink" de pièce qui se stabilise (proportionnel à la hauteur de chute)
        if (clamped > 0.35) {
            this._playCoinShimmer(
                this._vary(2100, 0.04),
                Math.min(0.035, clamped * 0.022),
                0.11,
                0.012
            );
        }
    }

    playBump() {
        const ctx = this.ensureContext();
        if (!ctx) return;

        // Choc sec et tactile façon deux jetons de poker qui s'entrechoquent
        const f = this._vary(620, 0.05);
        this._playTone({
            type: 'triangle',
            freq: f,
            endFreq: f * 0.42,
            duration: 0.065,
            vol: 0.11,
            filterFreq: 1400,
            attack: 0.002
        });

        this._playNoise({
            duration: 0.04,
            vol: 0.09,
            filterType: 'bandpass',
            freq: this._vary(1450, 0.06),
            q: 2.5,
            attack: 0.002
        });
    }

    playBounce() {
        const ctx = this.ensureContext();
        if (!ctx) return;

        const base = this._vary(185, 0.03);

        // Rebond élastique chaleureux (façon bumper de casino / roulette)
        this._playTone({
            type: 'triangle',
            freq: base,
            endFreq: base * 3.1,
            duration: 0.21,
            vol: 0.14,
            filterFreq: 1600,
            attack: 0.005
        });

        // Harmonique brillante au sommet du rebond
        this._playTone({
            type: 'sine',
            freq: base * 2,
            endFreq: base * 4.5,
            duration: 0.18,
            vol: 0.06,
            delay: 0.02
        });

        this._playCoinShimmer(2600, 0.028, 0.16, 0.03);
    }

    playHurt() {
        const ctx = this.ensureContext();
        if (!ctx) return;

        // Impact lourd et sourd (pièce qui trébuche / "tilt" feutré, sans agresser l'oreille)
        this._playTone({
            type: 'sawtooth',
            freq: 175,
            endFreq: 52,
            duration: 0.26,
            vol: 0.13,
            filterFreq: 480,
            attack: 0.005
        });

        // Deuxième note dissonante étouffée
        this._playTone({
            type: 'triangle',
            freq: 164,
            endFreq: 48,
            duration: 0.24,
            vol: 0.11,
            delay: 0.025,
            filterFreq: 420
        });

        this._playNoise({
            duration: 0.12,
            vol: 0.09,
            filterType: 'lowpass',
            freq: 450,
            attack: 0.004
        });
    }

    playElevatorDoor() {
        const ctx = this.ensureContext();
        if (!ctx) return;

        // Coulissement mécanique feutré (laiton & velours)
        this._playNoise({
            duration: 0.22,
            vol: 0.065,
            filterType: 'bandpass',
            freq: 380,
            endFreq: 620,
            q: 2.2,
            attack: 0.03
        });

        this._playTone({
            type: 'triangle',
            freq: 125,
            endFreq: 168,
            duration: 0.2,
            vol: 0.065,
            filterFreq: 350,
            attack: 0.02
        });
    }

    playElevatorMove(goingUp = true) {
        const ctx = this.ensureContext();
        if (!ctx) return;

        // Glissando harmonique doux façon ascenseur d'hôtel-casino chic
        const startF = goingUp ? 146.83 : 220.0; // Ré3 <-> La3
        const endF = goingUp ? 220.0 : 146.83;

        this._playTone({
            type: 'sine',
            freq: startF,
            endFreq: endF,
            duration: 0.95,
            vol: 0.06,
            attack: 0.08
        });

        // Quinte douce par-dessus pour la chaleur
        this._playTone({
            type: 'triangle',
            freq: startF * 1.5,
            endFreq: endF * 1.5,
            duration: 0.95,
            vol: 0.03,
            filterFreq: 500,
            attack: 0.1
        });
    }

    playElevatorArrive() {
        const ctx = this.ensureContext();
        if (!ctx) return;

        // Cloche d'accueil en laiton ("Ding-Dong" chaleureux : Ré5 -> La5)
        const notes = [587.33, 880.0];
        notes.forEach((freq, i) => {
            const delay = i * 0.11;
            this._playTone({
                type: 'sine',
                freq,
                duration: 0.42,
                vol: 0.1,
                delay,
                attack: 0.004
            });
            // Harmonique cristalline de cloche
            this._playTone({
                type: 'sine',
                freq: freq * 2,
                duration: 0.22,
                vol: 0.03,
                delay,
                attack: 0.003
            });
        });
    }

    playUpgrade() {
        const ctx = this.ensureContext();
        if (!ctx) return;

        // Arpège vif et cristallin façon empilement de jetons / bonus (Mi5 - Si5 - Mi6 - Sol#6)
        const notes = [659.25, 987.77, 1318.51, 1661.22];
        notes.forEach((freq, i) => {
            const delay = i * 0.055;
            this._playTone({
                type: 'triangle',
                freq,
                duration: 0.24,
                vol: 0.1,
                delay,
                filterFreq: 3200,
                attack: 0.004
            });
            this._playCoinShimmer(freq * 1.5, 0.022, 0.15, delay);
        });
    }

    playWin() {
        const ctx = this.ensureContext();
        if (!ctx) return;

        // Fanfare élégante façon gain de table (accord de Do majeur 9 : Do5 - Mi5 - Sol5 - Si5 - Do6)
        const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
        notes.forEach((freq, i) => {
            const delay = i * 0.085;
            const isLast = i === notes.length - 1;
            const dur = isLast ? 0.55 : 0.34;

            this._playTone({
                type: 'triangle',
                freq,
                duration: dur,
                vol: isLast ? 0.13 : 0.1,
                delay,
                filterFreq: 2800,
                attack: 0.005
            });

            // Doublure douce à l'octave inférieure sur la note finale
            if (isLast) {
                this._playTone({
                    type: 'sine',
                    freq: freq * 0.5,
                    duration: 0.6,
                    vol: 0.09,
                    delay,
                    attack: 0.01
                });
            }

            // Petite pluie de pièces subtile sur la fin
            this._playCoinShimmer(freq * 2, 0.025, 0.22, delay + 0.01);
        });
    }
}

export const soundFX = new SoundFXManager();