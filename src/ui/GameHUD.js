import Phaser from 'phaser';
import { cgSDK } from '../sdk/crazygames.js';
import {
    formatRunTime,
    formatGold,
    UI_FONT,
    MONO_FONT,
    getTextResolution,
    applyTextResolution
} from './RecordScreen.js';
import {
    MAX_AVAILABLE_LEVEL,
    LEVELS_PER_PAGE,
    isBonusLevel,
    getBonusUnlockLevel,
    getPageForLevel,
    getPageFloors,
    formatFloorLabel
} from '../managers/ProgressManager.js';

const SLOTS_PER_PAGE = LEVELS_PER_PAGE + 1;
const TEXT_PAD = { x: 3, y: 2 };
const CRISP_SHADOW = { offsetX: 0, offsetY: 1, color: '#000000', blur: 0, fill: true };

const TIMER_Y = 16;
const TIMER_HALF_W = 100;
const TIMER_H = 52;
const TIMER_HIDE_MARGIN = 36;

export class GameHUD {
    constructor(scene, progress) {
        this.scene = scene;
        this.progress = progress;
        this._textResolution = getTextResolution(scene);

        this.touchInput = {
            left: false,
            right: false,
            jump: false,
            dashJustPressed: false,
            respawnJustPressed: false
        };
        this.touchControls = null;
        this.elevatorVisible = false;
        this.elevatorPage = 0;
        this._lastGoldPillW = 0;
        this._elevatorPanelW = 192;
        this._elevatorPanelH = 300;
        this._elevatorBaseY = 190;
        this._elevatorArrowBtns = [];
        this._onPointerMove = null;
        this._onGameOut = null;
        this._onWindowResize = null;
        this._timerHiddenByPlayer = false;

        this._goldTooltipVisible = false;
        this._goldTooltipW = 168;
        this._goldTooltipH = 74;

        this._activeFxObjects = new Set();
        this._activeFxTweens = new Set();
        this._rollingGold = null;
        this._rollTween = null;
        this._lastHudPulseAt = 0;
        this._hudSparkEmitter = null;

        this._lastObservedGold = progress.gold;
        this._pendingMiniGain = 0;
        this._lastMiniFxAt = 0;
        this._miniFxTimer = null;
        this._activeMiniGainTexts = new Set();

        this._ensureFxTextures();
        this.createGoldHUD();
        this.createTimerHUD();
        this.createMuteButton();
        this.createTouchControls();
        this.createElevatorSelector();

        this.scene.scale.on('resize', this.onResize, this);
        if (typeof window !== 'undefined') {
            this._onWindowResize = () => this.refreshTextResolution();
            window.addEventListener('resize', this._onWindowResize);
        }
    }

    _ensureFxTextures() {
        const s = this.scene;
        if (!s.textures.exists('coin_fx')) {
            const g = s.make.graphics({ x: 0, y: 0, add: false });
            g.fillStyle(0xb45309, 1).fillCircle(17, 17, 12);
            g.fillStyle(0xfbbf24, 1).fillCircle(15, 15, 12);
            g.lineStyle(2.2, 0xfef08a, 0.98).strokeCircle(15, 15, 9.2);
            g.fillStyle(0xb45309, 0.9).fillRoundedRect(13.5, 9, 3, 12, 1.5);
            g.fillStyle(0xffffff, 0.55).fillCircle(11.5, 11, 2.2);
            g.generateTexture('coin_fx', 32, 32);
            g.destroy();
        }
        if (!s.textures.exists('fx_ring')) {
            const size = 256;
            const half = size * 0.5;
            const g = s.make.graphics({ x: 0, y: 0, add: false });
            g.lineStyle(10, 0xffffff, 1).strokeCircle(half, half, half - 10);
            g.generateTexture('fx_ring', size, size);
            g.destroy();
        }
    }

    _ensureHudSparkEmitter() {
        const s = this.scene;
        if (!this._hudSparkEmitter && s.textures.exists('particle_soft')) {
            this._hudSparkEmitter = s.add.particles(0, 0, 'particle_soft', {
                speed: { min: 45, max: 145 },
                scale: { start: 0.45, end: 0 },
                alpha: { start: 0.95, end: 0 },
                tint: [0xfef08a, 0xfbbf24, 0xffffff],
                lifespan: 260,
                emitting: false
            }).setScrollFactor(0).setDepth(71);
        }
        return this._hudSparkEmitter;
    }

    createGoldHUD() {
        const s = this.scene;
        this.goldHudContainer = s.add.container(18, 16).setScrollFactor(0).setDepth(50);
        this.goldBg = s.add.graphics();
        this.goldBorderFlash = s.add.graphics().setAlpha(0);

        this.goldCoinContainer = s.add.container(23, 22);
        const coinIcon = s.add.graphics();
        coinIcon.fillStyle(0xb45309, 1).fillCircle(2, 2, 12);
        coinIcon.fillStyle(0xfbbf24, 1).fillCircle(0, 0, 12);
        coinIcon.lineStyle(2, 0xfef08a, 0.95).strokeCircle(0, 0, 9.5);
        coinIcon.fillStyle(0xb45309, 0.9).fillRoundedRect(-1.5, -6, 3, 12, 1.5);
        coinIcon.fillStyle(0xffffff, 0.45).fillCircle(-3.5, -4, 2);
        this.goldCoinContainer.add(coinIcon);

        this.goldValueText = s.add.text(44, 22, '0', {
            fontFamily: UI_FONT,
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#fef08a',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this._textResolution
        }).setOrigin(0, 0.5);

        this.goldHitZone = s.add.zone(46, 22, 92, 44)
            .setScrollFactor(0)
            .setInteractive({ useHandCursor: true });

        this.goldTooltipContainer = s.add.container(0, 52).setVisible(false);
        this.goldTooltipBg = s.add.graphics();

        const labelStyle = {
            fontFamily: UI_FONT,
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#94a3b8',
            padding: TEXT_PAD,
            resolution: this._textResolution
        };
        const valueStyle = {
            fontFamily: UI_FONT,
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#fef08a',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this._textResolution
        };

        this.goldRateLabels = [
            s.add.text(12, 16, '/ sec', labelStyle).setOrigin(0, 0.5),
            s.add.text(12, 37, '/ min', labelStyle).setOrigin(0, 0.5),
            s.add.text(12, 58, '/ hour', labelStyle).setOrigin(0, 0.5)
        ];

        this.goldRateSecText = s.add.text(this._goldTooltipW - 12, 16, '0', valueStyle).setOrigin(1, 0.5);
        this.goldRateMinText = s.add.text(this._goldTooltipW - 12, 37, '0', valueStyle).setOrigin(1, 0.5);
        this.goldRateHourText = s.add.text(this._goldTooltipW - 12, 58, '0', valueStyle).setOrigin(1, 0.5);

        this.goldTooltipContainer.add([
            this.goldTooltipBg,
            ...this.goldRateLabels,
            this.goldRateSecText,
            this.goldRateMinText,
            this.goldRateHourText
        ]);

        const isTouchDevice = () => {
            const deviceType = cgSDK.getDeviceType();
            return deviceType === 'mobile' || deviceType === 'tablet';
        };

        this.goldHitZone.on('pointerover', () => {
            if (!isTouchDevice()) {
                this.setGoldTooltipVisible(true);
            }
        });

        this.goldHitZone.on('pointerout', () => {
            if (!isTouchDevice()) {
                this.setGoldTooltipVisible(false);
            }
        });

        this.goldHitZone.on('pointerdown', () => {
            this.setGoldTooltipVisible(!this._goldTooltipVisible);
        });

        this.goldHudContainer.add([
            this.goldBg,
            this.goldBorderFlash,
            this.goldCoinContainer,
            this.goldValueText,
            this.goldHitZone,
            this.goldTooltipContainer
        ]);
        this.refreshGoldRates();
    }

