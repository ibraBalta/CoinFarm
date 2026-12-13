import Phaser from 'phaser';
import { soundFX } from '../audio/SoundFX.js';

const TEXT_RESOLUTION = Math.max(2, Math.min(window.devicePixelRatio || 2, 3));

export const UPGRADE_DEFINITIONS = {
    gold_per_run: {
        title: 'GOLD / RUN',
        scope: 'level',
        maxLevel: Infinity,
        accentColor: 0xfbbf24,
        accentHex: '#fbbf24',
        baseCost: 3,
        growth: 1.75,
        formatEffect: (level) => `+${1 + level} Gold (Next +${2 + level})`,
        formatPurchase: (nextLevel) => `+${1 + nextLevel} GOLD / RUN!`
    },
    clone_count: {
        title: 'CLONES',
        scope: 'level',
        maxLevel: Infinity,
        accentColor: 0x38bdf8,
        accentHex: '#38bdf8',
        baseCost: 10,
        growth: 2.1,
        formatEffect: (level) => `${1 + level} Clones (Next ${2 + level})`,
        formatPurchase: (nextLevel) => `${1 + nextLevel} CLONES!`
    },
    clone_gold: {
        title: 'CLONE GOLD',
        scope: 'level',
        maxLevel: Infinity,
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
    },
    clone_gold_global_50: {
        title: 'GLOBAL +50% CLONE GOLD',
        scope: 'global',
        maxLevel: 1,
        accentColor: 0xa78bfa,
        accentHex: '#c4b5fd',
        baseCost: 15,
        growth: 1,
        formatEffect: (level) => (level >= 1 ? 'ACTIVE: +50% All Levels' : '+50% Clone Gold (All Levels)'),
        formatPurchase: () => '+50% GLOBAL CLONE GOLD!'
    },
    dash_unlock: {
        title: 'DASH SKILL',
        scope: 'skill',
        maxLevel: 1,
        accentColor: 0x34d399,
        accentHex: '#34d399',
        baseCost: 12,
        growth: 1,
        formatEffect: (level) => (level >= 1 ? 'UNLOCKED [SPACE / SHIFT]' : 'Unlock Dash [SPACE / SHIFT]'),
        formatPurchase: () => 'DASH SKILL UNLOCKED!'
    }
};

export function getUpgradeCost(id, level) {
    const def = UPGRADE_DEFINITIONS[id] || UPGRADE_DEFINITIONS.gold_per_run;
    if (level >= def.maxLevel) return null;
    return Math.round(def.baseCost * Math.pow(def.growth, level));
}

