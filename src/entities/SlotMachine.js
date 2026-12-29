import Phaser from 'phaser';
import {soundFX} from '../audio/SoundFX.js';
import { t } from '../config/i18n.js';
import {
    applyTextResolution,
    CRISP_SHADOW,
    fitTextToWidth,
    formatGold,
    getTextResolution,
    TEXT_PAD,
    UI_FONT
} from '../ui/uiTheme.js';

export const SLOT_BONUS_DURATION_MS = 3 * 60 * 1000;   // 3 minutes
export const SLOT_COOLDOWN_DURATION_MS = 5 * 60 * 1000; // 5 minutes

export const BET_TIERS = [
    { cost: 100_000, weights: [45, 40, 11, 3, 1] },
    { cost: 1_000_000, weights: [30, 38, 22, 8, 2] },
    { cost: 10_000_000, weights: [18, 30, 31, 16, 5] },
    { cost: 100_000_000, weights: [10, 22, 34, 24, 10] },
    { cost: 1_000_000_000, weights: [4, 15, 34, 30, 17] }
];

export const CASE_SYMBOLS = [
    { id: 'empty', value: 0.0, label: '+0%', color: 0x64748b, glow: 0x1e293b, textHex: '#94a3b8' },
    { id: 'bronze', value: 0.1, label: '+10%', color: 0xd97706, glow: 0x7c2d12, textHex: '#fdba74' },
    { id: 'silver', value: 0.4, label: '+40%', color: 0xcbd5e1, glow: 0x475569, textHex: '#f8fafc' },
    { id: 'gold', value: 0.7, label: '+70%', color: 0xfbbf24, glow: 0x78350f, textHex: '#fef08a' },
    { id: 'diamond', value: 1.0, label: '+100%', color: 0x38bdf8, glow: 0x0c4a6e, textHex: '#7dd3fc' }
];

const THEME = {
    bodyDark: 0x0f172a,
    screenDark: 0x050914,
    cabinetBg: 0x10071e,
    frameGold: 0xfbbf24,
    frameEmerald: 0x34d399,
    frameCyan: 0x38bdf8,
    frameViolet: 0xa78bfa,
    frameFever: 0xf43f5e,
    frameRed: 0xef4444
};