    setGoldTooltipVisible(visible) {
        const next = Boolean(visible);
        this._goldTooltipVisible = next;
        if (!this.goldTooltipContainer) return;
        if (next) {
            this.refreshGoldRates();
        }
        this.goldTooltipContainer.setVisible(next);
    }

    refreshGoldRates() {
        if (!this.goldRateSecText?.active || !this.goldTooltipBg?.active) return;

        const perSec = this.progress.getTotalGoldPerSecond ? this.progress.getTotalGoldPerSecond() : 0;
        const perMin = perSec * 60;
        const perHour = perSec * 3600;

        this.goldRateSecText.setText(this._formatRate(perSec));
        this.goldRateMinText.setText(this._formatRate(perMin));
        this.goldRateHourText.setText(this._formatRate(perHour));

        const maxValW = Math.max(
            this.goldRateSecText.width,
            this.goldRateMinText.width,
            this.goldRateHourText.width
        );
        const w = Math.max(156, Math.ceil(84 + maxValW));
        const h = this._goldTooltipH;
        this._goldTooltipW = w;

        this.goldRateSecText.setX(w - 12);
        this.goldRateMinText.setX(w - 12);
        this.goldRateHourText.setX(w - 12);

        this.goldTooltipBg.clear();
        this.goldTooltipBg.fillStyle(0x0a101d, 0.94).fillRoundedRect(0, 0, w, h, 10);
        this.goldTooltipBg.lineStyle(1.5, 0xfbbf24, 0.78).strokeRoundedRect(0, 0, w, h, 10);
    }

    _formatRate(value) {
        if (!Number.isFinite(value) || value <= 0) return '0';
        if (value < 10) return (Math.round(value * 10) / 10).toString();
        return formatGold(Math.round(value));
    }

    getGoldIconScreenPos() {
        if (!this.goldHudContainer) return { x: 41, y: 38 };
        return {
            x: this.goldHudContainer.x + 23,
            y: this.goldHudContainer.y + 22
        };
    }

    _updateGoldText(value) {
        if (!this.goldValueText?.active || !this.goldBg?.active) return;
        const formatted = formatGold(value);
        if (this.goldValueText.text !== formatted) {
            this.goldValueText.setText(formatted);
        }
        const pillW = Math.max(92, Math.ceil(56 + this.goldValueText.width));
        if (pillW !== this._lastGoldPillW) {
            this._lastGoldPillW = pillW;
            this.goldBg.clear();
            this.goldBg.fillStyle(0x0f172a, 0.88).fillRoundedRect(0, 0, pillW, 44, 12);
            this.goldBg.lineStyle(2, 0xfbbf24, 0.9).strokeRoundedRect(0, 0, pillW, 44, 12);

            if (this.goldBorderFlash?.active) {
                this.goldBorderFlash.clear();
                this.goldBorderFlash.lineStyle(2, 0xfef08a, 1).strokeRoundedRect(0, 0, pillW, 44, 12);
            }

            if (this.goldHitZone?.active) {
                this.goldHitZone.setPosition(Math.round(pillW * 0.5), 22);
                this.goldHitZone.setSize(pillW, 44);
                if (this.goldHitZone.input?.hitArea) {
                    this.goldHitZone.input.hitArea.setSize(pillW, 44);
                }
            }
        }
    }

    _playMiniPulse() {
        const s = this.scene;

        if (this.goldCoinContainer?.active) {
            s.tweens.killTweensOf(this.goldCoinContainer);
            this.goldCoinContainer.setScale(1);
            s.tweens.add({
                targets: this.goldCoinContainer,
                scaleX: 1.09,
                scaleY: 1.09,
                duration: 70,
                yoyo: true,
                ease: 'Quad.easeOut',
                onComplete: () => {
                    if (this.goldCoinContainer?.active) this.goldCoinContainer.setScale(1);
                }
            });
        }

        if (this.goldValueText?.active) {
            s.tweens.killTweensOf(this.goldValueText);
            this.goldValueText.setScale(1);
            this.goldValueText.setColor('#fffef0');
            s.tweens.add({
                targets: this.goldValueText,
                scaleX: 1.035,
                scaleY: 1.035,
                duration: 65,
                yoyo: true,
                ease: 'Quad.easeOut',
                onComplete: () => {
                    if (this.goldValueText?.active) {
                        this.goldValueText.setScale(1);
                        this.goldValueText.setColor('#fef08a');
                    }
                }
            });
        }

        if (this.goldBorderFlash?.active) {
            s.tweens.killTweensOf(this.goldBorderFlash);
            this.goldBorderFlash.setAlpha(0.55);
            s.tweens.add({
                targets: this.goldBorderFlash,
                alpha: 0,
                duration: 240,
                ease: 'Cubic.easeOut'
            });
        }
    }

    _queueMiniGoldGain(delta) {
        if (!Number.isFinite(delta) || delta <= 0) return;
        if (!this.goldHudContainer?.active || !this.goldHudContainer.visible) return;

        this._pendingMiniGain += delta;
        const now = this.scene.time.now;
        const cooldown = 220;
        const elapsed = now - this._lastMiniFxAt;

        if (elapsed >= cooldown) {
            this._playMiniGoldGainFx();
        } else if (!this._miniFxTimer) {
            this._miniFxTimer = this.scene.time.delayedCall(cooldown - elapsed, () => {
                this._miniFxTimer = null;
                if (this._pendingMiniGain > 0) {
                    this._playMiniGoldGainFx();
                }
            });
        }
    }

    _playMiniGoldGainFx() {
        const amount = this._pendingMiniGain;
        this._pendingMiniGain = 0;
        if (amount <= 0 || !this.goldHudContainer?.active || !this.goldHudContainer.visible) return;

        this._lastMiniFxAt = this.scene.time.now;
        this._playMiniPulse();

        const s = this.scene;
        if (this._activeMiniGainTexts.size >= 2) {
            const oldest = this._activeMiniGainTexts.values().next().value;
            if (oldest) {
                s.tweens.killTweensOf(oldest);
                this._activeMiniGainTexts.delete(oldest);
                if (oldest.active) oldest.destroy();
            }
        }

        const startX = Math.round((this._lastGoldPillW || 92) + 8);
        const startY = 22;
        const gainText = s.add.text(startX, startY, `+${formatGold(amount)}`, {
            fontFamily: UI_FONT,
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#fde68a',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this._textResolution
        }).setOrigin(0, 0.5).setAlpha(0.88);

        this.goldHudContainer.add(gainText);
        this._activeMiniGainTexts.add(gainText);

        s.tweens.add({
            targets: gainText,
            y: startY - 12,
            alpha: 0,
            duration: 520,
            ease: 'Cubic.easeOut',
            onComplete: () => {
                this._activeMiniGainTexts.delete(gainText);
                if (gainText.active) gainText.destroy();
            }
        });
    }