export class UpgradeBlock {
    constructor(scene, platformData, initialLevel = 0, currentGold = 0) {
        this.scene = scene;
        this.platformData = platformData;
        this.upgradeId = platformData.id || 'gold_per_run';
        this.levelId = platformData.levelId || 1;
        this.def = UPGRADE_DEFINITIONS[this.upgradeId] || UPGRADE_DEFINITIONS.gold_per_run;
        this.level = initialLevel;
        this.lastHitAt = 0;

        const cx = platformData.x + platformData.width * 0.5;
        const cy = platformData.y + platformData.height * 0.5;
        this.cx = cx;
        this.cy = cy;

        this.root = scene.add.container(cx, cy).setDepth(7);
        this.bumpContainer = scene.add.container(0, 0);
        this.root.add(this.bumpContainer);

        this.glowRing = scene.add.graphics();
        this.podGraphics = scene.add.graphics();
        this.iconGraphics = scene.add.graphics();
        this.bumperPad = scene.add.graphics();
        this.bumpContainer.add([this.glowRing, this.podGraphics, this.iconGraphics, this.bumperPad]);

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

    isMaxed() {
        return this.level >= this.def.maxLevel;
    }

    isGlobalOrSkill() {
        return this.def.scope === 'global' || this.def.scope === 'skill';
    }

    drawPod(currentGold) {
        const w = this.platformData.width;
        const h = this.platformData.height;
        const hw = w * 0.5;
        const hh = h * 0.5;
        const cost = this.getCost();
        const maxed = this.isMaxed();
        const affordable = !maxed && cost !== null && currentGold >= cost;
        const neonColor = maxed ? 0xa78bfa : (affordable ? 0x34d399 : this.def.accentColor);

        const glow = this.glowRing;
        glow.clear();
        glow.lineStyle(3, neonColor, affordable ? 0.85 : 0.35);
        glow.strokeRoundedRect(-hw - 4, -hh - 4, w + 8, h + 8, 14);

        const g = this.podGraphics;
        g.clear();
        g.fillStyle(0x020617, 0.42).fillRoundedRect(-hw + 4, -hh + 6, w, h, 12);
        g.fillStyle(0x334155, 1).fillRoundedRect(-hw - 3, -hh + 10, 6, h - 22, 3).fillRoundedRect(hw - 3, -hh + 10, 6, h - 22, 3);
        g.fillStyle(0x0f172a, 1).fillRoundedRect(-hw, -hh, w, h, 12);
        g.fillStyle(this.isGlobalOrSkill() ? 0x059669 : 0xd97706, 1)
            .fillRoundedRect(-hw + 3, -hh + 3, w - 6, 11, { tl: 9, tr: 9, bl: 3, br: 3 });
        g.fillStyle(0xfef08a, 0.65).fillRoundedRect(-hw + 8, -hh + 5, w - 16, 3, 1.5);
        g.fillStyle(affordable ? 0x064e3b : 0x1e293b, 0.95).fillRoundedRect(-hw + 8, -hh + 16, w - 16, h - 28, 7);
        g.lineStyle(1.6, neonColor, 0.85).strokeRoundedRect(-hw + 8, -hh + 16, w - 16, h - 28, 7);
        g.lineStyle(2.6, 0xfbbf24, 0.95).strokeRoundedRect(-hw, -hh, w, h, 12);

        const pad = this.bumperPad;
        pad.clear();
        pad.fillStyle(neonColor, 1).fillRoundedRect(-hw + 12, hh - 7, w - 24, 7, { tl: 2, tr: 2, bl: 5, br: 5 });
        pad.fillStyle(0xffffff, 0.45).fillRoundedRect(-hw + 16, hh - 6, w - 32, 2, 1);

        this.drawCenterIcon();
    }

    drawCenterIcon() {
        const icon = this.iconGraphics;
        icon.clear();

        if (this.upgradeId === 'clone_count') {
            icon.fillStyle(0x0284c7, 1).fillEllipse(-6, 1, 14, 18);
            icon.lineStyle(1.8, 0xe0f2fe, 0.9).strokeEllipse(-6, 1, 14, 18);
            icon.fillStyle(0x38bdf8, 1).fillEllipse(5, 3, 14, 18);
            icon.lineStyle(1.8, 0xffffff, 0.95).strokeEllipse(5, 3, 14, 18);
            icon.fillStyle(0xfef08a, 0.95).fillRoundedRect(3.5, -2, 3, 10, 1.2);
        } else if (this.upgradeId === 'clone_gold' || this.upgradeId === 'clone_gold_global_50') {
            icon.fillStyle(0x0284c7, 1).fillCircle(2, 3, 12);
            icon.fillStyle(0xa78bfa, 1).fillCircle(0, 2, 12);
            icon.lineStyle(2, 0xfef08a, 0.95).strokeCircle(0, 2, 9);
            icon.fillStyle(0xfbbf24, 1).fillCircle(0, 2, 5.5);
        } else if (this.upgradeId === 'dash_unlock') {
            icon.fillStyle(0x34d399, 1);
            icon.fillTriangle(-9, -5, 4, 2, -9, 9);
            icon.fillTriangle(1, -5, 14, 2, 1, 9);
        } else {
            icon.fillStyle(0xb45309, 1).fillCircle(2, 3, 12);
            icon.fillStyle(0xfbbf24, 1).fillCircle(0, 2, 12);
            icon.lineStyle(2, 0xfef08a, 0.95).strokeCircle(0, 2, 9.5);
            icon.fillStyle(0xb45309, 0.95).fillRoundedRect(-2, -4, 4, 12, 1.5);
        }
    }

    refreshInfo(level, currentGold) {
        this.level = level;
        const cost = this.getCost();
        const maxed = this.isMaxed();
        const affordable = !maxed && cost !== null && currentGold >= cost;
        const tag = this.def.scope === 'skill'
            ? 'SKILL'
            : (this.def.scope === 'global' ? 'GLOBAL' : `LVL ${this.levelId} • Lv.${level}`);

        this.badgeTitle.setText(`${this.def.title} • ${tag}`);
        this.badgeEffect.setText(this.def.formatEffect(level));

        if (maxed || cost === null) {
            this.badgeCost.setText('MAXED');
            this.badgeCost.setColor('#c4b5fd');
        } else {
            this.badgeCost.setText(`Cost: ${cost} Gold`);
            this.badgeCost.setColor(affordable ? '#34d399' : '#fca5a5');
        }

        const plaqueW = Math.max(
            154,
            Math.ceil(Math.max(this.badgeTitle.width, this.badgeEffect.width, this.badgeCost.width)) + 24
        );
        const plaqueH = 56;
        const bg = this.badgeBg;
        bg.clear();
        bg.fillStyle(0x0f172a, 0.92).fillRoundedRect(-plaqueW * 0.5, -plaqueH * 0.5, plaqueW, plaqueH, 10);
        bg.lineStyle(1.6, maxed ? 0xa78bfa : (affordable ? 0x34d399 : this.def.accentColor), 0.85)
            .strokeRoundedRect(-plaqueW * 0.5, -plaqueH * 0.5, plaqueW, plaqueH, 10);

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

        if (this.isMaxed()) {
            soundFX.playBump();
            this.spawnFloatingLabel('ALREADY MAXED', '#c4b5fd');
            return false;
        }

        const cost = this.getCost();
        if (cost !== null && currentGold >= cost) {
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
            }).setDepth(20);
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