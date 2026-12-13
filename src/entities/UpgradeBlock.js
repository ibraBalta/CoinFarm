import Phaser from 'phaser';
import { soundFX } from '../audio/SoundFX.js';

const TEXT_RESOLUTION = Math.max(2, Math.min(window.devicePixelRatio || 2, 3));

export const UPGRADE_DEFINITIONS = {
    gold_per_run: {
        title: 'GOLD / RUN',
        accentColor: 0xfbbf24,
        accentHex: '#fbbf24',
        baseCost: 3,
        growth: 1.75,
        formatEffect: (level) => `+${1 + level} Gold (Next +${2 + level})`,
        formatPurchase: (nextLevel) => `+${1 + nextLevel} GOLD / RUN!`
    },
    clone_count: {
        title: 'CLONES',
        accentColor: 0x38bdf8,
        accentHex: '#38bdf8',
        baseCost: 10,
        growth: 2.1,
        formatEffect: (level) => `${1 + level} Clones (Next ${2 + level})`,
        formatPurchase: (nextLevel) => `${1 + nextLevel} CLONES!`
    },
    clone_gold: {
        title: 'CLONE GOLD',
        accentColor: 0x67e8f9,
        accentHex: '#67e8f9',
        baseCost: 2,
        growth: 1.75,
        formatEffect: (level) => {
            const cur = ((1 + level) * 0.1).toFixed(1);
            const nxt = ((2 + level) * 0.1).toFixed(1);
            return `+${cur} Gold (Next +${nxt})`;
        },
        formatPurchase: (nextLevel) => `+${((1 + nextLevel) * 0.1).toFixed(1)} CLONE GOLD!`
    }
};

export function getUpgradeCost(id, level) {
    const def = UPGRADE_DEFINITIONS[id] || UPGRADE_DEFINITIONS.gold_per_run;
    return Math.round(def.baseCost * Math.pow(def.growth, level));
}