    pulseGoldHud(intensity = 1, withRing = true) {
        if (!this.goldHudContainer?.active || !this.goldHudContainer.visible) return;
        const now = this.scene.time.now;
        if (now - this._lastHudPulseAt < 55) return;
        this._lastHudPulseAt = now;

        const peak = 1 + 0.065 * intensity;
        this.scene.tweens.killTweensOf(this.goldHudContainer);
        this.goldHudContainer.setScale(1);
        const pulseTween = this.scene.tweens.add({
            targets: this.goldHudContainer,
            scaleX: peak,
            scaleY: peak,
            duration: 68,
            yoyo: true,
            ease: 'Quad.easeOut',
            onComplete: () => {
                this._activeFxTweens.delete(pulseTween);
                if (this.goldHudContainer?.active) this.goldHudContainer.setScale(1);
            }
        });
        this._activeFxTweens.add(pulseTween);

        if (withRing && this.scene.textures.exists('fx_ring')) {
            const ring = this.scene.add.image(23, 22, 'fx_ring')
                .setTint(intensity > 1.2 ? 0xfef08a : 0xfbbf24)
                .setScale(0.09)
                .setAlpha(intensity > 1.2 ? 0.9 : 0.65);
            this.goldHudContainer.add(ring);
            this._activeFxObjects.add(ring);

            const ringTween = this.scene.tweens.add({
                targets: ring,
                scaleX: 0.23 + 0.06 * intensity,
                scaleY: 0.23 + 0.06 * intensity,
                alpha: 0,
                duration: 240,
                ease: 'Cubic.easeOut',
                onComplete: () => {
                    this._activeFxTweens.delete(ringTween);
                    this._activeFxObjects.delete(ring);
                    if (ring.active) ring.destroy();
                }
            });
            this._activeFxTweens.add(ringTween);
        }
    }

    playLevelFinishCoins(worldX, worldY, { isFirstClear = false, startGold = this.progress.gold } = {}) {
        const s = this.scene;
        const cam = s.cameras.main;
        const w = s.scale.width;
        const h = s.scale.height;

        this._lastObservedGold = this.progress.gold;
        this._pendingMiniGain = 0;
        if (this._miniFxTimer) {
            this._miniFxTimer.remove(false);
            this._miniFxTimer = null;
        }

        this._ensureFxTextures();
        const sparkEmitter = this._ensureHudSparkEmitter();

        const originX = Phaser.Math.Clamp(worldX - cam.scrollX, 24, w - 24);
        const originY = Phaser.Math.Clamp(worldY - cam.scrollY, 24, h - 24);
        const target = this.getGoldIconScreenPos();

        const coinCount = isFirstClear ? 22 : 7;
        const burstMin = isFirstClear ? 72 : 36;
        const burstMax = isFirstClear ? 158 : 76;
        const burstDurMin = isFirstClear ? 210 : 150;
        const burstDurMax = isFirstClear ? 310 : 210;
        const flyDurMin = isFirstClear ? 460 : 420;
        const flyDurMax = isFirstClear ? 640 : 560;
        const staggerStep = isFirstClear ? 22 : 26;
        const scaleMin = isFirstClear ? 0.78 : 0.65;
        const scaleMax = isFirstClear ? 1.14 : 0.82;
        const arcSpread = isFirstClear ? 140 : 85;

        for (let i = 0; i < coinCount; i++) {
            const angle = (i / coinCount) * Math.PI * 2 + Phaser.Math.FloatBetween(-0.22, 0.22);
            const dist = Phaser.Math.FloatBetween(burstMin, burstMax);
            const burstX = Phaser.Math.Clamp(originX + Math.cos(angle) * dist, 20, w - 20);
            const burstY = Phaser.Math.Clamp(originY + Math.sin(angle) * dist * 0.85, 20, h - 20);
            const baseScale = Phaser.Math.FloatBetween(scaleMin, scaleMax);
            const burstDur = Phaser.Math.Between(burstDurMin, burstDurMax);
            const flyDur = Phaser.Math.Between(flyDurMin, flyDurMax);
            const flyDelay = i * staggerStep;
            const spinPhase = Phaser.Math.FloatBetween(0, Math.PI * 2);
            const spinTurns = Phaser.Math.FloatBetween(Math.PI * 3, Math.PI * 5.5);

            const midX = (burstX + target.x) * 0.5;
            const ctrlX = midX + Phaser.Math.FloatBetween(-arcSpread * 0.65, arcSpread * 0.85);
            const ctrlY = Math.max(
                -40,
                Math.min(h - 20, Math.min(burstY, target.y) + Phaser.Math.FloatBetween(-arcSpread * 0.9, arcSpread * 0.35))
            );

            const coin = s.add.image(originX, originY, 'coin_fx')
                .setScrollFactor(0)
                .setDepth(70)
                .setScale(0.25);
            this._activeFxObjects.add(coin);

            const burstTween = s.tweens.add({
                targets: coin,
                x: burstX,
                y: burstY,
                scaleX: baseScale,
                scaleY: baseScale,
                duration: burstDur,
                ease: 'Back.easeOut',
                onComplete: () => {
                    this._activeFxTweens.delete(burstTween);
                    if (!coin.active) return;

                    const flyTween = s.tweens.addCounter({
                        from: 0,
                        to: 1,
                        delay: flyDelay,
                        duration: flyDur,
                        ease: 'Quad.easeIn',
                        onUpdate: (tw) => {
                            if (!coin.active) return;
                            const t = tw.getValue();
                            const inv = 1 - t;
                            coin.x = inv * inv * burstX + 2 * inv * t * ctrlX + t * t * target.x;
                            coin.y = inv * inv * burstY + 2 * inv * t * ctrlY + t * t * target.y;
                            const shrink = baseScale * (1 - 0.34 * t);
                            const flip = Math.cos(spinPhase + t * spinTurns);
                            coin.setScale(shrink * (Math.abs(flip) * 0.75 + 0.25), shrink);
                        },
                        onComplete: () => {
                            this._activeFxTweens.delete(flyTween);
                            this._activeFxObjects.delete(coin);
                            if (coin.active) coin.destroy();

                            this.pulseGoldHud(isFirstClear ? 1.85 : 0.85, isFirstClear || i % 2 === 0);
                            if (sparkEmitter && (isFirstClear ? i % 2 === 0 : i === coinCount - 1)) {
                                sparkEmitter.explode(isFirstClear ? 3 : 2, target.x, target.y);
                            }
                        }
                    });
                    this._activeFxTweens.add(flyTween);
                }
            });
            this._activeFxTweens.add(burstTween);
        }

        if (this._rollTween) {
            this._rollTween.stop();
            this._rollTween = null;
        }

        if (this.progress.gold > startGold) {
            this._rollingGold = startGold;
            this._updateGoldText(startGold);
            if (this.goldValueText?.active) {
                s.tweens.killTweensOf(this.goldValueText);
                this.goldValueText.setScale(1);
                if (isFirstClear) this.goldValueText.setColor('#ffffff');
            }

            this._rollTween = s.tweens.addCounter({
                from: 0,
                to: 1,
                delay: isFirstClear ? 580 : 520,
                duration: isFirstClear ? 680 : 360,
                ease: 'Cubic.easeOut',
                onUpdate: (tw) => {
                    const t = tw.getValue();
                    const targetGold = this.progress.gold;
                    this._rollingGold = t >= 1 ? targetGold : Math.round(startGold + (targetGold - startGold) * t);
                    this._updateGoldText(this._rollingGold);
                },
                onComplete: () => {
                    this._rollingGold = null;
                    this._rollTween = null;
                    this._lastObservedGold = this.progress.gold;
                    if (this.goldValueText?.active) {
                        this.goldValueText.setColor('#fef08a');
                    }
                    this._updateGoldText(this.progress.gold);
                }
            });
        }
    }

