import Phaser from 'phaser';
import { soundFX } from '../audio/SoundFX.js';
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

export const PLINKO_BONUS_DURATION_MS = 5 * 60 * 1000;    // 5 minutes
export const PLINKO_COOLDOWN_DURATION_MS = 10 * 60 * 1000; // 10 minutes

export const PLINKO_BET_TIERS = [
    { cost: 100_000, balls: 1, weights: [45, 29, 16, 7, 3] },          // 100 000 -> 1 ball (max x100)
    { cost: 1_000_000, balls: 2, weights: [36, 29, 20, 10, 5] },       // 1M      -> 2 balls (max x200)
    { cost: 10_000_000, balls: 3, weights: [27, 27, 24, 14, 8] },      // 10M     -> 3 balls (max x300)
    { cost: 100_000_000, balls: 4, weights: [18, 24, 26, 20, 12] },    // 100M    -> 4 balls (max x400)
    { cost: 1_000_000_000, balls: 5, weights: [10, 20, 26, 26, 18] }   // 1B      -> 5 balls (max x500)
];

// Per-ball tiers (weights come from the active PLINKO_BET_TIERS entry)
export const PLINKO_TIERS = [
    { mult: 10, label: 'x10', color: 0x64748b, glow: 0x1e293b, textHex: '#e2e8f0', buckets: [0, 8] },
    { mult: 20, label: 'x20', color: 0x10b981, glow: 0x064e3b, textHex: '#6ee7b7', buckets: [1, 7] },
    { mult: 35, label: 'x35', color: 0x38bdf8, glow: 0x0c4a6e, textHex: '#7dd3fc', buckets: [2, 6] },
    { mult: 60, label: 'x60', color: 0xfbbf24, glow: 0x78350f, textHex: '#fef08a', buckets: [3, 5] },
    { mult: 100, label: 'x100', color: 0xf43f5e, glow: 0x881337, textHex: '#fda4af', buckets: [4] }
];

const BUCKET_LAYOUT = [10, 20, 35, 60, 100, 60, 35, 20, 10];
const PEG_ROWS = 8; // 8 binary decisions -> 9 buckets (index 0..8, center 4 = x100)
const BALL_PALETTES = [
    { fill: 0xfbbf24, rim: 0xfef9c3, base: 0xb45309, trail: 0xfde047 },
    { fill: 0x38bdf8, rim: 0xe0f2fe, base: 0x0369a1, trail: 0x7dd3fc },
    { fill: 0x34d399, rim: 0xd1fae5, base: 0x047857, trail: 0x6ee7b7 },
    { fill: 0xfb923c, rim: 0xffedd5, base: 0xc2410c, trail: 0xfdba74 },
    { fill: 0xf43f5e, rim: 0xffe4e6, base: 0x9f1239, trail: 0xfda4af }
];

const THEME = {
    bodyDark: 0x0b1628,
    screenDark: 0x040a14,
    cabinetBg: 0x071324,
    cabinetInner: 0x0c2038,
    frameGold: 0xfbbf24,
    frameEmerald: 0x34d399,
    frameCyan: 0x38bdf8,
    frameViolet: 0xa78bfa,
    frameRose: 0xf43f5e,
    frameRed: 0xef4444
};