export class UpgradeBlock {
    constructor(scene, platformData, initialLevel = 0, currentGold = 0) {
        this.scene = scene;
        this.platformData = platformData;
        this.upgradeId = platformData.id || 'gold_per_run';
        this.def = UPGRADE_DEFINITIONS[this.upgradeId] || UPGRADE_DEFINITIONS.gold_per_run;
        this.level = initialLevel;
        this.lastHitAt = 0;

        const cx = platformData.x + platformData.width * 0.5;
        const cy = platformData.y + platformData.height * 0.5;
        this.cx = cx;
        this.cy = cy;

        this.root = scene.add.container(cx, cy);
        this.root.setDepth(7);

        this.bumpContainer = scene.add.container(0, 0);
        this.root.add(this.bumpContainer);

        this.glowRing = scene.add.graphics();
        this.podGraphics = scene.add.graphics();
        this.iconGraphics = scene.add.graphics();
        this.bumperPad = scene.add.graphics();

        this.bumpContainer.add([this.glowRing, this.podGraphics, this.iconGraphics, this.bumperPad]);

        // Sleek floating info plaque above the pod
        this.badgeContainer = scene.add.container(0, Math.round(-platformData.height * 0.5 - 44));
        this.root.add(this.badgeContainer);

        this.badgeBg = scene.add.graphics();
        this.badgeTitle = scene.add.text(0, -17, '', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '11px',
            fontWeight: '900',
            color: this.def.accentHex,
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5);

        this.badgeEffect = scene.add.text(0, 0, '', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '12px',
            fontWeight: '800',
            color: '#f8fafc',
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5);

        this.badgeCost = scene.add.text(0, 17, '', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '12px',
            fontWeight: '800',
            color: '#34d399',
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5);

        this.badgeContainer.add([this.badgeBg, this.badgeTitle, this.badgeEffect, this.badgeCost]);

        this.drawPod(currentGold);
        this.refreshInfo(this.level, currentGold);

        scene.tweens.add({
            targets: this.glowRing,
            scaleX: 1.07,
            scaleY: 1.07,
            alpha: 0.42,
            duration: 900,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        scene.tweens.add({
            targets: this.iconGraphics,
            y: -2.5,
            duration: 1100,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
    }

    getCost() {
        return getUpgradeCost(this.upgradeId, this.level);
    }

    drawPod(currentGold) {
        const w = this.platformData.width;
        const h = this.platformData.height;
        const hw = w * 0.5;
        const hh = h * 0.5;
        const affordable = currentGold >= this.getCost();
        const neonColor = affordable ? 0x34d399 : this.def.accentColor;

        // Outer neon aura
        const glow = this.glowRing;
        glow.clear();
        glow.lineStyle(3, neonColor, affordable ? 0.85 : 0.3);
        glow.strokeRoundedRect(-hw - 4, -hh - 4, w + 8, h + 8, 14);

        // Stylish obsidian & brushed-gold pod housing
        const g = this.podGraphics;
        g.clear();

        // Drop shadow
        g.fillStyle(0x020617, 0.42);
        g.fillRoundedRect(-hw + 4, -hh + 6, w, h, 12);

        // Side metallic fins
        g.fillStyle(0x334155, 1);
        g.fillRoundedRect(-hw - 3, -hh + 10, 6, h - 22, 3);
        g.fillRoundedRect(hw - 3, -hh + 10, 6, h - 22, 3);

        // Main dark slate body
        g.fillStyle(0x0f172a, 1);
        g.fillRoundedRect(-hw, -hh, w, h, 12);

        // Top gold crown bar
        g.fillStyle(0xd97706, 1);
        g.fillRoundedRect(-hw + 3, -hh + 3, w - 6, 11, { tl: 9, tr: 9, bl: 3, br: 3 });
        g.fillStyle(0xfef08a, 0.65);
        g.fillRoundedRect(-hw + 8, -hh + 5, w - 16, 3, 1.5);

        // Recessed glowing glass core window
        g.fillStyle(affordable ? 0x064e3b : 0x1e293b, 0.95);
        g.fillRoundedRect(-hw + 8, -hh + 16, w - 16, h - 28, 7);
        g.lineStyle(1.6, neonColor, 0.85);
        g.strokeRoundedRect(-hw + 8, -hh + 16, w - 16, h - 28, 7);

        // Outer metallic gold bevel
        g.lineStyle(2.6, 0xfbbf24, 0.95);
        g.strokeRoundedRect(-hw, -hh, w, h, 12);

        // Bottom cushioned spring bumper (visualizes hit-from-below)
        const pad = this.bumperPad;
        pad.clear();
        pad.fillStyle(neonColor, 1);
        pad.fillRoundedRect(-hw + 12, hh - 7, w - 24, 7, { tl: 2, tr: 2, bl: 5, br: 5 });
        pad.fillStyle(0xffffff, 0.45);
        pad.fillRoundedRect(-hw + 16, hh - 6, w - 32, 2, 1);

        this.drawCenterIcon();
    }

    drawCenterIcon() {
        const icon = this.iconGraphics;
        icon.clear();

        if (this.upgradeId === 'clone_count') {
            // Twin holographic coins emblem
            icon.fillStyle(0x0284c7, 1);
            icon.fillEllipse(-6, 1, 14, 18);
            icon.lineStyle(1.8, 0xe0f2fe, 0.9);
            icon.strokeEllipse(-6, 1, 14, 18);

            icon.fillStyle(0x38bdf8, 1);
            icon.fillEllipse(5, 3, 14, 18);
            icon.lineStyle(1.8, 0xffffff, 0.95);
            icon.strokeEllipse(5, 3, 14, 18);

            icon.fillStyle(0xfef08a, 0.95);
            icon.fillRoundedRect(3.5, -2, 3, 10, 1.2);
        } else if (this.upgradeId === 'clone_gold') {
            // Cyan-gold holographic coin with golden core
            icon.fillStyle(0x0284c7, 1);
            icon.fillCircle(2, 3, 12);
            icon.fillStyle(0x38bdf8, 1);
            icon.fillCircle(0, 2, 12);
            icon.lineStyle(2, 0xfef08a, 0.95);
            icon.strokeCircle(0, 2, 9);
            icon.fillStyle(0xfbbf24, 1);
            icon.fillCircle(0, 2, 5.5);
            icon.fillStyle(0xfef9c3, 0.9);
            icon.fillCircle(-1.5, 0.5, 2);
        } else {
            // Ornate gold coin + gem emblem
            icon.fillStyle(0xb45309, 1);
            icon.fillCircle(2, 3, 12);
            icon.fillStyle(0xfbbf24, 1);
            icon.fillCircle(0, 2, 12);
            icon.lineStyle(2, 0xfef08a, 0.95);
            icon.strokeCircle(0, 2, 9.5);
            icon.fillStyle(0xb45309, 0.95);
            icon.fillRoundedRect(-2, -4, 4, 12, 1.5);
            icon.fillStyle(0xfef9c3, 0.85);
            icon.fillRoundedRect(-1, -3, 2, 10, 1);
        }
    }

    refreshInfo(level, currentGold) {
        this.level = level;
        const cost = this.getCost();
        const affordable = currentGold >= cost;

        this.badgeTitle.setText(`${this.def.title} • Lv.${level}`);
        this.badgeEffect.setText(this.def.formatEffect(level));
        this.badgeCost.setText(`Cost: ${cost} Gold`);
        this.badgeCost.setColor(affordable ? '#34d399' : '#fca5a5');

        const plaqueW = Math.max(
            148,
            Math.ceil(Math.max(this.badgeTitle.width, this.badgeEffect.width, this.badgeCost.width)) + 22
        );
        const plaqueH = 56;
        const bg = this.badgeBg;
        bg.clear();
        bg.fillStyle(0x0f172a, 0.92);
        bg.fillRoundedRect(-plaqueW * 0.5, -plaqueH * 0.5, plaqueW, plaqueH, 10);
        bg.lineStyle(1.6, affordable ? 0x34d399 : this.def.accentColor, 0.85);
        bg.strokeRoundedRect(-plaqueW * 0.5, -plaqueH * 0.5, plaqueW, plaqueH, 10);

        this.drawPod(currentGold);
    }

    playBumpAnimation() {
        this.scene.tweens.killTweensOf(this.bumpContainer);
        this.bumpContainer.y = 0;
        this.scene.tweens.add({
            targets: this.bumpContainer,
            y: -12,
            duration: 75,
            yoyo: true,
            ease: 'Quad.easeOut'
        });
    }

    spawnFloatingLabel(text, color) {
        const label = this.scene.add.text(this.cx, this.cy - 28, text, {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '15px',
            fontWeight: '900',
            color,
            stroke: '#0f172a',
            strokeThickness: 4,
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5).setDepth(30);

        this.scene.tweens.add({
            targets: label,
            y: label.y - 42,
            alpha: 0,
            duration: 850,
            ease: 'Cubic.easeOut',
            onComplete: () => label.destroy()
        });
    }

    tryHitFromBelow(currentGold, onPurchase) {
        const now = this.scene.time.now;
        if (now - this.lastHitAt < 220) return false;
        this.lastHitAt = now;

        this.playBumpAnimation();
        const cost = this.getCost();

        if (currentGold >= cost) {
            const nextLevel = this.level + 1;
            soundFX.playUpgrade();

            const burst = this.scene.add.particles(this.cx, this.cy - 20, 'particle_soft', {
                speed: { min: 70, max: 190 },
                scale: { start: 0.75, end: 0 },
                alpha: { start: 1, end: 0 },
                tint: [0xfef08a, this.def.accentColor, 0x34d399],
                lifespan: 380,
                quantity: 14,
                emitting: false
            });
            burst.setDepth(20);
            burst.explode(14);
            this.scene.time.delayedCall(420, () => burst.destroy());

            this.spawnFloatingLabel(this.def.formatPurchase(nextLevel), '#34d399');
            onPurchase(cost, nextLevel);
            return true;
        }

        soundFX.playBump();
        this.spawnFloatingLabel(`Need ${cost} Gold`, '#fca5a5');
        return false;
    }

    setVisible(visible) {
        this.root.setVisible(visible);
    }

    destroy() {
        if (this.root) this.root.destroy();
    }
}