    clearRewardFx() {
        this._activeFxTweens.forEach((tw) => tw?.stop?.());
        this._activeFxTweens.clear();

        this._activeFxObjects.forEach((obj) => {
            if (obj && obj.active) obj.destroy();
        });
        this._activeFxObjects.clear();

        if (this._miniFxTimer) {
            this._miniFxTimer.remove(false);
            this._miniFxTimer = null;
        }
        this._pendingMiniGain = 0;

        this._activeMiniGainTexts.forEach((txt) => {
            this.scene.tweens.killTweensOf(txt);
            if (txt && txt.active) txt.destroy();
        });
        this._activeMiniGainTexts.clear();

        if (this._rollTween) {
            this._rollTween.stop();
            this._rollTween = null;
        }
        this._rollingGold = null;
        this._lastObservedGold = this.progress.gold;

        if (this.goldHudContainer?.active) {
            this.scene.tweens.killTweensOf(this.goldHudContainer);
            this.goldHudContainer.setScale(1);
        }
        if (this.goldCoinContainer?.active) {
            this.scene.tweens.killTweensOf(this.goldCoinContainer);
            this.goldCoinContainer.setScale(1);
        }
        if (this.goldBorderFlash?.active) {
            this.scene.tweens.killTweensOf(this.goldBorderFlash);
            this.goldBorderFlash.setAlpha(0);
        }
        if (this.goldValueText?.active) {
            this.scene.tweens.killTweensOf(this.goldValueText);
            this.goldValueText.setScale(1);
            this.goldValueText.setColor('#fef08a');
        }
        this._updateGoldText(this.progress.gold);
    }

    createTimerHUD() {
        const s = this.scene;
        this.timerHudContainer = s.add.container(Math.round(s.scale.width * 0.5), TIMER_Y).setScrollFactor(0).setDepth(50);

        const timerBg = s.add.graphics();
        timerBg.fillStyle(0x0a101d, 0.9).fillRoundedRect(-TIMER_HALF_W, 0, TIMER_HALF_W * 2, TIMER_H, 12);
        timerBg.lineStyle(1.5, 0x38bdf8, 0.65).strokeRoundedRect(-TIMER_HALF_W, 0, TIMER_HALF_W * 2, TIMER_H, 12);

        this.timerValueText = s.add.text(0, 19, '0.00 s', {
            fontFamily: MONO_FONT,
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#f8fafc',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this._textResolution
        }).setOrigin(0.5);

        this.timerRecordText = s.add.text(0, 39, 'BEST --.-- s', {
            fontFamily: UI_FONT,
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#fbbf24',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this._textResolution
        }).setOrigin(0.5);

        this.timerHudContainer.add([timerBg, this.timerValueText, this.timerRecordText]);
    }

    _updateTimerProximityFade(showTimer) {
        const container = this.timerHudContainer;
        if (!container) return;

        if (!showTimer) {
            if (this._timerHiddenByPlayer || container.alpha !== 1) {
                this._timerHiddenByPlayer = false;
                this.scene.tweens.killTweensOf(container);
                container.setAlpha(1);
            }
            return;
        }

        const player = this.scene.player;
        const cam = this.scene.cameras?.main;
        let near = false;

        if (player && player.visible && cam) {
            const zoom = cam.zoom || 1;
            const capH = player.capsuleHeight || 56;
            const halfW = (player.capsuleWidth || 32) * 0.5;
            const screenX = (player.x - cam.worldView.x) * zoom + cam.x;
            const screenTop = (player.y - capH - cam.worldView.y) * zoom + cam.y;
            const screenBot = (player.y - cam.worldView.y) * zoom + cam.y;

            const left = container.x - TIMER_HALF_W - TIMER_HIDE_MARGIN;
            const right = container.x + TIMER_HALF_W + TIMER_HIDE_MARGIN;
            const top = container.y - TIMER_HIDE_MARGIN;
            const bottom = container.y + TIMER_H + TIMER_HIDE_MARGIN;

            near =
                screenX + halfW * zoom >= left &&
                screenX - halfW * zoom <= right &&
                screenBot >= top &&
                screenTop <= bottom;
        }

        if (near !== this._timerHiddenByPlayer) {
            this._timerHiddenByPlayer = near;
            this.scene.tweens.killTweensOf(container);
            this.scene.tweens.add({
                targets: container,
                alpha: near ? 0 : 1,
                duration: near ? 110 : 160,
                ease: 'Quad.easeOut'
            });
        }
    }

    createMuteButton() {
        const s = this.scene;
        this.muteButtonContainer = s.add.container(Math.round(s.scale.width - 62), 16).setScrollFactor(0).setDepth(50);
        this.muteBtnBg = s.add.graphics();
        this.muteBtnIcon = s.add.graphics();

        const muteHitZone = s.add.zone(22, 22, 44, 44).setScrollFactor(0).setInteractive({ useHandCursor: true });
        this.muteButtonContainer.add([this.muteBtnBg, this.muteBtnIcon, muteHitZone]);

        muteHitZone.on('pointerdown', () => {
            if (cgSDK.isPlatformMuted()) return;
            cgSDK.toggleUserMute();
            this.progress.saveMutePreference(cgSDK.userMuted);
            this.refreshMuteButton();
        });

        this.refreshMuteButton();
    }

    _layoutElevatorPanel(w, h) {
        if (!this.elevatorContainer || !this._elevatorPanelH) return;
        const topSafe = 78;
        const bottomSafe = 14;
        const maxAvailH = Math.max(180, h - topSafe - bottomSafe);
        const scale = Math.min(1, maxAvailH / this._elevatorPanelH);
        const scaledH = this._elevatorPanelH * scale;
        const idealY = Math.round(Math.max(topSafe, Math.min(190, (h - scaledH) * 0.52)));
        const avoidsTouchPad = Boolean(this.touchControls) && idealY + scaledH > h - 130;
        const baseX = avoidsTouchPad ? 244 : 176;
        const idealX = Math.round(Math.min(baseX, Math.max(12, w - this._elevatorPanelW * scale - 12)));

        this._elevatorBaseY = idealY;
        this.scene.tweens.killTweensOf(this.elevatorContainer);
        this.elevatorContainer.setScale(scale);
        this.elevatorContainer.setPosition(idealX, idealY);
        if (this.elevatorVisible) {
            this.elevatorContainer.setAlpha(1);
            this._updateElevatorHover(this.scene.input?.activePointer);
        }
    }

    _getElevatorLocalPoint(pointer) {
        const c = this.elevatorContainer;
        if (!c || !c.visible || !pointer) return null;
        if (typeof pointer.x !== 'number' || typeof pointer.y !== 'number') return null;
        const sx = c.scaleX || 1;
        const sy = c.scaleY || 1;
        return {
            x: (pointer.x - c.x) / sx,
            y: (pointer.y - c.y) / sy
        };
    }

    _clearElevatorHover() {
        if (this.floorButtons) {
            this.floorButtons.forEach((slot) => {
                if (slot.hovered) {
                    slot.hovered = false;
                    if (slot.visible && (slot.state === 'unlocked' || slot.state === 'bonus')) {
                        this._drawFloorButton(slot);
                    }
                }
            });
        }
        if (this._elevatorArrowBtns) {
            this._elevatorArrowBtns.forEach((arrow) => {
                if (arrow.hovered) {
                    arrow.hovered = false;
                    arrow.draw(false);
                }
            });
        }
    }

