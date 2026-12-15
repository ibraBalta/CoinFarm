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

export const LEVEL_UPGRADE_CONFIGS = {
    1: {
        maxLevel: 10,
        minCost: 1,
        maxCost: 3000,
        goldMin: 2,
        goldMax: 200,
        goldCurveExp: 1,
        clonesBase: 0,
        clonesStep: 1,
        cloneMultMin: 0.1,
        cloneMultStep: 0.1
    },
    2: {
        maxLevel: 10,
        maxLevelByUpgrade: {
            clone_count: 20
        },
        minCost: 5000,
        maxCost: 50000,
        goldMin: 500,
        goldMax: 5000,
        goldCurveExp: 1,
        clonesBase: 0,
        clonesStep: 1,
        cloneMultMin: 0.1,
        cloneMultStep: 0.1
    },
    3: {
        maxLevel: 10,
        maxLevelByUpgrade: {
            clone_count: 30
        },
        minCost: 100000,
        maxCost: 1000000,
        goldMin: 5000,
        goldMax: 50000,
        goldCurveExp: 1,
        clonesBase: 0,
        clonesStep: 1,
        cloneMultMin: 0.1,
        cloneMultStep: 0.1
    },
    4: {
        maxLevel: 10,
        maxLevelByUpgrade: {
            clone_count: 40
        },
        minCost: 1500000,
        maxCost: 15000000,
        goldMin: 50000,
        goldMax: 500000,
        goldCurveExp: 1,
        clonesBase: 0,
        clonesStep: 1,
        cloneMultMin: 0.1,
        cloneMultStep: 0.1
    },
    default: {
        maxLevel: Infinity,
        minCost: null,
        maxCost: null,
        goldMin: 1,
        goldMax: null,
        goldCurveExp: 1,
        clonesBase: 1,
        clonesStep: 1,
        cloneMultMin: 0.1,
        cloneMultStep: 0.1
    }
};

export function getLevelUpgradeConfig(levelId = 1) {
    const id = Number(levelId) || 1;
    return LEVEL_UPGRADE_CONFIGS[id] || LEVEL_UPGRADE_CONFIGS.default;
}

export function getGoldPerRunValue(level, levelId = 1) {
    const cfg = getLevelUpgradeConfig(levelId);
    const maxLv = getUpgradeMaxLevel('gold_per_run', levelId);
    const lv = Math.max(0, Number.isFinite(maxLv) ? Math.min(maxLv, level) : level);

    if (Number.isFinite(maxLv) && cfg.goldMax !== null && cfg.goldMax !== undefined) {
        if (lv === 0) return cfg.goldMin;
        if (lv >= maxLv) return cfg.goldMax;
        const t = Math.pow(lv / maxLv, cfg.goldCurveExp ?? 1);
        return Math.round(cfg.goldMin * Math.pow(cfg.goldMax / cfg.goldMin, t));
    }

    return (cfg.goldMin ?? 1) + lv;
}

export function getCloneCountValue(level, levelId = 1) {
    const cfg = getLevelUpgradeConfig(levelId);
    const maxLv = getUpgradeMaxLevel('clone_count', levelId);
    const lv = Math.max(0, Number.isFinite(maxLv) ? Math.min(maxLv, level) : level);

    if (
        Number.isFinite(maxLv) &&
        cfg.clonesMin !== null &&
        cfg.clonesMin !== undefined &&
        cfg.clonesMax !== null &&
        cfg.clonesMax !== undefined
    ) {
        if (lv === 0) return cfg.clonesMin;
        if (lv >= maxLv) return cfg.clonesMax;
        const t = Math.pow(lv / maxLv, cfg.clonesCurveExp ?? 1);
        return Math.round(cfg.clonesMin * Math.pow(cfg.clonesMax / cfg.clonesMin, t));
    }

    return Math.max(0, (cfg.clonesBase ?? 0) + lv * (cfg.clonesStep ?? 1));
}

export function getCloneMultiplierValue(level, levelId = 1) {
    const cfg = getLevelUpgradeConfig(levelId);
    const maxLv = getUpgradeMaxLevel('clone_gold', levelId);
    const lv = Math.max(0, Number.isFinite(maxLv) ? Math.min(maxLv, level) : level);

    if (
        Number.isFinite(maxLv) &&
        cfg.cloneMultMin !== null &&
        cfg.cloneMultMin !== undefined &&
        cfg.cloneMultMax !== null &&
        cfg.cloneMultMax !== undefined
    ) {
        if (lv === 0) return cfg.cloneMultMin;
        if (lv >= maxLv) return cfg.cloneMultMax;
        const t = Math.pow(lv / maxLv, cfg.cloneMultCurveExp ?? 1);
        const raw = cfg.cloneMultMin * Math.pow(cfg.cloneMultMax / cfg.cloneMultMin, t);
        return Math.round(raw * 100) / 100;
    }

    const raw = (cfg.cloneMultMin ?? 0.1) + lv * (cfg.cloneMultStep ?? 0.1);
    return Math.round(raw * 100) / 100;
}

