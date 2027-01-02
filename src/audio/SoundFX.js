import { cgSDK } from '../sdk/crazygames.js';

function m2f(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
}

// 3 musiques complètes (16 mesures A + B chacune) pour varier l'ambiance fil des étages
const MUSIC_TRACKS = [
    // TRACK 0 (Floors 1–5 & Bonus 1) : "Velvet Swing" — Cozy Jazz Lounge (Fa Majeur / Ré mineur, 104 BPM)
    {
        id: 'velvet_swing',
        bpm: 104,
        swing: 0.13,
        leadTimbre: 'vibe',
        bassPattern: 'walking',
        hubCutoff: 960,
        runCutoff: 2450,
        bars: [
            // Section A (8 mesures : groove feutré + petites réponses vibraphone)
            { bass: [41, 45, 48, 50], chord: [57, 60, 64, 67], pad: [53, 60, 64], mel: [[2, 69, 2], [4, 72, 3]] },
            { bass: [38, 41, 45, 43], chord: [53, 57, 60, 64], pad: [50, 57, 64], mel: [[3, 67, 2], [5, 65, 3]] },
            { bass: [43, 46, 50, 48], chord: [58, 62, 65, 69], pad: [55, 58, 65], mel: [[0, 69, 2], [2, 67, 2], [4, 65, 3]] },
            { bass: [36, 40, 43, 46], chord: [52, 58, 62, 69], pad: [48, 58, 64], mel: [[2, 64, 2], [5, 67, 3]] },
            { bass: [45, 48, 52, 43], chord: [55, 60, 64, 67], pad: [57, 60, 67], mel: [[0, 72, 3], [3, 71, 1], [4, 69, 3]] },
            { bass: [38, 42, 45, 48], chord: [54, 60, 63, 69], pad: [50, 60, 66], mel: [[2, 66, 2], [4, 69, 3]] },
            { bass: [43, 46, 50, 41], chord: [58, 62, 65, 69], pad: [55, 62, 65], mel: [[1, 74, 2], [3, 72, 2], [5, 69, 3]] },
            { bass: [36, 43, 46, 40], chord: [53, 58, 62, 67], pad: [48, 58, 64], mel: [[0, 67, 4]] },
            // Section B (8 mesures : belle mélodie chaleureuse Bbmaj9 -> Bbm6 -> Am7 -> Dm9)
            { bass: [34, 38, 41, 45], chord: [53, 57, 60, 62], pad: [46, 57, 62], mel: [[0, 77, 3], [3, 74, 2], [5, 72, 3]] },
            { bass: [34, 37, 41, 44], chord: [53, 56, 58, 62], pad: [46, 56, 62], mel: [[0, 74, 3], [3, 72, 2], [5, 70, 3]] },
            { bass: [45, 43, 40, 36], chord: [55, 60, 64, 67], pad: [57, 60, 64], mel: [[0, 72, 3], [4, 69, 3]] },
            { bass: [38, 41, 45, 40], chord: [53, 57, 60, 64], pad: [50, 57, 60], mel: [[1, 67, 2], [3, 65, 4]] },
            { bass: [43, 45, 46, 50], chord: [58, 62, 65, 69], pad: [55, 58, 65], mel: [[0, 65, 2], [2, 69, 2], [4, 72, 3]] },
            { bass: [36, 40, 43, 46], chord: [52, 58, 62, 67], pad: [48, 58, 64], mel: [[0, 74, 2], [2, 76, 2], [4, 72, 3]] },
            { bass: [41, 45, 48, 45], chord: [57, 60, 64, 67], pad: [53, 60, 64], mel: [[0, 69, 5]] },
            { bass: [43, 36, 40, 43], chord: [55, 58, 62, 64], pad: [48, 55, 62], mel: [[4, 67, 2], [6, 69, 2]] }
        ]
    },
    // TRACK 1 (Floors 6–10 & Bonus 2) : "Sapphire Groove" — Cool Bossa-Chill Nocturne (Mi mineur / Sol Majeur, 112 BPM)
    {
        id: 'sapphire_groove',
        bpm: 112,
        swing: 0.04,
        leadTimbre: 'marimba',
        bassPattern: 'bossa',
        hubCutoff: 1050,
        runCutoff: 2650,
        bars: [
            // Section A (arpèges Rhodes cristallins & marimba aérien)
            { bass: [40, 40, 47, 45], chord: [55, 59, 62, 66], pad: [52, 59, 66], mel: [[0, 71, 2], [3, 74, 2], [6, 78, 2]] },
            { bass: [33, 33, 40, 38], chord: [55, 59, 60, 64], pad: [45, 55, 64], mel: [[1, 76, 3], [5, 72, 3]] },
            { bass: [38, 38, 45, 42], chord: [55, 57, 60, 64], pad: [50, 57, 64], mel: [[0, 74, 2], [3, 72, 2], [5, 69, 3]] },
            { bass: [31, 31, 38, 35], chord: [54, 59, 62, 66], pad: [43, 54, 62], mel: [[0, 71, 5]] },
            { bass: [36, 36, 43, 40], chord: [55, 59, 62, 64], pad: [48, 55, 64], mel: [[2, 76, 2], [4, 74, 2], [6, 71, 2]] },
            { bass: [33, 33, 40, 36], chord: [55, 57, 60, 64], pad: [45, 57, 64], mel: [[0, 72, 3], [4, 69, 3]] },
            { bass: [35, 35, 42, 39], chord: [54, 57, 62, 66], pad: [47, 54, 62], mel: [[1, 71, 2], [3, 74, 2], [5, 73, 3]] },
            { bass: [40, 40, 47, 43], chord: [55, 59, 62, 66], pad: [52, 59, 64], mel: [[0, 71, 4]] },
            // Section B (montée lumineuse Cmaj9 -> D6/9 -> Bm7 -> Em9)
            { bass: [36, 36, 43, 40], chord: [55, 59, 62, 64], pad: [48, 59, 64], mel: [[0, 79, 3], [3, 78, 2], [5, 76, 3]] },
            { bass: [38, 38, 45, 42], chord: [54, 57, 59, 64], pad: [50, 57, 64], mel: [[0, 78, 3], [3, 76, 2], [5, 74, 3]] },
            { bass: [35, 35, 42, 38], chord: [54, 57, 62, 66], pad: [47, 57, 62], mel: [[0, 74, 3], [4, 71, 3]] },
            { bass: [40, 40, 47, 43], chord: [55, 59, 62, 66], pad: [52, 59, 66], mel: [[1, 74, 2], [3, 76, 4]] },
            { bass: [33, 33, 40, 43], chord: [55, 57, 60, 64], pad: [45, 55, 60], mel: [[0, 76, 2], [2, 74, 2], [4, 72, 3]] },
            { bass: [35, 35, 42, 45], chord: [54, 57, 62, 66], pad: [47, 54, 62], mel: [[0, 74, 2], [2, 76, 2], [4, 78, 3]] },
            { bass: [36, 36, 43, 40], chord: [55, 59, 64, 66], pad: [48, 59, 66], mel: [[0, 79, 4], [5, 76, 3]] },
            { bass: [35, 35, 42, 39], chord: [54, 57, 63, 66], pad: [47, 57, 63], mel: [[0, 75, 4], [5, 74, 2]] }
        ]
    },
    // TRACK 2 (Floors 11–15 & Bonus 3) : "Royal Penthouse" — Electro-Lounge Grand Heist (Do mineur / Mib Majeur, 118 BPM)
    {
        id: 'royal_penthouse',
        bpm: 118,
        swing: 0.07,
        leadTimbre: 'lead',
        bassPattern: 'penthouse',
        hubCutoff: 1020,
        runCutoff: 2750,
        bars: [
            // Section A (groove feutré impérial Cm9 -> Fm9 -> Bb13 -> Ebmaj9)
            { bass: [36, 48, 43, 46], chord: [55, 58, 62, 63], pad: [48, 55, 63], mel: [[0, 74, 3], [3, 75, 2], [5, 72, 3]] },
            { bass: [29, 41, 36, 39], chord: [56, 60, 63, 67], pad: [41, 56, 63], mel: [[2, 75, 2], [4, 74, 2], [6, 72, 2]] },
            { bass: [34, 46, 41, 43], chord: [56, 62, 65, 67], pad: [46, 58, 65], mel: [[0, 74, 3], [4, 70, 3]] },
            { bass: [39, 51, 46, 43], chord: [55, 58, 62, 65], pad: [51, 58, 65], mel: [[1, 72, 2], [3, 74, 4]] },
            { bass: [32, 44, 39, 43], chord: [55, 60, 63, 67], pad: [44, 56, 63], mel: [[0, 75, 3], [3, 77, 2], [5, 79, 3]] },
            { bass: [29, 41, 36, 39], chord: [56, 60, 63, 67], pad: [41, 56, 60], mel: [[0, 77, 2], [2, 75, 2], [4, 72, 3]] },
            { bass: [31, 43, 38, 41], chord: [53, 59, 63, 65], pad: [43, 55, 62], mel: [[0, 74, 4], [5, 71, 2]] },
            { bass: [36, 48, 43, 39], chord: [55, 58, 62, 63], pad: [48, 55, 62], mel: [[0, 72, 5]] },
            // Section B (envolée mélodique Penthouse Abmaj9 -> Bb6 -> Gm7 -> Cm9)
            { bass: [32, 44, 39, 44], chord: [55, 60, 63, 67], pad: [44, 60, 67], mel: [[0, 79, 3], [3, 77, 2], [5, 75, 3]] },
            { bass: [34, 46, 41, 46], chord: [55, 58, 62, 65], pad: [46, 58, 65], mel: [[0, 77, 3], [3, 75, 2], [5, 74, 3]] },
            { bass: [31, 43, 38, 43], chord: [53, 58, 62, 65], pad: [43, 58, 62], mel: [[0, 75, 2], [2, 74, 2], [4, 70, 3]] },
            { bass: [36, 48, 43, 46], chord: [55, 58, 62, 63], pad: [48, 58, 63], mel: [[0, 72, 3], [4, 75, 3]] },
            { bass: [29, 41, 36, 41], chord: [56, 60, 63, 67], pad: [41, 56, 63], mel: [[0, 77, 2], [2, 79, 2], [4, 80, 3]] },
            { bass: [31, 43, 38, 43], chord: [53, 58, 62, 65], pad: [43, 58, 65], mel: [[0, 79, 2], [2, 77, 2], [4, 74, 3]] },
            { bass: [32, 44, 39, 43], chord: [55, 60, 63, 67], pad: [44, 56, 63], mel: [[0, 75, 4], [5, 72, 3]] },
            { bass: [31, 43, 38, 35], chord: [53, 59, 63, 68], pad: [43, 59, 65], mel: [[0, 74, 4], [5, 71, 2]] }
        ]
    }
];