    _updateElevatorHover(pointer) {
        if (!this.elevatorContainer?.visible) {
            this._clearElevatorHover();
            return;
        }
        const local = this._getElevatorLocalPoint(pointer);
        if (!local) {
            this._clearElevatorHover();
            return;
        }

        if (this.floorButtons) {
            this.floorButtons.forEach((slot) => {
                const inside = Boolean(
                    slot.visible &&
                    local.x >= slot.baseX &&
                    local.x <= slot.baseX + slot.btnW &&
                    local.y >= slot.baseY &&
                    local.y <= slot.baseY + slot.btnH
                );
                if (inside !== slot.hovered) {
                    slot.hovered = inside;
                    if (slot.state === 'unlocked' || slot.state === 'bonus') {
                        this._drawFloorButton(slot);
                    }
                }
            });
        }

        if (this._elevatorArrowBtns) {
            this._elevatorArrowBtns.forEach((arrow) => {
                const inside =
                    Math.abs(local.x - arrow.cx) <= arrow.hitW * 0.5 &&
                    Math.abs(local.y - arrow.cy) <= arrow.hitH * 0.5;
                if (inside !== arrow.hovered) {
                    arrow.hovered = inside;
                    arrow.draw(inside);
                }
            });
        }
    }

    _makeElevatorArrowBtn(cx, cy, dir) {
        const s = this.scene;
        const visual = s.add.container(cx, cy);
        const bg = s.add.graphics();
        const icon = s.add.graphics();

        const draw = (hovered) => {
            bg.clear();
            bg.fillStyle(hovered ? 0x1e293b : 0x0f172a, hovered ? 0.95 : 0.6)
                .fillRoundedRect(-15, -12, 30, 24, 6);
            if (hovered) {
                bg.lineStyle(1, 0xfbbf24, 0.55).strokeRoundedRect(-15, -12, 30, 24, 6);
            }

            icon.clear();
            icon.lineStyle(2, hovered ? 0xfef08a : 0x94a3b8, 1);
            icon.beginPath();
            if (dir < 0) {
                icon.moveTo(3, -4.5).lineTo(-2.5, 0).lineTo(3, 4.5);
            } else {
                icon.moveTo(-3, -4.5).lineTo(2.5, 0).lineTo(-3, 4.5);
            }
            icon.strokePath();
        };

        draw(false);
        visual.add([bg, icon]);

        const hit = s.add.zone(cx, cy, 32, 26).setScrollFactor(0).setInteractive({ useHandCursor: true });
        hit.on('pointerdown', () => {
            const pages = Math.max(1, Math.ceil(MAX_AVAILABLE_LEVEL / LEVELS_PER_PAGE));
            this.elevatorPage = (this.elevatorPage + dir + pages) % pages;
            this.refreshElevatorSelector();
        });

        this.elevatorContainer.add([visual, hit]);
        this._elevatorArrowBtns.push({ cx, cy, hitW: 32, hitH: 26, hovered: false, draw });
    }

    _drawFloorButton(slot) {
        const { btnBg, label, badge, btnW, btnH, state, hovered, isBonus, reqLevel } = slot;
        const r = 9;
        btnBg.clear();

        if (state === 'missing') {
            btnBg.fillStyle(0x0f172a, 0.35).fillRoundedRect(0, 0, btnW, btnH, r);
            btnBg.lineStyle(1, 0x1e293b, 0.5).strokeRoundedRect(0, 0, btnW, btnH, r);
            label.setX(14).setColor('#475569');
            badge.setText('SOON').setColor('#334155');
            return;
        }

        if (state === 'locked') {
            btnBg.fillStyle(0x0f172a, 0.6).fillRoundedRect(0, 0, btnW, btnH, r);
            btnBg.lineStyle(1, 0x1e293b, 0.85).strokeRoundedRect(0, 0, btnW, btnH, r);
            btnBg.fillStyle(0x334155, 0.9).fillCircle(12, btnH * 0.5, 2.5);
            label.setX(23).setColor('#64748b');
            badge.setText(`LV ${reqLevel}`).setColor('#64748b');
            return;
        }

        if (state === 'current') {
            btnBg.fillStyle(isBonus ? 0x2a1b47 : 0x1c2538, 0.96).fillRoundedRect(0, 0, btnW, btnH, r);
            btnBg.lineStyle(1.5, 0xfbbf24, 0.92).strokeRoundedRect(0, 0, btnW, btnH, r);
            btnBg.fillStyle(0xfbbf24, 1).fillRoundedRect(6, 9, 3, btnH - 18, 1.5);
            btnBg.fillStyle(0xfbbf24, 1).fillCircle(btnW - 13, btnH * 0.5, 3);
            label.setX(18).setColor('#fef08a');
            badge.setText('');
            return;
        }

        if (state === 'bonus') {
            btnBg.fillStyle(hovered ? 0x352063 : 0x221540, 0.94).fillRoundedRect(0, 0, btnW, btnH, r);
            btnBg.lineStyle(hovered ? 1.5 : 1, hovered ? 0xc084fc : 0x7c3aed, hovered ? 0.95 : 0.65)
                .strokeRoundedRect(0, 0, btnW, btnH, r);
            btnBg.fillStyle(0xc084fc, hovered ? 1 : 0.85).fillCircle(12, btnH * 0.5, 3);
            label.setX(23).setColor(hovered ? '#ffffff' : '#ede9fe');
            badge.setText('');
            return;
        }

        // Unlocked standard
        btnBg.fillStyle(hovered ? 0x1f304a : 0x142033, 0.92).fillRoundedRect(0, 0, btnW, btnH, r);
        btnBg.lineStyle(hovered ? 1.5 : 1, hovered ? 0x34d399 : 0x334155, hovered ? 0.9 : 0.72)
            .strokeRoundedRect(0, 0, btnW, btnH, r);
        btnBg.fillStyle(0x34d399, hovered ? 1 : 0.8).fillCircle(12, btnH * 0.5, 3);
        label.setX(23).setColor(hovered ? '#ffffff' : '#e2e8f0');
        badge.setText('');
    }

    _shakeSlot(slot, flashRed = false) {
        const { rowContainer, baseX, badge } = slot;
        this.scene.tweens.killTweensOf(rowContainer);
        rowContainer.setX(baseX);
        this.scene.tweens.add({
            targets: rowContainer,
            x: baseX + 4,
            duration: 42,
            yoyo: true,
            repeat: 2,
            ease: 'Sine.easeInOut',
            onComplete: () => {
                if (rowContainer.active) rowContainer.setX(baseX);
            }
        });

        if (flashRed && badge?.active) {
            slot.flashTimer?.remove?.();
            badge.setColor('#f87171');
            slot.flashTimer = this.scene.time.delayedCall(450, () => {
                slot.flashTimer = null;
                if (badge.active && slot.state === 'locked') {
                    badge.setColor('#64748b');
                }
            });
        }
    }