function formatCountdown(ms) {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getTierByMult(mult) {
    return PLINKO_TIERS.find((t) => t.mult === mult) || PLINKO_TIERS[0];
}

function rollWeightedTier(weights) {
    const total = weights.reduce((acc, w) => acc + w, 0);
    let r = Math.random() * total;
    for (let i = 0; i < PLINKO_TIERS.length; i++) {
        r -= weights[i];
        if (r <= 0) return PLINKO_TIERS[i];
    }
    return PLINKO_TIERS[0];
}

function buildDecisionPath(targetBucket) {
    const rights = Math.max(0, Math.min(PEG_ROWS, targetBucket));
    const decisions = [];
    for (let i = 0; i < PEG_ROWS; i++) {
        decisions.push(i < rights ? 1 : 0);
    }
    for (let i = decisions.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = decisions[i];
        decisions[i] = decisions[j];
        decisions[j] = tmp;
    }
    return decisions;
}

export class PlinkoGame {
    constructor(scene, levelData, progress) {
        this.scene = scene;
        this.levelData = levelData;
        this.progress = progress;
        this.textResolution = getTextResolution(scene);

        this.state = 'idle'; // 'idle' | 'dropping'
        this.betPlatform = null;
        this.playPlatform = null;
        this.betPod = null;
        this.playPod = null;
        this.pegs = [];
        this.pegMap = new Map();
        this.buckets = [];
        this.probaRows = [];

        this._pendingTimers = [];
        this._activeTweens = [];
        this._activeBalls = [];
        this._highlightedBuckets = new Set();
        this._totalBallsThisDrop = 0;
        this._landedBalls = 0;
        this._runningTotal = 0;
        this._lastHitAt = 0;
        this._lastUiTickSec = -1;
        this._marqueeTime = 0;
        this._tutoArrows = null;
        this._tutoArrowTexts = [];

        this.root = scene.add.container(0, 0).setDepth(6);
        this.fxLayer = scene.add.container(0, 0).setDepth(8);
        this.buildFromLevelData();
    }

    buildFromLevelData() {
        const platforms = this.levelData?.platforms || [];
        this.betPlatform = platforms.find((p) => p.type === 'plinko_bet') || null;
        this.playPlatform = platforms.find((p) => p.type === 'plinko_play') || null;
        if (!this.betPlatform || !this.playPlatform) return;

        const centerX = Math.round(
            (this.betPlatform.x + this.betPlatform.width * 0.5 + this.playPlatform.x + this.playPlatform.width * 0.5) * 0.5
        );
        this.centerX = centerX;

        this.buildBoard(centerX);
        this.buildTopLedScreen(centerX);
        this.buildInfoCard(this.betPlatform);
        this.buildProbabilityBoard(this.playPlatform);
        this.buildBetPod(this.betPlatform);
        this.buildPlayPod(this.playPlatform);

        this.refreshAllDisplays();
        this.syncTutorialArrows();
    }

    buildBoard(centerX) {
        const s = this.scene;
        const boardW = 496;
        const boardH = 468;
        const boardX = centerX - boardW * 0.5;
        const boardY = 102;
        const pegStartY = boardY + 62;
        const pegDy = 41;
        const pegDx = 48;
        const bucketY = pegStartY + (PEG_ROWS - 1) * pegDy + 58;

        this.boardBounds = {
            x: boardX,
            y: boardY,
            w: boardW,
            h: boardH,
            cx: centerX,
            pegStartY,
            pegDy,
            pegDx,
            bucketY
        };

        const bg = s.add.graphics();
        // Pedestal feet anchoring the cabinet onto hub floor (y=580)
        bg.fillStyle(0x0b1628, 1).fillRoundedRect(boardX + 34, boardY + boardH - 6, 46, 18, 4);
        bg.fillStyle(0x0b1628, 1).fillRoundedRect(boardX + boardW - 80, boardY + boardH - 6, 46, 18, 4);
        bg.fillStyle(THEME.frameGold, 0.75).fillRect(boardX + 38, boardY + boardH + 8, 38, 3);
        bg.fillStyle(THEME.frameGold, 0.75).fillRect(boardX + boardW - 76, boardY + boardH + 8, 38, 3);

        // Cabinet outer shell
        bg.fillStyle(0x02060d, 0.84).fillRoundedRect(boardX - 7, boardY - 7, boardW + 14, boardH + 14, 24);
        bg.fillStyle(THEME.cabinetBg, 0.97).fillRoundedRect(boardX, boardY, boardW, boardH, 18);
        bg.fillStyle(THEME.cabinetInner, 0.65).fillRoundedRect(boardX + 12, boardY + 12, boardW - 24, boardH - 24, 13);

        // Subtle pyramid guide glow inside board
        const topSpread = 92;
        const botSpread = (BUCKET_LAYOUT.length * pegDx) * 0.5 + 10;
        bg.fillStyle(0x38bdf8, 0.055);
        bg.beginPath()
            .moveTo(centerX - topSpread, boardY + 26)
            .lineTo(centerX + topSpread, boardY + 26)
            .lineTo(centerX + botSpread, bucketY - 22)
            .lineTo(centerX - botSpread, bucketY - 22)
            .closePath()
            .fillPath();

        // Diagonal rail borders guiding the pyramid
        bg.lineStyle(2, 0x38bdf8, 0.25);
        bg.beginPath()
            .moveTo(centerX - topSpread, boardY + 26)
            .lineTo(centerX - botSpread, bucketY - 22)
            .moveTo(centerX + topSpread, boardY + 26)
            .lineTo(centerX + botSpread, bucketY - 22)
            .strokePath();

        // Metallic drop chute at top center
        bg.fillStyle(0x1e293b, 1).fillRoundedRect(centerX - 36, boardY + 12, 72, 22, 6);
        bg.lineStyle(2, THEME.frameCyan, 0.85).strokeRoundedRect(centerX - 36, boardY + 12, 72, 22, 6);
        bg.fillStyle(0x020617, 0.95).fillRoundedRect(centerX - 24, boardY + 18, 48, 10, 5);

        // Outer neon gold/cyan trim
        bg.lineStyle(3.5, THEME.frameCyan, 0.92).strokeRoundedRect(boardX, boardY, boardW, boardH, 18);
        bg.lineStyle(1.5, THEME.frameGold, 0.35).strokeRoundedRect(boardX + 7, boardY + 7, boardW - 14, boardH - 14, 14);
        this.root.add(bg);

        // Chasing rim bulbs
        const bulbPositions = [];
        for (let x = boardX + 26; x <= boardX + boardW - 26; x += 40) {
            bulbPositions.push({ x, y: boardY + 10 });
            bulbPositions.push({ x, y: boardY + boardH - 10 });
        }
        for (let y = boardY + 42; y <= boardY + boardH - 42; y += 38) {
            bulbPositions.push({ x: boardX + 10, y });
            bulbPositions.push({ x: boardX + boardW - 10, y });
        }
        this.bulbPositions = bulbPositions;
        this.bulbGraphics = s.add.graphics();
        this.root.add(this.bulbGraphics);

        // Idle preview ball waiting in the chute
        this.chuteBall = s.add.graphics().setPosition(centerX, boardY + 34).setDepth(7);
        this.drawBallGraphic(this.chuteBall, 9.5, BALL_PALETTES[0]);

        // Build pegs
        this.pegs = [];
        this.pegMap.clear();
        const pegsContainer = s.add.container(0, 0).setDepth(7);
        this.root.add(pegsContainer);

        const maxVisibleHalfSpan = 4;
        for (let r = 0; r < PEG_ROWS; r++) {
            const py = pegStartY + r * pegDy;
            const activeCount = r + 1;
            const minActiveCol = 0;
            const maxActiveCol = activeCount - 1;

            for (let c = minActiveCol; c <= maxActiveCol; c++) {
                const px = Math.round(centerX + (c - r * 0.5) * pegDx);
                this._createPeg(pegsContainer, r, c, px, py, true);
            }

            // Decorative side pegs strictly inside the glowing trapezoid rails
            const railT = Math.max(0, Math.min(1, (py - (boardY + 26)) / (bucketY - 22 - (boardY + 26))));
            const railHalf = topSpread + railT * (botSpread - topSpread) - 18;
            const decoLeft = Math.floor((r - 2 * maxVisibleHalfSpan) * 0.5);
            for (let c = decoLeft; c < minActiveCol; c++) {
                const px = Math.round(centerX + (c - r * 0.5) * pegDx);
                if (Math.abs(px - centerX) <= railHalf) {
                    this._createPeg(pegsContainer, r, c, px, py, false);
                }
            }
            for (let c = maxActiveCol + 1; c <= r - decoLeft; c++) {
                const px = Math.round(centerX + (c - r * 0.5) * pegDx);
                if (Math.abs(px - centerX) <= railHalf) {
                    this._createPeg(pegsContainer, r, c, px, py, false);
                }
            }
        }

        // Build 9 multiplier buckets at the bottom
        this.buckets = [];
        const bW = pegDx - 5;
        const bH = 54;
        for (let i = 0; i < BUCKET_LAYOUT.length; i++) {
            const mult = BUCKET_LAYOUT[i];
            const tier = getTierByMult(mult);
            const bx = Math.round(centerX + (i - (BUCKET_LAYOUT.length - 1) * 0.5) * pegDx);
            const container = s.add.container(bx, bucketY).setDepth(7);

            const box = s.add.graphics();
            const label = s.add.text(0, 0, tier.label, {
                fontFamily: UI_FONT,
                fontSize: mult === 100 ? '14px' : (mult >= 60 ? '15px' : '14px'),
                fontStyle: 'bold',
                color: tier.textHex,
                stroke: '#040a14',
                strokeThickness: 4,
                padding: TEXT_PAD,
                resolution: this.textResolution
            }).setOrigin(0.5);

            container.add([box, label]);
            const bObj = { index: i, mult, tier, x: bx, y: bucketY, w: bW, h: bH, container, box, label };
            this.buckets.push(bObj);
            this.drawBucket(bObj, false);
        }
    }

    _createPeg(parent, row, col, x, y, isActive) {
        const g = this.scene.add.graphics().setPosition(x, y);
        const radius = isActive ? 5.2 : 3.8;
        g.fillStyle(0x040a14, 0.7).fillCircle(0, 2, radius + 1.2);
        g.fillStyle(isActive ? 0xcbd5e1 : 0x334155, isActive ? 0.96 : 0.65).fillCircle(0, 0, radius);
        if (isActive) {
            g.fillStyle(0xffffff, 0.85).fillCircle(-1.5, -1.5, 1.8);
        }
        parent.add(g);

        const peg = { row, col, x, y, g, radius, isActive };
        this.pegs.push(peg);
        if (isActive) {
            this.pegMap.set(`${row},${col}`, peg);
        }
    }

    drawBucket(bObj, highlight = false) {
        const { w, h, box, tier, mult } = bObj;
        const hw = w * 0.5;
        const hh = h * 0.5;
        const borderCol = highlight ? 0xffffff : (mult === 100 ? THEME.frameRose : tier.color);
        const fillAlpha = highlight ? 0.88 : (mult === 100 ? 0.55 : 0.34);

        box.clear();
        box.fillStyle(THEME.screenDark, 1).fillRoundedRect(-hw, -hh, w, h, 8);
        box.fillStyle(highlight ? tier.color : tier.glow, fillAlpha)
            .fillRoundedRect(-hw + 2, -hh + 2, w - 4, h - 4, 6);
        box.lineStyle(highlight ? 3.2 : (mult === 100 ? 2.5 : 1.8), borderCol, 1)
            .strokeRoundedRect(-hw, -hh, w, h, 8);
        if (highlight || mult === 100) {
            box.fillStyle(0xffffff, highlight ? 0.3 : 0.1).fillRoundedRect(-hw + 4, -hh + 3, w - 8, 9, 4);
        }
    }

    drawBallGraphic(g, r, palette = BALL_PALETTES[0]) {
        g.clear();
        g.fillStyle(palette.fill, 0.28).fillCircle(0, 0, r + 5);
        g.fillStyle(palette.base, 1).fillCircle(1, 1.5, r);
        g.fillStyle(palette.fill, 1).fillCircle(0, 0, r);
        g.lineStyle(1.6, palette.rim, 0.95).strokeCircle(0, 0, r - 2);
        g.fillStyle(0xffffff, 0.9).fillCircle(-r * 0.32, -r * 0.32, r * 0.26);
    }

    buildTopLedScreen(centerX) {
        const s = this.scene;
        const sw = 436;
        const sh = 50;
        const sy = this.boardBounds.y - 36;

        const container = s.add.container(centerX, sy).setDepth(8);
        const bg = s.add.graphics();
        const text = s.add.text(0, 0, t('plinkoIdleLed'), {
            fontFamily: UI_FONT,
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#fef08a',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this.textResolution
        }).setOrigin(0.5);

        container.add([bg, text]);
        this.topScreen = { container, bg, text, sw, sh, lastKey: '' };
        this.drawTopLedScreen(t('plinkoIdleLed'), '#fef08a', THEME.frameCyan);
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
        bg.fillStyle(0x02060d, 0.85).fillRoundedRect(-hw - 3, -hh - 2, sw + 6, sh + 6, 14);
        bg.fillStyle(0x0f172a, 1).fillRoundedRect(-hw, -hh, sw, sh, 12);
        bg.lineStyle(3, borderColor, 1).strokeRoundedRect(-hw, -hh, sw, sh, 12);
        bg.fillStyle(THEME.screenDark, 1).fillRoundedRect(-hw + 6, -hh + 6, sw - 12, sh - 12, 8);
        bg.fillStyle(0xffffff, 0.05).fillRoundedRect(-hw + 8, -hh + 7, sw - 16, 12, 5);
        bg.fillStyle(borderColor, 0.95).fillCircle(-hw + 18, 0, 4);
        bg.fillStyle(borderColor, 0.95).fillCircle(hw - 18, 0, 4);

        text.setText(label);
        text.setColor(textColor);
        fitTextToWidth(text, sw - 54, 19, 12);
    }

    buildInfoCard(betPlatform) {
        const s = this.scene;
        const bw = 168;
        const bh = 138;
        const bx = Math.round(betPlatform.x + betPlatform.width * 0.5 - bw * 0.5);
        const by = 212;

        const card = s.add.container(bx, by).setDepth(7);
        const bg = s.add.graphics();
        bg.fillStyle(0x02060d, 0.78).fillRoundedRect(-4, -4, bw + 8, bh + 8, 16);
        bg.fillStyle(0x071222, 0.94).fillRoundedRect(0, 0, bw, bh, 14);
        bg.lineStyle(2.2, 0x38bdf8, 0.8).strokeRoundedRect(0, 0, bw, bh, 14);
        bg.fillStyle(0x132744, 1).fillRoundedRect(2, 2, bw - 4, 30, { tl: 12, tr: 12, bl: 0, br: 0 });

        const header = s.add.text(bw * 0.5, 17, t('rushPlinko'), {
            fontFamily: UI_FONT,
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#7dd3fc',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this.textResolution
        }).setOrigin(0.5);

        const line1 = s.add.text(bw * 0.5, 58, '×10 ➔ ×500', {
            fontFamily: UI_FONT,
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#fef08a',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this.textResolution
        }).setOrigin(0.5);

        const line2 = s.add.text(bw * 0.5, 92, t('playerRunsOnly'), {
            fontFamily: UI_FONT,
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#34d399',
            padding: TEXT_PAD,
            resolution: this.textResolution
        }).setOrigin(0.5);

        const line3 = s.add.text(bw * 0.5, 114, t('noClones'), {
            fontFamily: UI_FONT,
            fontSize: '10px',
            fontStyle: 'bold',
            color: '#94a3b8',
            padding: TEXT_PAD,
            resolution: this.textResolution
        }).setOrigin(0.5);

        card.add([bg, header, line1, line2, line3]);
        this.infoCard = { card, texts: [header, line1, line2, line3] };
    }

    buildProbabilityBoard(playPlatform) {
        const s = this.scene;
        const bw = 176;
        const bh = 238;
        const bx = Math.round(playPlatform.x + playPlatform.width * 0.5 - bw * 0.5);
        const by = 132;

        const board = s.add.container(bx, by).setDepth(7);
        const bg = s.add.graphics();
        bg.fillStyle(0x02060d, 0.8).fillRoundedRect(-4, -4, bw + 8, bh + 8, 16);
        bg.fillStyle(0x071222, 0.94).fillRoundedRect(0, 0, bw, bh, 14);
        bg.lineStyle(2.2, 0x475569, 0.95).strokeRoundedRect(0, 0, bw, bh, 14);
        bg.fillStyle(0x132744, 1).fillRoundedRect(2, 2, bw - 4, 30, { tl: 12, tr: 12, bl: 0, br: 0 });

        const header = s.add.text(12, 17, t('perBall'), {
            fontFamily: UI_FONT,
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#fef08a',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this.textResolution
        }).setOrigin(0, 0.5);

        const ballsTag = s.add.text(bw - 12, 17, t('oneBall'), {
            fontFamily: UI_FONT,
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#38bdf8',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this.textResolution
        }).setOrigin(1, 0.5);

        board.add([bg, header, ballsTag]);

        const displayOrder = [...PLINKO_TIERS].reverse();
        const rowStart = 50;
        const rowStep = 33;

        this.probaRows = displayOrder.map((tier, i) => {
            const ry = rowStart + i * rowStep;
            const tierIdx = PLINKO_TIERS.findIndex((t) => t.mult === tier.mult);

            const barBg = s.add.graphics();
            const dot = s.add.graphics();
            dot.fillStyle(tier.color, 1).fillCircle(20, ry, 6.5);
            dot.lineStyle(1.4, 0xffffff, 0.65).strokeCircle(20, ry, 6.5);

            const valTxt = s.add.text(36, ry, tier.label, {
                fontFamily: UI_FONT,
                fontSize: '14px',
                fontStyle: 'bold',
                color: tier.textHex,
                padding: TEXT_PAD,
                resolution: this.textResolution
            }).setOrigin(0, 0.5);

            const pctTxt = s.add.text(bw - 12, ry, '0%', {
                fontFamily: UI_FONT,
                fontSize: '13px',
                fontStyle: 'bold',
                color: tier.mult >= 60 ? tier.textHex : '#e2e8f0',
                padding: TEXT_PAD,
                resolution: this.textResolution
            }).setOrigin(1, 0.5);

            board.add([barBg, dot, valTxt, pctTxt]);
            return { tier, tierIdx, ry, bw, barBg, valTxt, pctTxt };
        });

        const footerBg = s.add.graphics();
        footerBg.fillStyle(0x0f2440, 0.95).fillRoundedRect(8, bh - 34, bw - 16, 26, 7);
        footerBg.lineStyle(1, 0x38bdf8, 0.45).strokeRoundedRect(8, bh - 34, bw - 16, 26, 7);

        const maxTotalTxt = s.add.text(bw * 0.5, bh - 21, 'MAX: ×100', {
            fontFamily: UI_FONT,
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#fef08a',
            padding: TEXT_PAD,
            resolution: this.textResolution
        }).setOrigin(0.5);

        board.add([footerBg, maxTotalTxt]);
        this.probaBoard = { board, header, ballsTag, maxTotalTxt };
    }

    refreshProbabilityBoard() {
        if (!this.probaBoard) return;
        const tier = this.getCurrentTier();
        const balls = tier.balls;
        const maxMult = balls * 100;
        const total = tier.weights.reduce((acc, w) => acc + w, 0);

        this.probaRows.forEach((row) => {
            const w = tier.weights[row.tierIdx] || 0;
            const pct = Math.round((w / total) * 100);
            row.pctTxt.setText(`${pct}%`);
            row.pctTxt.setColor(row.tier.mult >= 60 ? row.tier.textHex : '#e2e8f0');

            const barX = 36;
            const barY = row.ry + 11;
            const barMaxW = row.bw - 48;
            const fillW = Math.max(3, Math.round(barMaxW * (pct / 46)));

            row.barBg.clear();
            row.barBg.fillStyle(0x1e293b, 0.9).fillRoundedRect(barX, barY, barMaxW, 4, 2);
            row.barBg.fillStyle(row.tier.color, 0.95).fillRoundedRect(barX, barY, Math.min(barMaxW, fillW), 4, 2);
        });

        this.probaBoard.ballsTag.setText(balls === 1 ? t('oneBall') : t('manyBalls', { n: balls }));
        this.probaBoard.ballsTag.setColor(balls >= 5 ? '#fda4af' : (balls >= 3 ? '#fef08a' : '#38bdf8'));
        this.probaBoard.maxTotalTxt.setText(t('totalRange', { min: balls * 10, max: maxMult }));
        this.probaBoard.maxTotalTxt.setColor(balls >= 5 ? '#fda4af' : '#fef08a');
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
        const ballsBarGraphics = s.add.graphics();
        const bumperPad = s.add.graphics();

        const titleText = s.add.text(0, -hh + 15, t('oneBall'), {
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

        bumpContainer.add([podGraphics, ballsBarGraphics, bumperPad, titleText, valueText]);
        this.betPod = { cx, cy, boxW, boxH, hw, hh, root, bumpContainer, podGraphics, ballsBarGraphics, bumperPad, titleText, valueText };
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

        const mainText = s.add.text(0, -13, t('drop'), {
            fontFamily: UI_FONT,
            fontSize: '25px',
            fontStyle: 'bold',
            color: '#ffffff',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this.textResolution
        }).setOrigin(0.5);

        const priceGroup = s.add.container(0, hh - 21);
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
        const idx = Math.max(0, Math.min(PLINKO_BET_TIERS.length - 1, this.progress.plinkoBetIndex || 0));
        return PLINKO_BET_TIERS[idx];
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
        if (this.state === 'dropping') return;
        const remBonus = this.progress.getPlinkoRemainingMs();
        if (remBonus > 0) {
            const mult = this.progress.getPlinkoMultiplier();
            const borderCol = mult >= 250 ? THEME.frameRose : (mult >= 100 ? THEME.frameGold : THEME.frameCyan);
            const textCol = mult >= 250 ? '#fda4af' : (mult >= 100 ? '#fef08a' : '#7dd3fc');
            this.drawTopLedScreen(t('plinkoActiveLed', { mult, time: formatCountdown(remBonus) }), textCol, borderCol);
        } else {
            this.drawTopLedScreen(t('plinkoIdleLed'), '#fef08a', THEME.frameCyan);
        }
    }

    drawBetPod() {
        const pod = this.betPod;
        if (!pod) return;
        const { boxW, boxH, hw, hh, podGraphics, ballsBarGraphics, bumperPad, titleText, valueText } = pod;
        const tierIdx = Math.max(0, Math.min(PLINKO_BET_TIERS.length - 1, this.progress.plinkoBetIndex || 0));
        const tier = PLINKO_BET_TIERS[tierIdx];

        const frameColor = THEME.frameGold;
        podGraphics.clear();
        podGraphics.fillStyle(0x000000, 0.42).fillRoundedRect(-hw + 3, -hh + 5, boxW, boxH, 14);
        podGraphics.fillStyle(THEME.bodyDark, 1).fillRoundedRect(-hw, -hh, boxW, boxH, 14);
        podGraphics.lineStyle(3, frameColor, 1).strokeRoundedRect(-hw, -hh, boxW, boxH, 14);
        podGraphics.fillStyle(THEME.screenDark, 1).fillRoundedRect(-hw + 9, -hh + 27, boxW - 18, boxH - 58, 8);

        // Draw 5 ball pips indicating how many balls will drop
        ballsBarGraphics.clear();
        const segCount = PLINKO_BET_TIERS.length;
        const gap = 16;
        const startX = -((segCount - 1) * gap) * 0.5;
        const pipY = hh - 19;
        for (let i = 0; i < segCount; i++) {
            const lit = i < tier.balls;
            const pal = BALL_PALETTES[i];
            ballsBarGraphics.fillStyle(lit ? pal.fill : 0x1e293b, lit ? 1 : 0.9)
                .fillCircle(startX + i * gap, pipY, lit ? 5.2 : 4.2);
            if (lit) {
                ballsBarGraphics.fillStyle(0xffffff, 0.85).fillCircle(startX + i * gap - 1.5, pipY - 1.5, 1.5);
            }
        }

        bumperPad.clear();
        bumperPad.fillStyle(frameColor, 0.95).fillRoundedRect(-hw + 14, hh - 7, boxW - 28, 7, 3.5);

        titleText.setText(tier.balls === 1 ? t('oneBall') : t('manyBalls', { n: tier.balls }));
        valueText.setText(formatGold(tier.cost));
        fitTextToWidth(valueText, boxW - 26, 21, 12);
    }

    syncTutorialArrows(fadeOut = false) {
        const s = this.scene;
        const shouldShow = Boolean(this.progress.shouldGuideBonus1Blocks?.()) && Boolean(this.betPod && this.playPod);

        if (!shouldShow) {
            if (!this._tutoArrows) return;
            const target = this._tutoArrows;
            this._tutoArrows = null;
            this._tutoArrowTexts = [];
            s.tweens?.killTweensOf([target, ...(target.list || [])]);
            if (fadeOut && target.active) {
                s.tweens.add({
                    targets: target,
                    alpha: 0,
                    duration: 220,
                    onComplete: () => { if (target.active) target.destroy(); }
                });
            } else if (target.active) {
                target.destroy();
            }
            return;
        }

        if (this._tutoArrows?.active) return;

        const root = s.add.container(0, 0).setDepth(11);
        this._tutoArrows = root;
        this._tutoArrowTexts = [];

        const specs = [
            { pod: this.betPod, label: t('plinkoArrowBalls'), accent: 0xfbbf24, fillBg: 0x3b2306, textCol: '#fef08a', delay: 0 },
            { pod: this.playPod, label: t('plinkoArrowDrop'), accent: 0x34d399, fillBg: 0x064e3b, textCol: '#6ee7b7', delay: 130 }
        ];

        specs.forEach(({ pod, label, accent, fillBg, textCol, delay }) => {
            const { cx, cy, boxW, boxH, hw, hh } = pod;

            // Halo lumineux pulsant autour du bloc
            const halo = s.add.graphics().setPosition(cx, cy);
            halo.lineStyle(3, accent, 0.92).strokeRoundedRect(-hw - 6, -hh - 6, boxW + 12, boxH + 12, 17);
            s.tweens.add({
                targets: halo,
                alpha: 0.35,
                duration: 600,
                delay,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
            });

            // Flèche compacte au-dessus du bloc (sans empiéter sur les panneaux supérieurs)
            const topY = cy - hh - 15;
            const topChev = s.add.graphics().setPosition(cx, topY);
            topChev.fillStyle(accent, 1).fillTriangle(-11, -5, 11, -5, 0, 7);
            topChev.lineStyle(1.4, 0xffffff, 0.85).strokeTriangle(-11, -5, 11, -5, 0, 7);
            s.tweens.add({
                targets: topChev,
                y: topY + 5,
                duration: 460,
                delay,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
            });

            // Flèche + badge rebondissant sous le bloc (zone de saut du joueur)
            const botY = cy + hh + 27;
            const botPtr = s.add.container(cx, botY);
            const botG = s.add.graphics();
            const botTxt = s.add.text(0, 5, label, {
                fontFamily: UI_FONT,
                fontSize: '11px',
                fontStyle: 'bold',
                color: textCol,
                padding: TEXT_PAD,
                resolution: this.textResolution
            }).setOrigin(0.5);
            this._tutoArrowTexts.push(botTxt);

            const pillW = Math.max(96, Math.ceil(botTxt.width + 20));
            botG.fillStyle(accent, 1).fillTriangle(-9, -6, 9, -6, 0, -16);
            botG.fillStyle(fillBg, 0.96).fillRoundedRect(-pillW * 0.5, -6, pillW, 23, 8);
            botG.lineStyle(1.8, accent, 1).strokeRoundedRect(-pillW * 0.5, -6, pillW, 23, 8);
            botPtr.add([botG, botTxt]);

            s.tweens.add({
                targets: botPtr,
                y: botY - 8,
                duration: 460,
                delay,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
            });

            root.add([halo, topChev, botPtr]);
        });
    }

    drawPlayPod() {
        const pod = this.playPod;
        if (!pod) return;
        const { boxW, boxH, hw, hh, glowRing, podGraphics, bumperPad, mainText, priceCoin, priceText } = pod;
        const tier = this.getCurrentTier();
        const affordable = this.progress.gold >= tier.cost;
        const cooldownMs = this.progress.getPlinkoCooldownRemainingMs();
        const onCooldown = cooldownMs > 0;
        const isDropping = this.state === 'dropping';

        let frameColor = affordable ? THEME.frameEmerald : THEME.frameRed;
        if (isDropping) frameColor = THEME.frameCyan;
        else if (onCooldown) frameColor = THEME.frameViolet;

        glowRing.clear();
        glowRing.lineStyle(5, frameColor, isDropping ? 0.45 : 0.25)
            .strokeRoundedRect(-hw - 4, -hh - 4, boxW + 8, boxH + 8, 16);

        podGraphics.clear();
        podGraphics.fillStyle(0x000000, 0.42).fillRoundedRect(-hw + 3, -hh + 5, boxW, boxH, 14);
        podGraphics.fillStyle(THEME.bodyDark, 1).fillRoundedRect(-hw, -hh, boxW, boxH, 14);
        podGraphics.lineStyle(3, frameColor, 1).strokeRoundedRect(-hw, -hh, boxW, boxH, 14);
        podGraphics.fillStyle(THEME.screenDark, 1).fillRoundedRect(-hw + 9, -hh + 9, boxW - 18, boxH - 41, 9);

        bumperPad.clear();
        bumperPad.fillStyle(frameColor, 0.95).fillRoundedRect(-hw + 14, hh - 7, boxW - 28, 7, 3.5);

        priceCoin.clear();
        if (isDropping) {
            mainText.setText(`${this._landedBalls}/${this._totalBallsThisDrop}`);
            mainText.setColor('#38bdf8');
            priceText.setText(`×${this._runningTotal}`);
            priceText.setColor('#fef08a');
            priceText.setX(0);
        } else if (onCooldown) {
            mainText.setText(formatCountdown(cooldownMs));
            mainText.setColor('#ddd6fe');
            priceText.setText(t('wait'));
            priceText.setColor('#a78bfa');
            priceText.setX(0);
        } else {
            mainText.setText(t('drop'));
            mainText.setColor(affordable ? '#ffffff' : '#94a3b8');

            const coinR = 6;
            const gap = 5;
            priceText.setText(formatGold(tier.cost));
            priceText.setColor(affordable ? '#34d399' : '#fca5a5');
            fitTextToWidth(priceText, boxW - 38, 13, 9);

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
        if (platformData.type === 'plinko_bet') {
            this.handleBetHit();
            return true;
        }
        if (platformData.type === 'plinko_play') {
            this.handlePlayHit();
            return true;
        }
        return false;
    }

    handleBetHit() {
        const now = this.scene.time.now;
        if (now - this._lastHitAt < 180) return;
        this._lastHitAt = now;

        if (this.state === 'dropping') {
            this.playBumpAnimation(this.betPod?.bumpContainer, false);
            soundFX.playBump();
            return;
        }

        const nextIdx = ((this.progress.plinkoBetIndex || 0) + 1) % PLINKO_BET_TIERS.length;
        this.progress.setPlinkoBetIndex(nextIdx);
        this.playBumpAnimation(this.betPod?.bumpContainer, true);
        soundFX.playPlinkoPeg(nextIdx + 1, PLINKO_BET_TIERS.length);
        this.refreshAllDisplays();
    }

    handlePlayHit() {
        const now = this.scene.time.now;
        if (now - this._lastHitAt < 220) return;
        this._lastHitAt = now;

        if (this.state === 'dropping') {
            this.playBumpAnimation(this.playPod?.bumpContainer, false);
            soundFX.playBump();
            return;
        }

        const cooldownMs = this.progress.getPlinkoCooldownRemainingMs();
        if (cooldownMs > 0) {
            this.playBumpAnimation(this.playPod?.bumpContainer, false);
            soundFX.playBump();
            this.scene.cameras.main.shake(90, 0.003);
            this.scene.spawnCelebrationText(
                this.playPod.cx,
                this.playPod.cy - 72,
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
                this.playPod.cy - 72,
                `-${formatGold(tier.cost)}`,
                '#fca5a5',
                850,
                22
            );
            return;
        }

        this.progress.gold = Math.max(0, Math.round((this.progress.gold - tier.cost) * 1000) / 1000);
        this.progress.save(false, 1, true);
        if (this.progress.shouldGuideBonus1Blocks?.()) {
            this.progress.markBonus1GuidedDone?.();
            this.syncTutorialArrows(true);
        }
        this.scene.hud?.syncLastObservedGold(this.progress.gold);
        this.scene.refreshAllUI();

        this.clearHighlightedBuckets();
        this.state = 'dropping';
        this._totalBallsThisDrop = tier.balls;
        this._landedBalls = 0;
        this._runningTotal = 0;

        this.playBumpAnimation(this.playPod?.bumpContainer, true);
        soundFX.playPlinkoDrop();
        this.scene.cameras.main.shake(105, 0.0035);

        this.drawTopLedScreen(t('plinkoDroppingLed', { done: 0, total: tier.balls, sum: 0 }), '#7dd3fc', THEME.frameCyan);
        this.drawPlayPod();
        this.chuteBall?.setVisible(false);

        // Stagger launch with randomized organic timing so every multi-ball cascade is unique
        let accumDelay = 0;
        for (let i = 0; i < tier.balls; i++) {
            const rolledTier = rollWeightedTier(tier.weights);
            const bucketChoices = rolledTier.buckets;
            const targetBucket = bucketChoices[Math.floor(Math.random() * bucketChoices.length)];
            const decisions = buildDecisionPath(targetBucket);
            const palette = BALL_PALETTES[i % BALL_PALETTES.length];
            const launchDelay = accumDelay;
            accumDelay += Phaser.Math.Between(420, 640);

            if (launchDelay === 0) {
                this.runBallDrop(decisions, targetBucket, rolledTier, palette, i);
            } else {
                const t = this.scene.time.delayedCall(launchDelay, () => {
                    if (this.state !== 'dropping') return;
                    soundFX.playPlinkoDrop();
                    this.runBallDrop(decisions, targetBucket, rolledTier, palette, i);
                });
                this._pendingTimers.push(t);
            }
        }
    }

    runBallDrop(decisions, targetBucket, rolledTier, palette, ballIndex = 0) {
        const s = this.scene;
        const { cx, pegStartY, pegDy, pegDx, bucketY } = this.boardBounds;

        // Slight random launch offset in the chute so drops never look identical
        const startOffsetX = Phaser.Math.Between(-10, 10);
        const ball = s.add.graphics().setPosition(cx + startOffsetX, this.boardBounds.y + 28).setDepth(9 + ballIndex * 0.01);
        this.drawBallGraphic(ball, 9.5, palette);
        this._activeBalls.push(ball);

        // Precompute peg bounce waypoints with per-ball micro-jitter
        const waypoints = [];
        let col = 0;
        for (let r = 0; r < PEG_ROWS; r++) {
            const jitterX = Phaser.Math.FloatBetween(-3.2, 3.2);
            const px = Math.round(cx + (col - r * 0.5) * pegDx + jitterX);
            const py = pegStartY + r * pegDy - 12;
            waypoints.push({ row: r, col, x: px, y: py, dir: decisions[r] });
            col += decisions[r];
        }
        const finalBucket = this.buckets[targetBucket];
        const finalX = finalBucket.x + Phaser.Math.Between(-10, 10);
        const finalY = bucketY - 4;

        let stepIdx = 0;
        let currentIsHot = false;
        const spawnTrail = () => {
            if (!ball.active || !s.textures.exists('particle_soft')) return;
            const p = s.add.image(ball.x, ball.y, 'particle_soft')
                .setDepth(8)
                .setTint(currentIsHot ? 0xfda4af : palette.trail)
                .setScale(0.52)
                .setAlpha(0.72);
            s.tweens.add({
                targets: p,
                scaleX: 0.05,
                scaleY: 0.05,
                alpha: 0,
                duration: 280,
                onComplete: () => { if (p.active) p.destroy(); }
            });
        };

        const dropFromChute = () => {
            const first = waypoints[0];
            const tw = s.tweens.add({
                targets: ball,
                x: first.x,
                y: first.y,
                duration: Phaser.Math.Between(270, 350),
                ease: 'Quad.easeIn',
                onUpdate: () => {
                    if (Math.random() < 0.35) spawnTrail();
                },
                onComplete: () => {
                    if (!ball.active) return;
                    this.pulsePeg(first.row, first.col, palette.trail);
                    bounceToNext();
                }
            });
            this._activeTweens.push(tw);
        };

        const performStepArc = (cur, isTense) => {
            if (!ball.active) return;
            const duration = isTense
                ? Phaser.Math.Between(420, 520)
                : (stepIdx === PEG_ROWS ? Phaser.Math.Between(350, 440) : Phaser.Math.Between(295, 390));

            if (isTense && rolledTier.mult >= 60) {
                this.drawBallGraphic(ball, 9.8, BALL_PALETTES[rolledTier.mult === 100 ? 4 : 0]);
            }

            // Squash on bounce launch
            s.tweens.killTweensOf(ball);
            ball.setScale(1.24, 0.78);
            s.tweens.add({
                targets: ball,
                scaleX: 1,
                scaleY: 1,
                duration: 150,
                ease: 'Back.easeOut'
            });

            if (stepIdx < waypoints.length) {
                const nxt = waypoints[stepIdx];
                const startX = ball.x;
                const startY = ball.y;
                const arcPeak = isTense ? Phaser.Math.Between(24, 34) : Phaser.Math.Between(18, 28);
                const swayAmp = Phaser.Math.FloatBetween(-6, 6);

                const tw = s.tweens.addCounter({
                    from: 0,
                    to: 1,
                    duration,
                    ease: 'Linear',
                    onUpdate: (counter) => {
                        if (!ball.active) return;
                        const t = counter.getValue();
                        const easedX = t < 0.5 ? t * (1 + swayAmp * 0.015) : t;
                        ball.x = Phaser.Math.Linear(startX, nxt.x, Math.min(1, easedX)) + Math.sin(t * Math.PI) * swayAmp;
                        const baseY = Phaser.Math.Linear(startY, nxt.y, t * t);
                        const hop = Math.sin(t * Math.PI) * arcPeak;
                        ball.y = baseY - hop;
                        if (Math.random() < 0.34) spawnTrail();
                    },
                    onComplete: () => {
                        if (!ball.active) return;
                        this.pulsePeg(nxt.row, nxt.col, palette.trail);
                        bounceToNext();
                    }
                });
                this._activeTweens.push(tw);
            } else {
                // Final drop into winning bucket with organic double micro-bounce inside tray
                const startX = ball.x;
                const startY = ball.y;
                const finalArcPeak = Phaser.Math.Between(16, 22);
                const tw = s.tweens.addCounter({
                    from: 0,
                    to: 1,
                    duration: isTense ? Phaser.Math.Between(390, 470) : Phaser.Math.Between(320, 400),
                    ease: 'Linear',
                    onUpdate: (counter) => {
                        if (!ball.active) return;
                        const t = counter.getValue();
                        ball.x = Phaser.Math.Linear(startX, finalX, Math.min(1, t * 1.12));
                        const baseY = Phaser.Math.Linear(startY, finalY, t * t);
                        const hop = Math.sin(t * Math.PI) * finalArcPeak;
                        ball.y = baseY - hop;
                        if (Math.random() < 0.38) spawnTrail();
                    },
                    onComplete: () => {
                        if (!ball.active) return;
                        const rattleDir = Math.random() < 0.5 ? -1 : 1;
                        const settle1 = s.tweens.add({
                            targets: ball,
                            y: finalY - Phaser.Math.Between(12, 18),
                            x: finalX + rattleDir * Phaser.Math.Between(3, 6),
                            duration: 120,
                            yoyo: true,
                            ease: 'Quad.easeOut',
                            onComplete: () => {
                                if (!ball.active) return;
                                const settle2 = s.tweens.add({
                                    targets: ball,
                                    y: finalY - 6,
                                    x: finalX,
                                    duration: 85,
                                    yoyo: true,
                                    ease: 'Quad.easeOut',
                                    onComplete: () => {
                                        this.onSingleBallLanded(ball, finalBucket, rolledTier);
                                    }
                                });
                                this._activeTweens.push(settle2);
                            }
                        });
                        this._activeTweens.push(settle1);
                    }
                });
                this._activeTweens.push(tw);
            }
        };

        const bounceToNext = () => {
            const cur = waypoints[stepIdx];
            stepIdx += 1;

            const currentCenterDist = Math.abs(cur.col - cur.row * 0.5);
            const isTense = stepIdx >= PEG_ROWS - 2 && currentCenterDist <= 1.1;
            currentIsHot = isTense;

            performStepArc(cur, isTense);
        };

        dropFromChute();
    }

    pulsePeg(row, col, sparkColor = 0x38bdf8) {
        const peg = this.pegMap.get(`${row},${col}`);
        soundFX.playPlinkoPeg(row, PEG_ROWS);
        if (!peg) return;

        const { g, x, y, radius } = peg;
        const hitColor = row >= PEG_ROWS - 2 ? 0xfbbf24 : sparkColor;
        g.clear();
        g.fillStyle(hitColor, 0.45).fillCircle(0, 0, radius + 5);
        g.fillStyle(0xffffff, 1).fillCircle(0, 0, radius + 1.2);

        this.spawnSparks(x, y, hitColor, 5);

        const resetTimer = this.scene.time.delayedCall(160, () => {
            if (!g.active) return;
            g.clear();
            g.fillStyle(0x040a14, 0.7).fillCircle(0, 2, radius + 1.2);
            g.fillStyle(0xcbd5e1, 0.96).fillCircle(0, 0, radius);
            g.fillStyle(0xffffff, 0.85).fillCircle(-1.5, -1.5, 1.8);
        });
        this._pendingTimers.push(resetTimer);
    }

    onSingleBallLanded(ball, finalBucket, rolledTier) {
        const mult = rolledTier.mult;
        this._landedBalls += 1;
        this._runningTotal = Math.min(500, this._runningTotal + mult);

        // Highlight bucket & pop it
        this.drawBucket(finalBucket, true);
        this._highlightedBuckets.add(finalBucket.index);

        this.scene.tweens.killTweensOf(finalBucket.container);
        finalBucket.container.setScale(1.24, 0.82);
        this.scene.tweens.add({
            targets: finalBucket.container,
            scaleX: 1,
            scaleY: 1,
            duration: 300,
            ease: 'Back.easeOut'
        });

        // Floating +xXX above bucket on every single hit
        this.scene.spawnCelebrationText(
            finalBucket.x,
            finalBucket.y - 34,
            `+${rolledTier.label}`,
            rolledTier.textHex,
            780,
            34
        );
        this.spawnSparks(finalBucket.x, finalBucket.y, rolledTier.color, mult >= 60 ? 22 : 12);

        if (mult >= 100) {
            this.scene.cameras.main.shake(170, 0.007);
            soundFX.playPlinkoWin(100);
        } else if (mult >= 60) {
            this.scene.cameras.main.shake(100, 0.004);
            soundFX.playPlinkoWin(35);
        } else {
            soundFX.playPlinkoPeg(PEG_ROWS - 1, PEG_ROWS);
        }

        // Update live counter on LED + pod
        const isHot = this._runningTotal >= 250;
        this.drawTopLedScreen(
            t('plinkoDroppingLed', { done: this._landedBalls, total: this._totalBallsThisDrop, sum: this._runningTotal }),
            isHot ? '#fda4af' : '#fef08a',
            isHot ? THEME.frameRose : THEME.frameGold
        );
        this.drawPlayPod();

        // Fade out landed ball
        if (ball?.active) {
            this.scene.tweens.add({
                targets: ball,
                alpha: 0,
                scaleX: 1.45,
                scaleY: 1.45,
                duration: 280,
                delay: 140,
                onComplete: () => {
                    if (ball.active) ball.destroy();
                    const idx = this._activeBalls.indexOf(ball);
                    if (idx !== -1) this._activeBalls.splice(idx, 1);
                }
            });
        }

        if (this._landedBalls >= this._totalBallsThisDrop) {
            const t = this.scene.time.delayedCall(260, () => {
                this.finishAllBalls(finalBucket.x, finalBucket.y);
            });
            this._pendingTimers.push(t);
        }
    }

    finishAllBalls(lastX, lastY) {
        const totalMult = Math.max(10, Math.min(500, this._runningTotal));
        const cdMs = this.progress.getPlinkoCooldownMs?.() ?? PLINKO_COOLDOWN_DURATION_MS;
        this.progress.activatePlinkoBonus(totalMult, PLINKO_BONUS_DURATION_MS, cdMs);
        this.state = 'idle';
        this.chuteBall?.setVisible(true);
        this.scene.refreshAllUI();
        this.refreshAllDisplays();
        this.scene.hud?.goldHUD?.updatePlinkoBadge?.(true);

        const isJackpot = totalMult >= 250;
        const isBig = totalMult >= 100;
        const colorHex = isJackpot ? '#fda4af' : (isBig ? '#fef08a' : '#7dd3fc');
        const orbTint = isJackpot ? 0xf43f5e : (isBig ? 0xfbbf24 : 0x38bdf8);

        soundFX.playPlinkoWin(isJackpot ? 50 : (isBig ? 30 : 10));

        if (isJackpot) {
            this.scene.cameras.main.shake(340, 0.013);
            this.scene.spawnFinishShockwave(this.centerX, this.boardBounds.bucketY - 60, true);
            this.spawnSparks(this.centerX, this.boardBounds.bucketY - 60, 0xf43f5e, 34);
            this.spawnSparks(this.centerX, this.boardBounds.bucketY - 60, 0xfbbf24, 28);
        } else if (isBig) {
            this.scene.cameras.main.shake(210, 0.007);
            this.scene.spawnFinishShockwave(lastX, lastY, true);
            this.spawnSparks(lastX, lastY, 0xfbbf24, 28);
        } else {
            this.scene.spawnFinishShockwave(lastX, lastY, false);
        }

        this.playBonusFlyToHud(this.centerX, this.boardBounds.bucketY - 40, totalMult, colorHex, orbTint, isBig, isJackpot);
    }

    clearHighlightedBuckets() {
        this._highlightedBuckets.forEach((idx) => {
            if (this.buckets[idx]) this.drawBucket(this.buckets[idx], false);
        });
        this._highlightedBuckets.clear();
    }

    playBonusFlyToHud(worldX, worldY, mult, colorHex, orbTint, isBig, isJackpot) {
        const s = this.scene;
        const cam = s.cameras.main;
        const originX = worldX - cam.scrollX;
        const originY = worldY - cam.scrollY;

        const goldPos = s.hud?.getGoldIconScreenPos?.() || { x: 41, y: 38 };
        const hasSlotBadge = Boolean(this.progress.isSlotBonusActive?.());
        const targetX = goldPos.x + 38;
        const targetY = goldPos.y + (hasSlotBadge ? 74 : 42);

        const flyLabel = s.add.text(originX, originY, `×${mult}`, {
            fontFamily: UI_FONT,
            fontSize: isJackpot ? '38px' : (isBig ? '32px' : '26px'),
            fontStyle: 'bold',
            color: colorHex,
            stroke: '#040a14',
            strokeThickness: 6,
            padding: TEXT_PAD,
            resolution: this.textResolution
        }).setOrigin(0.5).setScrollFactor(0).setDepth(85).setScale(0.6);

        const ctrlX = (originX + targetX) * 0.5 - 90;
        const ctrlY = Math.min(originY, targetY) - 85;

        const flyTw = s.tweens.addCounter({
            from: 0,
            to: 1,
            duration: 620,
            ease: 'Quad.easeInOut',
            onUpdate: (tw) => {
                if (!flyLabel.active) return;
                const t = tw.getValue();
                const inv = 1 - t;
                flyLabel.x = inv * inv * originX + 2 * inv * t * ctrlX + t * t * targetX;
                flyLabel.y = inv * inv * originY + 2 * inv * t * ctrlY + t * t * targetY;
                const sc = t < 0.35
                    ? Phaser.Math.Linear(0.6, 1.38, t / 0.35)
                    : Phaser.Math.Linear(1.38, 0.72, (t - 0.35) / 0.65);
                flyLabel.setScale(sc);
            },
            onComplete: () => {
                if (flyLabel.active) flyLabel.destroy();

                const badge = s.hud?.goldHUD?.plinkoContainer;
                if (badge?.active) {
                    s.tweens.killTweensOf(badge);
                    badge.setScale(1.3);
                    s.tweens.add({
                        targets: badge,
                        scaleX: 1,
                        scaleY: 1,
                        duration: 280,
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
                        scaleX: isBig ? 0.54 : 0.42,
                        scaleY: isBig ? 0.54 : 0.42,
                        alpha: 0,
                        duration: 310,
                        ease: 'Cubic.easeOut',
                        onComplete: () => { if (ring.active) ring.destroy(); }
                    });
                }

                if (s.textures.exists('particle_soft')) {
                    const burst = s.add.particles(targetX, targetY, 'particle_soft', {
                        speed: { min: 45, max: 165 },
                        scale: { start: 0.68, end: 0 },
                        alpha: { start: 1, end: 0 },
                        tint: [orbTint, 0xfef08a, 0xffffff],
                        lifespan: 340,
                        quantity: isBig ? 18 : 11,
                        emitting: false
                    }).setScrollFactor(0).setDepth(84);
                    burst.explode(isBig ? 18 : 11);
                    const t = s.time.delayedCall(380, () => { if (burst.active) burst.destroy(); });
                    this._pendingTimers.push(t);
                }
            }
        });
        this._activeTweens.push(flyTw);
    }

    spawnSparks(x, y, color, count = 8) {
        const s = this.scene;
        if (!s.textures.exists('particle_soft')) return;
        const emitter = s.add.particles(x, y, 'particle_soft', {
            speed: { min: 55, max: 210 },
            scale: { start: 0.72, end: 0 },
            alpha: { start: 1, end: 0 },
            tint: [color, 0xfef08a, 0xffffff],
            lifespan: 360,
            quantity: count,
            emitting: false
        }).setDepth(22);
        emitter.explode(count);
        const timer = s.time.delayedCall(420, () => {
            if (emitter.active) emitter.destroy();
        });
        this._pendingTimers.push(timer);
    }

    resetVisualState() {
        this._pendingTimers.forEach((t) => t?.remove?.(false));
        this._pendingTimers = [];
        this._activeTweens.forEach((tw) => tw?.stop?.());
        this._activeTweens = [];
        this._activeBalls.forEach((b) => { if (b?.active) b.destroy(); });
        this._activeBalls = [];

        this.state = 'idle';
        this._totalBallsThisDrop = 0;
        this._landedBalls = 0;
        this._runningTotal = 0;
        this.chuteBall?.setVisible(true);
        this.clearHighlightedBuckets();
        this.refreshAllDisplays();
        this.syncTutorialArrows(false);
    }

    update(dtMs) {
        this._marqueeTime += dtMs;

        if (this.bulbGraphics && this.bulbPositions) {
            const g = this.bulbGraphics;
            g.clear();
            const speedMs = this.state === 'dropping' ? 85 : 270;
            const phase = Math.floor(this._marqueeTime / speedMs);
            this.bulbPositions.forEach((pos, idx) => {
                const isLit = (idx + phase) % 3 === 0;
                const color = idx % 2 === 0 ? THEME.frameCyan : THEME.frameGold;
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
        applyTextResolution(this.probaBoard?.ballsTag, res);
        applyTextResolution(this.probaBoard?.maxTotalTxt, res);
        this.probaRows.forEach((r) => {
            applyTextResolution(r.valTxt, res);
            applyTextResolution(r.pctTxt, res);
        });
        this.buckets.forEach((b) => applyTextResolution(b.label, res));
        if (this.betPod) {
            applyTextResolution(this.betPod.titleText, res);
            applyTextResolution(this.betPod.valueText, res);
        }
        if (this.playPod) {
            applyTextResolution(this.playPod.mainText, res);
            applyTextResolution(this.playPod.priceText, res);
        }
        this._tutoArrowTexts.forEach((txt) => applyTextResolution(txt, res));
    }

    destroy() {
        if (this._tutoArrows) {
            this.scene.tweens?.killTweensOf([this._tutoArrows, ...(this._tutoArrows.list || [])]);
            if (this._tutoArrows.active) this._tutoArrows.destroy();
            this._tutoArrows = null;
        }
        this._tutoArrowTexts = [];
        this._pendingTimers.forEach((t) => t?.remove?.(false));
        this._pendingTimers = [];
        this._activeTweens.forEach((tw) => tw?.stop?.());
        this._activeTweens = [];
        this._activeBalls.forEach((b) => { if (b?.active) b.destroy(); });
        this._activeBalls = [];

        if (this.playPod?.glowRing) this.scene.tweens?.killTweensOf(this.playPod.glowRing);
        if (this.playPod?.bumpContainer) this.scene.tweens?.killTweensOf(this.playPod.bumpContainer);
        if (this.betPod?.bumpContainer) this.scene.tweens?.killTweensOf(this.betPod.bumpContainer);
        this.betPod?.root?.destroy();
        this.playPod?.root?.destroy();

        this.buckets.forEach((b) => {
            this.scene.tweens?.killTweensOf(b.container);
            b.container?.destroy();
        });
        this.buckets = [];
        this.pegs = [];
        this.pegMap.clear();

        this.chuteBall?.destroy();
        this.topScreen?.container?.destroy();
        this.infoCard?.card?.destroy();
        this.probaBoard?.board?.destroy();
        this.fxLayer?.destroy();
        this.root?.destroy();
    }
}
