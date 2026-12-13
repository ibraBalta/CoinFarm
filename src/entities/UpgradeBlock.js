import { soundFX } from '../audio/SoundFX.js';
import { formatGold } from '../ui/RecordScreen.js';

const TEXT_RESOLUTION = Math.max(2, Math.min(window.devicePixelRatio || 2, 3));
const UI_FONT = 'system-ui, -apple-system, sans-serif';

const BLOCK_THEME = {
    frameColor: 0xfbbf24,
    bodyColor: 0x0f172a,
    headerColor: 0x1e293b,
    screenColor: 0x060b16,
    bracketColor: 0x475569,
    textHex: '#fef08a',
    subTextHex: '#fde68a',
    affordableHex: '#34d399',
    lockedHex: '#fca5a5',
    maxedHex: '#c4b5fd'
};

export const UPGRADE_DEFINITIONS = {
    gold_per_run: {
        title: 'GOLD / RUN',
        scope: 'level',
        maxLevel: Infinity,
        baseCost: 3,
        growth: 1.75,
        formatCenter: (level) => `+${1 + level} → +${2 + level}`,
        formatPurchase: (nextLevel) => `+${1 + nextLevel} GOLD / RUN!`
    },
    clone_count: {
        title: 'CLONES',
        scope: 'level',
        maxLevel: Infinity,
        baseCost: 10,
        growth: 2.1,
        formatCenter: (level) => `${1 + level} → ${2 + level}`,
        formatPurchase: (nextLevel) => `${1 + nextLevel} CLONES!`
    },
    clone_gold: {
        title: 'CLONE GOLD',
        scope: 'level',
        maxLevel: Infinity,
        baseCost: 2,
        growth: 1.75,
        formatCenter: (level) => {
            const cur = formatGold((1 + level) * 0.1);
            const nxt = formatGold((2 + level) * 0.1);
            return `+${cur} → +${nxt}`;
        },
        formatPurchase: (nextLevel) => `+${formatGold((1 + nextLevel) * 0.1)} CLONE GOLD!`
    },
    clone_gold_global_50: {
        title: 'CLONE BONUS',
        scope: 'global',
        maxLevel: 1,
        baseCost: 15,
        growth: 1,
        formatCenter: (level) => (level >= 1 ? '+50%' : '×1.5'),
        formatPurchase: () => '+50% CLONE GOLD!'
    },
    dash_unlock: {
        title: 'DASH SKILL',
        scope: 'skill',
        maxLevel: 1,
        baseCost: 12,
        growth: 1,
        formatCenter: (level) => (level >= 1 ? 'ACTIVE' : 'UNLOCK'),
        formatPurchase: () => 'DASH UNLOCKED!'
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

        this.boxW = Math.max(108, platformData.width);
        this.boxH = Math.max(100, platformData.height);

        const cx = platformData.x + platformData.width * 0.5;
        const cy = platformData.y + platformData.height * 0.5;
        this.cx = cx;
        this.cy = cy;

        this.root = scene.add.container(cx, cy).setDepth(7);

        // Rails discrets reliant le bloc au plafond du hub
        this.mountGraphics = scene.add.graphics();
        this.root.add(this.mountGraphics);
        this.drawCeilingMounts();

        // Conteneur principal animé lors du choc par le dessous (bloc + panneau attaché)
        this.bumpContainer = scene.add.container(0, 0);
        this.root.add(this.bumpContainer);

        this.glowRing = scene.add.graphics();
        this.podGraphics = scene.add.graphics();
        this.priceCoinGraphics = scene.add.graphics();
        this.bumperPad = scene.add.graphics();

        const hh = this.boxH * 0.5;

        // Texte du panneau supérieur attaché au bloc (ex: GOLD / RUN, DASH SKILL)
        this.signY = -hh - 17;
        this.titleText = scene.add.text(0, this.signY, this.def.title, {
            fontFamily: UI_FONT,
            fontSize: '11px',
            fontWeight: '900',
            color: BLOCK_THEME.textHex,
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5);

        // Niveau d'upgrade dans le bandeau haut du carré
        this.levelText = scene.add.text(0, -hh + 12, '', {
            fontFamily: UI_FONT,
            fontSize: '10px',
            fontWeight: '900',
            color: BLOCK_THEME.subTextHex,
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5);

        // Valeur de progression au centre du carré (+6 -> +7) à la place des logos
        this.valueText = scene.add.text(0, -4, '', {
            fontFamily: UI_FONT,
            fontSize: '18px',
            fontWeight: '900',
            color: BLOCK_THEME.textHex,
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5);

        // Prix affiché dans la cartouche basse du carré
        this.priceText = scene.add.text(0, hh - 20, '', {
            fontFamily: UI_FONT,
            fontSize: '12px',
            fontWeight: '900',
            color: BLOCK_THEME.affordableHex,
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5);

        this.bumpContainer.add([
            this.glowRing,
            this.podGraphics,
            this.priceCoinGraphics,
            this.bumperPad,
            this.titleText,
            this.levelText,
            this.valueText,
            this.priceText
        ]);

        this.drawPod(currentGold);
        this.refreshInfo(this.level, currentGold);

        scene.tweens.add({
            targets: this.glowRing,
            scaleX: 1.04,
            scaleY: 1.04,
            alpha: 0.45,
            duration: 950,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
    }

    drawCeilingMounts() {
        const g = this.mountGraphics;
        g.clear();
        const signTopLocalY = -this.boxH * 0.5 - 30;
        const ceilingWorldY = 28;
        const ceilingLocalY = ceilingWorldY - this.cy;

        if (ceilingLocalY < signTopLocalY - 10) {
            const railOffset = this.boxW * 0.28;
            g.lineStyle(2, 0x334155, 0.5)
                .beginPath()
                .moveTo(-railOffset, ceilingLocalY).lineTo(-railOffset, signTopLocalY)
                .moveTo(railOffset, ceilingLocalY).lineTo(railOffset, signTopLocalY)
                .strokePath();
        }
    }

    getCost() {
        return getUpgradeCost(this.upgradeId, this.level);
    }

    isMaxed() {
        return this.level >= this.def.maxLevel;
    }

    drawPod(currentGold) {
        const w = this.boxW;
        const h = this.boxH;
        const hw = w * 0.5;
        const hh = h * 0.5;
        const cost = this.getCost();
        const maxed = this.isMaxed();
        const affordable = !maxed && cost !== null && currentGold >= cost;

        // Halo périphérique uniforme
        const glow = this.glowRing;
        glow.clear();
        glow.lineStyle(2.5, BLOCK_THEME.frameColor, affordable ? 0.8 : 0.28);
        glow.strokeRoundedRect(-hw - 4, -hh - 4, w + 8, h + 8, 15);

        const g = this.podGraphics;
        g.clear();

        // --- 1. PANNEAU SUPÉRIEUR ATTACHÉ AU BLOC ---
        const signW = Math.max(w + 8, Math.ceil(this.titleText.width) + 22);
        const signH = 26;
        const signTop = -hh - 30;
        const signBottom = signTop + signH;

        // Pattes de fixation métalliques soudées entre le panneau et le haut du bloc
        g.fillStyle(BLOCK_THEME.bracketColor, 1)
            .fillRect(-26, signBottom - 1, 7, 7)
            .fillRect(19, signBottom - 1, 7, 7);
        g.lineStyle(1.2, BLOCK_THEME.frameColor, 0.7)
            .strokeRect(-26, signBottom - 1, 7, 7)
            .strokeRect(19, signBottom - 1, 7, 7);

        // Ombre et plaque du panneau attaché
        g.fillStyle(0x020617, 0.45).fillRoundedRect(-signW * 0.5 + 3, signTop + 4, signW, signH, 8);
        g.fillStyle(BLOCK_THEME.bodyColor, 0.98).fillRoundedRect(-signW * 0.5, signTop, signW, signH, 8);
        g.fillStyle(BLOCK_THEME.headerColor, 0.9).fillRoundedRect(-signW * 0.5 + 3, signTop + 3, signW - 6, signH - 6, 5);
        g.lineStyle(2, BLOCK_THEME.frameColor, 0.95).strokeRoundedRect(-signW * 0.5, signTop, signW, signH, 8);

        // Rivets dorés aux coins du panneau
        g.fillStyle(BLOCK_THEME.frameColor, 0.9)
            .fillCircle(-signW * 0.5 + 6, signTop + signH * 0.5, 1.8)
            .fillCircle(signW * 0.5 - 6, signTop + signH * 0.5, 1.8);

        // --- 2. CORPS DU CARRÉ D'UPGRADE ---
        g.fillStyle(0x020617, 0.48).fillRoundedRect(-hw + 4, -hh + 6, w, h, 13);

        // Fixations latérales uniformes
        g.fillStyle(BLOCK_THEME.bracketColor, 1)
            .fillRoundedRect(-hw - 3, -hh + 18, 5, h - 38, 2.5)
            .fillRoundedRect(hw - 2, -hh + 18, 5, h - 38, 2.5);

        // Châssis principal
        g.fillStyle(BLOCK_THEME.bodyColor, 0.98).fillRoundedRect(-hw, -hh, w, h, 13);

        // Bandeau haut interne (Niveau d'upgrade)
        const headerH = 20;
        g.fillStyle(BLOCK_THEME.headerColor, 1)
            .fillRoundedRect(-hw + 3, -hh + 3, w - 6, headerH, { tl: 10, tr: 10, bl: 3, br: 3 });
        g.lineStyle(1, BLOCK_THEME.frameColor, 0.4)
            .beginPath()
            .moveTo(-hw + 6, -hh + 3 + headerH)
            .lineTo(hw - 6, -hh + 3 + headerH)
            .strokePath();

        // Écran central affichant "+6 -> +7"
        const screenTop = -hh + 26;
        const screenH = h - 61;
        g.fillStyle(BLOCK_THEME.screenColor, 0.98)
            .fillRoundedRect(-hw + 8, screenTop, w - 16, screenH, 7);
        g.lineStyle(1.4, BLOCK_THEME.frameColor, 0.55)
            .strokeRoundedRect(-hw + 8, screenTop, w - 16, screenH, 7);

        // Reflet diagonal discret sur l'écran
        g.fillStyle(0xffffff, 0.035)
            .beginPath()
            .moveTo(-hw + 10, screenTop + 2)
            .lineTo(-hw + 32, screenTop + 2)
            .lineTo(-hw + 16, screenTop + screenH - 2)
            .lineTo(-hw + 10, screenTop + screenH - 2)
            .closePath()
            .fillPath();

        // Cartouche basse pour le prix
        const priceBoxTop = hh - 31;
        const priceBoxH = 21;
        g.fillStyle(BLOCK_THEME.headerColor, 1)
            .fillRoundedRect(-hw + 8, priceBoxTop, w - 16, priceBoxH, 6);
        g.lineStyle(1.2, BLOCK_THEME.frameColor, 0.45)
            .strokeRoundedRect(-hw + 8, priceBoxTop, w - 16, priceBoxH, 6);

        // Bordure extérieure dorée uniforme
        g.lineStyle(2.4, BLOCK_THEME.frameColor, 0.95)
            .strokeRoundedRect(-hw, -hh, w, h, 13);

        // Plaque d'impact inférieure (bumper)
        const pad = this.bumperPad;
        pad.clear();
        pad.fillStyle(BLOCK_THEME.frameColor, 1)
            .fillRoundedRect(-hw + 14, hh - 7, w - 28, 7, { tl: 2, tr: 2, bl: 6, br: 6 });
        pad.fillStyle(0xfef08a, 0.65)
            .fillRoundedRect(-hw + 18, hh - 6, w - 36, 2, 1);
    }

    refreshInfo(level, currentGold) {
        this.level = level;
        const cost = this.getCost();
        const maxed = this.isMaxed();
        const affordable = !maxed && cost !== null && currentGold >= cost;
        const hh = this.boxH * 0.5;

        // Titre dans le panneau supérieur attaché
        this.titleText.setText(this.def.title);
        this.titleText.setColor(BLOCK_THEME.textHex);

        // Niveau d'upgrade seul
        if (this.def.maxLevel === 1) {
            this.levelText.setText(maxed ? 'MAXED' : 'SKILL');
        } else {
            this.levelText.setText(`LV. ${level}`);
        }
        this.levelText.setColor(BLOCK_THEME.subTextHex);

        // Progression chiffrée au centre (+6 -> +7) à la place des logos
        this.valueText.setText(this.def.formatCenter(level));
        this.valueText.setColor(BLOCK_THEME.textHex);
        this.valueText.setScale(1);
        const maxInnerW = this.boxW - 24;
        if (this.valueText.width > maxInnerW) {
            this.valueText.setScale(maxInnerW / this.valueText.width);
        }

        // Prix dans la cartouche basse du carré
        const coinG = this.priceCoinGraphics;
        coinG.clear();

        if (maxed || cost === null) {
            this.priceText.setText('MAXED');
            this.priceText.setColor(BLOCK_THEME.maxedHex);
            this.priceText.setX(0);
        } else {
            const costLabel = formatGold(cost);
            this.priceText.setText(costLabel);
            this.priceText.setColor(affordable ? BLOCK_THEME.affordableHex : BLOCK_THEME.lockedHex);

            const coinR = 5.5;
            const gap = 5;
            const totalW = coinR * 2 + gap + this.priceText.width;
            const coinX = -totalW * 0.5 + coinR;
            const priceY = hh - 20.5;

            coinG.fillStyle(0xb45309, 1).fillCircle(coinX + 0.8, priceY + 0.8, coinR);
            coinG.fillStyle(0xfbbf24, 1).fillCircle(coinX, priceY, coinR);
            coinG.lineStyle(1, 0xfef08a, 0.9).strokeCircle(coinX, priceY, coinR - 1.5);

            this.priceText.setX(coinX + coinR + gap + this.priceText.width * 0.5);
        }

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
        const label = this.scene.add.text(this.cx, this.cy - this.boxH * 0.5 - 42, text, {
            fontFamily: UI_FONT,
            fontSize: '14px',
            fontWeight: '900',
            color,
            stroke: '#0f172a',
            strokeThickness: 4,
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5).setDepth(30);

        this.scene.tweens.add({
            targets: label,
            y: label.y - 34,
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
            this.spawnFloatingLabel('ALREADY MAXED', BLOCK_THEME.maxedHex);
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
                tint: [0xfef08a, BLOCK_THEME.frameColor, 0x34d399],
                lifespan: 380,
                quantity: 14,
                emitting: false
            }).setDepth(20);
            burst.explode(14);
            this.scene.time.delayedCall(420, () => burst.destroy());

            this.spawnFloatingLabel(this.def.formatPurchase(nextLevel), BLOCK_THEME.affordableHex);
            onPurchase(cost, nextLevel);
            return true;
        }

        soundFX.playBump();
        this.spawnFloatingLabel(`NEED ${cost} GOLD`, BLOCK_THEME.lockedHex);
        return false;
    }

    setVisible(visible) {
        this.root.setVisible(visible);
    }

    destroy() {
        if (this.root) this.root.destroy();
    }
}