    createElevatorSelector() {
        const s = this.scene;
        const visibleSlots = SLOTS_PER_PAGE;
        const totalPages = Math.max(1, Math.ceil(MAX_AVAILABLE_LEVEL / LEVELS_PER_PAGE));
        const hasPagination = totalPages > 1;

        const panelW = 192;
        const padX = 12;
        const btnW = panelW - padX * 2;
        const btnH = 34;
        const rowStep = 41;
        const startY = 50;
        const rowsBottom = startY + visibleSlots * rowStep - (rowStep - btnH);
        const footerY = rowsBottom + 10;
        const panelH = hasPagination ? footerY + 38 : rowsBottom + 12;

        this._elevatorPanelW = panelW;
        this._elevatorPanelH = panelH;
        this._elevatorArrowBtns = [];

        this.elevatorContainer = s.add.container(176, 190).setScrollFactor(0).setDepth(60).setVisible(false);

        const panelBg = s.add.graphics()
            .fillStyle(0x000000, 0.34).fillRoundedRect(-2, 4, panelW + 4, panelH + 4, 18)
            .fillStyle(0x0a101d, 0.94).fillRoundedRect(0, 0, panelW, panelH, 16)
            .fillStyle(0xffffff, 0.035).fillRoundedRect(1, 1, panelW - 2, 40, { tl: 15, tr: 15, bl: 0, br: 0 })
            .lineStyle(1.5, 0xfbbf24, 0.48).strokeRoundedRect(0, 0, panelW, panelH, 16)
            .fillStyle(0xfbbf24, 0.85).fillRoundedRect(panelW * 0.5 - 14, 9, 28, 3, 1.5)
            .lineStyle(1, 0x334155, 0.65).lineBetween(16, 40, panelW - 16, 40);

        this.elevatorTitleText = s.add.text(panelW * 0.5, 26, 'ELEVATOR', {
            fontFamily: UI_FONT,
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#fef3c7',
            padding: TEXT_PAD,
            resolution: this._textResolution
        }).setOrigin(0.5);
        if (typeof this.elevatorTitleText.setLetterSpacing === 'function') {
            this.elevatorTitleText.setLetterSpacing(2.2);
        }

        this.elevatorContainer.add([panelBg, this.elevatorTitleText]);

        if (hasPagination) {
            const footerDivider = s.add.graphics()
                .lineStyle(1, 0x334155, 0.55)
                .lineBetween(16, footerY, panelW - 16, footerY);

            const centerY = footerY + 19;
            this.elevatorPageText = s.add.text(panelW * 0.5, centerY, '', {
                fontFamily: UI_FONT,
                fontSize: '11px',
                fontStyle: 'bold',
                color: '#cbd5e1',
                padding: TEXT_PAD,
                resolution: this._textResolution
            }).setOrigin(0.5);

            this.elevatorContainer.add([footerDivider, this.elevatorPageText]);
            this._makeElevatorArrowBtn(28, centerY, -1);
            this._makeElevatorArrowBtn(panelW - 28, centerY, 1);
        }

        this.floorButtons = [];
        for (let idx = 0; idx < visibleSlots; idx++) {
            const y = startY + idx * rowStep;
            const rowContainer = s.add.container(padX, y);
            const btnBg = s.add.graphics();

            const label = s.add.text(23, Math.round(btnH * 0.5), '', {
                fontFamily: UI_FONT,
                fontSize: '12px',
                fontStyle: 'bold',
                color: '#f1f5f9',
                padding: TEXT_PAD,
                resolution: this._textResolution
            }).setOrigin(0, 0.5);

            const badge = s.add.text(btnW - 11, Math.round(btnH * 0.5), '', {
                fontFamily: UI_FONT,
                fontSize: '10px',
                fontStyle: 'bold',
                color: '#64748b',
                padding: TEXT_PAD,
                resolution: this._textResolution
            }).setOrigin(1, 0.5);

            rowContainer.add([btnBg, label, badge]);

            const hit = s.add.zone(padX + btnW * 0.5, y + btnH * 0.5, btnW, btnH)
                .setScrollFactor(0)
                .setInteractive({ useHandCursor: true });

            const slotObj = {
                floorId: null,
                visible: false,
                rowContainer,
                baseX: padX,
                baseY: y,
                btnBg,
                label,
                badge,
                hit,
                btnW,
                btnH,
                state: 'missing',
                hovered: false,
                isBonus: false,
                reqLevel: 0,
                flashTimer: null
            };

            hit.on('pointerdown', () => {
                const targetFloor = slotObj.floorId;
                if (targetFloor === null || targetFloor === undefined) return;

                if (slotObj.state === 'missing') {
                    this._shakeSlot(slotObj, false);
                    return;
                }
                if (slotObj.state === 'locked') {
                    this._shakeSlot(slotObj, true);
                    return;
                }
                if (slotObj.state === 'current') {
                    this.setElevatorVisible(false);
                    return;
                }

                this.setElevatorVisible(false);
                this.scene.travelToLevelFloor(targetFloor);
            });

            this.elevatorContainer.add([rowContainer, hit]);
            this.floorButtons.push(slotObj);
        }

        this._onPointerMove = (pointer) => this._updateElevatorHover(pointer);
        this._onGameOut = () => {
            this._clearElevatorHover();
            this.setGoldTooltipVisible(false);
        };
        s.input.on('pointermove', this._onPointerMove);
        s.input.on('gameout', this._onGameOut);

        this._layoutElevatorPanel(s.scale.width, s.scale.height);
        this.refreshElevatorSelector();
    }

    refreshElevatorSelector() {
        if (!this.floorButtons) return;
        const currentFloor = this.scene.currentLevelData?.id || 1;
        const totalPages = Math.max(1, Math.ceil(MAX_AVAILABLE_LEVEL / LEVELS_PER_PAGE));
        this.elevatorPage = Math.max(0, Math.min(this.elevatorPage, totalPages - 1));

        const pageFloors = getPageFloors(this.elevatorPage);
        const pageLabel = `${this.elevatorPage + 1} / ${totalPages}`;
        if (this.elevatorPageText && this.elevatorPageText.text !== pageLabel) {
            this.elevatorPageText.setText(pageLabel);
        }

        const local = this.elevatorContainer?.visible
            ? this._getElevatorLocalPoint(this.scene.input?.activePointer)
            : null;

        this.floorButtons.forEach((slot, idx) => {
            const floorId = pageFloors[idx];
            const isValid = floorId !== undefined && floorId !== null;
            const prevFloorId = slot.floorId;
            const prevVisible = slot.visible;
            const prevState = slot.state;
            const prevReqLevel = slot.reqLevel;
            const prevIsBonus = slot.isBonus;

            slot.floorId = isValid ? floorId : null;
            slot.visible = isValid;
            slot.rowContainer.setVisible(isValid);
            slot.hit.setVisible(isValid);
            if (slot.hit.input) slot.hit.input.enabled = isValid;

            if (!isValid) {
                slot.hovered = false;
                slot.flashTimer?.remove?.();
                slot.flashTimer = null;
                this.scene.tweens.killTweensOf(slot.rowContainer);
                slot.rowContainer.setX(slot.baseX);
                return;
            }

            const isBonus = isBonusLevel(floorId);
            const exists = Boolean(this.scene.levelsById?.[floorId]);
            const unlocked = exists && this.progress.isLevelUnlocked(floorId);
            const isCurrent = floorId === currentFloor;
            const reqLevel = isBonus ? getBonusUnlockLevel(floorId) : floorId - 1;

            let nextState = 'unlocked';
            if (!exists) nextState = 'missing';
            else if (!unlocked) nextState = 'locked';
            else if (isCurrent) nextState = 'current';
            else if (isBonus) nextState = 'bonus';

            const floorChanged = prevFloorId !== floorId || !prevVisible;
            const stateChanged =
                floorChanged ||
                prevState !== nextState ||
                prevReqLevel !== reqLevel ||
                prevIsBonus !== isBonus;

            slot.isBonus = isBonus;
            slot.reqLevel = reqLevel;
            slot.state = nextState;

            if (floorChanged) {
                slot.label.setText(formatFloorLabel(floorId));
            }
            if (stateChanged) {
                slot.flashTimer?.remove?.();
                slot.flashTimer = null;
                this.scene.tweens.killTweensOf(slot.rowContainer);
                slot.rowContainer.setX(slot.baseX);
            }

            const nextCursor = (nextState === 'unlocked' || nextState === 'bonus') ? 'pointer' : 'default';
            if (slot.hit.input && slot.hit.input.cursor !== nextCursor) {
                slot.hit.input.cursor = nextCursor;
            }

            let hoverChanged = false;
            if (local) {
                const inside =
                    local.x >= slot.baseX &&
                    local.x <= slot.baseX + slot.btnW &&
                    local.y >= slot.baseY &&
                    local.y <= slot.baseY + slot.btnH;
                if (inside !== slot.hovered) {
                    slot.hovered = inside;
                    hoverChanged = true;
                }
            }

            if (stateChanged || (hoverChanged && (nextState === 'unlocked' || nextState === 'bonus'))) {
                this._drawFloorButton(slot);
            }
        });
    }

