import Phaser from 'phaser';
import { CoinPlayer } from '../entities/CoinPlayer.js';
import { cgSDK } from '../sdk/crazygames.js';
import { soundFX } from '../audio/SoundFX.js';
import { refreshLangFromSDK, setLangPreference, t } from '../config/i18n.js';
import { SETTINGS_STORAGE_KEY } from '../managers/ProgressManager.js';

const TEXT_RESOLUTION = Math.max(2, Math.min(window.devicePixelRatio || 2, 3));
const UI_FONT = 'system-ui, -apple-system, sans-serif';
const MONO_FONT = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

export class LoadingScene extends Phaser.Scene {
    constructor() {
        super('LoadingScene');
    }

    init() {
        this.sdkReady = false;
        this.assetsReady = false;
        this.loaderProgress = 0;
        this.displayProgress = 0;
        this.waitElapsedMs = 0;
        this.isTransitioning = false;
        this.dustAccumMs = 0;
    }

    preload() {
        if (!this.textures.exists('particle_soft')) {
            const g = this.make.graphics({ x: 0, y: 0, add: false });
            g.fillStyle(0xffffff, 1).fillCircle(8, 8, 8);
            g.generateTexture('particle_soft', 16, 16);
            g.destroy();
        }

        this._onLoadProgress = (value) => {
            this.loaderProgress = Math.max(this.loaderProgress, value);
        };

        this._onLoadComplete = () => {
            this.loaderProgress = 1;
            this.assetsReady = true;
        };

        this.load.on('progress', this._onLoadProgress);
        this.load.on('complete', this._onLoadComplete);
    }

