import Phaser from 'phaser';

export class GoldRewardFX {
    constructor(scene, progress, goldHUD) {
        this.scene = scene;
        this.progress = progress;
        this.goldHUD = goldHUD;

        this._activeObjects = new Set();
        this._activeTweens = new Set();
        this._rollingGold = null;
        this._rollTween = null;
        this._lastPulseAt = 0;
        this._sparkEmitter = null;

        this.ensureTextures();
    }

    get isRolling() {
        return this._rollingGold !== null;
    }

    get rollingGold() {
        return this._rollingGold;
    }

    ensureTextures() {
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

    _ensureSparkEmitter() {
        const s = this.scene;
        if (!this._sparkEmitter && s.textures.exists('particle_soft')) {
            this._sparkEmitter = s.add.particles(0, 0, 'particle_soft', {
                speed: { min: 45, max: 145 },
                scale: { start: 0.45, end: 0 },
                alpha: { start: 0.95, end: 0 },
                tint: [0xfef08a, 0xfbbf24, 0xffffff],
                lifespan: 260,
                emitting: false
            }).setScrollFactor(0).setDepth(71);
        }
        return this._sparkEmitter;
    }

    pulseGoldHud(intensity = 1, withRing = true) {
        const container = this.goldHUD.container;
        if (!container?.active || !container.visible) return;

        const now = this.scene.time.now;
        if (now - this._lastPulseAt < 55) return;
        this._lastPulseAt = now;

        const baseScale = this.goldHUD.baseScale || 1;
        const peak = baseScale * (1 + 0.065 * intensity);
        this.scene.tweens.killTweensOf(container);
        container.setScale(baseScale);
        const pulseTween = this.scene.tweens.add({
            targets: container,
            scaleX: peak,
            scaleY: peak,
            duration: 68,
            yoyo: true,
            ease: 'Quad.easeOut',
            onComplete: () => {
                this._activeTweens.delete(pulseTween);
                if (container?.active) container.setScale(baseScale);
            }
        });
        this._activeTweens.add(pulseTween);

        if (withRing && this.scene.textures.exists('fx_ring')) {
            const ring = this.scene.add.image(23, 22, 'fx_ring')
                .setTint(intensity > 1.2 ? 0xfef08a : 0xfbbf24)
                .setScale(0.09)
                .setAlpha(intensity > 1.2 ? 0.9 : 0.65);
            container.add(ring);
            this._activeObjects.add(ring);

            const ringTween = this.scene.tweens.add({
                targets: ring,
                scaleX: 0.23 + 0.06 * intensity,
                scaleY: 0.23 + 0.06 * intensity,
                alpha: 0,
                duration: 240,
                ease: 'Cubic.easeOut',
                onComplete: () => {
                    this._activeTweens.delete(ringTween);
                    this._activeObjects.delete(ring);
                    if (ring.active) ring.destroy();
                }
            });
            this._activeTweens.add(ringTween);
        }
    }

    playLevelFinishCoins(worldX, worldY, { isFirstClear = false, startGold = this.progress.gold } = {}) {
        const s = this.scene;
        const cam = s.cameras.main;
        const w = s.scale.width;
        const h = s.scale.height;

        this.goldHUD.resetPendingMiniGain(this.progress.gold);
        this.ensureTextures();
        const sparkEmitter = this._ensureSparkEmitter();

        const originX = Phaser.Math.Clamp(worldX - cam.scrollX, 24, w - 24);
        const originY = Phaser.Math.Clamp(worldY - cam.scrollY, 24, h - 24);
        const target = this.goldHUD.getIconScreenPos();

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
            this._activeObjects.add(coin);

            const burstTween = s.tweens.add({
                targets: coin,
                x: burstX,
                y: burstY,
                scaleX: baseScale,
                scaleY: baseScale,
                duration: burstDur,
                ease: 'Back.easeOut',
                onComplete: () => {
                    this._activeTweens.delete(burstTween);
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
                            this._activeTweens.delete(flyTween);
                            this._activeObjects.delete(coin);
                            if (coin.active) coin.destroy();

                            this.pulseGoldHud(isFirstClear ? 1.85 : 0.85, isFirstClear || i % 2 === 0);
                            if (sparkEmitter && (isFirstClear ? i % 2 === 0 : i === coinCount - 1)) {
                                sparkEmitter.explode(isFirstClear ? 3 : 2, target.x, target.y);
                            }
                        }
                    });
                    this._activeTweens.add(flyTween);
                }
            });
            this._activeTweens.add(burstTween);
        }

        if (this._rollTween) {
            this._rollTween.stop();
            this._rollTween = null;
        }

        if (this.progress.gold > startGold) {
            this._startGoldCounterRoll(startGold, isFirstClear ? 580 : 520, isFirstClear ? 680 : 360, isFirstClear);
        }
    }

    playOfflineClaimCoins(screenX, screenY, { startGold = 0, earnedGold = 0 } = {}) {
        const s = this.scene;
        const w = s.scale.width;
        const h = s.scale.height;

        this.goldHUD.resetPendingMiniGain(this.progress.gold);
        this.ensureTextures();
        const sparkEmitter = this._ensureSparkEmitter();

        const originX = Phaser.Math.Clamp(screenX, 40, w - 40);
        const originY = Phaser.Math.Clamp(screenY, 40, h - 40);
        const target = this.goldHUD.getIconScreenPos();

        // Onde de choc dorée + éclats au centre de la modale
        if (s.textures.exists('fx_ring')) {
            const ring = s.add.image(originX, originY, 'fx_ring')
                .setScrollFactor(0)
                .setDepth(69)
                .setTint(0xfef08a)
                .setScale(0.18)
                .setAlpha(0.95);
            this._activeObjects.add(ring);

            const ringTween = s.tweens.add({
                targets: ring,
                scaleX: 1.55,
                scaleY: 1.55,
                alpha: 0,
                duration: 460,
                ease: 'Cubic.easeOut',
                onComplete: () => {
                    this._activeTweens.delete(ringTween);
                    this._activeObjects.delete(ring);
                    if (ring.active) ring.destroy();
                }
            });
            this._activeTweens.add(ringTween);
        }
        if (sparkEmitter) {
            sparkEmitter.explode(20, originX, originY);
        }

        // Petite pluie de pièces généreuse (24 à 28 pièces)
        const coinCount = earnedGold >= 1000 ? 28 : 24;
        for (let i = 0; i < coinCount; i++) {
            const angle = (i / coinCount) * Math.PI * 2 + Phaser.Math.FloatBetween(-0.22, 0.22);
            const dist = Phaser.Math.FloatBetween(86, 178);
            const burstX = Phaser.Math.Clamp(originX + Math.cos(angle) * dist, 28, w - 28);
            const burstY = Phaser.Math.Clamp(originY + Math.sin(angle) * dist * 0.78, 28, h - 28);
            const baseScale = Phaser.Math.FloatBetween(0.86, 1.24);
            const burstDur = Phaser.Math.Between(200, 320);
            const flyDur = Phaser.Math.Between(440, 620);
            const flyDelay = i * 24;
            const spinPhase = Phaser.Math.FloatBetween(0, Math.PI * 2);
            const spinTurns = Phaser.Math.FloatBetween(Math.PI * 3.5, Math.PI * 6);

            const midX = (burstX + target.x) * 0.5;
            const ctrlX = midX + Phaser.Math.FloatBetween(-90, 170);
            const ctrlY = Math.max(
                -30,
                Math.min(h - 30, Math.min(burstY, target.y) + Phaser.Math.FloatBetween(-120, 140))
            );

            const coin = s.add.image(originX, originY, 'coin_fx')
                .setScrollFactor(0)
                .setDepth(70)
                .setScale(0.22);
            this._activeObjects.add(coin);

            const burstTween = s.tweens.add({
                targets: coin,
                x: burstX,
                y: burstY,
                scaleX: baseScale,
                scaleY: baseScale,
                duration: burstDur,
                ease: 'Back.easeOut',
                onComplete: () => {
                    this._activeTweens.delete(burstTween);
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
                            coin.setScale(shrink * (Math.abs(flip) * 0.78 + 0.22), shrink);
                        },
                        onComplete: () => {
                            this._activeTweens.delete(flyTween);
                            this._activeObjects.delete(coin);
                            if (coin.active) coin.destroy();

                            const isLast = i === coinCount - 1;
                            this.pulseGoldHud(isLast ? 2.2 : 1.4, isLast || i % 3 === 0);
                            if (sparkEmitter && (isLast || i % 2 === 0)) {
                                sparkEmitter.explode(isLast ? 10 : 4, target.x, target.y);
                            }
                        }
                    });
                    this._activeTweens.add(flyTween);
                }
            });
            this._activeTweens.add(burstTween);
        }

        if (this.progress.gold > startGold) {
            this._startGoldCounterRoll(startGold, 480, 760, true);
        }
    }

    _startGoldCounterRoll(startGold, delay, duration, flashWhite) {
        const s = this.scene;
        if (this._rollTween) {
            this._rollTween.stop();
            this._rollTween = null;
        }

        this._rollingGold = startGold;
        this.goldHUD.setDisplayedGold(startGold);
        if (this.goldHUD.valueText?.active) {
            s.tweens.killTweensOf(this.goldHUD.valueText);
            this.goldHUD.valueText.setScale(1);
            if (flashWhite) this.goldHUD.setValueTextColor('#ffffff');
        }

        this._rollTween = s.tweens.addCounter({
            from: 0,
            to: 1,
            delay,
            duration,
            ease: 'Cubic.easeOut',
            onUpdate: (tw) => {
                const t = tw.getValue();
                const targetGold = this.progress.gold;
                this._rollingGold = t >= 1 ? targetGold : Math.round(startGold + (targetGold - startGold) * t);
                this.goldHUD.setDisplayedGold(this._rollingGold);
            },
            onComplete: () => {
                this._rollingGold = null;
                this._rollTween = null;
                this.goldHUD.syncLastObservedGold(this.progress.gold);
                this.goldHUD.setValueTextColor('#fef08a');
                this.goldHUD.setDisplayedGold(this.progress.gold);
            }
        });
    }

    clear() {
        this._activeTweens.forEach((tw) => tw?.stop?.());
        this._activeTweens.clear();

        this._activeObjects.forEach((obj) => {
            if (obj?.active) obj.destroy();
        });
        this._activeObjects.clear();

        if (this._rollTween) {
            this._rollTween.stop();
            this._rollTween = null;
        }
        this._rollingGold = null;

        this.goldHUD.resetFxVisuals(this.progress.gold);
    }

    destroy() {
        this.clear();
        if (this._sparkEmitter) {
            this._sparkEmitter.destroy();
            this._sparkEmitter = null;
        }
    }
}