    setElevatorVisible(visible) {
        const nextVisible = Boolean(visible);
        const justOpened = nextVisible && !this.elevatorVisible;
        const justClosed = !nextVisible && this.elevatorVisible;

        if (justOpened) {
            const currentFloor = this.scene.currentLevelData?.id || 1;
            this.elevatorPage = getPageForLevel(currentFloor);
            this._layoutElevatorPanel(this.scene.scale.width, this.scene.scale.height);
        } else if (justClosed) {
            if (this.elevatorContainer) {
                this.scene.tweens.killTweensOf(this.elevatorContainer);
            }
            this._clearElevatorHover();
        }

        this.elevatorVisible = nextVisible;
        this.syncVisibility();

        if (justOpened) {
            this.refreshElevatorSelector();
            if (this.elevatorContainer) {
                this.scene.tweens.killTweensOf(this.elevatorContainer);
                this.elevatorContainer.setAlpha(0);
                this.elevatorContainer.setY(this._elevatorBaseY + 8);
                this.scene.tweens.add({
                    targets: this.elevatorContainer,
                    alpha: 1,
                    y: this._elevatorBaseY,
                    duration: 160,
                    ease: 'Cubic.easeOut'
                });
            }
        }
    }

    showBackgroundCloneGain() {}

    refreshMuteButton() {
        if (!this.muteBtnBg || !this.muteBtnIcon) return;

        const muted = cgSDK.isMuted();
        const platformMuted = cgSDK.isPlatformMuted();

        this.muteBtnBg.clear();
        this.muteBtnBg.fillStyle(0x0f172a, 0.88).fillRoundedRect(0, 0, 44, 44, 12);
        this.muteBtnBg.lineStyle(2, muted ? 0xf87171 : 0xfbbf24, platformMuted ? 0.45 : 0.9)
            .strokeRoundedRect(0, 0, 44, 44, 12);

        const g = this.muteBtnIcon;
        g.clear();
        g.fillStyle(muted ? 0xfca5a5 : 0xfef08a, 1);
        g.fillRoundedRect(10, 17, 6, 10, 1.5);
        g.beginPath().moveTo(15, 17).lineTo(23, 11).lineTo(23, 33).lineTo(15, 27).closePath().fillPath();

        if (muted) {
            g.lineStyle(2.6, 0xef4444, 1).beginPath()
                .moveTo(27, 16).lineTo(35, 28)
                .moveTo(35, 16).lineTo(27, 28)
                .strokePath();
        } else {
            g.lineStyle(2.2, 0xfef08a, 0.95);
            g.beginPath().arc(24, 22, 5.5, -0.7, 0.7, false).strokePath();
            g.beginPath().arc(24, 22, 10, -0.65, 0.65, false).strokePath();
        }

        this.muteButtonContainer.setAlpha(platformMuted ? 0.65 : 1);
    }

    createTouchControls() {
        const deviceType = cgSDK.getDeviceType();
        if (deviceType !== 'mobile' && deviceType !== 'tablet') {
            this.touchControls = null;
            return;
        }

        const s = this.scene;
        s.input.addPointer(2);
        const { width: w, height: h } = s.scale;

        const root = s.add.container(0, 0).setScrollFactor(0).setDepth(55);

        const makePadButton = (cx, cy, radius, symbol, accentColor) => {
            const c = s.add.container(cx, cy);
            const bg = s.add.graphics()
                .fillStyle(0x0f172a, 0.58).fillCircle(0, 0, radius)
                .lineStyle(2.5, accentColor, 0.85).strokeCircle(0, 0, radius);

            const txt = s.add.text(0, 0, symbol, {
                fontFamily: UI_FONT,
                fontSize: `${Math.round(radius * 0.72)}px`,
                fontStyle: 'bold',
                color: '#fef08a',
                padding: TEXT_PAD,
                resolution: this._textResolution
            }).setOrigin(0.5);

            c.add([bg, txt]);
            root.add(c);
            return { container: c, cx, cy, radius };
        };

        const leftBtn = makePadButton(78, h - 76, 44, '◀', 0xfbbf24);
        const rightBtn = makePadButton(184, h - 76, 44, '▶', 0xfbbf24);
        const jumpBtn = makePadButton(w - 86, h - 82, 50, '▲', 0x34d399);
        const dashBtn = makePadButton(w - 178, h - 118, 32, '⚡', 0x34d399);
        const resetBtn = makePadButton(w - 188, h - 60, 28, '↻', 0x38bdf8);

        const dashHit = s.add.zone(0, 0, 64, 64).setScrollFactor(0).setInteractive();
        dashBtn.container.add(dashHit);
        dashHit.on('pointerdown', () => {
            this.touchInput.dashJustPressed = true;
            dashBtn.container.setScale(0.92);
        });
        dashHit.on('pointerup', () => dashBtn.container.setScale(1));
        dashHit.on('pointerout', () => dashBtn.container.setScale(1));

        const resetHitZone = s.add.zone(0, 0, 56, 56).setScrollFactor(0).setInteractive();
        resetBtn.container.add(resetHitZone);
        resetHitZone.on('pointerdown', () => {
            this.touchInput.respawnJustPressed = true;
            resetBtn.container.setScale(0.92);
        });
        resetHitZone.on('pointerup', () => resetBtn.container.setScale(1));
        resetHitZone.on('pointerout', () => resetBtn.container.setScale(1));

        this.touchControls = { root, leftBtn, rightBtn, jumpBtn, dashBtn, resetBtn };
    }