    create() {
        if (this.load.totalToLoad === 0) {
            this.loaderProgress = 1;
            this.assetsReady = true;
        }

        const { width, height } = this.scale;
        const cx = width * 0.5;
        const cy = height * 0.5;

        this.barW = 480;
        this.barH = 18;
        this.barX = cx - this.barW * 0.5;
        this.barY = cy + 68;

        this._drawBackground(width, height, cx, cy);

        this.titleText = this.add.text(cx, cy - 118, 'COIN ODYSSEY', {
            fontFamily: UI_FONT,
            fontSize: '46px',
            fontWeight: '900',
            color: '#fbbf24',
            stroke: '#140307',
            strokeThickness: 8,
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5);

        this.barBg = this.add.graphics();
        this.barBg.fillStyle(0x140307, 0.9);
        this.barBg.fillRoundedRect(this.barX - 4, this.barY - 4, this.barW + 8, this.barH + 8, 12);
        this.barBg.lineStyle(2.5, 0xfbbf24, 0.85);
        this.barBg.strokeRoundedRect(this.barX - 4, this.barY - 4, this.barW + 8, this.barH + 8, 12);

        this.barFill = this.add.graphics();

        this.coinWalker = new CoinPlayer(this, this.barX, this.barY - 3, { playFootsteps: false });
        this.coinWalker.facing = 1;
        this.coinWalker.turnAngle = 1;
        this.coinWalker.vx = 240;
        this.coinWalker.isGrounded = true;

        this.percentText = this.add.text(cx, this.barY + 42, '0%', {
            fontFamily: MONO_FONT,
            fontSize: '24px',
            fontWeight: '900',
            color: '#fef08a',
            stroke: '#140307',
            strokeThickness: 4,
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5);

        this.statusText = this.add.text(cx, this.barY + 72, t('loading'), {
            fontFamily: UI_FONT,
            fontSize: '12px',
            fontWeight: '800',
            color: '#fca5a5',
            letterSpacing: 3,
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5);

        this.events.once('shutdown', () => {
            if (this._onLoadProgress) this.load.off('progress', this._onLoadProgress);
            if (this._onLoadComplete) this.load.off('complete', this._onLoadComplete);
        });

        this._renderProgress(0);
        this._initSDK();
    }

    async _initSDK() {
        try {
            await Promise.race([
                cgSDK.init(),
                new Promise((resolve) => setTimeout(resolve, 4000))
            ]);
        } catch {
            // Poursuit le lancement même si le SDK est indisponible
        }

        try {
            const rawSettings = cgSDK.getDataItem(SETTINGS_STORAGE_KEY);
            if (rawSettings) {
                const parsed = JSON.parse(rawSettings);
                if (parsed?.lang === 'auto' || parsed?.lang === 'en' || parsed?.lang === 'fr') {
                    setLangPreference(parsed.lang);
                }
            }
        } catch {
            // Ignore settings parse errors on boot
        }
        refreshLangFromSDK();
        if (this.statusText?.active) {
            this.statusText.setText(t('loading'));
        }

        const syncAudioMute = () => {
            const muted = cgSDK.isMuted();
            if (this.game?.sound) {
                this.game.sound.mute = muted;
            }
            soundFX.syncMute();
        };

        syncAudioMute();
        this._unsubSdkMute = cgSDK.onSettingsChange(syncAudioMute);
        this.sdkReady = true;
    }

    _drawBackground(width, height, cx, cy) {
        const bg = this.add.graphics();

        bg.fillStyle(0x2d070e, 1);
        bg.fillRect(0, 0, width, height);

        bg.fillStyle(0x4c0d19, 0.55);
        bg.fillCircle(cx, cy, 340);
        bg.fillStyle(0xfbbf24, 0.05);
        bg.fillCircle(cx, cy - 20, 220);

        bg.lineStyle(1, 0xfbbf24, 0.045);
        const step = 64;
        for (let x = -step; x < width + step; x += step) {
            for (let y = -step; y < height + step; y += step) {
                bg.beginPath();
                bg.moveTo(x, y - 16);
                bg.lineTo(x + 16, y);
                bg.lineTo(x, y + 16);
                bg.lineTo(x - 16, y);
                bg.closePath();
                bg.strokePath();
            }
        }
    }

    _renderProgress(progress) {
        const clamped = Phaser.Math.Clamp(progress, 0, 1);
        const fillW = Math.max(0, this.barW * clamped);

        this.barFill.clear();
        if (fillW > 2) {
            this.barFill.fillStyle(0xf59e0b, 1);
            this.barFill.fillRoundedRect(this.barX, this.barY, fillW, this.barH, 8);

            this.barFill.fillStyle(0xfef08a, 0.65);
            this.barFill.fillRoundedRect(this.barX + 2, this.barY + 2, Math.max(0, fillW - 4), this.barH * 0.42, 6);
        }

        this.coinWalker.x = this.barX + fillW;
        this.coinWalker.y = this.barY - 3;

        const pct = Math.round(clamped * 100);
        this.percentText.setText(`${pct}%`);
    }

    _startGame() {
        if (this.isTransitioning) return;
        this.isTransitioning = true;

        this.coinWalker.vx = 0;

        let started = false;
        const launch = () => {
            if (started) return;
            started = true;
            this.scene.start('GameScene');
        };

        this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, launch);
        this.cameras.main.fadeOut(100, 45, 7, 14);
        this.time.delayedCall(120, launch);
    }

    update(time, delta) {
        const clampedDelta = Math.min(delta, 50);
        const dt = clampedDelta / 1000;
        this.waitElapsedMs += clampedDelta;

        const ready = this.sdkReady && this.assetsReady;

        // Avance continue (ne reste jamais figé sur un palier fixe en attendant le SDK)
        const assetPart = this.loaderProgress * 0.65;
        const creepPart = 0.32 * (1 - Math.exp(-this.waitElapsedMs / 850));
        const targetProgress = ready
            ? 1
            : Math.min(0.97, assetPart + creepPart);

        const lerpSpeed = ready ? 34 : 18;
        const nextProgress = Phaser.Math.Linear(
            this.displayProgress,
            targetProgress,
            1 - Math.exp(-lerpSpeed * dt)
        );

        // Progression strictement croissante
        this.displayProgress = Math.max(this.displayProgress, nextProgress);
        if (ready && this.displayProgress > 0.985) {
            this.displayProgress = 1;
        }

        this._renderProgress(this.displayProgress);

        const isWalking = !this.isTransitioning && this.displayProgress < 1;
        this.coinWalker.vx = isWalking ? 240 : 0;
        this.coinWalker.animate(dt, true, 240);

        if (isWalking) {
            this.dustAccumMs += clampedDelta;
            if (this.dustAccumMs >= 85) {
                this.dustAccumMs = 0;
                this.coinWalker.emitSurfaceDust(1, [0xfef08a, 0xf59e0b]);
            }
        }

        if (ready && this.displayProgress >= 1) {
            this._startGame();
        }
    }
}