import { soundFX } from '../audio/SoundFX.js';
import { cgSDK } from '../sdk/crazygames.js';
import { t } from '../config/i18n.js';
import {
    formatGold,
    UI_FONT,
    getTextResolution,
    applyTextResolution,
    fitTextToWidth,
    isTouchDeviceType
} from '../ui/uiTheme.js';

const CRISP_SHADOW = { offsetX: 0, offsetY: 1, color: '#000000', blur: 0, fill: true };
const TEXT_PAD = { x: 3, y: 2 };

const BLOCK_THEME = {
    frameColor: 0xfbbf24,
    affordableFrameColor: 0x34d399,
    maxedFrameColor: 0xa78bfa,
    bodyColor: 0x0f172a,
    headerColor: 0x1e293b,
    screenColor: 0x060b16,
    bracketColor: 0x475569,
    textHex: '#fef08a',
    currentValueHex: '#ffffff',
    nextValueHex: '#34d399',
    subTextHex: '#fde68a',
    affordableHex: '#34d399',
    lockedHex: '#fca5a5',
    maxedHex: '#ddd6fe'
};

function createGlobalCloneGoldDef(baseCost) {
    return {
        get title() { return t('up_clone_global'); },
        scope: 'global',
        hideLevel: true,
        singleValue: true,
        get purchasedLabel() { return t('owned'); },
        maxLevel: 1,
        baseCost,
        growth: 1,
        getMaxLevelForLevel: () => 1,
        formatCurrent: () => '+25%',
        formatNext: () => '',
        formatCenter: () => '+25%',
        formatPurchase: () => t('up_clone_global_buy')
    };
}