    refreshTextResolution() {
        const nextRes = getTextResolution(this.scene);
        if (nextRes !== this._textResolution) {
            this._textResolution = nextRes;

            [
                this.goldValueText,
                ...(this.goldRateLabels || []),
                this.goldRateSecText,
                this.goldRateMinText,
                this.goldRateHourText,
                this.timerValueText,
                this.timerRecordText,
                this.elevatorTitleText,
                this.elevatorPageText
            ].forEach((t) => applyTextResolution(t, nextRes));

            if (this.floorButtons) {
                this.floorButtons.forEach((slot) => {
                    applyTextResolution(slot.label, nextRes);
                    applyTextResolution(slot.badge, nextRes);
                });
            }

            if (this.touchControls?.root) {
                this.touchControls.root.list.forEach((c) => {
                    c.list?.forEach((child) => {
                        if (child.type === 'Text') applyTextResolution(child, nextRes);
                    });
                });
            }

            this._lastGoldPillW = 0;
            this._updateGoldText(this._rollingGold !== null ? this._rollingGold : this.progress.gold);
            this.refreshGoldRates();
        }

        this.scene.recordScreen?.refreshTextResolution?.();
        this.scene.upgradeBlocks?.forEach((ub) => ub.refreshTextResolution?.());
    }

    onResize(gameSize) {
        const { width: w, height: h } = gameSize;
        if (this.timerHudContainer) this.timerHudContainer.setX(Math.round(w * 0.5));
        if (this.muteButtonContainer) this.muteButtonContainer.setX(Math.round(w - 62));
        if (this.touchControls) {
            const { leftBtn, rightBtn, jumpBtn, dashBtn, resetBtn } = this.touchControls;
            leftBtn.cy = h - 76;
            leftBtn.container.setPosition(leftBtn.cx, leftBtn.cy);
            rightBtn.cy = h - 76;
            rightBtn.container.setPosition(rightBtn.cx, rightBtn.cy);
            jumpBtn.cx = w - 86;
            jumpBtn.cy = h - 82;
            jumpBtn.container.setPosition(jumpBtn.cx, jumpBtn.cy);
            dashBtn.cx = w - 178;
            dashBtn.cy = h - 118;
            dashBtn.container.setPosition(dashBtn.cx, dashBtn.cy);
            resetBtn.cx = w - 188;
            resetBtn.cy = h - 60;
            resetBtn.container.setPosition(resetBtn.cx, resetBtn.cy);
        }
        this._layoutElevatorPanel(w, h);
        this.refreshTextResolution();
    }

    updateTouchInputState() {
        if (!this.touchControls || !this.touchControls.root.visible) {
            this.touchInput.left = false;
            this.touchInput.right = false;
            this.touchInput.jump = false;
            return;
        }

        const { leftBtn, rightBtn, jumpBtn } = this.touchControls;
        const pointers = this.scene.input.manager?.pointers || [this.scene.input.activePointer];

        const isInside = (px, py, btn) => {
            const dx = px - btn.cx;
            const dy = py - btn.cy;
            const hitR = btn.radius + 14;
            return dx * dx + dy * dy <= hitR * hitR;
        };

        let leftDown = false;
        let rightDown = false;
        let jumpDown = false;

        for (let i = 0; i < pointers.length; i++) {
            const p = pointers[i];
            if (!p || !p.isDown) continue;
            if (isInside(p.x, p.y, leftBtn)) leftDown = true;
            if (isInside(p.x, p.y, rightBtn)) rightDown = true;
            if (isInside(p.x, p.y, jumpBtn)) jumpDown = true;
        }

        this.touchInput.left = leftDown;
        this.touchInput.right = rightDown;
        this.touchInput.jump = jumpDown;

        leftBtn.container.setScale(leftDown ? 0.92 : 1).setAlpha(leftDown ? 1 : 0.78);
        rightBtn.container.setScale(rightDown ? 0.92 : 1).setAlpha(rightDown ? 1 : 0.78);
        jumpBtn.container.setScale(jumpDown ? 0.92 : 1).setAlpha(jumpDown ? 1 : 0.78);
    }

    refreshAll() {
        const p = this.progress;
        const levelId = this.scene.currentLevelData?.id || 1;
        const prevGold = this._lastObservedGold;
        this._lastObservedGold = p.gold;

        const displayedGold = this._rollingGold !== null ? this._rollingGold : p.gold;
        this._updateGoldText(displayedGold);
        this.refreshGoldRates();

        if (this.timerRecordText) {
            const nextBest = `BEST ${formatRunTime(p.getBestTimeMs(levelId))}`;
            if (this.timerRecordText.text !== nextBest) {
                this.timerRecordText.setText(nextBest);
            }
        }
        if (this.scene.recordScreen) {
            this.scene.recordScreen.updateData(
                p.getBestTimeMs(levelId),
                p.getCloneGoldPerRun(levelId),
                p.getGoldPerRun(levelId)
            );
        }
        this.scene.upgradeBlocks.forEach((ub) => {
            ub.refreshInfo(p.getUpgradeLevel(ub.upgradeId, ub.levelId), p.gold);
        });
        if (this.elevatorVisible) {
            this.refreshElevatorSelector();
        }
        this.syncVisibility();

        if (this._rollingGold === null && p.gold > prevGold) {
            this._queueMiniGoldGain(p.gold - prevGold);
        }
    }

    syncVisibility() {
        const editorOpen = Boolean(this.scene.levelEditor && this.scene.levelEditor.isEditorActive);
        const ridingElevator = Boolean(this.scene.isRidingElevator);
        const inLevel = this.scene.inLevel;

        if (this.goldHudContainer) {
            const showGold = !editorOpen && !inLevel;
            this.goldHudContainer.setVisible(showGold);
            if (!showGold && this._goldTooltipVisible) {
                this.setGoldTooltipVisible(false);
            }
        }
        if (this.timerHudContainer) {
            const showTimer = !editorOpen && inLevel;
            this.timerHudContainer.setVisible(showTimer);
            this._updateTimerProximityFade(showTimer);
        }
        if (this.muteButtonContainer) this.muteButtonContainer.setVisible(!editorOpen);
        if (this.elevatorContainer) {
            const showElevator = !editorOpen && !inLevel && !ridingElevator && this.elevatorVisible;
            this.elevatorContainer.setVisible(showElevator);
            if (!showElevator) this._clearElevatorHover();
        }
        if (this.touchControls) {
            this.touchControls.root.setVisible(!editorOpen && !ridingElevator);
            this.touchControls.dashBtn?.container.setVisible(this.progress.hasDash);
        }
    }

    popGoldHud(amount = 0) {
        if (amount > 0) {
            this._queueMiniGoldGain(amount);
        } else {
            this._playMiniPulse();
        }
    }

    setTimerMs(ms) {
        if (this.timerValueText) {
            const next = formatRunTime(ms);
            if (this.timerValueText.text !== next) {
                this.timerValueText.setText(next);
            }
        }
    }

    destroy() {
        this.clearRewardFx();
        if (this._onPointerMove) {
            this.scene.input.off('pointermove', this._onPointerMove);
            this._onPointerMove = null;
        }
        if (this._onGameOut) {
            this.scene.input.off('gameout', this._onGameOut);
            this._onGameOut = null;
        }
        if (this._onWindowResize && typeof window !== 'undefined') {
            window.removeEventListener('resize', this._onWindowResize);
            this._onWindowResize = null;
        }
        if (this.floorButtons) {
            this.floorButtons.forEach((slot) => {
                slot.flashTimer?.remove?.();
                this.scene.tweens.killTweensOf(slot.rowContainer);
            });
        }
        if (this.elevatorContainer) this.scene.tweens.killTweensOf(this.elevatorContainer);
        if (this.timerHudContainer) this.scene.tweens.killTweensOf(this.timerHudContainer);
        if (this._hudSparkEmitter) {
            this._hudSparkEmitter.destroy();
            this._hudSparkEmitter = null;
        }
        this.scene.scale.off('resize', this.onResize, this);
    }
}