export const UPGRADE_DEFINITIONS = {
    gold_per_run: {
        title: 'GOLD / RUN',
        scope: 'level',
        maxLevel: Infinity,
        baseCost: 3,
        growth: 1.75,
        getMaxLevelForLevel: (levelId) => getLevelUpgradeConfig(levelId).maxLevel,
        formatCenter: (level, levelId = 1) => {
            const maxLv = getUpgradeMaxLevel('gold_per_run', levelId);
            const cur = formatGold(getGoldPerRunValue(level, levelId));
            if (level >= maxLv) return `+${cur}`;
            const nxt = formatGold(getGoldPerRunValue(level + 1, levelId));
            return `+${cur} → +${nxt}`;
        },
        formatPurchase: (nextLevel, levelId = 1) => `+${formatGold(getGoldPerRunValue(nextLevel, levelId))} GOLD / RUN!`
    },
    clone_count: {
        title: 'CLONES',
        scope: 'level',
        maxLevel: Infinity,
        baseCost: 10,
        growth: 2.1,
        getMaxLevelForLevel: (levelId) => getLevelUpgradeConfig(levelId).maxLevel,
        formatCenter: (level, levelId = 1) => {
            const maxLv = getUpgradeMaxLevel('clone_count', levelId);
            const cur = getCloneCountValue(level, levelId);
            if (level >= maxLv) return `${cur}`;
            const nxt = getCloneCountValue(level + 1, levelId);
            return `${cur} → ${nxt}`;
        },
        formatPurchase: (nextLevel, levelId = 1) => `${getCloneCountValue(nextLevel, levelId)} CLONES!`
    },
    clone_gold: {
        title: 'CLONE GOLD',
        scope: 'level',
        maxLevel: Infinity,
        baseCost: 2,
        growth: 1.75,
        getMaxLevelForLevel: (levelId) => getLevelUpgradeConfig(levelId).maxLevel,
        formatCenter: (level, levelId = 1) => {
            const maxLv = getUpgradeMaxLevel('clone_gold', levelId);
            const cur = formatGold(getCloneMultiplierValue(level, levelId));
            if (level >= maxLv) return `${cur}x`;
            const nxt = formatGold(getCloneMultiplierValue(level + 1, levelId));
            return `${cur}x → ${nxt}x`;
        },
        formatPurchase: (nextLevel, levelId = 1) => (
            `${formatGold(getCloneMultiplierValue(nextLevel, levelId))}x CLONE MULT!`
        )
    },
    clone_gold_global_50: {
        title: 'CLONE BONUS (GLOBAL)',
        scope: 'global',
        maxLevel: 1,
        baseCost: 3000000,
        growth: 1,
        getMaxLevelForLevel: () => 1,
        formatCenter: (level) => (level >= 1 ? '+50%' : '×1.5'),
        formatPurchase: () => '+50% CLONE GOLD (GLOBAL)!'
    },
    dash_unlock: {
        title: 'DASH SKILL',
        scope: 'skill',
        maxLevel: 1,
        baseCost: 10000,
        growth: 1,
        getMaxLevelForLevel: () => 1,
        formatCenter: (level) => (level >= 1 ? 'ACTIVE' : 'UNLOCK'),
        formatPurchase: () => 'DASH UNLOCKED!'
    },
    walljump_unlock: {
        title: 'WALL JUMP',
        scope: 'skill',
        maxLevel: 1,
        baseCost: 200000,
        growth: 1,
        getMaxLevelForLevel: () => 1,
        formatCenter: (level) => (level >= 1 ? 'ACTIVE' : 'UNLOCK'),
        formatPurchase: () => 'WALL JUMP UNLOCKED!'
    }
};

export function getUpgradeMaxLevel(id, levelId = 1) {
    const def = UPGRADE_DEFINITIONS[id] || UPGRADE_DEFINITIONS.gold_per_run;
    if (def.scope === 'level') {
        const cfg = getLevelUpgradeConfig(levelId);
        if (cfg.maxLevelByUpgrade && cfg.maxLevelByUpgrade[id] !== undefined) {
            return cfg.maxLevelByUpgrade[id];
        }
    }
    if (typeof def.getMaxLevelForLevel === 'function') {
        return def.getMaxLevelForLevel(levelId);
    }
    return def.maxLevel;
}

