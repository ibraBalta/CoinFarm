import Phaser from 'phaser';
import { UI_FONT, getTextResolution } from '../../ui/uiTheme.js';

export class WorldEffects {
    constructor(scene) {
        this.scene = scene;
        this.activeObjects = new Set();
        this._timers = new Set();
        this._deathBurst = null;
    }

    clearDeathBurst() {
        if (this._deathBurst) {
            this._deathBurst.destroy();
            this._deathBurst = null;
        }
    }

    spawnDeathBurst(x, y) {
        this.clearDeathBurst();
        const burst = this.scene.add.particles(x, y, 'particle_soft', {
            speed: { min: 80, max: 240 },
            scale: { start: 0.85, end: 0 },
            alpha: { start: 1, end: 0 },
            tint: [0xfbbf24, 0xef4444, 0xffffff],
            lifespan: 380,
            quantity: 16,
            emitting: false
        }).setDepth(20);
        burst.explode(16);
        this._deathBurst = burst;
        return burst;
    }

    spawnWinBurst(x, y, isFirstClear = false) {
        const burstCount = isFirstClear ? 32 : 20;
        const winBurst = this.scene.add.particles(x, y, 'particle_soft', {
            speed: isFirstClear ? { min: 110, max: 380 } : { min: 90, max: 240 },
            scale: isFirstClear ? { start: 1.05, end: 0 } : { start: 0.9, end: 0 },
            alpha: { start: 1, end: 0 },
            tint: [0xfbbf24, 0xfef08a, 0x34d399, 0xffffff],
            lifespan: isFirstClear ? 620 : 460,
            quantity: burstCount,
            emitting: false
        }).setDepth(25);
        winBurst.explode(burstCount);
        this.activeObjects.add(winBurst);

        const timer = this.scene.time.delayedCall(isFirstClear ? 680 : 500, () => {
            this._timers.delete(timer);
            this.activeObjects.delete(winBurst);
            if (winBurst.active) winBurst.destroy();
        });
        this._timers.add(timer);
    }

    spawnFinishShockwave(x, y, isFirstClear = false) {
        const s = this.scene;
        const spawnRing = (color, startScale, endScale, alpha, duration, delay = 0) => {
            if (!s.textures.exists('fx_ring')) return;
            const ring = s.add.image(x, y, 'fx_ring')
                .setTint(color)
                .setScale(startScale)
                .setAlpha(alpha)
                .setDepth(24);
            this.activeObjects.add(ring);

            s.tweens.add({
                targets: ring,
                scaleX: endScale,
                scaleY: endScale,
                alpha: 0,
                delay,
                duration,
                ease: 'Cubic.easeOut',
                onComplete: () => {
                    this.activeObjects.delete(ring);
                    if (ring.active) ring.destroy();
                }
            });
        };

        if (isFirstClear) {
            s.cameras.main.shake(210, 0.009);

            const flash = s.add.image(x, y, 'particle_soft')
                .setTint(0xfef08a)
                .setScale(1.2)
                .setAlpha(0.78)
                .setDepth(23);
            this.activeObjects.add(flash);
            s.tweens.add({
                targets: flash,
                scaleX: 9.5,
                scaleY: 9.5,
                alpha: 0,
                duration: 260,
                ease: 'Quad.easeOut',
                onComplete: () => {
                    this.activeObjects.delete(flash);
                    if (flash.active) flash.destroy();
                }
            });

            spawnRing(0xfbbf24, 0.18, 1.9, 0.95, 520, 0);
            spawnRing(0x34d399, 0.12, 1.45, 0.85, 460, 90);
        } else {
            spawnRing(0xfbbf24, 0.14, 0.58, 0.6, 300, 0);
        }
    }

    spawnCelebrationText(x, y, text, color = '#fef08a', duration = 1050, floatDistance = 48, options = {}) {
        const s = this.scene;
        const {
            fontSize = '18px',
            strokeThickness = 4,
            delay = 0,
            pop = false,
            clampToCamera = false
        } = options;

        let targetX = Math.round(x);
        let targetY = Math.round(y);
        if (clampToCamera) {
            const view = s.cameras.main.worldView;
            if (view.width > 240) {
                targetX = Math.round(Phaser.Math.Clamp(x, view.x + 120, view.right - 120));
            }
            if (view.height > 160) {
                targetY = Math.round(Phaser.Math.Clamp(y, view.y + 84, view.bottom - 60));
            }
        }

        const label = s.add.text(targetX, targetY, text, {
            fontFamily: UI_FONT,
            fontSize,
            fontStyle: 'bold',
            color,
            stroke: '#0f172a',
            strokeThickness,
            padding: { x: 4, y: 2 },
            resolution: getTextResolution(s)
        }).setOrigin(0.5).setDepth(35);

        if (pop) {
            label.setScale(0.45);
            s.tweens.add({
                targets: label,
                scaleX: 1,
                scaleY: 1,
                delay,
                duration: 220,
                ease: 'Back.easeOut'
            });
        }

        this.activeObjects.add(label);
        s.tweens.add({
            targets: label,
            y: targetY - floatDistance,
            alpha: 0,
            delay,
            duration,
            ease: 'Cubic.easeOut',
            onComplete: () => {
                this.activeObjects.delete(label);
                if (label.active) label.destroy();
            }
        });
    }

    clear() {
        this._timers.forEach((timer) => timer?.remove?.(false));
        this._timers.clear();

        this.clearDeathBurst();

        this.activeObjects.forEach((obj) => {
            if (!obj) return;
            this.scene.tweens?.killTweensOf?.(obj);
            if (obj.active) obj.destroy();
        });
        this.activeObjects.clear();
    }
}