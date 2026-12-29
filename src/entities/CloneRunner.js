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
        this._shadowFrameSkip = Math.floor(Math.random() * 2);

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

    isInCameraView(margin = 90) {
        const cam = this.scene?.cameras?.main;
        if (!cam) return true;
        const view = cam.worldView;
        return (
            this.x >= view.x - margin &&
            this.x <= view.right + margin &&
            this.y >= view.y - margin &&
            this.y <= view.bottom + margin
        );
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
        } else {
            this.elapsedMs += dtMs;
        }

        while (this.elapsedMs >= this.durationMs) {
            this.elapsedMs -= this.durationMs;
            if (onLoopComplete) {
                const last = this.recording[this.recording.length - 1];
                onLoopComplete(last.x, last.y, this.isInCameraView(120));
            }
        }

        const sample = this.sampleAt(this.elapsedMs);
        this.setPosition(sample.x, sample.y);
        this.facing = sample.facing || 1;

        const onScreen = this.isInCameraView();
        this.setVisible(onScreen);
        this.groundShadow.setVisible(onScreen);

        if (!onScreen) return;

        this.animate(dtMs / 1000, sample.vx, sample.vy, sample.isGrounded);
        this.updateShadow(platforms, sample.vx);
    }

    updateShadow(platforms, vx = 0) {
        this._shadowFrameSkip = (this._shadowFrameSkip + 1) & 1;
        if (this._shadowFrameSkip !== 0) return;

        this.groundShadow.clear();

        let closestGroundY = null;
        for (let i = 0; i < platforms.length; i++) {
            const p = platforms[i];
            if (!p || p.type === 'spikes') continue;

            const hw = p.width * 0.5;
            const hh = p.height * 0.5;
            const cx = p.x + hw;
            if (Math.abs(this.x - cx) > hw + hh + 24) continue;

            const angle = p.angle || 0;
            if (p._shadowAngle !== angle) {
                const rad = Phaser.Math.DegToRad(angle);
                p._shadowAngle = angle;
                p._shadowCos = Math.cos(rad);
                p._shadowSin = Math.sin(rad);
            }

            const cos = p._shadowCos;
            if (Math.abs(cos) < 0.15) continue;

            const sin = p._shadowSin;
            const cy = p.y + hh;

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
        const speedSquash = 1 - Math.min(0.18, Math.abs(vx) / 2500);
        const shadowWidth = 36 * (0.35 + 0.65 * factor) * speedSquash;
        this.groundShadow.fillStyle(0x082f49, 0.26 * factor * factor);
        this.groundShadow.fillEllipse(this.x, closestGroundY + 1, shadowWidth, 6);
    }

    animate(dt, vx, vy, isGrounded) {
        const speedRatio = Math.min(1, Math.abs(vx) / 265);
        const fastLerp = 1 - Math.exp(-18 * dt);
        const turnLerp = 1 - Math.exp(-16 * dt);

        this.turnAngle = Phaser.Math.Linear(this.turnAngle, this.facing, turnLerp);

        const airPitch = !isGrounded ? Phaser.Math.Clamp(-vy / 2600, -0.14, 0.14) * this.turnAngle : 0;
        const targetTilt = Phaser.Math.Clamp((vx / 265) * 0.22 + airPitch, -0.36, 0.36);
        this.coinTilt = Phaser.Math.Linear(this.coinTilt, targetTilt, fastLerp);
        this.shimmerPhase += dt * 2.8;

        let bobOffset = 0;
        let backLeg = { swing: 0, lift: 0 };
        let frontLeg = { swing: 0, lift: 0 };
        let legLift = 0;

        if (!isGrounded) {
            const airFactor = Phaser.Math.Clamp(vy / 750, -1, 1);
            backLeg = { swing: 0.65 - airFactor * 0.3, lift: 0.45 };
            frontLeg = { swing: -0.55 + airFactor * 0.25, lift: 0.35 };
            legLift = vy < 0 ? -4 : 1;
        } else if (speedRatio > 0.05) {
            this.walkCycle += dt * (10 + speedRatio * 11);

            const backPhase = this.walkCycle;
            const frontPhase = this.walkCycle + Math.PI;

            backLeg = {
                swing: Math.sin(backPhase) * speedRatio,
                lift: Math.max(0, Math.cos(backPhase)) * speedRatio
            };
            frontLeg = {
                swing: Math.sin(frontPhase) * speedRatio,
                lift: Math.max(0, Math.cos(frontPhase)) * speedRatio
            };

            bobOffset = -(1 - Math.cos(this.walkCycle * 2)) * 2.4 * speedRatio;
        } else {
            this.idleCycle += dt * 3.6;
            bobOffset = Math.sin(this.idleCycle) * 1.8;
        }

        this.drawCoinBody(bobOffset);
        this.drawCartoonLegs(backLeg, frontLeg, bobOffset, legLift, !isGrounded, speedRatio);
    }

    drawCoinBody(bobOffset) {
        const g = this.coinGraphics;
        g.clear();

        const centerY = -44 + bobOffset;
        const turnAbs = Math.abs(this.turnAngle);
        const radiusX = 11 + 7.5 * turnAbs;
        const radiusY = 21;
        const edgeThickness = -5.8 * this.turnAngle;

        g.save();
        g.translateCanvas(0, centerY);
        g.rotateCanvas(this.coinTilt);

        // 1. Tranche 3D holographique (épaisseur de la pièce)
        g.fillStyle(0x0369a1, 1);
        g.fillEllipse(edgeThickness, 0, radiusX * 2, radiusY * 2);

        // Reflet lumineux sur la tranche
        g.fillStyle(0x0284c7, 0.85);
        g.fillEllipse(edgeThickness * 0.85, -3, (radiusX - 1.5) * 2, (radiusY - 4) * 2);

        // Stries (cannelures) sur la tranche de la pièce
        if (Math.abs(edgeThickness) > 1.2) {
            g.lineStyle(1.4, 0x082f49, 0.55);
            for (let i = -3; i <= 3; i++) {
                const ry = i * 4.6;
                const edgeAtY = Math.sqrt(Math.max(0, 1 - (ry / radiusY) ** 2));
                const sx = (edgeThickness < 0 ? -radiusX : radiusX) * edgeAtY;
                g.beginPath();
                g.moveTo(sx, ry);
                g.lineTo(sx + edgeThickness * 0.9, ry);
                g.strokePath();
            }
        }

        g.lineStyle(2.6, 0x082f49, 1);
        g.strokeEllipse(edgeThickness, 0, radiusX * 2, radiusY * 2);

        // 2. Corps principal de la face avant (bleu cyan lumineux)
        g.fillStyle(0x0ea5e9, 1);
        g.fillEllipse(0, 0, radiusX * 2, radiusY * 2);

        // Dégradé supérieur lumineux (volume)
        g.fillStyle(0x38bdf8, 1);
        g.fillEllipse(0, -1.5, (radiusX - 1.8) * 2, (radiusY - 2.2) * 2);

        g.fillStyle(0x7dd3fc, 0.75);
        g.fillEllipse(-1.5 * this.turnAngle, -6.5, (radiusX - 4.5) * 2, (radiusY - 9.5) * 2);

        // 3. Listel interne en relief (biseau haut sombre / biseau bas clair)
        const innerRx = radiusX - 3.2;
        const innerRy = radiusY - 3.2;

        g.lineStyle(2.2, 0x0369a1, 0.7);
        g.strokeEllipse(0, -0.7, innerRx * 2, innerRy * 2);

        g.lineStyle(2, 0xe0f2fe, 0.95);
        g.strokeEllipse(0, 0.6, innerRx * 2, innerRy * 2);

        // Contour extérieur net
        g.lineStyle(2.6, 0x082f49, 1);
        g.strokeEllipse(0, 0, radiusX * 2, radiusY * 2);

        // 4. Emblème central biseauté
        const emblemW = Math.max(2.8, 5.2 * turnAbs);
        const emblemH = 19.5;
        const embX = -emblemW / 2;
        const embY = -emblemH / 2;

        g.fillStyle(0x0369a1, 0.95);
        g.fillRoundedRect(embX, embY, emblemW, emblemH, 2.4);

        g.fillStyle(0xfef08a, 0.92);
        const highlightW = Math.max(1.2, emblemW * 0.42);
        const highlightX = this.turnAngle >= 0 ? embX + emblemW - highlightW - 0.5 : embX + 0.5;
        g.fillRoundedRect(highlightX, embY + 1, highlightW, emblemH - 2, 1.4);

        // 5. Reflet spéculaire glissant (strictement contenu dans la pièce)
        const shimmerShift = Math.sin(this.shimmerPhase) * 2.2;
        const maxShimmerX = Math.max(2, radiusX - 4.5);
        const sLeft = Phaser.Math.Clamp((-5.5 + shimmerShift) * turnAbs, -maxShimmerX, maxShimmerX);
        const sTopRight = Phaser.Math.Clamp((-1.2 + shimmerShift) * turnAbs, -maxShimmerX, maxShimmerX);
        const sBotRight = Phaser.Math.Clamp((4.2 + shimmerShift) * turnAbs, -maxShimmerX, maxShimmerX);
        const sBotLeft = Phaser.Math.Clamp((0 + shimmerShift) * turnAbs, -maxShimmerX, maxShimmerX);

        g.fillStyle(0xffffff, 0.44);
        g.beginPath();
        g.moveTo(sLeft, -14.5);
        g.lineTo(sTopRight, -15.5);
        g.lineTo(sBotRight, 14.5);
        g.lineTo(sBotLeft, 15.5);
        g.closePath();
        g.fillPath();

        // Point d'éclat brillant en haut de la pièce
        if (turnAbs > 0.35) {
            const glintPulse = 0.65 + 0.35 * Math.sin(this.shimmerPhase * 1.8);
            g.fillStyle(0xffffff, 0.85 * glintPulse);
            g.fillEllipse(-4.5 * this.turnAngle, -12.5, 3.6 * turnAbs, 2.1);
        }

        g.restore();
    }

    drawCartoonLegs(backLeg, frontLeg, bobOffset, legLift, isAirborne, speedRatio) {
        const backState = typeof backLeg === 'object' ? backLeg : { swing: backLeg, lift: 0 };
        const frontState = typeof frontLeg === 'object' ? frontLeg : { swing: frontLeg, lift: 0 };

        this.drawCartoonLimb(
            this.backLegGraphics,
            3.2 * this.turnAngle,
            backState,
            bobOffset,
            legLift,
            isAirborne,
            speedRatio,
            true
        );
        this.drawCartoonLimb(
            this.frontLegGraphics,
            -3.2 * this.turnAngle,
            frontState,
            bobOffset,
            legLift,
            isAirborne,
            speedRatio,
            false
        );
    }

    drawCartoonLimb(g, hipLocalX, legState, bobOffset, liftY, isAirborne, speedRatio, isBack) {
        g.clear();

        const swing = legState.swing || 0;
        const lift = legState.lift || 0;

        const coinCenterY = -44 + bobOffset;
        const hipLocalY = 18.0;
        const cosT = Math.cos(this.coinTilt);
        const sinT = Math.sin(this.coinTilt);

        const hipX = hipLocalX * cosT - hipLocalY * sinT;
        const hipY = coinCenterY + hipLocalX * sinT + hipLocalY * cosT + liftY;

        const baseAnkleY = -6 + liftY;
        const strideX = swing * this.turnAngle * 13;
        const stepLift = isAirborne
            ? -Math.abs(swing) * 3.5
            : lift * 7.5;

        const ankleX = hipX + strideX;
        const ankleY = baseAnkleY - stepLift;

        const kneeBendDir = this.turnAngle;
        const bendAmount = isAirborne
            ? 7.5
            : 4.2 + speedRatio * 3.0 + lift * 4.2;
        const ctrlX = (hipX + ankleX) * 0.5 + kneeBendDir * bendAmount;
        const ctrlY = (hipY + ankleY) * 0.5 - (lift > 0.05 ? 2.5 : 1.0);

        const segments = 10;
        const points = [];
        for (let i = 0; i <= segments; i++) {
            const t = i / segments;
            const invT = 1 - t;
            points.push({
                x: invT * invT * hipX + 2 * invT * t * ctrlX + t * t * ankleX,
                y: invT * invT * hipY + 2 * invT * t * ctrlY + t * t * ankleY
            });
        }

        // Contour sombre de la jambe
        g.lineStyle(7.2, 0x082f49, 1);
        g.beginPath();
        g.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) g.lineTo(points[i].x, points[i].y);
        g.strokePath();

        // Intérieur de la jambe
        g.lineStyle(3.6, isBack ? 0x0284c7 : 0x38bdf8, 1);
        g.beginPath();
        g.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) g.lineTo(points[i].x, points[i].y);
        g.strokePath();

        // Reflet de volume sur l'avant de la jambe
        g.lineStyle(1.3, isBack ? 0x38bdf8 : 0xbae6fe, 0.75);
        g.beginPath();
        g.moveTo(points[1].x + this.turnAngle * 0.8, points[1].y);
        for (let i = 2; i < points.length - 1; i++) {
            g.lineTo(points[i].x + this.turnAngle * 0.8, points[i].y);
        }
        g.strokePath();

        // Basket cartoon
        const shoeDir = this.turnAngle;
        const shoeTilt = isAirborne
            ? swing * 0.35 * shoeDir
            : (-lift * 0.22 + (lift <= 0.05 ? swing * 0.12 : 0)) * shoeDir;

        g.save();
        g.translateCanvas(ankleX, ankleY + 1);
        g.rotateCanvas(shoeTilt);

        const shoeX = -5.2 + 3.5 * shoeDir;
        const shoeW = 15.2;
        const shoeH = 8.6;

        // Col / chaussette à la cheville
        g.fillStyle(isBack ? 0xbae6fe : 0xe0f2fe, 1);
        g.fillRoundedRect(-3.8, -5.2, 7.6, 4.2, 2);
        g.lineStyle(1.8, 0x082f49, 1);
        g.strokeRoundedRect(-3.8, -5.2, 7.6, 4.2, 2);

        // Corps de la basket
        g.fillStyle(isBack ? 0x0ea5e9 : 0xe0f2fe, 1);
        g.fillRoundedRect(shoeX, -3, shoeW, shoeH, { tl: 4.5, tr: 6.5, bl: 2.5, br: 2.5 });

        // Semelle extérieure claire épaisse
        g.fillStyle(isBack ? 0xe0f2fe : 0xffffff, 1);
        g.fillRoundedRect(shoeX, 2.6, shoeW, 3.0, 1.5);

        // Liseré de semelle
        g.lineStyle(1.2, 0x0369a1, 0.55);
        g.beginPath();
        g.moveTo(shoeX + 1, 2.6);
        g.lineTo(shoeX + shoeW - 1, 2.6);
        g.strokePath();

        // Reflet brillant sur le bout
        g.fillStyle(0xffffff, isBack ? 0.45 : 0.85);
        g.fillEllipse(shoeX + shoeW * 0.5 + 3.4 * shoeDir, -0.5, 4.6, 2.3);

        // Petit lacet sur le coup-de-pied
        g.lineStyle(1.5, 0x082f49, 0.85);
        const laceX = shoeX + shoeW * 0.5 - 0.8 * shoeDir;
        g.beginPath();
        g.moveTo(laceX, -2.5);
        g.lineTo(laceX + 1.4 * shoeDir, -0.6);
        g.strokePath();

        // Contour extérieur de la chaussure
        g.lineStyle(2.2, 0x082f49, 1);
        g.strokeRoundedRect(shoeX, -3, shoeW, shoeH, { tl: 4.5, tr: 6.5, bl: 2.5, br: 2.5 });

        g.restore();
    }

    preDestroy() {
        if (this.groundShadow) this.groundShadow.destroy();
        super.preDestroy();
    }
}