export const LEVEL_UPGRADE_CONFIGS = {
    1: {
        maxLevel: 10,
        maxLevelByUpgrade: {
            clone_count: 2
        },
        minCost: 2,
        maxCost: 20,
        goldMin: 2,
        goldMax: 60,
        goldCurveExp: 1,
        clonesBase: 0,
        clonesStep: 1,
        cloneMultMin: 0.1,
        cloneMultStep: 0.1
    },
    2: {
        maxLevel: 10,
        maxLevelByUpgrade: {
            clone_count: 4
        },
        minCost: 40,
        maxCost: 640,
        goldMin: 60,
        goldMax: 550,
        goldCurveExp: 1,
        clonesBase: 0,
        clonesStep: 1,
        cloneMultMin: 0.1,
        cloneMultStep: 0.1
    },
    3: {
        maxLevel: 10,
        maxLevelByUpgrade: {
            clone_count: 8
        },
        minCost: 640,
        maxCost: 10240,
        goldMin: 550,
        goldMax: 3650,
        goldCurveExp: 1,
        clonesBase: 0,
        clonesStep: 1,
        cloneMultMin: 0.1,
        cloneMultStep: 0.1
    },
    4: {
        maxLevel: 10,
        maxLevelByUpgrade: {
            clone_count: 14
        },
        minCost: 10240,
        maxCost: 41000,
        goldMin: 3650,
        goldMax: 5400,
        goldCurveExp: 1,
        clonesBase: 0,
        clonesStep: 1,
        cloneMultMin: 0.1,
        cloneMultStep: 0.1
    },
    5: {
        maxLevel: 10,
        maxLevelByUpgrade: {
            clone_count: 20
        },
        minCost: 41000,
        maxCost: 118250,
        goldMin: 5400,
        goldMax: 12000,
        goldCurveExp: 1,
        clonesBase: 0,
        clonesStep: 1,
        cloneMultMin: 0.1,
        cloneMultStep: 0.1
    },
    6: {
        maxLevel: 10,
        maxLevelByUpgrade: {
            clone_count: 20
        },
        minCost: 118250,
        maxCost: 354750,
        goldMin: 12000,
        goldMax: 16000,
        goldCurveExp: 1,
        clonesBase: 0,
        clonesStep: 1,
        cloneMultMin: 0.1,
        cloneMultStep: 0.1
    },
    7: {
        maxLevel: 10,
        maxLevelByUpgrade: {
            clone_count: 20
        },
        minCost: 354750,
        maxCost: 1103273,
        goldMin: 16000,
        goldMax: 36000,
        goldCurveExp: 1,
        clonesBase: 0,
        clonesStep: 1,
        cloneMultMin: 0.1,
        cloneMultStep: 0.1
    },
    8: {
        maxLevel: 10,
        maxLevelByUpgrade: {
            clone_count: 20
        },
        minCost: 1103273,
        maxCost: 3552539,
        goldMin: 36000,
        goldMax: 77000,
        goldCurveExp: 1,
        clonesBase: 0,
        clonesStep: 1,
        cloneMultMin: 0.1,
        cloneMultStep: 0.1
    },
    9: {
        maxLevel: 10,
        maxLevelByUpgrade: {
            clone_count: 20
        },
        minCost: 3552539,
        maxCost: 11829955,
        goldMin: 77000,
        goldMax: 170000,
        goldCurveExp: 1,
        clonesBase: 0,
        clonesStep: 1,
        cloneMultMin: 0.1,
        cloneMultStep: 0.1
    },
    10: {
        maxLevel: 10,
        maxLevelByUpgrade: {
            clone_count: 20
        },
        minCost: 11829955,
        maxCost: 40695045,
        goldMin: 170000,
        goldMax: 350000,
        goldCurveExp: 1,
        clonesBase: 0,
        clonesStep: 1,
        cloneMultMin: 0.1,
        cloneMultStep: 0.1
    },
    11: {
        maxLevel: 10,
        maxLevelByUpgrade: {
            clone_count: 20
        },
        minCost: 40695045,
        maxCost: 144874360,
        goldMin: 350000,
        goldMax: 770000,
        goldCurveExp: 1,
        clonesBase: 0,
        clonesStep: 1,
        cloneMultMin: 0.1,
        cloneMultStep: 0.1
    },
    12: {
        maxLevel: 10,
        maxLevelByUpgrade: {
            clone_count: 20
        },
        minCost: 144874360,
        maxCost: 531688901,
        goldMin: 770000,
        goldMax: 1600000,
        goldCurveExp: 1,
        clonesBase: 0,
        clonesStep: 1,
        cloneMultMin: 0.1,
        cloneMultStep: 0.1
    },
    13: {
        maxLevel: 10,
        maxLevelByUpgrade: {
            clone_count: 20
        },
        minCost: 531688901,
        maxCost: 2009784046,
        goldMin: 1600000,
        goldMax: 3600000,
        goldCurveExp: 1,
        clonesBase: 0,
        clonesStep: 1,
        cloneMultMin: 0.1,
        cloneMultStep: 0.1
    },
    14: {
        maxLevel: 10,
        maxLevelByUpgrade: {
            clone_count: 20
        },
        minCost: 2009784046,
        maxCost: 7818059939,
        goldMin: 3600000,
        goldMax: 7600000,
        goldCurveExp: 1,
        clonesBase: 0,
        clonesStep: 1,
        cloneMultMin: 0.1,
        cloneMultStep: 0.1
    },
    15: {
        maxLevel: 10,
        maxLevelByUpgrade: {
            clone_count: 20
        },
        minCost: 7818059939,
        maxCost: 31272239756,
        goldMin: 7600000,
        goldMax: 16000000,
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

function rawGoldAtStep(step, maxLv, cfg) {
    if (step <= 0) return cfg.goldMin;
    if (Number.isFinite(maxLv) && cfg.goldMax !== null && cfg.goldMax !== undefined) {
        if (step >= maxLv) return cfg.goldMax;
        const t = Math.pow(step / maxLv, cfg.goldCurveExp ?? 1);
        return Math.round(cfg.goldMin * Math.pow(cfg.goldMax / cfg.goldMin, t));
    }
    return (cfg.goldMin ?? 1) + step;
}

export function getGoldPerRunValue(level, levelId = 1) {
    const cfg = getLevelUpgradeConfig(levelId);
    const maxLv = getUpgradeMaxLevel('gold_per_run', levelId);
    const targetLv = Math.max(0, Number.isFinite(maxLv) ? Math.min(maxLv, level) : level);

    if (targetLv === 0) return cfg.goldMin;

    let current = rawGoldAtStep(0, maxLv, cfg);
    for (let s = 1; s <= targetLv; s++) {
        const candidate = rawGoldAtStep(s, maxLv, cfg);
        current = candidate > current ? candidate : current + 1;
    }
    return current;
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
        get title() { return t('up_gold_per_run'); },
        scope: 'level',
        maxLevel: Infinity,
        baseCost: 3,
        growth: 1.75,
        getMaxLevelForLevel: (levelId) => getLevelUpgradeConfig(levelId).maxLevel,
        formatCurrent: (level, levelId = 1) => `${formatGold(getGoldPerRunValue(level, levelId))}`,
        formatNext: (level, levelId = 1) => {
            const maxLv = getUpgradeMaxLevel('gold_per_run', levelId);
            if (level >= maxLv) return '';
            return `${formatGold(getGoldPerRunValue(level + 1, levelId))}`;
        },
        formatCenter: (level, levelId = 1) => {
            const maxLv = getUpgradeMaxLevel('gold_per_run', levelId);
            const cur = formatGold(getGoldPerRunValue(level, levelId));
            if (level >= maxLv) return `${cur}`;
            const nxt = formatGold(getGoldPerRunValue(level + 1, levelId));
            return `${cur} / ${nxt}`;
        },
        formatPurchase: (nextLevel, levelId = 1) => t('up_gold_per_run_buy', { val: formatGold(getGoldPerRunValue(nextLevel, levelId)) })
    },
    clone_count: {
        get title() { return t('up_clone_count'); },
        scope: 'level',
        maxLevel: Infinity,
        baseCost: 10,
        growth: 2.1,
        getMaxLevelForLevel: (levelId) => getLevelUpgradeConfig(levelId).maxLevel,
        formatCurrent: (level, levelId = 1) => `${formatGold(getCloneCountValue(level, levelId))}`,
        formatNext: (level, levelId = 1) => {
            const maxLv = getUpgradeMaxLevel('clone_count', levelId);
            if (level >= maxLv) return '';
            return `${formatGold(getCloneCountValue(level + 1, levelId))}`;
        },
        formatCenter: (level, levelId = 1) => {
            const maxLv = getUpgradeMaxLevel('clone_count', levelId);
            const cur = getCloneCountValue(level, levelId);
            if (level >= maxLv) return `${cur}`;
            const nxt = getCloneCountValue(level + 1, levelId);
            return `${cur} / ${nxt}`;
        },
        formatPurchase: (nextLevel, levelId = 1) => t('up_clone_count_buy', { val: getCloneCountValue(nextLevel, levelId) })
    },
    clone_gold: {
        get title() { return t('up_clone_gold'); },
        scope: 'level',
        maxLevel: Infinity,
        baseCost: 2,
        growth: 1.75,
        getMaxLevelForLevel: (levelId) => getLevelUpgradeConfig(levelId).maxLevel,
        formatCurrent: (level, levelId = 1) => `x${formatGold(getCloneMultiplierValue(level, levelId))}`,
        formatNext: (level, levelId = 1) => {
            const maxLv = getUpgradeMaxLevel('clone_gold', levelId);
            if (level >= maxLv) return '';
            return `x${formatGold(getCloneMultiplierValue(level + 1, levelId))}`;
        },
        formatCenter: (level, levelId = 1) => {
            const maxLv = getUpgradeMaxLevel('clone_gold', levelId);
            const cur = formatGold(getCloneMultiplierValue(level, levelId));
            if (level >= maxLv) return `x${cur}`;
            const nxt = formatGold(getCloneMultiplierValue(level + 1, levelId));
            return `x${cur} / x${nxt}`;
        },
        formatPurchase: (nextLevel, levelId = 1) => t('up_clone_gold_buy', { val: formatGold(getCloneMultiplierValue(nextLevel, levelId)) })
    },
    clone_gold_global_4: createGlobalCloneGoldDef(40000),
    clone_gold_global_5: createGlobalCloneGoldDef(220000),
    clone_gold_global_6: createGlobalCloneGoldDef(470000),
    clone_gold_global_7: createGlobalCloneGoldDef(1400000),
    dash_unlock: {
        get title() { return t('up_dash'); },
        scope: 'skill',
        maxLevel: 1,
        baseCost: 40,
        growth: 1,
        getMaxLevelForLevel: () => 1,
        formatCurrent: (level) => (level >= 1 ? t('active') : t('locked')),
        formatNext: (level) => {
            if (level >= 1) return '';
            return isTouchDeviceType(cgSDK.getDeviceType()) ? t('unlock') : t('onboardDashKeys');
        },
        formatCenter: (level) => (level >= 1 ? t('active') : t('unlock')),
        formatPurchase: () => t('up_dash_buy')
    },
    walljump_unlock: {
        get title() { return t('up_walljump'); },
        scope: 'skill',
        maxLevel: 1,
        baseCost: 640,
        growth: 1,
        getMaxLevelForLevel: () => 1,
        formatCurrent: (level) => (level >= 1 ? t('active') : t('locked')),
        formatNext: (level) => (level >= 1 ? '' : t('unlock')),
        formatCenter: (level) => (level >= 1 ? t('active') : t('unlock')),
        formatPurchase: () => t('up_walljump_buy')
    },
    unlock_next_floor: {
        get title() { return t('up_unlock_floor', { n: 11 }); },
        getTitle: (levelId = 10) => t('up_unlock_floor', { n: (Number(levelId) || 10) + 1 }),
        scope: 'level',
        get purchasedLabel() { return t('unlockedState'); },
        maxLevel: 1,
        baseCost: 203475225,
        growth: 1,
        getMaxLevelForLevel: () => 1,
        getCostForLevel: (_level, levelId = 10) => {
            const cfg = getLevelUpgradeConfig(levelId);
            return (cfg.maxCost ?? 40695045) * 5;
        },
        formatCurrent: (level) => (level >= 1 ? t('unlockedState') : t('locked')),
        formatNext: (level) => (level >= 1 ? '' : t('unlock')),
        formatCenter: (level) => (level >= 1 ? t('unlockedState') : t('unlock')),
        formatPurchase: (_nextLevel, levelId = 10) => t('up_unlock_floor_buy', { n: (Number(levelId) || 10) + 1 })
    }
};

export function getUpgradeMaxLevel(id, levelId = 1) {
    const def = UPGRADE_DEFINITIONS[id] || UPGRADE_DEFINITIONS.gold_per_run;
    if (typeof def.getMaxLevelForLevel === 'function' && id === 'unlock_next_floor') {
        return 1;
    }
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

    if (typeof def.getCostForLevel === 'function') {
        return Math.round(def.getCostForLevel(level, levelId));
    }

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
        this._lastGold = currentGold;
        this.textResolution = getTextResolution(scene);

        this._lastVisualKey = '';
        this._lastLevelKey = '';
        this._lastValueKey = '';
        this._lastPriceKey = '';

        this.boxW = Math.round(Math.max(128, platformData.width));
        this.boxH = Math.round(Math.max(136, platformData.height));

        const cx = Math.round(platformData.x + platformData.width * 0.5);
        const cy = Math.round(platformData.y + platformData.height * 0.5);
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
        this.progressBarGraphics = scene.add.graphics();
        this.bumperPad = scene.add.graphics();

        const hh = Math.round(this.boxH * 0.5);

        const initialTitle = typeof this.def.getTitle === 'function'
            ? this.def.getTitle(this.levelId)
            : this.def.title;
        this.signY = -hh - 19;
        this.titleText = scene.add.text(0, this.signY, initialTitle, {
            fontFamily: UI_FONT,
            fontSize: '12px',
            fontStyle: 'bold',
            color: BLOCK_THEME.textHex,
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this.textResolution
        }).setOrigin(0.5);
        if (typeof this.titleText.setLetterSpacing === 'function') {
            this.titleText.setLetterSpacing(0.4);
        }

        this.levelText = scene.add.text(0, -hh + 13, '', {
            fontFamily: UI_FONT,
            fontSize: '11px',
            fontStyle: 'bold',
            color: BLOCK_THEME.subTextHex,
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this.textResolution
        }).setOrigin(0.5);

        this.currentValueText = scene.add.text(0, -15, '', {
            fontFamily: UI_FONT,
            fontSize: '22px',
            fontStyle: 'bold',
            color: BLOCK_THEME.currentValueHex,
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this.textResolution
        }).setOrigin(0.5);

        this.nextValueText = scene.add.text(0, 15, '', {
            fontFamily: UI_FONT,
            fontSize: '14px',
            fontStyle: 'bold',
            color: BLOCK_THEME.nextValueHex,
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this.textResolution
        }).setOrigin(0.5);

        this.priceGroup = scene.add.container(0, hh - 24);
        this.priceCoinGraphics = scene.add.graphics();
        this.priceText = scene.add.text(0, 0, '', {
            fontFamily: UI_FONT,
            fontSize: '14px',
            fontStyle: 'bold',
            color: BLOCK_THEME.affordableHex,
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this.textResolution
        }).setOrigin(0.5);
        this.priceGroup.add([this.priceCoinGraphics, this.priceText]);

        this.bumpContainer.add([
            this.glowRing,
            this.podGraphics,
            this.progressBarGraphics,
            this.bumperPad,
            this.titleText,
            this.levelText,
            this.currentValueText,
            this.nextValueText,
            this.priceGroup
        ]);

        this.refreshInfo(this.level, currentGold);

        scene.tweens.add({
            targets: this.glowRing,
            scaleX: 1.035,
            scaleY: 1.035,
            alpha: 0.42,
            duration: 950,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
    }

    refreshTextResolution() {
        const nextRes = getTextResolution(this.scene);
        if (nextRes === this.textResolution) return;
        this.textResolution = nextRes;

        [
            this.titleText,
            this.levelText,
            this.currentValueText,
            this.nextValueText,
            this.priceText
        ].forEach((t) => applyTextResolution(t, nextRes));

        this._lastVisualKey = '';
        this._lastLevelKey = '';
        this._lastValueKey = '';
        this._lastPriceKey = '';
        this.refreshInfo(this.level, this._lastGold);
    }

    drawCeilingMounts() {
        const g = this.mountGraphics;
        g.clear();
        const signTopLocalY = -Math.round(this.boxH * 0.5) - 33;
        const ceilingWorldY = 28;
        const ceilingLocalY = ceilingWorldY - this.cy;

        if (ceilingLocalY < signTopLocalY - 10) {
            const railOffset = Math.round(this.boxW * 0.28);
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
        const hw = Math.round(w * 0.5);
        const hh = Math.round(h * 0.5);
        const cost = this.getCost();
        const maxed = this.isMaxed();
        const hideLevel = Boolean(this.def.hideLevel);
        const singleValue = Boolean(this.def.singleValue);
        const affordable = !maxed && cost !== null && currentGold >= cost;

        const accentColor = maxed
            ? BLOCK_THEME.maxedFrameColor
            : (affordable ? BLOCK_THEME.affordableFrameColor : BLOCK_THEME.frameColor);

        const glow = this.glowRing;
        glow.clear();
        glow.lineStyle(2.6, accentColor, affordable ? 0.85 : (maxed ? 0.5 : 0.28));
        glow.strokeRoundedRect(-hw - 4, -hh - 4, w + 8, h + 8, 15);

        const g = this.podGraphics;
        g.clear();

        const signW = Math.max(w + 6, Math.ceil(this.titleText.width) + 22);
        const signHalfW = Math.round(signW * 0.5);
        const signH = 28;
        const signTop = -hh - 33;
        const signBottom = signTop + signH;

        g.fillStyle(BLOCK_THEME.bracketColor, 1)
            .fillRect(-30, signBottom - 1, 8, 7)
            .fillRect(22, signBottom - 1, 8, 7);
        g.lineStyle(1.2, BLOCK_THEME.frameColor, 0.7)
            .strokeRect(-30, signBottom - 1, 8, 7)
            .strokeRect(22, signBottom - 1, 8, 7);

        g.fillStyle(0x020617, 0.45).fillRoundedRect(-signHalfW + 3, signTop + 4, signW, signH, 8);
        g.fillStyle(BLOCK_THEME.bodyColor, 0.98).fillRoundedRect(-signHalfW, signTop, signW, signH, 8);
        g.fillStyle(BLOCK_THEME.headerColor, 0.92).fillRoundedRect(-signHalfW + 3, signTop + 3, signW - 6, signH - 6, 5);
        g.lineStyle(2, BLOCK_THEME.frameColor, 0.95).strokeRoundedRect(-signHalfW, signTop, signW, signH, 8);

        g.fillStyle(BLOCK_THEME.frameColor, 0.9)
            .fillCircle(-signHalfW + 6, signTop + Math.round(signH * 0.5), 1.8)
            .fillCircle(signHalfW - 6, signTop + Math.round(signH * 0.5), 1.8);

        g.fillStyle(0x020617, 0.5).fillRoundedRect(-hw + 4, -hh + 6, w, h, 14);
        g.fillStyle(BLOCK_THEME.bracketColor, 1)
            .fillRoundedRect(-hw - 3, -hh + 22, 5, h - 46, 2.5)
            .fillRoundedRect(hw - 2, -hh + 22, 5, h - 46, 2.5);

        g.fillStyle(BLOCK_THEME.bodyColor, 0.98).fillRoundedRect(-hw, -hh, w, h, 14);

        if (!hideLevel) {
            const headerH = 34;
            g.fillStyle(BLOCK_THEME.headerColor, 1)
                .fillRoundedRect(-hw + 3, -hh + 3, w - 6, headerH, { tl: 11, tr: 11, bl: 4, br: 4 });
            g.lineStyle(1, BLOCK_THEME.frameColor, 0.35)
                .beginPath()
                .moveTo(-hw + 6, -hh + 3 + headerH)
                .lineTo(hw - 6, -hh + 3 + headerH)
                .strokePath();
        }

        const screenTop = hideLevel ? -hh + 10 : -hh + 40;
        const screenH = hideLevel ? h - 55 : 60;
        g.fillStyle(BLOCK_THEME.screenColor, 0.98)
            .fillRoundedRect(-hw + 8, screenTop, w - 16, screenH, 8);
        g.lineStyle(1.4, BLOCK_THEME.frameColor, 0.55)
            .strokeRoundedRect(-hw + 8, screenTop, w - 16, screenH, 8);

        if (!maxed && !singleValue) {
            const dividerY = screenTop + 34;
            g.lineStyle(1, 0x334155, 0.65)
                .beginPath()
                .moveTo(-hw + 16, dividerY)
                .lineTo(hw - 16, dividerY)
                .strokePath();
        }

        g.fillStyle(0xffffff, 0.035)
            .beginPath()
            .moveTo(-hw + 10, screenTop + 2)
            .lineTo(-hw + 36, screenTop + 2)
            .lineTo(-hw + 18, screenTop + screenH - 2)
            .lineTo(-hw + 10, screenTop + screenH - 2)
            .closePath()
            .fillPath();

        const priceBoxTop = hh - 38;
        const priceBoxH = 27;
        const priceFill = maxed ? 0x1e1b4b : (affordable ? 0x064e3b : BLOCK_THEME.headerColor);
        const priceStroke = maxed ? 0xa78bfa : (affordable ? 0x34d399 : BLOCK_THEME.frameColor);

        g.fillStyle(priceFill, 0.96)
            .fillRoundedRect(-hw + 8, priceBoxTop, w - 16, priceBoxH, 7);
        g.lineStyle(1.4, priceStroke, affordable ? 0.9 : 0.45)
            .strokeRoundedRect(-hw + 8, priceBoxTop, w - 16, priceBoxH, 7);

        g.lineStyle(2.4, accentColor, 0.95)
            .strokeRoundedRect(-hw, -hh, w, h, 14);

        const pad = this.bumperPad;
        pad.clear();
        pad.fillStyle(BLOCK_THEME.frameColor, 1)
            .fillRoundedRect(-hw + 16, hh - 8, w - 32, 8, { tl: 2, tr: 2, bl: 7, br: 7 });
        pad.fillStyle(0xfef08a, 0.7)
            .fillRoundedRect(-hw + 20, hh - 7, w - 40, 2.2, 1);
    }

    drawLevelProgressBar(maxLv, maxed) {
        const pb = this.progressBarGraphics;
        pb.clear();
        if (this.def.hideLevel) return;

        const w = this.boxW;
        const hw = Math.round(w * 0.5);
        const hh = Math.round(this.boxH * 0.5);

        const barW = w - 24;
        const barH = 7;
        const barX = -hw + 12;
        const barY = -hh + 24;

        pb.fillStyle(0x040812, 0.95).fillRoundedRect(barX, barY, barW, barH, 3.5);
        pb.lineStyle(1, 0x334155, 0.85).strokeRoundedRect(barX, barY, barW, barH, 3.5);

        let ratio;
        if (Number.isFinite(maxLv) && maxLv > 0) {
            ratio = Math.max(0, Math.min(1, this.level / maxLv));
        } else {
            ratio = Math.min(1, (this.level % 10) / 10 || (this.level > 0 ? 1 : 0));
        }

        if (ratio > 0) {
            const innerMaxW = barW - 2;
            const fillW = Math.max(5, Math.round(innerMaxW * ratio));
            const mainFill = maxed ? 0x8b5cf6 : 0xf59e0b;
            const topHighlight = maxed ? 0xddd6fe : 0xfef08a;

            pb.fillStyle(mainFill, 1).fillRoundedRect(barX + 1, barY + 1, fillW, barH - 2, 2.5);
            pb.fillStyle(topHighlight, 0.65).fillRoundedRect(barX + 2, barY + 1, Math.max(2, fillW - 2), 2, 1);
        }

        if (Number.isFinite(maxLv) && maxLv > 1 && maxLv <= 10) {
            pb.lineStyle(1, 0x0f172a, 0.75);
            for (let i = 1; i < maxLv; i++) {
                const tickX = Math.round(barX + (barW * i) / maxLv);
                pb.beginPath()
                    .moveTo(tickX, barY + 1)
                    .lineTo(tickX, barY + barH - 1)
                    .strokePath();
            }
        }
    }

    refreshInfo(level, currentGold) {
        this._lastGold = currentGold;
        const maxLv = this.getMaxLevel();
        this.level = Number.isFinite(maxLv) ? Math.min(level, maxLv) : level;
        const cost = this.getCost();
        const maxed = this.isMaxed();
        const hideLevel = Boolean(this.def.hideLevel);
        const singleValue = Boolean(this.def.singleValue);
        const affordable = !maxed && cost !== null && currentGold >= cost;
        const hh = Math.round(this.boxH * 0.5);

        const resolvedTitle = typeof this.def.getTitle === 'function'
            ? this.def.getTitle(this.levelId)
            : this.def.title;
        if (this.titleText.text !== resolvedTitle) {
            this.titleText.setText(resolvedTitle);
        }
        this.titleText.setColor(BLOCK_THEME.textHex);

        if (hideLevel) {
            this.levelText.setVisible(false);
            if (this.levelText.text !== '') this.levelText.setText('');
        } else {
            this.levelText.setVisible(true);
            let nextLevelLabel = `${t('lvPrefix')} ${this.level}`;
            if (maxLv === 1) {
                const scopeLabel = this.upgradeId === 'unlock_next_floor'
                    ? t('scopeFloor')
                    : (this.def.scope === 'global' ? t('scopeGlobal') : t('scopeSkill'));
                nextLevelLabel = `${scopeLabel} • ${this.level} / 1`;
            } else if (Number.isFinite(maxLv)) {
                nextLevelLabel = `${t('lvPrefix')} ${this.level} / ${maxLv}`;
            }
            const levelKey = `${nextLevelLabel}|${maxed}|${this.textResolution}`;
            if (levelKey !== this._lastLevelKey) {
                this._lastLevelKey = levelKey;
                this.levelText.setText(nextLevelLabel);
                this.levelText.setColor(maxed ? BLOCK_THEME.maxedHex : BLOCK_THEME.subTextHex);
                fitTextToWidth(this.levelText, this.boxW - 20, 11, 9);
            }
        }

        const maxInnerW = this.boxW - 22;
        const currentLabel = typeof this.def.formatCurrent === 'function'
            ? this.def.formatCurrent(this.level, this.levelId)
            : this.def.formatCenter(this.level, this.levelId);
        const nextLabel = (!maxed && !singleValue && typeof this.def.formatNext === 'function')
            ? this.def.formatNext(this.level, this.levelId)
            : '';

        const valueKey = `${this.level}|${maxed}|${singleValue}|${hideLevel}|${currentLabel}|${nextLabel}|${this.textResolution}`;
        if (valueKey !== this._lastValueKey) {
            this._lastValueKey = valueKey;
            const screenTop = hideLevel ? -hh + 10 : -hh + 40;
            const screenH = hideLevel ? this.boxH - 55 : 60;

            if (maxed || singleValue) {
                const screenCenterY = Math.round(screenTop + screenH * 0.5);
                this.currentValueText.setPosition(0, screenCenterY);
                this.currentValueText.setText(currentLabel);
                this.currentValueText.setColor(maxed ? BLOCK_THEME.maxedHex : BLOCK_THEME.currentValueHex);
                fitTextToWidth(this.currentValueText, maxInnerW, hideLevel ? 28 : 22, 13);

                this.nextValueText.setVisible(false);
                this.nextValueText.setText('');
            } else {
                this.currentValueText.setPosition(0, -15);
                this.currentValueText.setText(currentLabel);
                this.currentValueText.setColor(BLOCK_THEME.currentValueHex);
                fitTextToWidth(this.currentValueText, maxInnerW, 21, 13);

                this.nextValueText.setVisible(Boolean(nextLabel));
                this.nextValueText.setPosition(0, 15);
                this.nextValueText.setText(nextLabel);
                this.nextValueText.setColor(BLOCK_THEME.nextValueHex);
                fitTextToWidth(this.nextValueText, maxInnerW, 14, 11);
            }
        }

        const priceKey = `${maxed}|${cost}|${affordable}|${this.textResolution}`;
        if (priceKey !== this._lastPriceKey) {
            this._lastPriceKey = priceKey;
            const coinG = this.priceCoinGraphics;
            coinG.clear();
            this.priceGroup.setScale(1);

            if (maxed || cost === null) {
                this.priceText.setText(this.def.purchasedLabel || t('maxed'));
                this.priceText.setColor(BLOCK_THEME.maxedHex);
                fitTextToWidth(this.priceText, this.boxW - 22, 14, 10);
                this.priceText.setX(0);
            } else {
                const costLabel = formatGold(cost);
                const coinR = 6;
                const gap = 5;
                const maxPriceW = this.boxW - 22;
                const maxTextW = maxPriceW - coinR * 2 - gap;

                this.priceText.setText(costLabel);
                this.priceText.setColor(affordable ? BLOCK_THEME.affordableHex : BLOCK_THEME.lockedHex);
                fitTextToWidth(this.priceText, maxTextW, 14, 10);

                const totalW = coinR * 2 + gap + this.priceText.width;
                const coinX = Math.round(-totalW * 0.5 + coinR);

                coinG.fillStyle(0xb45309, 1).fillCircle(coinX + 1, 1, coinR);
                coinG.fillStyle(0xfbbf24, 1).fillCircle(coinX, 0, coinR);
                coinG.lineStyle(1.1, 0xfef08a, 0.95).strokeCircle(coinX, 0, coinR - 1.6);

                this.priceText.setX(Math.round(coinX + coinR + gap + this.priceText.width * 0.5));

                if (totalW > maxPriceW) {
                    this.priceGroup.setScale(maxPriceW / totalW);
                }
            }
        }

        const visualKey = `${this.level}|${maxLv}|${maxed}|${affordable}|${Math.ceil(this.titleText.width)}|${this.textResolution}`;
        if (visualKey !== this._lastVisualKey) {
            this._lastVisualKey = visualKey;
            this.drawPod(currentGold);
            this.drawLevelProgressBar(maxLv, maxed);
        }
    }

    playBumpAnimation(purchased = false) {
        this.scene.tweens.killTweensOf(this.bumpContainer);
        this.bumpContainer.y = 0;
        this.bumpContainer.setScale(1, 1);

        this.scene.tweens.add({
            targets: this.bumpContainer,
            y: purchased ? -15 : -11,
            scaleX: purchased ? 1.05 : 1.02,
            scaleY: purchased ? 0.94 : 0.97,
            duration: 75,
            yoyo: true,
            ease: 'Quad.easeOut'
        });
    }

    tryHitFromBelow(currentGold, onPurchase) {
        const now = this.scene.time.now;
        if (now - this.lastHitAt < 220) return false;
        this.lastHitAt = now;

        if (this.isMaxed()) {
            this.playBumpAnimation(false);
            soundFX.playBump();
            return false;
        }

        const cost = this.getCost();
        if (cost !== null && currentGold >= cost) {
            const nextLevel = this.level + 1;
            const maxLv = this.getMaxLevel();
            const becameMaxed = Number.isFinite(maxLv) && nextLevel >= maxLv;

            this.playBumpAnimation(true);
            soundFX.playUpgrade();
            onPurchase(cost, nextLevel);

            if (typeof this.def.formatPurchase === 'function' && this.scene?.spawnCelebrationText) {
                const msg = this.def.formatPurchase(nextLevel, this.levelId);
                this.scene.spawnCelebrationText(
                    this.cx,
                    this.cy - Math.round(this.boxH * 0.5) - 44,
                    msg,
                    becameMaxed ? '#ddd6fe' : '#6ee7b7',
                    950,
                    36,
                    { fontSize: '15px', pop: true }
                );
            }
            this._spawnBlockSparks(becameMaxed ? 0xa78bfa : 0x34d399, becameMaxed ? 18 : 10);
            return true;
        }

        this.playBumpAnimation(false);
        soundFX.playBump();
        if (cost !== null && this.scene?.spawnCelebrationText) {
            this.scene.cameras?.main?.shake?.(80, 0.0025);
            this.scene.spawnCelebrationText(
                this.cx,
                this.cy - Math.round(this.boxH * 0.5) - 40,
                `-${formatGold(cost)}`,
                '#fca5a5',
                750,
                20,
                { fontSize: '14px' }
            );
        }
        return false;
    }

    _spawnBlockSparks(color = 0x34d399, count = 10) {
        const s = this.scene;
        if (!s?.textures?.exists?.('particle_soft')) return;
        const emitter = s.add.particles(this.cx, this.cy + Math.round(this.boxH * 0.35), 'particle_soft', {
            speed: { min: 55, max: 195 },
            scale: { start: 0.65, end: 0 },
            alpha: { start: 1, end: 0 },
            tint: [color, 0xfef08a, 0xffffff],
            lifespan: 340,
            quantity: count,
            emitting: false
        }).setDepth(21);
        emitter.explode(count);
        s.time.delayedCall(380, () => {
            if (emitter.active) emitter.destroy();
        });
    }

    setVisible(visible) {
        this.root.setVisible(visible);
    }

    destroy() {
        if (this.glowRing) this.scene.tweens.killTweensOf(this.glowRing);
        if (this.bumpContainer) this.scene.tweens.killTweensOf(this.bumpContainer);
        if (this.root) this.root.destroy();
    }
}