function formatCountdown(ms) {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function rollWeightedSymbol(weights) {
    const total = weights.reduce((acc, w) => acc + w, 0);
    let r = Math.random() * total;
    for (let i = 0; i < CASE_SYMBOLS.length; i++) {
        r -= weights[i];
        if (r <= 0) return CASE_SYMBOLS[i];
    }
    return CASE_SYMBOLS[0];
}

export class SlotMachine {
    constructor(scene, levelData, progress) {
        this.scene = scene;
        this.levelData = levelData;
        this.progress = progress;
        this.textResolution = getTextResolution(scene);

        this.state = 'idle'; // 'idle' | 'rolling'
        this.betPlatform = null;
        this.playPlatform = null;
        this.betPod = null;
        this.playPod = null;
        this.cases = [];
        this.probaRows = [];

        this._pendingTimers = [];
        this._activeTweens = [];
        this._winBanner = null;
        this._lastHitAt = 0;
        this._lastUiTickSec = -1;
        this._rollTickAccum = 0;
        this._marqueeTime = 0;

        this.root = scene.add.container(0, 0).setDepth(6);
        this.ensureSymbolTextures();
        this.buildFromLevelData();
    }

    ensureSymbolTextures() {
        const s = this.scene;
        const size = 64;
        const h = size * 0.5;

        const makeTex = (id, drawFn) => {
            const key = `slot_case_${id}`;
            if (s.textures.exists(key)) return;
            const g = s.make.graphics({ x: 0, y: 0, add: false });
            drawFn(g, size, h);
            g.generateTexture(key, size, size);
            g.destroy();
        };

        makeTex('empty', (g) => {
            g.fillStyle(0x1e293b, 0.85).fillCircle(h, h, 24);
            g.lineStyle(2.5, 0x475569, 0.95).strokeCircle(h, h, 24);
            g.fillStyle(0x94a3b8, 0.9).fillRoundedRect(17, 29, 30, 6, 3);
        });

        const drawCoin = (g, outer, inner, rim, shine) => {
            g.fillStyle(outer, 1).fillCircle(h + 1, h + 2, 22);
            g.fillStyle(inner, 1).fillCircle(h, h, 22);
            g.lineStyle(2.8, rim, 0.95).strokeCircle(h, h, 16.5);
            g.fillStyle(outer, 0.92).fillRoundedRect(29, 19, 6, 26, 2.5);
            g.fillStyle(shine, 0.78).fillCircle(24, 22, 3.5);
        };

        makeTex('bronze', (g) => drawCoin(g, 0x7c2d12, 0xd97706, 0xfdba74, 0xfef3c7));
        makeTex('silver', (g) => drawCoin(g, 0x475569, 0xcbd5e1, 0xf8fafc, 0xffffff));
        makeTex('gold', (g) => drawCoin(g, 0xb45309, 0xfbbf24, 0xfef08a, 0xffffff));

        makeTex('diamond', (g) => {
            g.fillStyle(0x0c4a6e, 0.55).fillCircle(h, h, 25);
            g.lineStyle(2.5, 0x7dd3fc, 0.95).strokeCircle(h, h, 25);
            g.fillStyle(0x0284c7, 1);
            g.beginPath().moveTo(19, 16).lineTo(45, 16).lineTo(54, 28).lineTo(32, 52).lineTo(10, 28).closePath().fillPath();
            g.fillStyle(0x38bdf8, 1);
            g.beginPath().moveTo(19, 16).lineTo(45, 16).lineTo(40, 28).lineTo(24, 28).closePath().fillPath();
            g.fillStyle(0xbae6fd, 0.95);
            g.beginPath().moveTo(24, 28).lineTo(40, 28).lineTo(32, 50).closePath().fillPath();
            g.fillStyle(0xffffff, 0.9).beginPath().moveTo(21, 18).lineTo(31, 18).lineTo(27, 25).closePath().fillPath();
        });
    }

    buildFromLevelData() {
        const platforms = this.levelData?.platforms || [];
        this.betPlatform = platforms.find((p) => p.type === 'slot_bet') || null;
        this.playPlatform = platforms.find((p) => p.type === 'slot_play') || null;

        if (!this.betPlatform || !this.playPlatform) return;

        const centerX = Math.round((this.betPlatform.x + this.betPlatform.width * 0.5 + this.playPlatform.x + this.playPlatform.width * 0.5) * 0.5);
        this.centerX = centerX;

        this.buildGiantCases(centerX);
        this.buildTopLedScreen(centerX);
        this.buildInfoCard();
        this.buildProbabilityBoard();
        this.buildBetPod(this.betPlatform);
        this.buildPlayPod(this.playPlatform);

        this.refreshAllDisplays();
    }

    buildInfoCard() {
        const s = this.scene;
        const bw = 168;
        const bh = 148;
        const bx = this.panelBounds.x - bw - 18;
        const by = Math.round(this.panelBounds.y + (this.panelBounds.h - bh) * 0.5);

        const card = s.add.container(bx, by).setDepth(7);
        const bg = s.add.graphics();
        bg.fillStyle(0x04020a, 0.8).fillRoundedRect(-4, -4, bw + 8, bh + 8, 16);
        bg.fillStyle(0x0f081c, 0.94).fillRoundedRect(0, 0, bw, bh, 14);
        bg.lineStyle(2.2, THEME.frameGold, 0.85).strokeRoundedRect(0, 0, bw, bh, 14);
        bg.fillStyle(0x23123d, 1).fillRoundedRect(2, 2, bw - 4, 30, { tl: 12, tr: 12, bl: 0, br: 0 });

        const header = s.add.text(bw * 0.5, 17, t('luckySlots'), {
            fontFamily: UI_FONT,
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#fef08a',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this.textResolution
        }).setOrigin(0.5);

        const line1 = s.add.text(bw * 0.5, 62, '+10% ➔ +300%', {
            fontFamily: UI_FONT,
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#fef08a',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this.textResolution
        }).setOrigin(0.5);

        const line2 = s.add.text(bw * 0.5, 98, t('globalGoldBoost'), {
            fontFamily: UI_FONT,
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#34d399',
            padding: TEXT_PAD,
            resolution: this.textResolution
        }).setOrigin(0.5);

        const line3 = s.add.text(bw * 0.5, 120, t('playerPlusClones'), {
            fontFamily: UI_FONT,
            fontSize: '10px',
            fontStyle: 'bold',
            color: '#cbd5e1',
            padding: TEXT_PAD,
            resolution: this.textResolution
        }).setOrigin(0.5);

        card.add([bg, header, line1, line2, line3]);
        this.infoCard = { card, texts: [header, line1, line2, line3] };
    }

    buildGiantCases(centerX) {
        const s = this.scene;
        const caseW = 152;
        const caseH = 166;
        const spacing = 188;
        const caseY = 236;

        const panelW = spacing * 2 + caseW + 48;
        const panelH = caseH + 52;
        const panelX = centerX - panelW * 0.5;
        const panelY = caseY - panelH * 0.5;

        this.panelBounds = { x: panelX, y: panelY, w: panelW, h: panelH, cx: centerX };

        const bg = s.add.graphics();
        bg.fillStyle(0x04020a, 0.82).fillRoundedRect(panelX - 7, panelY - 7, panelW + 14, panelH + 14, 24);
        bg.fillStyle(THEME.cabinetBg, 0.96).fillRoundedRect(panelX, panelY, panelW, panelH, 18);
        bg.fillStyle(0x1b0e33, 0.55).fillRoundedRect(panelX + 12, panelY + 12, panelW - 24, panelH - 24, 12);
        bg.lineStyle(3.5, THEME.frameGold, 0.92).strokeRoundedRect(panelX, panelY, panelW, panelH, 18);
        bg.lineStyle(1.5, 0xfef08a, 0.22).strokeRoundedRect(panelX + 7, panelY + 7, panelW - 14, panelH - 14, 14);
        this.root.add(bg);

        // Chasing rim bulbs around cabinet
        const bulbPositions = [];
        for (let x = panelX + 26; x <= panelX + panelW - 26; x += 40) {
            bulbPositions.push({ x, y: panelY + 10 });
            bulbPositions.push({ x, y: panelY + panelH - 10 });
        }
        for (let y = panelY + 40; y <= panelY + panelH - 40; y += 38) {
            bulbPositions.push({ x: panelX + 10, y });
            bulbPositions.push({ x: panelX + panelW - 10, y });
        }
        this.bulbPositions = bulbPositions;
        this.bulbGraphics = s.add.graphics();
        this.root.add(this.bulbGraphics);

        // Two '+' operators
        [-0.5, 0.5].forEach((offset) => {
            const plusTxt = s.add.text(centerX + offset * spacing, caseY, '+', {
                fontFamily: UI_FONT,
                fontSize: '36px',
                fontStyle: 'bold',
                color: '#fef08a',
                stroke: '#090d1a',
                strokeThickness: 5,
                padding: TEXT_PAD,
                resolution: this.textResolution
            }).setOrigin(0.5);
            this.root.add(plusTxt);
        });

        for (let i = 0; i < 3; i++) {
            const cx = centerX + (i - 1) * spacing;
            const container = s.add.container(cx, caseY).setDepth(7);

            const box = s.add.graphics();
            const icon = s.add.image(0, -24, 'slot_case_empty').setScale(1.14);
            const valueText = s.add.text(0, 44, '+0%', {
                fontFamily: UI_FONT,
                fontSize: '32px',
                fontStyle: 'bold',
                color: '#94a3b8',
                stroke: '#050914',
                strokeThickness: 5,
                padding: TEXT_PAD,
                resolution: this.textResolution
            }).setOrigin(0.5);

            container.add([box, icon, valueText]);

            const cObj = {
                index: i,
                cx,
                cy: caseY,
                w: caseW,
                h: caseH,
                container,
                box,
                icon,
                valueText,
                symbol: CASE_SYMBOLS[0],
                targetSymbol: CASE_SYMBOLS[0],
                rolling: false,
                fever: false
            };

            this.cases.push(cObj);
            this.drawCase(cObj);
        }
    }

    drawCase(cObj, highlight = false) {
        const { w, h, box, icon, valueText, symbol, fever } = cObj;
        const hw = w * 0.5;
        const hh = h * 0.5;
        const borderColor = fever ? THEME.frameFever : (highlight ? THEME.frameGold : symbol.color);

        box.clear();
        box.fillStyle(THEME.screenDark, 1).fillRoundedRect(-hw, -hh, w, h, 16);
        box.fillStyle(symbol.glow, 0.34).fillRoundedRect(-hw + 8, -hh + 8, w - 16, h - 16, 12);
        box.lineStyle(fever || highlight ? 4 : 3, borderColor, 1).strokeRoundedRect(-hw, -hh, w, h, 16);

        icon.setTexture(`slot_case_${symbol.id}`);
        valueText.setText(symbol.label);
        valueText.setColor(symbol.textHex);
    }

    buildTopLedScreen(centerX) {
        const s = this.scene;
        const sw = 340;
        const sh = 52;
        const sy = this.panelBounds.y - 38;

        const container = s.add.container(centerX, sy).setDepth(8);
        const bg = s.add.graphics();
        const text = s.add.text(0, 0, '+10%  ➔  +300%', {
            fontFamily: UI_FONT,
            fontSize: '21px',
            fontStyle: 'bold',
            color: '#fef08a',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this.textResolution
        }).setOrigin(0.5);

        container.add([bg, text]);
        this.topScreen = { container, bg, text, sw, sh, lastKey: '' };
        this.drawTopLedScreen('+10%  ➔  +300%', '#fef08a', THEME.frameGold);
    }

    drawTopLedScreen(label, textColor, borderColor) {
        const scr = this.topScreen;
        if (!scr) return;
        const key = `${label}|${textColor}|${borderColor}`;
        if (scr.lastKey === key) return;
        scr.lastKey = key;

        const { bg, text, sw, sh } = scr;
        const hw = sw * 0.5;
        const hh = sh * 0.5;

        bg.clear();
        // Outer shadow + metallic bezel + recessed LED screen + top glass highlight
        bg.fillStyle(0x04020a, 0.85).fillRoundedRect(-hw - 3, -hh - 2, sw + 6, sh + 6, 14);
        bg.fillStyle(0x1e293b, 1).fillRoundedRect(-hw, -hh, sw, sh, 12);
        bg.lineStyle(3, borderColor, 1).strokeRoundedRect(-hw, -hh, sw, sh, 12);
        bg.fillStyle(THEME.screenDark, 1).fillRoundedRect(-hw + 6, -hh + 6, sw - 12, sh - 12, 8);
        bg.fillStyle(0xffffff, 0.05).fillRoundedRect(-hw + 8, -hh + 7, sw - 16, 12, 5);

        // Status LEDs left & right
        bg.fillStyle(borderColor, 0.95).fillCircle(-hw + 18, 0, 4);
        bg.fillStyle(borderColor, 0.95).fillCircle(hw - 18, 0, 4);

        text.setText(label);
        text.setColor(textColor);
        fitTextToWidth(text, sw - 54, 21, 13);
    }

    buildProbabilityBoard() {
        const s = this.scene;
        const bx = this.panelBounds.x + this.panelBounds.w + 18;
        const by = this.panelBounds.y;
        const bw = 168;
        const bh = this.panelBounds.h;

        const board = s.add.container(bx, by).setDepth(7);
        const bg = s.add.graphics();
        bg.fillStyle(0x04020a, 0.8).fillRoundedRect(-4, -4, bw + 8, bh + 8, 16);
        bg.fillStyle(0x090d1a, 0.94).fillRoundedRect(0, 0, bw, bh, 14);
        bg.lineStyle(2.5, 0x475569, 0.95).strokeRoundedRect(0, 0, bw, bh, 14);
        bg.fillStyle(0x1e293b, 1).fillRoundedRect(2, 2, bw - 4, 30, { tl: 12, tr: 12, bl: 0, br: 0 });

        const header = s.add.text(12, 17, t('chances'), {
            fontFamily: UI_FONT,
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#fef08a',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this.textResolution
        }).setOrigin(0, 0.5);

        const luckTag = s.add.text(bw - 12, 17, '1 / 5', {
            fontFamily: UI_FONT,
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#38bdf8',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this.textResolution
        }).setOrigin(1, 0.5);

        board.add([bg, header, luckTag]);

        // Show highest rarity at top (Diamond -> Empty)
        const displayOrder = [...CASE_SYMBOLS].reverse();
        const rowStart = 48;
        const rowStep = 33;

        this.probaRows = displayOrder.map((sym, i) => {
            const ry = rowStart + i * rowStep;
            const symIdx = CASE_SYMBOLS.findIndex((c) => c.id === sym.id);

            const barBg = s.add.graphics();
            const icon = s.add.image(22, ry, `slot_case_${sym.id}`).setScale(0.38);
            const valTxt = s.add.text(40, ry, sym.label, {
                fontFamily: UI_FONT,
                fontSize: '12px',
                fontStyle: 'bold',
                color: sym.textHex,
                padding: TEXT_PAD,
                resolution: this.textResolution
            }).setOrigin(0, 0.5);

            const pctTxt = s.add.text(bw - 12, ry, '0%', {
                fontFamily: UI_FONT,
                fontSize: '13px',
                fontStyle: 'bold',
                color: '#ffffff',
                padding: TEXT_PAD,
                resolution: this.textResolution
            }).setOrigin(1, 0.5);

            board.add([barBg, icon, valTxt, pctTxt]);
            return { sym, symIdx, ry, bw, barBg, valTxt, pctTxt };
        });

        this.probaBoard = { board, header, luckTag };
    }

    refreshProbabilityBoard() {
        if (!this.probaRows.length) return;
        const tierIdx = Math.max(0, Math.min(BET_TIERS.length - 1, this.progress.slotBetIndex || 0));
        const tier = BET_TIERS[tierIdx];
        const total = tier.weights.reduce((acc, w) => acc + w, 0);

        this.probaBoard?.luckTag?.setText(t('tierTag', { cur: tierIdx + 1, max: BET_TIERS.length }));
        this.probaBoard?.luckTag?.setColor(tierIdx >= 3 ? '#38bdf8' : '#fbbf24');

        this.probaRows.forEach((row) => {
            const w = tier.weights[row.symIdx] || 0;
            const pct = Math.round((w / total) * 100);
            row.pctTxt.setText(`${pct}%`);
            row.pctTxt.setColor(row.sym.value >= 0.7 ? row.sym.textHex : '#e2e8f0');

            // Visual probability bar behind the row
            const barX = 40;
            const barY = row.ry + 10;
            const barMaxW = row.bw - 52;
            const fillW = Math.max(3, Math.round(barMaxW * (pct / 50)));

            row.barBg.clear();
            row.barBg.fillStyle(0x1e293b, 0.9).fillRoundedRect(barX, barY, barMaxW, 4, 2);
            row.barBg.fillStyle(row.sym.color, 0.9).fillRoundedRect(barX, barY, Math.min(barMaxW, fillW), 4, 2);
        });
    }

    buildBetPod(p) {
        const s = this.scene;
        const boxW = p.width;
        const boxH = p.height;
        const cx = Math.round(p.x + boxW * 0.5);
        const cy = Math.round(p.y + boxH * 0.5);
        const hw = Math.round(boxW * 0.5);
        const hh = Math.round(boxH * 0.5);

        const root = s.add.container(cx, cy).setDepth(7);
        const bumpContainer = s.add.container(0, 0);
        root.add(bumpContainer);

        const podGraphics = s.add.graphics();
        const luckBarGraphics = s.add.graphics();
        const bumperPad = s.add.graphics();

        const titleText = s.add.text(0, -hh + 17, t('boostTier'), {
            fontFamily: UI_FONT,
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#fde68a',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this.textResolution
        }).setOrigin(0.5);

        const valueText = s.add.text(0, -2, '100 000', {
            fontFamily: UI_FONT,
            fontSize: '21px',
            fontStyle: 'bold',
            color: '#ffffff',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this.textResolution
        }).setOrigin(0.5);

        bumpContainer.add([podGraphics, luckBarGraphics, bumperPad, titleText, valueText]);
        this.betPod = { cx, cy, boxW, boxH, hw, hh, root, bumpContainer, podGraphics, luckBarGraphics, bumperPad, titleText, valueText };
    }

    buildPlayPod(p) {
        const s = this.scene;
        const boxW = p.width;
        const boxH = p.height;
        const cx = Math.round(p.x + boxW * 0.5);
        const cy = Math.round(p.y + boxH * 0.5);
        const hw = Math.round(boxW * 0.5);
        const hh = Math.round(boxH * 0.5);

        const root = s.add.container(cx, cy).setDepth(7);
        const bumpContainer = s.add.container(0, 0);
        root.add(bumpContainer);

        const glowRing = s.add.graphics();
        const podGraphics = s.add.graphics();
        const bumperPad = s.add.graphics();

        const mainText = s.add.text(0, -13, t('spin'), {
            fontFamily: UI_FONT,
            fontSize: '26px',
            fontStyle: 'bold',
            color: '#ffffff',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this.textResolution
        }).setOrigin(0.5);

        const priceGroup = s.add.container(0, hh - 22);
        const priceCoin = s.add.graphics();
        const priceText = s.add.text(0, 0, '100 000', {
            fontFamily: UI_FONT,
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#34d399',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this.textResolution
        }).setOrigin(0.5);
        priceGroup.add([priceCoin, priceText]);

        bumpContainer.add([glowRing, podGraphics, bumperPad, mainText, priceGroup]);

        s.tweens.add({
            targets: glowRing,
            scaleX: 1.04,
            scaleY: 1.04,
            alpha: 0.45,
            duration: 850,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        this.playPod = { cx, cy, boxW, boxH, hw, hh, root, bumpContainer, glowRing, podGraphics, bumperPad, mainText, priceGroup, priceCoin, priceText };
    }

    getCurrentTier() {
        const idx = Math.max(0, Math.min(BET_TIERS.length - 1, this.progress.slotBetIndex || 0));
        return BET_TIERS[idx];
    }

    refreshAllDisplays() {
        this.drawBetPod();
        this.drawPlayPod();
        this.refreshProbabilityBoard();
        this.refreshStatusBar();
    }

    refreshAffordability() {
        this.drawPlayPod();
    }

    refreshStatusBar() {
        if (this.state === 'rolling') return;
        const remBonus = this.progress.getSlotBonusRemainingMs();
        if (remBonus > 0) {
            const bonusPct = Math.round(this.progress.slotBonusAdd * 100);
            this.drawTopLedScreen(t('slotActiveLed', { pct: bonusPct, time: formatCountdown(remBonus) }), '#34d399', THEME.frameEmerald);
        } else {
            this.drawTopLedScreen(t('slotIdleLed'), '#fef08a', THEME.frameGold);
        }
    }

    drawBetPod() {
        const pod = this.betPod;
        if (!pod) return;
        const { boxW, boxH, hw, hh, podGraphics, luckBarGraphics, bumperPad, valueText } = pod;
        const tierIdx = Math.max(0, Math.min(BET_TIERS.length - 1, this.progress.slotBetIndex || 0));
        const tier = BET_TIERS[tierIdx];

        const frameColor = THEME.frameGold;
        podGraphics.clear();
        podGraphics.fillStyle(0x000000, 0.4).fillRoundedRect(-hw + 3, -hh + 5, boxW, boxH, 14);
        podGraphics.fillStyle(THEME.bodyDark, 1).fillRoundedRect(-hw, -hh, boxW, boxH, 14);
        podGraphics.lineStyle(3, frameColor, 1).strokeRoundedRect(-hw, -hh, boxW, boxH, 14);
        podGraphics.fillStyle(THEME.screenDark, 1).fillRoundedRect(-hw + 9, -hh + 28, boxW - 18, boxH - 60, 8);

        luckBarGraphics.clear();
        const segCount = BET_TIERS.length;
        const barW = boxW - 36;
        const gap = 4;
        const segW = (barW - gap * (segCount - 1)) / segCount;
        const startX = -barW * 0.5;
        const barY = hh - 24;
        for (let i = 0; i < segCount; i++) {
            const lit = i <= tierIdx;
            const segColor = i >= 3 ? 0x38bdf8 : 0xfbbf24;
            luckBarGraphics.fillStyle(lit ? segColor : 0x1e293b, lit ? 1 : 0.85)
                .fillRoundedRect(startX + i * (segW + gap), barY, segW, 7, 2.5);
        }

        bumperPad.clear();
        bumperPad.fillStyle(frameColor, 0.95).fillRoundedRect(-hw + 14, hh - 7, boxW - 28, 7, 3.5);

        valueText.setText(formatGold(tier.cost));
        fitTextToWidth(valueText, boxW - 28, 22, 12);
    }

    drawPlayPod() {
        const pod = this.playPod;
        if (!pod) return;
        const { boxW, boxH, hw, hh, glowRing, podGraphics, bumperPad, mainText, priceCoin, priceText } = pod;
        const tier = this.getCurrentTier();
        const affordable = this.progress.gold >= tier.cost;
        const cooldownMs = this.progress.getSlotCooldownRemainingMs();
        const onCooldown = cooldownMs > 0;
        const isRolling = this.state === 'rolling';

        let frameColor = affordable ? THEME.frameEmerald : THEME.frameRed;
        if (isRolling) frameColor = THEME.frameCyan;
        else if (onCooldown) frameColor = THEME.frameViolet;

        glowRing.clear();
        glowRing.lineStyle(5, frameColor, isRolling ? 0.45 : 0.25)
            .strokeRoundedRect(-hw - 4, -hh - 4, boxW + 8, boxH + 8, 16);

        podGraphics.clear();
        podGraphics.fillStyle(0x000000, 0.4).fillRoundedRect(-hw + 3, -hh + 5, boxW, boxH, 14);
        podGraphics.fillStyle(THEME.bodyDark, 1).fillRoundedRect(-hw, -hh, boxW, boxH, 14);
        podGraphics.lineStyle(3, frameColor, 1).strokeRoundedRect(-hw, -hh, boxW, boxH, 14);
        podGraphics.fillStyle(THEME.screenDark, 1).fillRoundedRect(-hw + 9, -hh + 9, boxW - 18, boxH - 42, 9);

        bumperPad.clear();
        bumperPad.fillStyle(frameColor, 0.95).fillRoundedRect(-hw + 14, hh - 7, boxW - 28, 7, 3.5);

        priceCoin.clear();
        if (isRolling) {
            mainText.setText('•••');
            mainText.setColor('#38bdf8');
            priceText.setText('...');
            priceText.setColor('#7dd3fc');
            priceText.setX(0);
        } else if (onCooldown) {
            mainText.setText(formatCountdown(cooldownMs));
            mainText.setColor('#ddd6fe');
            priceText.setText(t('wait'));
            priceText.setColor('#a78bfa');
            priceText.setX(0);
        } else {
            mainText.setText(t('spin'));
            mainText.setColor(affordable ? '#ffffff' : '#94a3b8');

            const coinR = 6;
            const gap = 5;
            priceText.setText(formatGold(tier.cost));
            priceText.setColor(affordable ? '#34d399' : '#fca5a5');
            fitTextToWidth(priceText, boxW - 40, 13, 9);

            const totalW = coinR * 2 + gap + priceText.width;
            const coinX = Math.round(-totalW * 0.5 + coinR);
            priceCoin.fillStyle(0xb45309, 1).fillCircle(coinX + 1, 1, coinR);
            priceCoin.fillStyle(0xfbbf24, 1).fillCircle(coinX, 0, coinR);
            priceCoin.lineStyle(1.1, 0xfef08a, 0.95).strokeCircle(coinX, 0, coinR - 1.5);
            priceText.setX(Math.round(coinX + coinR + gap + priceText.width * 0.5));
        }
    }

    playBumpAnimation(targetContainer, big = false) {
        if (!targetContainer) return;
        this.scene.tweens.killTweensOf(targetContainer);
        targetContainer.y = 0;
        targetContainer.setScale(1, 1);
        this.scene.tweens.add({
            targets: targetContainer,
            y: big ? -15 : -10,
            scaleX: big ? 1.05 : 1.02,
            scaleY: big ? 0.93 : 0.97,
            duration: 75,
            yoyo: true,
            ease: 'Quad.easeOut'
        });
    }

    handleBlockHitFromBelow(platformData) {
        if (!platformData) return false;
        if (platformData.type === 'slot_bet') {
            this.handleBetHit();
            return true;
        }
        if (platformData.type === 'slot_play') {
            this.handlePlayHit();
            return true;
        }
        return false;
    }

    handleBetHit() {
        const now = this.scene.time.now;
        if (now - this._lastHitAt < 180) return;
        this._lastHitAt = now;

        if (this.state === 'rolling') {
            this.playBumpAnimation(this.betPod?.bumpContainer, false);
            soundFX.playBump();
            return;
        }

        const nextIdx = ((this.progress.slotBetIndex || 0) + 1) % BET_TIERS.length;
        this.progress.setSlotBetIndex(nextIdx);
        this.playBumpAnimation(this.betPod?.bumpContainer, true);
        soundFX.playSlotStop(nextIdx % 3, nextIdx >= 3, false);
        this.refreshAllDisplays();
    }

    handlePlayHit() {
        const now = this.scene.time.now;
        if (now - this._lastHitAt < 220) return;
        this._lastHitAt = now;

        if (this.state === 'rolling') {
            this.playBumpAnimation(this.playPod?.bumpContainer, false);
            soundFX.playBump();
            return;
        }

        const cooldownMs = this.progress.getSlotCooldownRemainingMs();
        if (cooldownMs > 0) {
            this.playBumpAnimation(this.playPod?.bumpContainer, false);
            soundFX.playBump();
            this.scene.cameras.main.shake(90, 0.003);
            this.scene.spawnCelebrationText(
                this.playPod.cx,
                this.playPod.cy - 76,
                formatCountdown(cooldownMs),
                '#ddd6fe',
                850,
                22
            );
            return;
        }

        const tier = this.getCurrentTier();
        if (this.progress.gold < tier.cost) {
            this.playBumpAnimation(this.playPod?.bumpContainer, false);
            soundFX.playBump();
            this.scene.cameras.main.shake(110, 0.004);
            this.scene.spawnCelebrationText(
                this.playPod.cx,
                this.playPod.cy - 76,
                `-${formatGold(tier.cost)}`,
                '#fca5a5',
                850,
                22
            );
            return;
        }

        this.clearWinBanner();
        this.progress.gold = Math.max(0, Math.round((this.progress.gold - tier.cost) * 1000) / 1000);
        this.progress.save(false, 1, true);
        this.scene.hud?.syncLastObservedGold(this.progress.gold);
        this.scene.refreshAllUI();

        this.state = 'rolling';
        this._rollTickAccum = 0;
        this.playBumpAnimation(this.playPod?.bumpContainer, true);
        soundFX.playSlotStart();
        this.scene.cameras.main.shake(115, 0.004);

        const rolled = [
            rollWeightedSymbol(tier.weights),
            rollWeightedSymbol(tier.weights),
            rollWeightedSymbol(tier.weights)
        ];
        const rawSum = rolled[0].value + rolled[1].value + rolled[2].value;
        let forcedFloor = false;
        if (rawSum <= 0.001) {
            rolled[2] = CASE_SYMBOLS[1];
            forcedFloor = true;
        }

        this.cases.forEach((cObj, i) => {
            cObj.targetSymbol = rolled[i];
            cObj.rolling = true;
            cObj.fever = false;
        });

        this.drawTopLedScreen('+0%', '#7dd3fc', THEME.frameCyan);
        this.drawPlayPod();

        const isHighStakes = (rolled[0].value + rolled[1].value) >= 1.1;
        const lockDelays = [700, 1350, isHighStakes ? 2350 : 1950];
        lockDelays.forEach((delay, idx) => {
            const t = this.scene.time.delayedCall(delay, () => {
                this.lockCase(idx, idx === 2 ? forcedFloor : false, isHighStakes);
            });
            this._pendingTimers.push(t);
        });
    }

    lockCase(idx, forcedFloor = false, isHighStakes = false) {
        const cObj = this.cases[idx];
        if (!cObj) return;

        cObj.rolling = false;
        cObj.fever = false;
        cObj.symbol = cObj.targetSymbol;
        this.drawCase(cObj, cObj.symbol.value >= 0.7);

        this.scene.tweens.killTweensOf(cObj.container);
        cObj.container.setScale(1.18);
        const tw = this.scene.tweens.add({
            targets: cObj.container,
            scaleX: 1,
            scaleY: 1,
            duration: 210,
            ease: 'Back.easeOut'
        });
        this._activeTweens.push(tw);

        const isHigh = cObj.symbol.value >= 0.7;
        const triggerFever = idx === 1 && isHighStakes;
        soundFX.playSlotStop(idx, isHigh, triggerFever);
        this.spawnSparks(cObj.cx, cObj.cy, cObj.symbol.color, isHigh ? 20 : 8);

        if (triggerFever && this.cases[2]) {
            this.cases[2].fever = true;
        }

        if (forcedFloor) {
            this.scene.spawnCelebrationText(cObj.cx, cObj.cy - 98, t('minGuarantee'), '#fdba74', 850, 22);
        }

        const lockedSum = this.cases
            .filter((c) => !c.rolling)
            .reduce((acc, c) => acc + c.symbol.value, 0);
        const roundedSum = Math.round(lockedSum * 10) / 10;
        const sumPct = Math.round(roundedSum * 100);

        if (idx < 2) {
            this.drawTopLedScreen(
                `+${sumPct}%`,
                triggerFever ? '#fda4af' : '#7dd3fc',
                triggerFever ? THEME.frameFever : THEME.frameCyan
            );
        } else {
            this.drawTopLedScreen(`+${sumPct}%`, '#fef08a', THEME.frameGold);
            const timer = this.scene.time.delayedCall(220, () => this.finishRoll(roundedSum));
            this._pendingTimers.push(timer);
        }
    }

    finishRoll(totalAdd) {
        const bonusAdd = Math.max(0.1, Math.min(3.0, Math.round(totalAdd * 10) / 10));
        const cdMs = this.progress.getSlotCooldownMs?.() ?? SLOT_COOLDOWN_DURATION_MS;
        this.progress.activateSlotBonus(bonusAdd, SLOT_BONUS_DURATION_MS, cdMs);
        this.state = 'idle';
        this.scene.refreshAllUI();
        this.refreshAllDisplays();
        this.scene.hud?.goldHUD?.updateSlotBonusBadge?.(true);

        const isBig = bonusAdd >= 1.5;
        const isJackpot = bonusAdd >= 2.1;
        soundFX.playSlotWin(isJackpot ? 'jackpot' : (isBig ? 'triple' : 'pair'));

        if (isBig) {
            this.scene.cameras.main.shake(isJackpot ? 300 : 180, isJackpot ? 0.011 : 0.006);
            this.scene.spawnFinishShockwave(this.centerX, this.cases[1].cy, true);
            this.spawnSparks(this.centerX, this.cases[1].cy, isJackpot ? 0x38bdf8 : 0xfbbf24, 30);
        } else {
            this.scene.spawnFinishShockwave(this.centerX, this.cases[1].cy, false);
        }

        const colorHex = isJackpot ? '#7dd3fc' : (isBig ? '#fef08a' : '#34d399');
        this.playBonusFlyToHud(bonusAdd, colorHex, isBig, isJackpot);
    }

    resetVisualState() {
        this._pendingTimers.forEach((t) => t?.remove?.(false));
        this._pendingTimers = [];
        this.state = 'idle';
        this.clearWinBanner();
        this.cases.forEach((cObj) => {
            cObj.rolling = false;
            cObj.fever = false;
            cObj.symbol = CASE_SYMBOLS[0];
            this.drawCase(cObj, false);
        });
        this.refreshAllDisplays();
    }

    spawnSparks(x, y, color, count = 10) {
        const s = this.scene;
        if (!s.textures.exists('particle_soft')) return;
        const emitter = s.add.particles(x, y, 'particle_soft', {
            speed: { min: 60, max: 210 },
            scale: { start: 0.75, end: 0 },
            alpha: { start: 1, end: 0 },
            tint: [color, 0xfef08a, 0xffffff],
            lifespan: 340,
            quantity: count,
            emitting: false
        }).setDepth(22);
        emitter.explode(count);
        const timer = s.time.delayedCall(400, () => {
            if (emitter.active) emitter.destroy();
        });
        this._pendingTimers.push(timer);
    }

    clearWinBanner() {
        if (this._winBanner) {
            this.scene.tweens?.killTweensOf(this._winBanner);
            this._winBanner.destroy();
            this._winBanner = null;
        }
    }

    playBonusFlyToHud(bonusAdd, colorHex = '#34d399', isBig = false, isJackpot = false) {
        const s = this.scene;
        const cam = s.cameras.main;
        const originX = this.centerX - cam.scrollX;
        const originY = this.cases[1].cy - cam.scrollY;

        const goldPos = s.hud?.getGoldIconScreenPos?.() || { x: 41, y: 38 };
        const targetX = goldPos.x + 34;
        const targetY = goldPos.y + 42;
        const orbTint = isJackpot ? 0x38bdf8 : (isBig ? 0xfbbf24 : 0x34d399);

        // Flying "+X.Xx" pill from machine to top-left HUD
        const bonusPct = Math.round(bonusAdd * 100);
        const flyLabel = s.add.text(originX, originY, `+${bonusPct}%`, {
            fontFamily: UI_FONT,
            fontSize: isBig ? '28px' : '24px',
            fontStyle: 'bold',
            color: colorHex,
            stroke: '#090d1a',
            strokeThickness: 6,
            padding: TEXT_PAD,
            resolution: this.textResolution
        }).setOrigin(0.5).setScrollFactor(0).setDepth(85).setScale(0.6);

        const ctrlX = (originX + targetX) * 0.5 - 80;
        const ctrlY = Math.min(originY, targetY) - 65;

        const flyTw = s.tweens.addCounter({
            from: 0,
            to: 1,
            duration: 540,
            ease: 'Quad.easeInOut',
            onUpdate: (tw) => {
                if (!flyLabel.active) return;
                const t = tw.getValue();
                const inv = 1 - t;
                flyLabel.x = inv * inv * originX + 2 * inv * t * ctrlX + t * t * targetX;
                flyLabel.y = inv * inv * originY + 2 * inv * t * ctrlY + t * t * targetY;
                const sc = t < 0.35 ? Phaser.Math.Linear(0.6, 1.25, t / 0.35) : Phaser.Math.Linear(1.25, 0.72, (t - 0.35) / 0.65);
                flyLabel.setScale(sc);
            },
            onComplete: () => {
                if (flyLabel.active) flyLabel.destroy();

                // Pulse the HUD bonus badge on arrival
                const badge = s.hud?.goldHUD?.slotBonusContainer;
                if (badge?.active) {
                    s.tweens.killTweensOf(badge);
                    badge.setScale(1.25);
                    s.tweens.add({
                        targets: badge,
                        scaleX: 1,
                        scaleY: 1,
                        duration: 240,
                        ease: 'Back.easeOut'
                    });
                }

                if (s.textures.exists('fx_ring')) {
                    const ring = s.add.image(targetX, targetY, 'fx_ring')
                        .setScrollFactor(0)
                        .setDepth(84)
                        .setTint(orbTint)
                        .setScale(0.1)
                        .setAlpha(0.95);
                    s.tweens.add({
                        targets: ring,
                        scaleX: 0.42,
                        scaleY: 0.42,
                        alpha: 0,
                        duration: 280,
                        ease: 'Cubic.easeOut',
                        onComplete: () => { if (ring.active) ring.destroy(); }
                    });
                }

                if (s.textures.exists('particle_soft')) {
                    const burst = s.add.particles(targetX, targetY, 'particle_soft', {
                        speed: { min: 45, max: 145 },
                        scale: { start: 0.6, end: 0 },
                        alpha: { start: 1, end: 0 },
                        tint: [orbTint, 0xfef08a, 0xffffff],
                        lifespan: 300,
                        quantity: 12,
                        emitting: false
                    }).setScrollFactor(0).setDepth(84);
                    burst.explode(12);
                    const t = s.time.delayedCall(350, () => { if (burst.active) burst.destroy(); });
                    this._pendingTimers.push(t);
                }
            }
        });
        this._activeTweens.push(flyTw);

        // Trailing glowing orbs
        const orbCount = isBig ? 6 : 4;
        if (s.textures.exists('particle_soft')) {
            for (let i = 0; i < orbCount; i++) {
                const orb = s.add.image(originX, originY, 'particle_soft')
                    .setScrollFactor(0)
                    .setDepth(84)
                    .setTint(orbTint)
                    .setScale(0.85);
                const delay = 45 + i * 45;
                const offsetX = Phaser.Math.Between(-36, 36);
                const offsetY = Phaser.Math.Between(-24, 24);
                const oTw = s.tweens.addCounter({
                    from: 0,
                    to: 1,
                    delay,
                    duration: 480,
                    ease: 'Quad.easeIn',
                    onUpdate: (tw) => {
                        if (!orb.active) return;
                        const t = tw.getValue();
                        const inv = 1 - t;
                        const cx = ctrlX + offsetX;
                        const cy = ctrlY + offsetY;
                        orb.x = inv * inv * originX + 2 * inv * t * cx + t * t * targetX;
                        orb.y = inv * inv * originY + 2 * inv * t * cy + t * t * targetY;
                        orb.setScale(0.85 * (1 - 0.55 * t));
                    },
                    onComplete: () => { if (orb.active) orb.destroy(); }
                });
                this._activeTweens.push(oTw);
            }
        }
    }

    update(dtMs) {
        this._marqueeTime += dtMs;

        if (this.state === 'rolling') {
            this._rollTickAccum += dtMs;
            if (this._rollTickAccum >= 85) {
                this._rollTickAccum = 0;
                this.cases.forEach((cObj, idx) => {
                    if (!cObj.rolling) return;
                    cObj.symbol = CASE_SYMBOLS[Math.floor(Math.random() * CASE_SYMBOLS.length)];
                    this.drawCase(cObj, false);
                    soundFX.playSlotTick(idx);
                });
            }
        }

        if (this.bulbGraphics && this.bulbPositions) {
            const g = this.bulbGraphics;
            g.clear();
            const speedMs = this.state === 'rolling' ? 95 : 280;
            const phase = Math.floor(this._marqueeTime / speedMs);
            this.bulbPositions.forEach((pos, idx) => {
                const isLit = (idx + phase) % 3 === 0;
                const color = idx % 2 === 0 ? 0xfbbf24 : 0x38bdf8;
                g.fillStyle(color, isLit ? 0.95 : 0.18).fillCircle(pos.x, pos.y, isLit ? 4 : 2.8);
            });
        }

        const secBucket = Math.floor(Date.now() / 1000);
        if (secBucket !== this._lastUiTickSec) {
            this._lastUiTickSec = secBucket;
            this.refreshStatusBar();
            this.drawPlayPod();
        }
    }

    refreshTextResolution() {
        const res = getTextResolution(this.scene);
        if (res === this.textResolution) return;
        this.textResolution = res;

        applyTextResolution(this.topScreen?.text, res);
        this.infoCard?.texts?.forEach((t) => applyTextResolution(t, res));
        applyTextResolution(this.probaBoard?.header, res);
        applyTextResolution(this.probaBoard?.luckTag, res);
        this.probaRows.forEach((r) => {
            applyTextResolution(r.valTxt, res);
            applyTextResolution(r.pctTxt, res);
        });
        this.cases.forEach((c) => applyTextResolution(c.valueText, res));
        if (this.betPod) {
            applyTextResolution(this.betPod.titleText, res);
            applyTextResolution(this.betPod.valueText, res);
        }
        if (this.playPod) {
            applyTextResolution(this.playPod.mainText, res);
            applyTextResolution(this.playPod.priceText, res);
        }
    }

    destroy() {
        this._pendingTimers.forEach((t) => t?.remove?.(false));
        this._pendingTimers = [];
        this._activeTweens.forEach((tw) => tw?.stop?.());
        this._activeTweens = [];
        this.clearWinBanner();

        if (this.playPod?.glowRing) this.scene.tweens?.killTweensOf(this.playPod.glowRing);
        if (this.playPod?.bumpContainer) this.scene.tweens?.killTweensOf(this.playPod.bumpContainer);
        if (this.betPod?.bumpContainer) this.scene.tweens?.killTweensOf(this.betPod.bumpContainer);
        this.betPod?.root?.destroy();
        this.playPod?.root?.destroy();

        this.cases.forEach((c) => {
            this.scene.tweens?.killTweensOf(c.container);
            c.container?.destroy();
        });
        this.cases = [];

        this.topScreen?.container?.destroy();
        this.infoCard?.card?.destroy();
        this.probaBoard?.board?.destroy();
        this.root?.destroy();
    }
}
