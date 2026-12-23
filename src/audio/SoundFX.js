import { cgSDK } from '../sdk/crazygames.js';

class SoundFXManager {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.roomBus = null;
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

                // Bus d'ambiance feutrée dédié uniquement à playWin / playNewRecord
                this.roomBus = this.ctx.createGain();
                this.roomBus.gain.setValueAtTime(0.24, this.ctx.currentTime);

                const roomDelay = this.ctx.createDelay(0.5);
                roomDelay.delayTime.setValueAtTime(0.082, this.ctx.currentTime);

                const roomFilter = this.ctx.createBiquadFilter();
                roomFilter.type = 'lowpass';
                roomFilter.frequency.setValueAtTime(1150, this.ctx.currentTime);
                roomFilter.Q.setValueAtTime(0.6, this.ctx.currentTime);

                const roomFeedback = this.ctx.createGain();
                roomFeedback.gain.setValueAtTime(0.26, this.ctx.currentTime);

                this.roomBus.connect(roomDelay);
                roomDelay.connect(roomFilter);
                roomFilter.connect(roomFeedback);
                roomFeedback.connect(roomDelay);
                roomFilter.connect(this.compressor);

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

    _routeNode(sourceNode, { pan = 0, roomSend = 0 } = {}) {
        const ctx = this.ctx;
        let target = sourceNode;

        if (pan !== 0 && typeof ctx.createStereoPanner === 'function') {
            const panner = ctx.createStereoPanner();
            panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), ctx.currentTime);
            target.connect(panner);
            target = panner;
        }

        target.connect(this.outputNode);

        if (this.roomBus && roomSend > 0) {
            const send = ctx.createGain();
            send.gain.setValueAtTime(roomSend, ctx.currentTime);
            target.connect(send);
            send.connect(this.roomBus);
        }
    }

    _playTone({
                  type = 'sine',
                  freq = 440,
                  startFreq = null,
                  endFreq = null,
                  pitchBendTime = 0.03,
                  duration = 0.15,
                  vol = 0.1,
                  delay = 0,
                  attack = 0.006,
                  filterType = 'lowpass',
                  filterFreq = null,
                  filterEndFreq = null,
                  q = 1,
                  pan = 0,
                  roomSend = 0
              }) {
        const ctx = this.ctx;
        const now = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = type;
        const initialF = Math.max(20, startFreq ?? freq);
        osc.frequency.setValueAtTime(initialF, now);

        if (startFreq !== null && startFreq !== freq) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq), now + Math.min(pitchBendTime, duration * 0.5));
        }
        if (endFreq !== null) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
        }

        const safeVol = Math.max(0.0005, vol);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(safeVol, now + Math.min(attack, duration * 0.4));
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        if (filterFreq) {
            const filter = ctx.createBiquadFilter();
            filter.type = filterType;
            filter.Q.setValueAtTime(q, now);
            filter.frequency.setValueAtTime(Math.max(30, filterFreq), now);
            if (filterEndFreq !== null) {
                filter.frequency.exponentialRampToValueAtTime(Math.max(30, filterEndFreq), now + duration);
            }
            osc.connect(filter);
            filter.connect(gain);
        } else {
            osc.connect(gain);
        }

        this._routeNode(gain, { pan, roomSend });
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
                   attack = 0.005,
                   pan = 0,
                   roomSend = 0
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
        this._routeNode(gain, { pan, roomSend });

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

    // --- Helpers dédiés à playWin & playNewRecord ---

    _playGoldCoin(baseFreq = 1320, vol = 0.055, delay = 0, pan = 0) {
        const f = this._vary(baseFreq, 0.04);

        this._playNoise({
            duration: 0.014,
            vol: vol * 0.65,
            delay,
            filterType: 'bandpass',
            freq: f * 1.4,
            q: 3.5,
            attack: 0.001,
            pan,
            roomSend: 0.25
        });

        const modes = [
            { ratio: 1.0, amp: 1.0, dur: 0.20 },
            { ratio: 1.58, amp: 0.48, dur: 0.13 },
            { ratio: 2.14, amp: 0.20, dur: 0.075 }
        ];

        modes.forEach((m) => {
            this._playTone({
                type: 'sine',
                freq: f * m.ratio,
                duration: m.dur,
                vol: vol * m.amp,
                delay,
                attack: 0.002,
                pan,
                roomSend: 0.35
            });
        });
    }

    _playPokerChipClack(vol = 0.1, delay = 0, pan = 0, pitch = 1) {
        this._playTone({
            type: 'triangle',
            freq: this._vary(760 * pitch, 0.04),
            duration: 0.028,
            vol: vol * 0.9,
            delay,
            attack: 0.0015,
            filterFreq: 1650,
            pan,
            roomSend: 0.18
        });

        this._playTone({
            type: 'sine',
            freq: this._vary(1290 * pitch, 0.05),
            duration: 0.022,
            vol: vol * 0.55,
            delay,
            attack: 0.001,
            pan,
            roomSend: 0.2
        });

        this._playNoise({
            duration: 0.018,
            vol: vol * 0.75,
            delay,
            filterType: 'bandpass',
            freq: this._vary(1750 * pitch, 0.06),
            q: 3.2,
            attack: 0.001,
            pan,
            roomSend: 0.15
        });
    }

    _playVibraphoneNote(freq, duration = 0.38, vol = 0.08, delay = 0, pan = 0) {
        this._playTone({
            type: 'sine',
            freq: freq - 1.4,
            duration,
            vol,
            delay,
            attack: 0.006,
            pan,
            roomSend: 0.45
        });
        this._playTone({
            type: 'sine',
            freq: freq + 1.4,
            duration,
            vol: vol * 0.85,
            delay,
            attack: 0.006,
            pan,
            roomSend: 0.45
        });
        this._playTone({
            type: 'sine',
            freq: freq * 2,
            duration: Math.min(0.11, duration * 0.35),
            vol: vol * 0.28,
            delay,
            attack: 0.002,
            pan,
            roomSend: 0.35
        });
    }

    _playWarmBrass(freq, duration = 0.36, vol = 0.075, delay = 0, pan = 0) {
        this._playTone({
            type: 'sawtooth',
            startFreq: freq * 0.975,
            freq,
            pitchBendTime: 0.032,
            duration,
            vol,
            delay,
            attack: 0.022,
            filterType: 'lowpass',
            filterFreq: Math.min(1850, freq * 2.6),
            filterEndFreq: Math.min(1150, freq * 1.7),
            q: 1.1,
            pan,
            roomSend: 0.38
        });

        this._playTone({
            type: 'triangle',
            startFreq: freq * 0.98,
            freq,
            pitchBendTime: 0.028,
            duration,
            vol: vol * 0.8,
            delay,
            attack: 0.016,
            filterFreq: 1600,
            pan,
            roomSend: 0.3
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

        // Fin de niveau standard : cadence lounge élégante Do4 - Mi4 - Sol4 - Do5 + 3 pièces
        const notes = [261.63, 329.63, 392.00, 523.25];
        notes.forEach((freq, i) => {
            const delay = i * 0.065;
            const isLast = i === notes.length - 1;
            const pan = -0.22 + i * 0.15;

            this._playVibraphoneNote(freq, isLast ? 0.45 : 0.24, isLast ? 0.085 : 0.065, delay, pan);
            if (isLast) {
                this._playWarmBrass(freq * 0.5, 0.42, 0.065, delay, 0);
            }
        });

        this._playGoldCoin(1280, 0.045, 0.20, -0.2);
        this._playGoldCoin(1420, 0.050, 0.27, 0.18);
        this._playGoldCoin(1560, 0.055, 0.35, 0.0);
    }

    playNewRecord() {
        const ctx = this.ensureContext();
        if (!ctx) return;

        // 1. Verrouillage mécanique des 3 rouleaux (jetons + vibraphone médium Sol4 - Si4 - Ré5)
        const reels = [392.00, 493.88, 587.33];
        reels.forEach((freq, i) => {
            const delay = i * 0.07;
            const pan = (i - 1) * 0.4;
            this._playPokerChipClack(0.085, delay, pan, 0.95 + i * 0.08);
            this._playVibraphoneNote(freq, 0.32, 0.08, delay + 0.01, pan);
        });

        // 2. Fanfare cuivrée Vegas chaleureuse (plage médium Sol4 -> Sol5)
        const fanfare = [
            { freq: 392.00, delay: 0.21, dur: 0.22, pan: -0.32 },
            { freq: 493.88, delay: 0.28, dur: 0.22, pan: -0.14 },
            { freq: 587.33, delay: 0.35, dur: 0.24, pan: 0.14 },
            { freq: 659.25, delay: 0.43, dur: 0.26, pan: 0.32 },
            { freq: 783.99, delay: 0.52, dur: 0.85, pan: 0.0, final: true }
        ];

        fanfare.forEach((n) => {
            this._playWarmBrass(n.freq, n.dur, n.final ? 0.095 : 0.07, n.delay, n.pan);
            this._playVibraphoneNote(n.freq, n.dur * 1.15, n.final ? 0.095 : 0.068, n.delay, n.pan);
        });

        // 3. Accord final Jackpot Sol Majeur 9 + contrebasse chaude
        this._playTone({
            type: 'sine',
            freq: 98.00,
            duration: 0.95,
            vol: 0.13,
            delay: 0.52,
            attack: 0.02,
            roomSend: 0.25
        });

        const jackpotChord = [196.00, 293.66, 369.99, 440.00, 493.88];
        jackpotChord.forEach((freq, idx) => {
            const pan = -0.45 + (idx / (jackpotChord.length - 1)) * 0.9;
            this._playWarmBrass(freq, 0.88, 0.052, 0.52, pan);
        });

        // 4. Cascade naturelle de 14 pièces d'or dans le bac (registre chaud 1150 - 1650 Hz)
        const coinCount = 14;
        for (let i = 0; i < coinCount; i++) {
            const progress = i / (coinCount - 1);
            const delay = 0.26 + Math.pow(progress, 1.18) * 0.92;
            const pan = Math.sin(i * 2.2) * 0.68;
            const pitch = 1160 + (i % 5) * 95 + Math.random() * 65;
            const vol = i > coinCount - 4 ? 0.06 : 0.048;
            this._playGoldCoin(pitch, vol, delay, pan);
        }
    }

    playSlotStart() {
        const ctx = this.ensureContext();
        if (!ctx) return;

        // Coin drop + mechanical lever pull + rising spin whoosh
        this._playGoldCoin(1340, 0.065, 0, -0.25);
        this._playGoldCoin(1680, 0.055, 0.06, 0.25);
        this._playPokerChipClack(0.095, 0.04, 0, 0.85);

        const now = ctx.currentTime + 0.05;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.26);

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(900, now);
        filter.frequency.exponentialRampToValueAtTime(2400, now + 0.26);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.075, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

        osc.connect(filter);
        filter.connect(gain);
        this._routeNode(gain, { pan: 0 });
        osc.start(now);
        osc.stop(now + 0.3);
    }

    playSlotTick(reelIndex = 1) {
        const ctx = this.ensureContext();
        if (!ctx) return;

        const pan = (reelIndex - 1) * 0.35;
        const baseFreq = 720 + reelIndex * 75;
        this._playTone({
            type: 'triangle',
            freq: this._vary(baseFreq, 0.03),
            endFreq: baseFreq * 0.72,
            duration: 0.028,
            vol: 0.022,
            attack: 0.002,
            pan
        });
    }

    playSlotStop(reelIndex = 1, isPerfect = false, isFever = false) {
        const ctx = this.ensureContext();
        if (!ctx) return;

        const pan = (reelIndex - 1) * 0.38;
        this._playPokerChipClack(0.11, 0, pan, 0.92 + reelIndex * 0.08);

        const notes = [392.00, 493.88, 587.33];
        const freq = notes[reelIndex % notes.length];
        this._playVibraphoneNote(freq, isPerfect ? 0.36 : 0.24, isPerfect ? 0.095 : 0.075, 0.01, pan);

        if (isPerfect) {
            this._playTone({
                type: 'sine',
                freq: freq * 2,
                duration: 0.26,
                vol: 0.065,
                delay: 0.03,
                attack: 0.004,
                pan
            });
            this._playCoinShimmer(freq * 2.5, 0.028, 0.2, 0.04, pan);
        }

        if (isFever) {
            // Tension rising shimmer when 2 reels match!
            this._playTone({
                type: 'triangle',
                freq: 523.25,
                endFreq: 783.99,
                duration: 0.32,
                vol: 0.06,
                delay: 0.06,
                attack: 0.01,
                roomSend: 0.2
            });
        }
    }

    playSlotWin(tier = 'pair') {
        const ctx = this.ensureContext();
        if (!ctx) return;

        if (tier === 'jackpot') {
            this.playNewRecord();
            return;
        }

        if (tier === 'triple') {
            const fanfare = [
                { freq: 392.00, delay: 0.0, dur: 0.2, pan: -0.3 },
                { freq: 493.88, delay: 0.08, dur: 0.2, pan: -0.1 },
                { freq: 587.33, delay: 0.16, dur: 0.24, pan: 0.15 },
                { freq: 783.99, delay: 0.25, dur: 0.55, pan: 0.0, final: true }
            ];
            fanfare.forEach((n) => {
                this._playWarmBrass(n.freq, n.dur, n.final ? 0.09 : 0.068, n.delay, n.pan);
                this._playVibraphoneNote(n.freq, n.dur * 1.1, n.final ? 0.09 : 0.065, n.delay, n.pan);
            });
            for (let i = 0; i < 8; i++) {
                this._playGoldCoin(1200 + (i % 4) * 110, 0.05, 0.12 + i * 0.065, Math.sin(i * 1.7) * 0.5);
            }
            return;
        }

        // 'pair' or 'lucky'
        this._playVibraphoneNote(440.00, 0.22, 0.07, 0.0, -0.2);
        this._playVibraphoneNote(554.37, 0.34, 0.08, 0.08, 0.2);
        this._playGoldCoin(1320, 0.05, 0.1, -0.15);
        this._playGoldCoin(1560, 0.055, 0.18, 0.15);
    }

    playSlotLose() {
        const ctx = this.ensureContext();
        if (!ctx) return;

        const notes = [246.94, 220.00, 185.00];
        notes.forEach((freq, i) => {
            this._playTone({
                type: 'triangle',
                freq,
                endFreq: freq * 0.94,
                duration: 0.16,
                vol: 0.055,
                delay: i * 0.1,
                filterFreq: 950,
                attack: 0.008
            });
        });
    }
}

export const soundFX = new SoundFXManager();