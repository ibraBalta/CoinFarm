import Phaser from 'phaser';

export class CloneRunner extends Phaser.GameObjects.Container {
    constructor(scene) {
        super(scene, 0, 0);
        scene.add.existing(this);

        this.activeRun = false;
        this.recording = [];
        this.durationMs = 0;
        this.elapsedMs = 0;
        this.startDelayMs = 0;
        this.waitingToStart = false;

        this.facing = 1;
        this.turnAngle = 1;
        this.walkCycle = 0;
        this.idleCycle = 0;
        this.coinTilt = 0;
        this.shimmerPhase = 0;

        this.groundShadow = scene.add.graphics();
        this.groundShadow.setDepth(4);
        this.groundShadow.setVisible(false);

        this.setDepth(8);
        this.setAlpha(0.84);
        this.setVisible(false);

        this.backLegGraphics = scene.add.graphics();
        this.coinGraphics = scene.add.graphics();
        this.frontLegGraphics = scene.add.graphics();

        this.add([this.backLegGraphics, this.coinGraphics, this.frontLegGraphics]);
    }

    setRun(recording, durationMs, startDelayMs = 0) {
        if (!Array.isArray(recording) || recording.length === 0 || !durationMs || durationMs <= 0) {
            this.clearRun();
            return;
        }
        this.recording = recording;
        this.durationMs = durationMs;
        this.startDelayMs = Math.max(0, startDelayMs);

        if (this.startDelayMs > 0) {
            this.waitingToStart = true;
            this.elapsedMs = 0;
            this.setVisible(false);
            this.groundShadow.setVisible(false);
        } else {
            this.waitingToStart = false;
            this.elapsedMs = 0;
            this.setVisible(true);
            this.groundShadow.setVisible(true);
        }

        this.activeRun = true;
        const first = recording[0];
        this.setPosition(first.x, first.y);
    }

    clearRun() {
        this.activeRun = false;
        this.recording = [];
        this.durationMs = 0;
        this.elapsedMs = 0;
        this.startDelayMs = 0;
        this.waitingToStart = false;
        this.setVisible(false);
        this.groundShadow.setVisible(false);
    }

    sampleAt(timeMs) {
        const rec = this.recording;
        const len = rec.length;
        if (len === 1) return rec[0];

        if (timeMs <= rec[0].t) return rec[0];
        if (timeMs >= rec[len - 1].t) return rec[len - 1];

        let lo = 0;
        let hi = len - 1;
        while (lo + 1 < hi) {
            const mid = (lo + hi) >> 1;
            if (rec[mid].t <= timeMs) {
                lo = mid;
            } else {
                hi = mid;
            }
        }

        const a = rec[lo];
        const b = rec[hi];
        const span = b.t - a.t;
        const alpha = span > 0 ? Phaser.Math.Clamp((timeMs - a.t) / span, 0, 1) : 0;

        return {
            x: Phaser.Math.Linear(a.x, b.x, alpha),
            y: Phaser.Math.Linear(a.y, b.y, alpha),
            vx: Phaser.Math.Linear(a.vx, b.vx, alpha),
            vy: Phaser.Math.Linear(a.vy, b.vy, alpha),
            facing: alpha < 0.5 ? a.facing : b.facing,
            isGrounded: alpha < 0.5 ? a.isGrounded : b.isGrounded
        };
    }

    update(dtMs, platforms = [], onLoopComplete = null) {
        if (!this.activeRun || this.recording.length === 0 || this.durationMs <= 0) return;

        if (this.waitingToStart) {
            this.startDelayMs -= dtMs;
            if (this.startDelayMs > 0) {
                return;
            }
            this.waitingToStart = false;
            this.elapsedMs = -this.startDelayMs;
            this.startDelayMs = 0;
            this.setVisible(true);
            this.groundShadow.setVisible(true);
        } else {
            this.elapsedMs += dtMs;
        }

        while (this.elapsedMs >= this.durationMs) {
            this.elapsedMs -= this.durationMs;
            if (onLoopComplete) {
                const last = this.recording[this.recording.length - 1];
                onLoopComplete(last.x, last.y);
            }
        }

        const sample = this.sampleAt(this.elapsedMs);
        this.setPosition(sample.x, sample.y);
        this.facing = sample.facing || 1;

        this.animate(dtMs / 1000, sample.vx, sample.vy, sample.isGrounded);
        this.updateShadow(platforms);
    }