export function getMusicTrackIndexForLevel(levelId) {
    if (levelId === 'bonus_1') return 0;
    if (levelId === 'bonus_2') return 1;
    if (levelId === 'bonus_3') return 2;
    const num = Number(levelId) || 1;
    if (num <= 5) return 0;
    if (num <= 10) return 1;
    return 2;
}

class SoundFXManager {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.sfxBus = null;
        this.roomBus = null;
        this.compressor = null;
        this.musicBus = null;
        this.musicVolumeGain = null;
        this.musicFilter = null;
        this.noiseBuffer = null;
        this.stepToggle = false;
        this._musicMuted = false;
        this._musicVolume = 1;
        this._sfxVolume = 1;
        this._upgradeCombo = 0;
        this._lastUpgradeAt = 0;
        this._lastSlideAt = 0;
        this._musicWanted = false;
        this._musicInRun = false;
        this._currentTrackIdx = 0;
        this._musicTimer = null;
        this._musicEighthIdx = 0;
        this._nextMusicNoteTime = 0;
        this._gestureUnlocked = false;

        cgSDK.onSettingsChange(() => this.syncMute());
        this._installBrowserHooks();
    }

    _installBrowserHooks() {
        if (typeof window === 'undefined' || typeof document === 'undefined') return;

        const onFirstGesture = () => {
            this._gestureUnlocked = true;
            const ctx = this.ensureContext();
            if (ctx) {
                // Silent 1-frame buffer unlocks WebKit / Safari iOS reliably
                try {
                    const silent = ctx.createBuffer(1, 1, 22050);
                    const src = ctx.createBufferSource();
                    src.buffer = silent;
                    src.connect(ctx.destination);
                    src.start(0);
                } catch {
                    // Ignore unlock buffer error
                }
                if (this._musicWanted) {
                    this._ensureMusicLoop();
                }
            }
            window.removeEventListener('pointerdown', onFirstGesture, true);
            window.removeEventListener('keydown', onFirstGesture, true);
            window.removeEventListener('touchend', onFirstGesture, true);
        };

        window.addEventListener('pointerdown', onFirstGesture, true);
        window.addEventListener('keydown', onFirstGesture, true);
        window.addEventListener('touchend', onFirstGesture, true);

        document.addEventListener('visibilitychange', () => {
            this.syncMute();
        });
    }

    setAudioSettings({ musicMuted, musicVolume, sfxVolume } = {}) {
        if (typeof musicMuted === 'boolean') {
            this._musicMuted = musicMuted;
        }
        if (Number.isFinite(musicVolume)) {
            this._musicVolume = Math.max(0, Math.min(1, musicVolume));
        }
        if (Number.isFinite(sfxVolume)) {
            this._sfxVolume = Math.max(0, Math.min(1, sfxVolume));
        }
        this._applyAudioLevels();
    }

    _applyAudioLevels() {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const effectiveMusicVol = this._musicMuted ? 0 : this._musicVolume;
        if (this.musicVolumeGain) {
            this.musicVolumeGain.gain.setTargetAtTime(effectiveMusicVol, now, 0.02);
        }
        if (this.sfxBus) {
            this.sfxBus.gain.setTargetAtTime(this._sfxVolume, now, 0.02);
        }
        if (this.roomBus) {
            this.roomBus.gain.setTargetAtTime(0.24, now, 0.02);
        }
    }

    syncMute() {
        if (!this.ctx || !this.masterGain) return;
        const hidden = typeof document !== 'undefined' && document.hidden;
        const muted = cgSDK.isMuted() || hidden;
        if (!muted && this.ctx.state === 'suspended' && this._gestureUnlocked) {
            this.ctx.resume().catch(() => {});
        }
        this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.68, this.ctx.currentTime, 0.02);
        this._applyAudioLevels();
        if (!muted && this._musicWanted && !this._musicMuted && this._musicVolume > 0) {
            this._ensureMusicLoop();
        }
    }

    ensureContext() {
        if (!this._gestureUnlocked) {
            return null;
        }
        if (cgSDK.isMuted()) {
            this.syncMute();
            return null;
        }
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
                try {
                    this.ctx = new AudioCtx({ latencyHint: 'playback' });
                } catch {
                    this.ctx = new AudioCtx();
                }

                // Passe-haut doux à 70 Hz pour éviter la vibration/saturation sur haut-parleurs mobiles
                this.highpassFilter = this.ctx.createBiquadFilter();
                this.highpassFilter.type = 'highpass';
                this.highpassFilter.frequency.setValueAtTime(70, this.ctx.currentTime);
                this.highpassFilter.Q.setValueAtTime(0.7, this.ctx.currentTime);

                // Compresseur / limiteur doux pour garder un mix propre sans grésillement
                this.compressor = this.ctx.createDynamicsCompressor();
                this.compressor.threshold.setValueAtTime(-14, this.ctx.currentTime);
                this.compressor.knee.setValueAtTime(24, this.ctx.currentTime);
                this.compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
                this.compressor.attack.setValueAtTime(0.012, this.ctx.currentTime);
                this.compressor.release.setValueAtTime(0.18, this.ctx.currentTime);

                // Marge de sécurité (-3.3 dB) contre le clipping numérique/Bluetooth sur téléphone
                this.masterGain = this.ctx.createGain();
                this.masterGain.gain.setValueAtTime(0.68, this.ctx.currentTime);

                this.highpassFilter.connect(this.compressor);
                this.compressor.connect(this.masterGain);
                this.masterGain.connect(this.ctx.destination);

                // Bus dédié aux effets sonores (contrôlé par sfxVolume)
                this.sfxBus = this.ctx.createGain();
                this.sfxBus.gain.setValueAtTime(this._sfxVolume, this.ctx.currentTime);
                this.sfxBus.connect(this.highpassFilter);

                // Bus d'ambiance feutrée partagé (chaque envoi est pondéré par sfxVolume / musicVolume)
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
                roomFilter.connect(this.highpassFilter);

                // Bus dédié à la musique lounge d'ambiance (filtré doux dans le hub, ouvert en run)
                this.musicFilter = this.ctx.createBiquadFilter();
                this.musicFilter.type = 'lowpass';
                this.musicFilter.frequency.setValueAtTime(this._musicInRun ? 2150 : 820, this.ctx.currentTime);
                this.musicFilter.Q.setValueAtTime(0.55, this.ctx.currentTime);

                this.musicVolumeGain = this.ctx.createGain();
                this.musicVolumeGain.gain.setValueAtTime(
                    this._musicMuted ? 0 : this._musicVolume,
                    this.ctx.currentTime
                );

                this.musicBus = this.ctx.createGain();
                this.musicBus.gain.setValueAtTime(this._musicInRun ? 0.25 : 0.19, this.ctx.currentTime);
                this.musicBus.connect(this.musicFilter);
                this.musicFilter.connect(this.musicVolumeGain);
                this.musicVolumeGain.connect(this.highpassFilter);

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
        return this.sfxBus || this.compressor || this.masterGain || this.ctx?.destination;
    }

    // --- Outils internes de synthèse ---

    _createNoiseBuffer() {
        const duration = 1.0;
        const bufferSize = Math.floor(this.ctx.sampleRate * duration);
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        // Bruit légèrement adouci et normalisé sans écrêtage (max ±0.82)
        let lastOut = 0;
        let maxAbs = 0.001;
        for (let i = 0; i < bufferSize; i++) {
            const white = Math.random() * 2 - 1;
            lastOut = (lastOut + 0.08 * white) / 1.08;
            data[i] = lastOut;
            const a = Math.abs(lastOut);
            if (a > maxAbs) maxAbs = a;
        }
        const norm = 0.82 / maxAbs;
        for (let i = 0; i < bufferSize; i++) {
            data[i] *= norm;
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

        if (this.roomBus && roomSend > 0 && this._sfxVolume > 0) {
            const send = ctx.createGain();
            send.gain.setValueAtTime(roomSend * this._sfxVolume, ctx.currentTime);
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

    // Pas de course adaptés à la matière sous les pieds (bois/feutre, glace, chocolat)
    playStep(surface = 'block') {
        const ctx = this.ensureContext();
        if (!ctx) return;

        this.stepToggle = !this.stepToggle;
        const pitchOffset = this.stepToggle ? 1.045 : 0.955;

        if (surface === 'ice') {
            this._playNoise({
                duration: 0.028,
                vol: 0.026,
                filterType: 'bandpass',
                freq: this._vary(2200 * pitchOffset, 0.05),
                q: 2.4,
                attack: 0.002
            });
            this._playTone({
                type: 'sine',
                freq: this._vary(2750 * pitchOffset, 0.04),
                duration: 0.032,
                vol: 0.011,
                attack: 0.001
            });
            return;
        }

        if (surface === 'chocolate') {
            this._playTone({
                type: 'triangle',
                freq: this._vary(145 * pitchOffset, 0.05),
                endFreq: 82,
                duration: 0.048,
                vol: 0.036,
                filterFreq: 420,
                attack: 0.003
            });
            this._playNoise({
                duration: 0.036,
                vol: 0.024,
                filterType: 'lowpass',
                freq: this._vary(460 * pitchOffset, 0.06),
                q: 0.9,
                attack: 0.003
            });
            return;
        }

        // Impact doux des pieds sur le sol acajou / feutre
        this._playNoise({
            duration: 0.035,
            vol: 0.032,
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

    playSlideTick(kind = 'wall', intensity = 0.5) {
        const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
        if (nowMs - this._lastSlideAt < 95) return;
        this._lastSlideAt = nowMs;

        const ctx = this.ensureContext();
        if (!ctx) return;

        const clamped = Math.max(0.15, Math.min(1, intensity));
        if (kind === 'ice') {
            this._playNoise({
                duration: 0.085,
                vol: 0.032 * clamped,
                filterType: 'bandpass',
                freq: this._vary(2450, 0.07),
                endFreq: 1650,
                q: 2.2,
                attack: 0.008
            });
        } else {
            this._playNoise({
                duration: 0.09,
                vol: 0.026 * clamped,
                filterType: 'bandpass',
                freq: this._vary(920, 0.06),
                endFreq: 680,
                q: 1.6,
                attack: 0.01
            });
        }
    }

    playRunStart() {
        const ctx = this.ensureContext();
        if (!ctx) return;

        const notes = [783.99, 1174.66]; // Sol5 -> Ré6
        notes.forEach((freq, i) => {
            const delay = i * 0.055;
            this._playVibraphoneNote(freq, i === 1 ? 0.28 : 0.16, 0.062, delay, (i - 0.5) * 0.2);
        });
        this._playCoinShimmer(2350, 0.02, 0.14, 0.055);
    }

    playUiClick(accent = false) {
        const ctx = this.ensureContext();
        if (!ctx) return;

        this._playPokerChipClack(accent ? 0.075 : 0.05, 0, 0, accent ? 1.18 : 1.02);
        if (accent) {
            this._playTone({
                type: 'sine',
                freq: 1046.5,
                duration: 0.11,
                vol: 0.035,
                delay: 0.01,
                attack: 0.003
            });
        }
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

        const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
        if (nowMs - this._lastUpgradeAt < 1650) {
            this._upgradeCombo = Math.min(10, this._upgradeCombo + 1);
        } else {
            this._upgradeCombo = 0;
        }
        this._lastUpgradeAt = nowMs;

        const comboPitch = Math.pow(1.042, this._upgradeCombo);

        // Arpège vif et cristallin avec montée en pitch lors des achats consécutifs
        const notes = [659.25, 987.77, 1318.51, 1661.22];
        notes.forEach((baseFreq, i) => {
            const freq = baseFreq * comboPitch;
            const delay = i * 0.052;
            this._playTone({
                type: 'triangle',
                freq,
                duration: 0.24,
                vol: 0.1,
                delay,
                filterFreq: 3400,
                attack: 0.004
            });
            this._playCoinShimmer(freq * 1.5, 0.022, 0.15, delay);
        });
    }

    playOfflineClaim() {
        const ctx = this.ensureContext();
        if (!ctx) return;

        // 1. Pop chaleureux + carillon ascendant au clic sur Récupérer
        this._playTone({
            type: 'sine',
            freq: 196.00,
            endFreq: 110.00,
            duration: 0.24,
            vol: 0.11,
            attack: 0.008
        });

        const chord = [523.25, 659.25, 783.99, 1046.50];
        chord.forEach((freq, i) => {
            const pan = -0.3 + i * 0.2;
            this._playVibraphoneNote(freq, 0.42, 0.075, i * 0.045, pan);
            this._playCoinShimmer(freq * 1.5, 0.022, 0.18, i * 0.045 + 0.01, pan);
        });

        // 2. Cascade de pièces en stéréo synchronisée avec l'arrivée dans le HUD en haut à gauche
        const coinCount = 14;
        for (let i = 0; i < coinCount; i++) {
            const progress = i / (coinCount - 1);
            const delay = 0.36 + progress * 0.72;
            const pan = -0.55 + Math.sin(i * 1.8) * 0.28;
            const pitch = 1180 + (i % 6) * 95 + progress * 220;
            this._playGoldCoin(pitch, 0.052, delay, pan);
        }

        // 3. Tintement final de clôture quand le compteur atteint le total
        this._playVibraphoneNote(1046.50, 0.48, 0.08, 1.08, -0.35);
    }

    playFloorMaxed() {
        const ctx = this.ensureContext();
        if (!ctx) return;
        this._upgradeCombo = 0;

        // 1. Arpège royal scintillant (Do5 -> Mi5 -> Sol5 -> Si5 -> Ré6 -> Sol6)
        const sparkleRun = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
        sparkleRun.forEach((freq, i) => {
            const delay = i * 0.055;
            const pan = -0.45 + (i / (sparkleRun.length - 1)) * 0.9;
            this._playVibraphoneNote(freq, 0.34, 0.075, delay, pan);
            this._playCoinShimmer(freq * 1.5, 0.024, 0.16, delay + 0.01);
        });

        // 2. Accord triomphant Cmaj9 cuivres + contrebasse chaude
        this._playTone({
            type: 'sine',
            freq: 130.81,
            duration: 1.05,
            vol: 0.135,
            delay: 0.32,
            attack: 0.02,
            roomSend: 0.28
        });

        const royalChord = [261.63, 329.63, 392.00, 493.88, 587.33];
        royalChord.forEach((freq, idx) => {
            const pan = -0.45 + (idx / (royalChord.length - 1)) * 0.9;
            this._playWarmBrass(freq, 0.96, 0.058, 0.32, pan);
            this._playVibraphoneNote(freq * 2, 0.65, 0.045, 0.35 + idx * 0.02, pan);
        });

        // 3. Pluie généreuse de pièces d'or
        for (let i = 0; i < 12; i++) {
            const delay = 0.28 + i * 0.068;
            const pan = Math.sin(i * 1.9) * 0.62;
            this._playGoldCoin(1240 + (i % 5) * 105, 0.054, delay, pan);
        }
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

    // --- 3 Musiques Lounge / Casino Chic (Horloge Web Audio Lookahead précise) ---

    startMusic(inRun = false, levelId = null) {
        if (levelId !== null && levelId !== undefined) {
            this.setMusicTrackForFloor(levelId);
        }
        this._musicWanted = true;
        this.setMusicIntensity(inRun);
        this._ensureMusicLoop();
    }

    setMusicTrackForFloor(levelId) {
        const nextIdx = getMusicTrackIndexForLevel(levelId);
        if (nextIdx === this._currentTrackIdx) return;

        this._currentTrackIdx = nextIdx;
        this._musicEighthIdx = 0;

        if (this.ctx && this.musicBus && this.musicFilter) {
            const now = this.ctx.currentTime;
            const track = MUSIC_TRACKS[this._currentTrackIdx] || MUSIC_TRACKS[0];
            const targetGain = this._musicInRun ? 0.24 : 0.185;
            const targetCutoff = this._musicInRun ? track.runCutoff : track.hubCutoff;

            this.musicBus.gain.cancelScheduledValues(now);
            this.musicBus.gain.setTargetAtTime(0.03, now, 0.06);
            this.musicBus.gain.setTargetAtTime(targetGain, now + 0.14, 0.22);
            this.musicFilter.frequency.setTargetAtTime(targetCutoff, now + 0.08, 0.28);
            this._nextMusicNoteTime = Math.max(this._nextMusicNoteTime, now + 0.12);
        }
    }

    setMusicIntensity(inRun) {
        const next = Boolean(inRun);
        this._musicInRun = next;
        if (this.ctx && this.musicFilter && this.musicBus) {
            const track = MUSIC_TRACKS[this._currentTrackIdx] || MUSIC_TRACKS[0];
            const now = this.ctx.currentTime;
            this.musicFilter.frequency.setTargetAtTime(next ? track.runCutoff : track.hubCutoff, now, 0.32);
            this.musicBus.gain.setTargetAtTime(next ? 0.24 : 0.185, now, 0.32);
        }
    }

    _ensureMusicLoop() {
        if (this._musicTimer || !this._musicWanted) return;
        if (this.ctx) {
            this._nextMusicNoteTime = Math.max(this._nextMusicNoteTime, this.ctx.currentTime + 0.08);
        }

        const isDesktop = cgSDK.getDeviceType() === 'desktop';
        const LOOKAHEAD_SEC = isDesktop ? 0.18 : 0.28;
        const SCHEDULER_MS = isDesktop ? 50 : 60;

        const scheduler = () => {
            if (!this._musicWanted) {
                clearInterval(this._musicTimer);
                this._musicTimer = null;
                return;
            }
            const hidden = typeof document !== 'undefined' && document.hidden;
            if (
                hidden ||
                cgSDK.isMuted() ||
                this._musicMuted ||
                this._musicVolume <= 0 ||
                !this.ctx ||
                this.ctx.state !== 'running' ||
                !this.musicBus
            ) {
                if (this.ctx) {
                    this._nextMusicNoteTime = this.ctx.currentTime + 0.08;
                }
                return;
            }

            const now = this.ctx.currentTime;
            if (this._nextMusicNoteTime < now - 0.12) {
                this._nextMusicNoteTime = now + 0.04;
            }

            const track = MUSIC_TRACKS[this._currentTrackIdx] || MUSIC_TRACKS[0];
            const totalSteps = track.bars.length * 8;
            const baseEighthSec = (60 / track.bpm) * 0.5;

            while (this._nextMusicNoteTime < now + LOOKAHEAD_SEC) {
                const stepIdx = this._musicEighthIdx % totalSteps;
                const isOffbeat = stepIdx % 2 === 1;
                const stepDurSec = isOffbeat
                    ? baseEighthSec * (1 - track.swing)
                    : baseEighthSec * (1 + track.swing);

                this._scheduleTrackEighth(track, stepIdx, this._nextMusicNoteTime, baseEighthSec);

                this._nextMusicNoteTime += stepDurSec;
                this._musicEighthIdx = (stepIdx + 1) % totalSteps;
            }
        };

        this._musicTimer = setInterval(scheduler, SCHEDULER_MS);
    }

    _connectToMusic(node, pan = 0, roomSend = 0, when = 0) {
        if (!this.ctx || !this.musicBus) return;
        let out = node;
        if (pan !== 0 && typeof this.ctx.createStereoPanner === 'function') {
            const panner = this.ctx.createStereoPanner();
            panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), when);
            out.connect(panner);
            out = panner;
        }
        out.connect(this.musicBus);

        if (this.roomBus && roomSend > 0 && !this._musicMuted && this._musicVolume > 0) {
            const send = this.ctx.createGain();
            send.gain.setValueAtTime(roomSend * this._musicVolume, when);
            out.connect(send);
            send.connect(this.roomBus);
        }
    }

    _synthElectricPiano(when, freq, dur, vol, pan = 0) {
        const ctx = this.ctx;
        const out = ctx.createGain();
        out.gain.setValueAtTime(0.0001, when);
        out.gain.linearRampToValueAtTime(vol, when + 0.016);
        out.gain.exponentialRampToValueAtTime(vol * 0.42, when + Math.min(0.28, dur * 0.4));
        out.gain.exponentialRampToValueAtTime(0.0001, when + dur);

        // Fondamentale chaude
        const osc1 = ctx.createOscillator();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(freq, when);
        osc1.connect(out);

        // 2e harmonique douce pour le grain Rhodes
        const osc2 = ctx.createOscillator();
        const g2 = ctx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(freq * 2, when);
        g2.gain.setValueAtTime(0.22, when);
        g2.gain.exponentialRampToValueAtTime(0.02, when + Math.min(0.32, dur * 0.5));
        osc2.connect(g2);
        g2.connect(out);

        // Petit "tine" cristallin très court à l'attaque
        const oscTine = ctx.createOscillator();
        const gTine = ctx.createGain();
        oscTine.type = 'sine';
        oscTine.frequency.setValueAtTime(freq * 4, when);
        gTine.gain.setValueAtTime(0.055, when);
        gTine.gain.exponentialRampToValueAtTime(0.0005, when + 0.075);
        oscTine.connect(gTine);
        gTine.connect(out);

        this._connectToMusic(out, pan, 0.24, when);
        osc1.start(when);
        osc2.start(when);
        oscTine.start(when);
        const stopAt = when + dur + 0.03;
        osc1.stop(stopAt);
        osc2.stop(stopAt);
        oscTine.stop(when + 0.09);
    }

    _synthAcousticBass(when, freq, dur, vol) {
        const ctx = this.ctx;
        const out = ctx.createGain();
        out.gain.setValueAtTime(0.0001, when);
        out.gain.linearRampToValueAtTime(vol, when + 0.014);
        out.gain.exponentialRampToValueAtTime(0.0001, when + dur);

        // Corps boisé filtré avec enveloppe dynamique de pincement
        const tri = ctx.createOscillator();
        tri.type = 'triangle';
        tri.frequency.setValueAtTime(freq, when);

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.Q.setValueAtTime(0.9, when);
        lp.frequency.setValueAtTime(Math.min(540, freq * 5.2), when);
        lp.frequency.exponentialRampToValueAtTime(Math.max(130, freq * 2.1), when + Math.min(0.2, dur * 0.6));

        tri.connect(lp);
        lp.connect(out);

        // Assise sub ronde
        const sub = ctx.createOscillator();
        const subG = ctx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(freq, when);
        subG.gain.setValueAtTime(0.55, when);
        sub.connect(subG);
        subG.connect(out);

        this._connectToMusic(out, 0, 0.06, when);
        tri.start(when);
        sub.start(when);
        tri.stop(when + dur + 0.03);
        sub.stop(when + dur + 0.03);
    }

    _synthWarmPad(when, midiNotes, dur, vol) {
        const ctx = this.ctx;
        midiNotes.forEach((m, idx) => {
            const freq = m2f(m);
            const pan = -0.38 + (idx / Math.max(1, midiNotes.length - 1)) * 0.76;
            const osc = ctx.createOscillator();
            const lp = ctx.createBiquadFilter();
            const g = ctx.createGain();

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq + (idx % 2 === 0 ? 0.45 : -0.45), when);

            lp.type = 'lowpass';
            lp.frequency.setValueAtTime(880, when);

            g.gain.setValueAtTime(0.0001, when);
            g.gain.linearRampToValueAtTime(vol, when + Math.min(0.42, dur * 0.35));
            g.gain.exponentialRampToValueAtTime(0.0001, when + dur);

            osc.connect(lp);
            lp.connect(g);
            this._connectToMusic(g, pan, 0.32, when);
            osc.start(when);
            osc.stop(when + dur + 0.04);
        });
    }

    _synthMellowLead(when, freq, dur, vol, timbre = 'vibe', pan = 0.12) {
        const ctx = this.ctx;

        if (timbre === 'marimba') {
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.0001, when);
            g.gain.linearRampToValueAtTime(vol, when + 0.006);
            g.gain.exponentialRampToValueAtTime(0.0001, when + Math.min(dur, 0.62));

            const o1 = ctx.createOscillator();
            o1.type = 'sine';
            o1.frequency.setValueAtTime(freq, when);
            o1.connect(g);

            const o2 = ctx.createOscillator();
            const g2 = ctx.createGain();
            o2.type = 'sine';
            o2.frequency.setValueAtTime(freq * 3.98, when);
            g2.gain.setValueAtTime(0.16, when);
            g2.gain.exponentialRampToValueAtTime(0.001, when + 0.055);
            o2.connect(g2);
            g2.connect(g);

            this._connectToMusic(g, pan, 0.34, when);
            o1.start(when);
            o2.start(when);
            o1.stop(when + dur + 0.03);
            o2.stop(when + 0.07);
            return;
        }

        if (timbre === 'lead') {
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.0001, when);
            g.gain.linearRampToValueAtTime(vol * 0.85, when + 0.026);
            g.gain.exponentialRampToValueAtTime(0.0001, when + dur);

            const osc = ctx.createOscillator();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(freq * 0.992, when);
            osc.frequency.exponentialRampToValueAtTime(freq, when + 0.025);

            const sub = ctx.createOscillator();
            sub.type = 'triangle';
            sub.frequency.setValueAtTime(freq, when);

            const lp = ctx.createBiquadFilter();
            lp.type = 'lowpass';
            lp.Q.setValueAtTime(1.5, when);
            lp.frequency.setValueAtTime(Math.min(1850, freq * 2.4), when);
            lp.frequency.exponentialRampToValueAtTime(Math.max(520, freq * 1.15), when + dur);

            osc.connect(lp);
            sub.connect(lp);
            lp.connect(g);

            this._connectToMusic(g, pan, 0.38, when);
            osc.start(when);
            sub.start(when);
            osc.stop(when + dur + 0.03);
            sub.stop(when + dur + 0.03);
            return;
        }

        // 'vibe' (Vibraphone jazz chaleureux avec léger chorus naturel)
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, when);
        g.gain.linearRampToValueAtTime(vol, when + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, when + dur);

        const oA = ctx.createOscillator();
        const oB = ctx.createOscillator();
        oA.type = 'sine';
        oB.type = 'sine';
        oA.frequency.setValueAtTime(freq - 0.9, when);
        oB.frequency.setValueAtTime(freq + 0.9, when);

        const gB = ctx.createGain();
        gB.gain.setValueAtTime(0.75, when);
        oA.connect(g);
        oB.connect(gB);
        gB.connect(g);

        this._connectToMusic(g, pan, 0.42, when);
        oA.start(when);
        oB.start(when);
        oA.stop(when + dur + 0.03);
        oB.stop(when + dur + 0.03);
    }

    _synthSoftDrum(when, kind) {
        const ctx = this.ctx;
        if (kind === 'kick') {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(106, when);
            osc.frequency.exponentialRampToValueAtTime(46, when + 0.095);
            g.gain.setValueAtTime(0.0001, when);
            g.gain.linearRampToValueAtTime(0.085, when + 0.005);
            g.gain.exponentialRampToValueAtTime(0.0001, when + 0.14);
            osc.connect(g);
            this._connectToMusic(g, 0, 0, when);
            osc.start(when);
            osc.stop(when + 0.16);
            return;
        }

        if (kind === 'rim') {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(415, when);
            osc.frequency.exponentialRampToValueAtTime(250, when + 0.028);
            g.gain.setValueAtTime(0.0001, when);
            g.gain.linearRampToValueAtTime(0.028, when + 0.002);
            g.gain.exponentialRampToValueAtTime(0.0001, when + 0.035);
            osc.connect(g);
            this._connectToMusic(g, -0.1, 0.14, when);
            osc.start(when);
            osc.stop(when + 0.045);
            return;
        }

        if (!this.noiseBuffer) return;
        const isOpen = kind === 'openhat';
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;

        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(isOpen ? 5600 : 6500, when);
        bp.Q.setValueAtTime(2.0, when);

        const g = ctx.createGain();
        const dur = isOpen ? 0.09 : 0.042;
        g.gain.setValueAtTime(0.0001, when);
        g.gain.linearRampToValueAtTime(isOpen ? 0.017 : 0.011, when + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0001, when + dur);

        src.connect(bp);
        bp.connect(g);
        this._connectToMusic(g, 0.12, 0.06, when);
        src.start(when, Math.random() * 0.45, dur + 0.02);
    }

    _scheduleTrackEighth(track, stepIdx, when, eighthSec) {
        const barIdx = Math.floor(stepIdx / 8) % track.bars.length;
        const stepInBar = stepIdx % 8; // 0..7 croches dans la mesure 4/4
        const bar = track.bars[barIdx];
        const barDur = eighthSec * 8;

        // 1. Nappe douce en arrière-plan au début de chaque mesure
        if (stepInBar === 0 && bar.pad) {
            this._synthWarmPad(when, bar.pad, barDur * 0.98, 0.016);
        }

        // 2. Basse selon le style de la piste
        if (track.bassPattern === 'bossa') {
            // Groove bossa syncopé (croches 0, 3, 4, 6)
            const bossaMap = { 0: [0, 1.4], 3: [1, 0.48], 4: [2, 0.95], 6: [3, 0.9] };
            const hit = bossaMap[stepInBar];
            if (hit) {
                this._synthAcousticBass(when, m2f(bar.bass[hit[0]]), eighthSec * hit[1] * 1.8, 0.145);
            }
        } else if (track.bassPattern === 'penthouse') {
            // Groove octave lounge entraînant (0, 2, 3, 4, 6)
            const pentMap = { 0: [0, 0.95, 0.15], 2: [1, 0.45, 0.11], 3: [0, 0.45, 0.1], 4: [2, 0.95, 0.14], 6: [3, 0.9, 0.13] };
            const hit = pentMap[stepInBar];
            if (hit) {
                this._synthAcousticBass(when, m2f(bar.bass[hit[0]]), eighthSec * hit[1] * 1.8, hit[2]);
            }
        } else {
            // Walking bass jazz souple sur les 4 noires + petite note d'approche occasionnelle sur 7
            if (stepInBar % 2 === 0) {
                const beat = stepInBar >> 1;
                this._synthAcousticBass(when, m2f(bar.bass[beat]), eighthSec * 1.85, beat === 0 ? 0.15 : 0.125);
            } else if (stepInBar === 7 && barIdx % 2 === 1) {
                this._synthAcousticBass(when, m2f(bar.bass[3] + 1), eighthSec * 0.85, 0.085);
            }
        }

        // 3. Comping Rhodes (accords riches ou arpèges fluides selon la piste)
        if (track.bassPattern === 'bossa') {
            // Arpège cristallin + accord syncopé bossa
            if (stepInBar === 0 || stepInBar === 3 || stepInBar === 6) {
                const dur = stepInBar === 3 ? eighthSec * 2.4 : eighthSec * 2.6;
                const vol = stepInBar === 0 ? 0.038 : 0.03;
                bar.chord.forEach((m, i) => {
                    const pan = -0.28 + (i / Math.max(1, bar.chord.length - 1)) * 0.56;
                    this._synthElectricPiano(when + i * 0.014, m2f(m), dur, vol, pan);
                });
            }
        } else if (track.bassPattern === 'penthouse') {
            if (stepInBar === 0 || stepInBar === 3 || stepInBar === 5) {
                const isStab = stepInBar === 3;
                const dur = isStab ? eighthSec * 1.2 : eighthSec * 2.8;
                const vol = stepInBar === 0 ? 0.04 : 0.03;
                bar.chord.forEach((m, i) => {
                    const pan = -0.3 + (i / Math.max(1, bar.chord.length - 1)) * 0.6;
                    this._synthElectricPiano(when + i * 0.01, m2f(m), dur, vol, pan);
                });
            }
        } else if (stepInBar === 0 || stepInBar === 5) {
            const isSync = stepInBar === 5;
            const dur = isSync ? eighthSec * 2.4 : eighthSec * 4.4;
            const vol = isSync ? 0.031 : 0.041;
            bar.chord.forEach((m, i) => {
                const pan = -0.28 + (i / Math.max(1, bar.chord.length - 1)) * 0.56;
                this._synthElectricPiano(when + i * 0.016, m2f(m), dur, vol, pan);
            });
        }

        // 4. Mélodie principale A/B avec respirations naturelles
        if (Array.isArray(bar.mel)) {
            for (let i = 0; i < bar.mel.length; i++) {
                const [melStep, midiNote, lenEighths] = bar.mel[i];
                if (melStep === stepInBar) {
                    const dur = Math.max(0.18, lenEighths * eighthSec * 1.05);
                    const pan = Math.sin((barIdx * 3 + melStep) * 0.7) * 0.24;
                    const melVol = this._musicInRun ? 0.056 : 0.044;
                    this._synthMellowLead(when, m2f(midiNote), dur, melVol, track.leadTimbre, pan);
                }
            }
        }

        // 5. Percussions feutrées (très discrètes au Hub, groove complet en Run)
        if (this._musicInRun) {
            if (stepInBar === 0 || (track.bassPattern !== 'walking' && stepInBar === 5)) {
                this._synthSoftDrum(when, 'kick');
            }
            if (stepInBar === 4 || (track.bassPattern === 'bossa' && stepInBar === 3)) {
                this._synthSoftDrum(when, 'rim');
            }
            this._synthSoftDrum(when, stepInBar === 2 || stepInBar === 6 ? 'openhat' : 'hat');
        } else if (stepInBar === 4 && barIdx % 2 === 0) {
            this._synthSoftDrum(when, 'rim');
        }
    }

    playPlinkoDrop() {
        const ctx = this.ensureContext();
        if (!ctx) return;

        this._playPokerChipClack(0.11, 0, 0, 1.15);
        this._playGoldCoin(1480, 0.055, 0.02, 0);
        this._playTone({
            type: 'sine',
            freq: 520,
            endFreq: 210,
            duration: 0.18,
            vol: 0.065,
            delay: 0.02,
            attack: 0.004
        });
    }

    playPlinkoPeg(rowIndex = 0, totalRows = 8) {
        const ctx = this.ensureContext();
        if (!ctx) return;

        const ratio = Math.max(0, Math.min(1, rowIndex / Math.max(1, totalRows - 1)));
        const freq = this._vary(392 * Math.pow(2, ratio * 0.92), 0.025);
        const pan = (Math.random() - 0.5) * 0.55;

        this._playTone({
            type: 'sine',
            freq,
            duration: 0.095,
            vol: 0.065 + ratio * 0.025,
            attack: 0.002,
            pan,
            roomSend: 0.22
        });
        this._playTone({
            type: 'triangle',
            freq: freq * 2.0,
            duration: 0.055,
            vol: 0.022,
            attack: 0.001,
            pan
        });
    }

    playPlinkoWin(multiplier = 5) {
        const ctx = this.ensureContext();
        if (!ctx) return;

        if (multiplier >= 50) {
            this.playNewRecord();
            return;
        }
        if (multiplier >= 30) {
            this.playSlotWin('triple');
            return;
        }
        this.playSlotWin('pair');
    }

    playVipAscend(tier = 1, isMax = false) {
        const ctx = this.ensureContext();
        if (!ctx) return;

        if (isMax) {
            this.playNewRecord();
            this._playWarmBrass(523.25, 0.9, 0.08, 0.15, -0.3);
            this._playWarmBrass(783.99, 0.95, 0.085, 0.3, 0.3);
            return;
        }

        const shift = Math.pow(1.03, Math.max(0, tier - 1));
        const notes = [392.00, 493.88, 587.33, 783.99].map((f) => f * shift);
        notes.forEach((freq, i) => {
            const delay = i * 0.075;
            const pan = -0.35 + i * 0.23;
            this._playVibraphoneNote(freq, i === 3 ? 0.55 : 0.28, 0.085, delay, pan);
            this._playWarmBrass(freq * 0.5, i === 3 ? 0.55 : 0.24, 0.055, delay, pan);
        });
        for (let i = 0; i < 6; i++) {
            this._playGoldCoin(1250 + i * 90, 0.05, 0.14 + i * 0.06, Math.sin(i * 1.6) * 0.5);
        }
    }
}

export const soundFX = new SoundFXManager();