export function getUpgradeCost(id, level, levelId = 1) {
    const def = UPGRADE_DEFINITIONS[id] || UPGRADE_DEFINITIONS.gold_per_run;
    const maxLv = getUpgradeMaxLevel(id, levelId);
    if (level >= maxLv) return null;

    if (def.scope === 'level') {
        const cfg = getLevelUpgradeConfig(levelId);
        if (
            Number.isFinite(maxLv) &&
            cfg.minCost !== null &&
            cfg.minCost !== undefined &&
            cfg.maxCost !== null &&
            cfg.maxCost !== undefined
        ) {
            if (maxLv <= 1) return cfg.minCost;
            if (level <= 0) return cfg.minCost;
            if (level >= maxLv - 1) return cfg.maxCost;
            const t = level / (maxLv - 1);
            const raw = cfg.minCost * Math.pow(cfg.maxCost / cfg.minCost, t);
            return Math.min(cfg.maxCost, Math.max(cfg.minCost, Math.round(raw)));
        }
    }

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

        this.mountGraphics = scene.add.graphics();
        this.root.add(this.mountGraphics);
        this.drawCeilingMounts();

        this.bumpContainer = scene.add.container(0, 0);
        this.root.add(this.bumpContainer);

        this.glowRing = scene.add.graphics();
        this.podGraphics = scene.add.graphics();
        this.priceCoinGraphics = scene.add.graphics();
        this.bumperPad = scene.add.graphics();

        const hh = this.boxH * 0.5;

        this.signY = -hh - 17;
        this.titleText = scene.add.text(0, this.signY, this.def.title, {
            fontFamily: UI_FONT,
            fontSize: '11px',
            fontWeight: '900',
            color: BLOCK_THEME.textHex,
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5);

        this.levelText = scene.add.text(0, -hh + 12, '', {
            fontFamily: UI_FONT,
            fontSize: '10px',
            fontWeight: '900',
            color: BLOCK_THEME.subTextHex,
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5);

        this.valueText = scene.add.text(0, -4, '', {
            fontFamily: UI_FONT,
            fontSize: '18px',
            fontWeight: '900',
            color: BLOCK_THEME.textHex,
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5);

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

    getMaxLevel() {
        return getUpgradeMaxLevel(this.upgradeId, this.levelId);
    }

    getCost() {
        return getUpgradeCost(this.upgradeId, this.level, this.levelId);
    }

    isMaxed() {
        return this.level >= this.getMaxLevel();
    }

    drawPod(currentGold) {
        const w = this.boxW;
        const h = this.boxH;
        const hw = w * 0.5;
        const hh = h * 0.5;
        const cost = this.getCost();
        const maxed = this.isMaxed();
        const affordable = !maxed && cost !== null && currentGold >= cost;

        const glow = this.glowRing;
        glow.clear();
        glow.lineStyle(2.5, BLOCK_THEME.frameColor, affordable ? 0.8 : 0.28);
        glow.strokeRoundedRect(-hw - 4, -hh - 4, w + 8, h + 8, 15);

        const g = this.podGraphics;
        g.clear();

        const signW = Math.max(w + 8, Math.ceil(this.titleText.width) + 22);
        const signH = 26;
        const signTop = -hh - 30;
        const signBottom = signTop + signH;

        g.fillStyle(BLOCK_THEME.bracketColor, 1)
            .fillRect(-26, signBottom - 1, 7, 7)
            .fillRect(19, signBottom - 1, 7, 7);
        g.lineStyle(1.2, BLOCK_THEME.frameColor, 0.7)
            .strokeRect(-26, signBottom - 1, 7, 7)
            .strokeRect(19, signBottom - 1, 7, 7);

        g.fillStyle(0x020617, 0.45).fillRoundedRect(-signW * 0.5 + 3, signTop + 4, signW, signH, 8);
        g.fillStyle(BLOCK_THEME.bodyColor, 0.98).fillRoundedRect(-signW * 0.5, signTop, signW, signH, 8);
        g.fillStyle(BLOCK_THEME.headerColor, 0.9).fillRoundedRect(-signW * 0.5 + 3, signTop + 3, signW - 6, signH - 6, 5);
        g.lineStyle(2, BLOCK_THEME.frameColor, 0.95).strokeRoundedRect(-signW * 0.5, signTop, signW, signH, 8);

        g.fillStyle(BLOCK_THEME.frameColor, 0.9)
            .fillCircle(-signW * 0.5 + 6, signTop + signH * 0.5, 1.8)
            .fillCircle(signW * 0.5 - 6, signTop + signH * 0.5, 1.8);

        g.fillStyle(0x020617, 0.48).fillRoundedRect(-hw + 4, -hh + 6, w, h, 13);

        g.fillStyle(BLOCK_THEME.bracketColor, 1)
            .fillRoundedRect(-hw - 3, -hh + 18, 5, h - 38, 2.5)
            .fillRoundedRect(hw - 2, -hh + 18, 5, h - 38, 2.5);

        g.fillStyle(BLOCK_THEME.bodyColor, 0.98).fillRoundedRect(-hw, -hh, w, h, 13);

        const headerH = 20;
        g.fillStyle(BLOCK_THEME.headerColor, 1)
            .fillRoundedRect(-hw + 3, -hh + 3, w - 6, headerH, { tl: 10, tr: 10, bl: 3, br: 3 });
        g.lineStyle(1, BLOCK_THEME.frameColor, 0.4)
            .beginPath()
            .moveTo(-hw + 6, -hh + 3 + headerH)
            .lineTo(hw - 6, -hh + 3 + headerH)
            .strokePath();

        const screenTop = -hh + 26;
        const screenH = h - 61;
        g.fillStyle(BLOCK_THEME.screenColor, 0.98)
            .fillRoundedRect(-hw + 8, screenTop, w - 16, screenH, 7);
        g.lineStyle(1.4, BLOCK_THEME.frameColor, 0.55)
            .strokeRoundedRect(-hw + 8, screenTop, w - 16, screenH, 7);

        g.fillStyle(0xffffff, 0.035)
            .beginPath()
            .moveTo(-hw + 10, screenTop + 2)
            .lineTo(-hw + 32, screenTop + 2)
            .lineTo(-hw + 16, screenTop + screenH - 2)
            .lineTo(-hw + 10, screenTop + screenH - 2)
            .closePath()
            .fillPath();

        const priceBoxTop = hh - 31;
        const priceBoxH = 21;
        g.fillStyle(BLOCK_THEME.headerColor, 1)
            .fillRoundedRect(-hw + 8, priceBoxTop, w - 16, priceBoxH, 6);
        g.lineStyle(1.2, BLOCK_THEME.frameColor, 0.45)
            .strokeRoundedRect(-hw + 8, priceBoxTop, w - 16, priceBoxH, 6);

        g.lineStyle(2.4, BLOCK_THEME.frameColor, 0.95)
            .strokeRoundedRect(-hw, -hh, w, h, 13);

        const pad = this.bumperPad;
        pad.clear();
        pad.fillStyle(BLOCK_THEME.frameColor, 1)
            .fillRoundedRect(-hw + 14, hh - 7, w - 28, 7, { tl: 2, tr: 2, bl: 6, br: 6 });
        pad.fillStyle(0xfef08a, 0.65)
            .fillRoundedRect(-hw + 18, hh - 6, w - 36, 2, 1);
    }

    refreshInfo(level, currentGold) {
        const maxLv = this.getMaxLevel();
        this.level = Number.isFinite(maxLv) ? Math.min(level, maxLv) : level;
        const cost = this.getCost();
        const maxed = this.isMaxed();
        const affordable = !maxed && cost !== null && currentGold >= cost;
        const hh = this.boxH * 0.5;

        this.titleText.setText(this.def.title);
        this.titleText.setColor(BLOCK_THEME.textHex);

        if (maxLv === 1) {
            const singleLabel = this.def.scope === 'global' ? 'GLOBAL' : 'SKILL';
            this.levelText.setText(maxed ? 'MAXED' : singleLabel);
        } else if (Number.isFinite(maxLv)) {
            this.levelText.setText(`LV. ${this.level}/${maxLv}`);
        } else {
            this.levelText.setText(`LV. ${this.level}`);
        }
        this.levelText.setColor(BLOCK_THEME.subTextHex);

        this.valueText.setText(this.def.formatCenter(this.level, this.levelId));
        this.valueText.setColor(BLOCK_THEME.textHex);
        this.valueText.setScale(1);
        const maxInnerW = this.boxW - 24;
        if (this.valueText.width > maxInnerW) {
            this.valueText.setScale(maxInnerW / this.valueText.width);
        }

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

    tryHitFromBelow(currentGold, onPurchase) {
        const now = this.scene.time.now;
        if (now - this.lastHitAt < 220) return false;
        this.lastHitAt = now;

        this.playBumpAnimation();

        if (this.isMaxed()) {
            soundFX.playBump();
            return false;
        }

        const cost = this.getCost();
        if (cost !== null && currentGold >= cost) {
            const nextLevel = this.level + 1;
            soundFX.playUpgrade();
            onPurchase(cost, nextLevel);
            return true;
        }

        soundFX.playBump();
        return false;
    }

    setVisible(visible) {
        this.root.setVisible(visible);
    }

    destroy() {
        if (this.root) this.root.destroy();
    }
}