    updateShadow(platforms) {
        this.groundShadow.clear();

        let closestGroundY = null;
        for (let i = 0; i < platforms.length; i++) {
            const p = platforms[i];
            if (!p || p.type === 'spikes') continue;

            const cx = p.x + p.width * 0.5;
            const cy = p.y + p.height * 0.5;
            const hw = p.width * 0.5;
            const hh = p.height * 0.5;
            const rad = Phaser.Math.DegToRad(p.angle || 0);
            const cos = Math.cos(rad);
            const sin = Math.sin(rad);

            if (Math.abs(cos) < 0.15) continue;

            const dx = this.x - cx;
            const lx = (dx - hh * sin) / cos;
            if (Math.abs(lx) <= hw) {
                const surfaceY = cy + lx * sin - hh * cos;
                if (surfaceY >= this.y - 6 && (closestGroundY === null || surfaceY < closestGroundY)) {
                    closestGroundY = surfaceY;
                }
            }
        }

        if (closestGroundY === null) return;
        const distance = closestGroundY - this.y;
        if (distance < -6 || distance > 280) return;

        const factor = 1 - Math.max(0, distance) / 280;
        this.groundShadow.fillStyle(0x082f49, 0.25 * factor * factor);
        this.groundShadow.fillEllipse(this.x, closestGroundY + 1, 34 * (0.35 + 0.65 * factor), 6);
    }

    animate(dt, vx, vy, isGrounded) {
        const speedRatio = Math.min(1, Math.abs(vx) / 265);
        const fastLerp = 1 - Math.exp(-18 * dt);
        const turnLerp = 1 - Math.exp(-16 * dt);

        this.turnAngle = Phaser.Math.Linear(this.turnAngle, this.facing, turnLerp);
        const targetTilt = Phaser.Math.Clamp((vx / 265) * 0.22, -0.35, 0.35);
        this.coinTilt = Phaser.Math.Linear(this.coinTilt, targetTilt, fastLerp);
        this.shimmerPhase += dt * 3;

        let bobOffset = 0;
        let backCycle = 0;
        let frontCycle = Math.PI;
        let legLift = 0;

        if (!isGrounded) {
            const airFactor = Phaser.Math.Clamp(vy / 750, -1, 1);
            backCycle = -0.65 * this.turnAngle + airFactor * 0.35 * this.turnAngle;
            frontCycle = 0.55 * this.turnAngle - airFactor * 0.25 * this.turnAngle;
            legLift = vy < 0 ? -4 : 1;
        } else if (speedRatio > 0.05) {
            this.walkCycle += dt * (10 + speedRatio * 11);
            backCycle = Math.sin(this.walkCycle) * speedRatio;
            frontCycle = Math.sin(this.walkCycle + Math.PI) * speedRatio;
            bobOffset = -(1 - Math.cos(this.walkCycle * 2)) * 2.4 * speedRatio;
        } else {
            this.idleCycle += dt * 3.6;
            bobOffset = Math.sin(this.idleCycle) * 1.8;
            backCycle = 0;
            frontCycle = 0;
        }

        this.drawCoinBody(bobOffset);
        this.drawCartoonLimb(this.backLegGraphics, -5.5 * this.turnAngle, backCycle, legLift, !isGrounded, speedRatio, true);
        this.drawCartoonLimb(this.frontLegGraphics, 5.5 * this.turnAngle, frontCycle, legLift, !isGrounded, speedRatio, false);
    }

    drawCoinBody(bobOffset) {
        const g = this.coinGraphics;
        g.clear();

        const centerY = -44 + bobOffset;
        const turnAbs = Math.abs(this.turnAngle);
        const radiusX = 11 + 7.5 * turnAbs;
        const radiusY = 21;
        const edgeThickness = -5.5 * this.turnAngle;

        g.save();
        g.translateCanvas(0, centerY);
        g.rotateCanvas(this.coinTilt);

        g.fillStyle(0x0369a1, 1);
        g.fillEllipse(edgeThickness, 0, radiusX * 2, radiusY * 2);

        g.lineStyle(2.4, 0x082f49, 1);
        g.strokeEllipse(edgeThickness, 0, radiusX * 2, radiusY * 2);

        g.fillStyle(0x38bdf8, 1);
        g.fillEllipse(0, 0, radiusX * 2, radiusY * 2);

        g.fillStyle(0x7dd3fc, 1);
        g.fillEllipse(0, 0, (radiusX - 3) * 2, (radiusY - 3) * 2);

        g.lineStyle(2, 0xe0f2fe, 0.95);
        g.strokeEllipse(0, 0, radiusX * 2 - 2.5, radiusY * 2 - 2.5);

        g.lineStyle(2.4, 0x082f49, 1);
        g.strokeEllipse(0, 0, radiusX * 2, radiusY * 2);

        const emblemW = Math.max(2.6, 4.6 * turnAbs);
        g.fillStyle(0x0284c7, 0.95);
        g.fillRoundedRect(-emblemW / 2, -9.5, emblemW, 19, 2.2);
        g.fillStyle(0xfef08a, 0.9);
        g.fillRoundedRect(-emblemW / 2 + 1, -8.5, Math.max(1.2, emblemW * 0.45), 17, 1);

        const shimmerShift = Math.sin(this.shimmerPhase) * 2;
        g.fillStyle(0xffffff, 0.42);
        g.beginPath();
        g.moveTo((-6 + shimmerShift) * turnAbs, -14);
        g.lineTo((-1.5 + shimmerShift) * turnAbs, -15);
        g.lineTo((4.5 + shimmerShift) * turnAbs, 14);
        g.lineTo((0 + shimmerShift) * turnAbs, 15);
        g.closePath();
        g.fillPath();

        g.restore();
    }

    drawCartoonLimb(g, hipX, swing, liftY, isAirborne, speedRatio, isBack) {
        g.clear();

        const hipY = -24 + liftY;
        const baseAnkleY = -6 + liftY;
        const strideX = swing * 12.5;
        const stepLift = isAirborne
            ? -Math.abs(swing) * 3.5
            : Math.max(0, -swing * this.facing) * 6.5 * speedRatio;

        const ankleX = hipX + strideX;
        const ankleY = baseAnkleY - stepLift;

        const kneeBendDir = this.turnAngle;
        const bendAmount = isAirborne ? 7.5 : 4.5 + speedRatio * 4.5;
        const ctrlX = (hipX + ankleX) * 0.5 + kneeBendDir * bendAmount;
        const ctrlY = (hipY + ankleY) * 0.5 - 1.5;

        const segments = 8;
        const points = [];
        for (let i = 0; i <= segments; i++) {
            const t = i / segments;
            const invT = 1 - t;
            points.push({
                x: invT * invT * hipX + 2 * invT * t * ctrlX + t * t * ankleX,
                y: invT * invT * hipY + 2 * invT * t * ctrlY + t * t * ankleY
            });
        }

        g.lineStyle(6.8, 0x082f49, 1);
        g.beginPath();
        g.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) g.lineTo(points[i].x, points[i].y);
        g.strokePath();

        g.lineStyle(3.2, isBack ? 0x0284c7 : 0x38bdf8, 1);
        g.beginPath();
        g.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) g.lineTo(points[i].x, points[i].y);
        g.strokePath();

        const shoeDir = this.turnAngle;
        const shoeTilt = isAirborne ? swing * 0.35 : -stepLift * 0.045 * shoeDir;

        g.save();
        g.translateCanvas(ankleX, ankleY + 1);
        g.rotateCanvas(shoeTilt);

        const shoeX = -5 + 3.5 * shoeDir;
        const shoeW = 14.5;
        const shoeH = 8.2;

        g.fillStyle(isBack ? 0x0ea5e9 : 0xe0f2fe, 1);
        g.fillRoundedRect(shoeX, -3, shoeW, shoeH, { tl: 4, tr: 6, bl: 2.5, br: 2.5 });

        g.lineStyle(2.2, 0x082f49, 1);
        g.strokeRoundedRect(shoeX, -3, shoeW, shoeH, { tl: 4, tr: 6, bl: 2.5, br: 2.5 });

        g.restore();
    }

    preDestroy() {
        if (this.groundShadow) this.groundShadow.destroy();
        super.preDestroy();
    }
}
