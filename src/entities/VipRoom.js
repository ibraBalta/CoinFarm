import Phaser from 'phaser';
import { soundFX } from '../audio/SoundFX.js';
import { cgSDK } from '../sdk/crazygames.js';
import { t } from '../config/i18n.js';
import { VIP_MAX_LEVEL, VIP_TIERS } from '../managers/ProgressManager.js';
import {
    applyTextResolution,
    CRISP_SHADOW,
    fitTextToWidth,
    formatGold,
    getTextResolution,
    TEXT_PAD,
    UI_FONT
} from '../ui/uiTheme.js';

const THEME = {
    bodyDark: 0x1a0918,
    screenDark: 0x0b030c,
    monumentBg: 0x160615,
    monumentInner: 0x2a0c26,
    gold: 0xfbbf24,
    goldBright: 0xfef08a,
    magenta: 0xe879f9,
    rose: 0xf43f5e,
    emerald: 0x34d399,
    slate: 0x64748b,
    red: 0xef4444
};

function formatCd(ms) {
    const totalSec = Math.max(0, Math.round(ms / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export class VipRoom {
    constructor(scene, levelData, progress) {
        this.scene = scene;
        this.levelData = levelData;
        this.progress = progress;
        this.textResolution = getTextResolution(scene);

        this.buyPlatform = null;
        this.buyPod = null;
        this.tierRows = [];
        this.gemGraphics = null;
        this.statCards = [];
        this.ambientParticles = [];

        this._pendingTimers = [];
        this._activeTweens = [];
        this._lastHitAt = 0;
        this._marqueeTime = 0;

        this.root = scene.add.container(0, 0).setDepth(6);
        this.buildFromLevelData();
    }

    buildFromLevelData() {
        const platforms = this.levelData?.platforms || [];
        this.buyPlatform = platforms.find((p) => p.type === 'vip_buy') || null;
        if (!this.buyPlatform) return;

        const centerX = Math.round(this.buyPlatform.x + this.buyPlatform.width * 0.5);
        this.centerX = centerX;

        this.buildAmbientDust(centerX);
        this.buildMonument(centerX);
        this.buildInfoCard();
        this.buildMilestonesBoard();
        this.buildBuyPod(this.buyPlatform);

        this.refreshAllDisplays();
    }

    buildAmbientDust(centerX) {
        const s = this.scene;
        this.dustLayer = s.add.container(0, 0).setDepth(3);
        const count = 18;
        for (let i = 0; i < count; i++) {
            const dot = s.add.graphics();
            const isGold = i % 3 !== 0;
            const r = isGold ? 2.4 : 2.0;
            dot.fillStyle(isGold ? THEME.gold : THEME.magenta, isGold ? 0.55 : 0.42).fillCircle(0, 0, r);
            dot.x = Phaser.Math.Between(Math.max(190, centerX - 490), Math.min(1230, centerX + 490));
            dot.y = Phaser.Math.Between(50, 560);
            dot.setAlpha(Phaser.Math.FloatBetween(0.25, 0.78));
            this.dustLayer.add(dot);
            this.ambientParticles.push({
                dot,
                speedY: Phaser.Math.FloatBetween(12, 30),
                driftAmp: Phaser.Math.FloatBetween(8, 22),
                phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
                baseX: dot.x
            });
        }
    }

    drawCrown(g, cx, cy, scale = 1, glow = false) {
        g.clear();
        const s = scale;
        if (glow) {
            g.fillStyle(THEME.gold, 0.22).fillCircle(cx, cy, 28 * s);
            g.fillStyle(THEME.goldBright, 0.14).fillCircle(cx, cy, 20 * s);
        }
        g.fillStyle(0xb45309, 1);
        g.beginPath()
            .moveTo(cx - 22 * s, cy + 12 * s)
            .lineTo(cx - 26 * s, cy - 8 * s)
            .lineTo(cx - 10 * s, cy + 1 * s)
            .lineTo(cx, cy - 16 * s)
            .lineTo(cx + 10 * s, cy + 1 * s)
            .lineTo(cx + 26 * s, cy - 8 * s)
            .lineTo(cx + 22 * s, cy + 12 * s)
            .closePath()
            .fillPath();

        g.fillStyle(THEME.gold, 1);
        g.beginPath()
            .moveTo(cx - 20 * s, cy + 8 * s)
            .lineTo(cx - 24 * s, cy - 10 * s)
            .lineTo(cx - 9 * s, cy - 1 * s)
            .lineTo(cx, cy - 18 * s)
            .lineTo(cx + 9 * s, cy - 1 * s)
            .lineTo(cx + 24 * s, cy - 10 * s)
            .lineTo(cx + 20 * s, cy + 8 * s)
            .closePath()
            .fillPath();

        g.lineStyle(2 * s, THEME.goldBright, 0.95)
            .strokeRect(cx - 20 * s, cy + 8 * s, 40 * s, 5 * s);
        g.fillStyle(THEME.goldBright, 1).fillRect(cx - 19 * s, cy + 9 * s, 38 * s, 3.5 * s);

        // Crown jewels
        g.fillStyle(THEME.rose, 1).fillCircle(cx, cy - 18 * s, 3.5 * s);
        g.fillStyle(THEME.magenta, 1).fillCircle(cx - 24 * s, cy - 10 * s, 2.8 * s);
        g.fillStyle(THEME.magenta, 1).fillCircle(cx + 24 * s, cy - 10 * s, 2.8 * s);
        g.fillStyle(0xffffff, 0.85).fillCircle(cx - 1 * s, cy - 19 * s, 1.2 * s);
    }

    buildMonument(centerX) {
        const s = this.scene;
        const mw = 524;
        const mh = 294;
        const mx = centerX - mw * 0.5;
        const my = 76;

        this.monumentBounds = { x: mx, y: my, w: mw, h: mh, cx: centerX };

        const bg = s.add.graphics();
        // Royal outer shadow + velvet frame + inner recessed panel
        bg.fillStyle(0x070208, 0.84).fillRoundedRect(mx - 8, my - 8, mw + 16, mh + 16, 26);
        bg.fillStyle(THEME.monumentBg, 0.97).fillRoundedRect(mx, my, mw, mh, 20);
        bg.fillStyle(THEME.monumentInner, 0.58).fillRoundedRect(mx + 12, my + 12, mw - 24, mh - 24, 14);
        // Subtle radial sheen strip
        bg.fillStyle(THEME.gold, 0.05).fillRoundedRect(mx + 22, my + 18, mw - 44, 62, 12);
        bg.lineStyle(3.5, THEME.gold, 0.95).strokeRoundedRect(mx, my, mw, mh, 20);
        bg.lineStyle(1.5, THEME.magenta, 0.42).strokeRoundedRect(mx + 7, my + 7, mw - 14, mh - 14, 16);
        this.root.add(bg);

        // Chasing rim bulbs around monument
        const bulbPositions = [];
        for (let x = mx + 26; x <= mx + mw - 26; x += 42) {
            bulbPositions.push({ x, y: my + 10 });
            bulbPositions.push({ x, y: my + mh - 10 });
        }
        for (let y = my + 42; y <= my + mh - 42; y += 40) {
            bulbPositions.push({ x: mx + 10, y });
            bulbPositions.push({ x: mx + mw - 10, y });
        }
        this.bulbPositions = bulbPositions;
        this.bulbGraphics = s.add.graphics();
        this.root.add(this.bulbGraphics);

        // Animated floating crown emblem above monument
        this.crownContainer = s.add.container(centerX, my - 10).setDepth(9);
        this.crownGraphics = s.add.graphics();
        this.drawCrown(this.crownGraphics, 0, 0, 1.05, true);
        this.crownContainer.add(this.crownGraphics);
        const crownTw = s.tweens.add({
            targets: this.crownContainer,
            y: my - 17,
            duration: 1400,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
        this._activeTweens.push(crownTw);

        // Header transition: VIP X -> VIP X+1
        this.headerText = s.add.text(centerX, my + 56, 'VIP 0  ➔  VIP 1', {
            fontFamily: UI_FONT,
            fontSize: '30px',
            fontStyle: 'bold',
            color: '#fef08a',
            stroke: '#160514',
            strokeThickness: 6,
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this.textResolution
        }).setOrigin(0.5).setDepth(8);

        this.subHeaderText = s.add.text(centerX, my + 86, t('permAscension'), {
            fontFamily: UI_FONT,
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#f0abfc',
            padding: TEXT_PAD,
            resolution: this.textResolution
        }).setOrigin(0.5).setDepth(8);

        // 3 stat preview cards
        const cardW = 152;
        const cardH = 104;
        const cardGap = 14;
        const cardY = my + 162;
        const specs = [
            { key: 'gold', title: t('goldMult'), accent: THEME.gold },
            { key: 'plinko', title: t('plinkoCd'), accent: 0x38bdf8 },
            { key: 'slots', title: t('slotsCd'), accent: THEME.emerald }
        ];

        this.statCards = specs.map((spec, i) => {
            const cx = centerX + (i - 1) * (cardW + cardGap);
            const c = s.add.container(cx, cardY).setDepth(8);
            const cardBg = s.add.graphics();
            cardBg.fillStyle(THEME.screenDark, 0.96).fillRoundedRect(-cardW * 0.5, -cardH * 0.5, cardW, cardH, 12);
            cardBg.lineStyle(2, spec.accent, 0.78).strokeRoundedRect(-cardW * 0.5, -cardH * 0.5, cardW, cardH, 12);

            const title = s.add.text(0, -32, spec.title, {
                fontFamily: UI_FONT,
                fontSize: '11px',
                fontStyle: 'bold',
                color: '#cbd5e1',
                padding: TEXT_PAD,
                resolution: this.textResolution
            }).setOrigin(0.5);

            const currentVal = s.add.text(0, -4, '', {
                fontFamily: UI_FONT,
                fontSize: '20px',
                fontStyle: 'bold',
                color: '#ffffff',
                padding: TEXT_PAD,
                shadow: CRISP_SHADOW,
                resolution: this.textResolution
            }).setOrigin(0.5);

            const nextVal = s.add.text(0, 28, '', {
                fontFamily: UI_FONT,
                fontSize: '14px',
                fontStyle: 'bold',
                color: '#34d399',
                padding: TEXT_PAD,
                resolution: this.textResolution
            }).setOrigin(0.5);

            c.add([cardBg, title, currentVal, nextVal]);
            return { key: spec.key, accent: spec.accent, container: c, cardBg, title, currentVal, nextVal, cardW, cardH };
        });

        // 10-gem VIP progress bar
        this.gemLabel = s.add.text(centerX, my + 236, t('ascProgress'), {
            fontFamily: UI_FONT,
            fontSize: '10px',
            fontStyle: 'bold',
            color: '#f5d0fe',
            padding: TEXT_PAD,
            resolution: this.textResolution
        }).setOrigin(0.5).setDepth(8);

        this.gemGraphics = s.add.graphics().setDepth(8);
    }

    buildInfoCard() {
        const s = this.scene;
        const bw = 166;
        const bh = 148;
        const bx = this.monumentBounds.x - bw - 22;
        const by = Math.round(this.monumentBounds.y + (this.monumentBounds.h - bh) * 0.5);

        const card = s.add.container(bx, by).setDepth(7);
        const bg = s.add.graphics();
        bg.fillStyle(0x070208, 0.8).fillRoundedRect(-4, -4, bw + 8, bh + 8, 16);
        bg.fillStyle(THEME.monumentBg, 0.94).fillRoundedRect(0, 0, bw, bh, 14);
        bg.lineStyle(2.2, THEME.gold, 0.85).strokeRoundedRect(0, 0, bw, bh, 14);
        bg.fillStyle(0x3a1036, 1).fillRoundedRect(2, 2, bw - 4, 30, { tl: 12, tr: 12, bl: 0, br: 0 });

        const header = s.add.text(bw * 0.5, 17, t('vipLounge'), {
            fontFamily: UI_FONT,
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#fef08a',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this.textResolution
        }).setOrigin(0.5);

        const line1 = s.add.text(bw * 0.5, 62, '×2 ➔ ×300', {
            fontFamily: UI_FONT,
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#fef08a',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this.textResolution
        }).setOrigin(0.5);

        const line2 = s.add.text(bw * 0.5, 98, t('permBoost'), {
            fontFamily: UI_FONT,
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#34d399',
            padding: TEXT_PAD,
            resolution: this.textResolution
        }).setOrigin(0.5);

        const line3 = s.add.text(bw * 0.5, 120, t('vipSub'), {
            fontFamily: UI_FONT,
            fontSize: '10px',
            fontStyle: 'bold',
            color: '#e2e8f0',
            padding: TEXT_PAD,
            resolution: this.textResolution
        }).setOrigin(0.5);

        card.add([bg, header, line1, line2, line3]);
        this.infoCard = { card, texts: [header, line1, line2, line3] };
    }

    buildMilestonesBoard() {
        const s = this.scene;
        const bw = 188;
        const bh = this.monumentBounds.h;
        const bx = this.monumentBounds.x + this.monumentBounds.w + 22;
        const by = this.monumentBounds.y;

        const board = s.add.container(bx, by).setDepth(7);
        const bg = s.add.graphics();
        bg.fillStyle(0x070208, 0.8).fillRoundedRect(-4, -4, bw + 8, bh + 8, 16);
        bg.fillStyle(THEME.monumentBg, 0.94).fillRoundedRect(0, 0, bw, bh, 14);
        bg.lineStyle(2.2, THEME.magenta, 0.72).strokeRoundedRect(0, 0, bw, bh, 14);
        bg.fillStyle(0x3a1036, 1).fillRoundedRect(2, 2, bw - 4, 30, { tl: 12, tr: 12, bl: 0, br: 0 });

        const header = s.add.text(12, 17, t('vipTiers'), {
            fontFamily: UI_FONT,
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#fef08a',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this.textResolution
        }).setOrigin(0, 0.5);

        const countTag = s.add.text(bw - 12, 17, '0 / 10', {
            fontFamily: UI_FONT,
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#f0abfc',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this.textResolution
        }).setOrigin(1, 0.5);

        board.add([bg, header, countTag]);

        const startY = 46;
        const stepY = 24.2;
        this.tierRows = [];
        for (let lv = 1; lv <= VIP_MAX_LEVEL; lv++) {
            const spec = VIP_TIERS[lv];
            const ry = Math.round(startY + (lv - 1) * stepY);
            const rowBg = s.add.graphics();
            const label = s.add.text(12, ry, `VIP ${lv}`, {
                fontFamily: UI_FONT,
                fontSize: '11px',
                fontStyle: 'bold',
                color: '#cbd5e1',
                padding: TEXT_PAD,
                resolution: this.textResolution
            }).setOrigin(0, 0.5);

            const multTxt = s.add.text(bw - 12, ry, `×${spec.goldMult}`, {
                fontFamily: UI_FONT,
                fontSize: '11px',
                fontStyle: 'bold',
                color: '#fef08a',
                padding: TEXT_PAD,
                resolution: this.textResolution
            }).setOrigin(1, 0.5);

            board.add([rowBg, label, multTxt]);
            this.tierRows.push({ lv, ry, bw, rowBg, label, multTxt, spec });
        }

        this.milestonesBoard = { board, header, countTag };
    }

    buildBuyPod(p) {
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

        const mainText = s.add.text(0, -13, 'VIP ➔ 1', {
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
        const priceText = s.add.text(0, 0, '100K', {
            fontFamily: UI_FONT,
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#34d399',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this.textResolution
        }).setOrigin(0.5);
        priceGroup.add([priceCoin, priceText]);

        bumpContainer.add([glowRing, podGraphics, bumperPad, mainText, priceGroup]);

        const pulseTw = s.tweens.add({
            targets: glowRing,
            scaleX: 1.045,
            scaleY: 1.045,
            alpha: 0.42,
            duration: 900,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
        this._activeTweens.push(pulseTw);

        this.buyPod = { cx, cy, boxW, boxH, hw, hh, root, bumpContainer, glowRing, podGraphics, bumperPad, mainText, priceGroup, priceCoin, priceText };
    }

    refreshAllDisplays() {
        const vipLv = this.progress.vipLevel || 0;
        const isMax = vipLv >= VIP_MAX_LEVEL;
        const cur = VIP_TIERS[vipLv] || VIP_TIERS[0];
        const nxt = isMax ? cur : VIP_TIERS[vipLv + 1];

        if (this.headerText) {
            this.headerText.setText(isMax ? `★ VIP ${VIP_MAX_LEVEL} MAX ★` : `VIP ${vipLv}  ➔  VIP ${vipLv + 1}`);
            this.headerText.setColor(isMax ? '#fef08a' : '#ffffff');
            fitTextToWidth(this.headerText, this.monumentBounds.w - 48, 30, 18);
        }
        if (this.subHeaderText) {
            this.subHeaderText.setText(isMax ? t('infChain') : t('permAscension'));
            this.subHeaderText.setColor(isMax ? '#34d399' : '#f0abfc');
        }

        // Update 3 stat cards
        this.statCards.forEach((card) => {
            if (card.key === 'gold') {
                card.currentVal.setText(`×${cur.goldMult}`);
                card.nextVal.setText(isMax ? 'MAXED ★' : `➔  ×${nxt.goldMult}`);
                card.nextVal.setColor(isMax ? '#fef08a' : '#34d399');
            } else if (card.key === 'plinko') {
                card.currentVal.setText(formatCd(cur.plinkoCdMs));
                card.nextVal.setText(isMax ? '∞ CHAIN!' : `➔  ${formatCd(nxt.plinkoCdMs)}`);
                card.nextVal.setColor(isMax ? '#34d399' : (vipLv + 1 >= VIP_MAX_LEVEL ? '#34d399' : '#7dd3fc'));
            } else if (card.key === 'slots') {
                card.currentVal.setText(formatCd(cur.slotCdMs));
                card.nextVal.setText(isMax ? '∞ CHAIN!' : `➔  ${formatCd(nxt.slotCdMs)}`);
                card.nextVal.setColor(isMax ? '#34d399' : '#6ee7b7');
            }
        });

        // Draw 10-gem progress bar
        if (this.gemGraphics) {
            const g = this.gemGraphics;
            g.clear();
            const count = VIP_MAX_LEVEL;
            const barW = this.monumentBounds.w - 84;
            const gap = 8;
            const segW = (barW - gap * (count - 1)) / count;
            const startX = this.centerX - barW * 0.5;
            const y = this.monumentBounds.y + 252;
            for (let i = 0; i < count; i++) {
                const unlocked = i < vipLv;
                const isNext = i === vipLv;
                const sx = startX + i * (segW + gap);
                g.fillStyle(unlocked ? THEME.gold : (isNext ? 0x4c1d95 : 0x1e1026), 1)
                    .fillRoundedRect(sx, y, segW, 13, 4);
                g.lineStyle(1.4, unlocked ? THEME.goldBright : (isNext ? THEME.magenta : 0x475569), unlocked ? 1 : 0.7)
                    .strokeRoundedRect(sx, y, segW, 13, 4);
                if (unlocked) {
                    g.fillStyle(0xffffff, 0.45).fillRoundedRect(sx + 3, y + 2, segW - 6, 3.5, 2);
                }
            }
        }

        // Update milestones board
        if (this.milestonesBoard) {
            this.milestonesBoard.countTag.setText(`${vipLv} / ${VIP_MAX_LEVEL}`);
            this.milestonesBoard.countTag.setColor(isMax ? '#fef08a' : '#f0abfc');
        }
        this.tierRows.forEach((row) => {
            const unlocked = row.lv <= vipLv;
            const isNext = row.lv === vipLv + 1;
            row.rowBg.clear();
            if (isNext) {
                row.rowBg.fillStyle(THEME.gold, 0.16).fillRoundedRect(6, row.ry - 10, row.bw - 12, 20, 5);
                row.rowBg.lineStyle(1.2, THEME.gold, 0.85).strokeRoundedRect(6, row.ry - 10, row.bw - 12, 20, 5);
            } else if (unlocked) {
                row.rowBg.fillStyle(THEME.emerald, 0.12).fillRoundedRect(6, row.ry - 10, row.bw - 12, 20, 5);
            }

            row.label.setText(unlocked ? `✓ VIP ${row.lv}` : `VIP ${row.lv}`);
            row.label.setColor(unlocked ? '#6ee7b7' : (isNext ? '#fef08a' : '#94a3b8'));
            row.multTxt.setColor(unlocked ? '#fef08a' : (isNext ? '#ffffff' : '#64748b'));
        });

        this.drawBuyPod();
    }

    refreshAffordability() {
        this.drawBuyPod();
    }

    drawBuyPod() {
        const pod = this.buyPod;
        if (!pod) return;
        const { boxW, boxH, hw, hh, glowRing, podGraphics, bumperPad, mainText, priceCoin, priceText } = pod;
        const vipLv = this.progress.vipLevel || 0;
        const isMax = vipLv >= VIP_MAX_LEVEL;
        const nextTier = isMax ? null : VIP_TIERS[vipLv + 1];
        const affordable = !isMax && this.progress.gold >= nextTier.cost;

        let frameColor = isMax ? THEME.gold : (affordable ? THEME.emerald : THEME.red);

        glowRing.clear();
        glowRing.lineStyle(5, frameColor, isMax ? 0.5 : (affordable ? 0.38 : 0.2))
            .strokeRoundedRect(-hw - 4, -hh - 4, boxW + 8, boxH + 8, 16);

        podGraphics.clear();
        podGraphics.fillStyle(0x000000, 0.48).fillRoundedRect(-hw + 3, -hh + 5, boxW, boxH, 14);
        podGraphics.fillStyle(THEME.bodyDark, 1).fillRoundedRect(-hw, -hh, boxW, boxH, 14);
        podGraphics.lineStyle(3.2, frameColor, 1).strokeRoundedRect(-hw, -hh, boxW, boxH, 14);
        podGraphics.fillStyle(THEME.screenDark, 1).fillRoundedRect(-hw + 9, -hh + 9, boxW - 18, boxH - 40, 9);

        bumperPad.clear();
        bumperPad.fillStyle(frameColor, 0.95).fillRoundedRect(-hw + 16, hh - 7, boxW - 32, 7, 3.5);

        priceCoin.clear();
        if (isMax) {
            mainText.setText('VIP MAX');
            mainText.setColor('#fef08a');
            priceText.setText(t('complete'));
            priceText.setColor('#fbbf24');
            priceText.setX(0);
        } else {
            mainText.setText(`VIP ➔ ${vipLv + 1}`);
            mainText.setColor(affordable ? '#ffffff' : '#94a3b8');
            fitTextToWidth(mainText, boxW - 30, 23, 14);

            const coinR = 6;
            const gap = 5;
            priceText.setText(formatGold(nextTier.cost));
            priceText.setColor(affordable ? '#34d399' : '#fca5a5');
            fitTextToWidth(priceText, boxW - 44, 14, 10);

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
            y: big ? -16 : -9,
            scaleX: big ? 1.06 : 1.02,
            scaleY: big ? 0.92 : 0.97,
            duration: 80,
            yoyo: true,
            ease: 'Quad.easeOut'
        });
    }

    handleBlockHitFromBelow(platformData) {
        if (!platformData || platformData.type !== 'vip_buy') return false;
        this.handleBuyHit();
        return true;
    }

    handleBuyHit() {
        const now = this.scene.time.now;
        if (now - this._lastHitAt < 220) return;
        this._lastHitAt = now;

        const vipLv = this.progress.vipLevel || 0;
        if (vipLv >= VIP_MAX_LEVEL) {
            this.playBumpAnimation(this.buyPod?.bumpContainer, false);
            soundFX.playVipAscend(vipLv, true);
            this.spawnSparks(this.centerX, this.monumentBounds.y + 120, THEME.gold, 18);
            return;
        }

        const nextTier = VIP_TIERS[vipLv + 1];
        if (this.progress.gold < nextTier.cost) {
            this.playBumpAnimation(this.buyPod?.bumpContainer, false);
            soundFX.playBump();
            this.scene.cameras.main.shake(110, 0.004);
            this.scene.spawnCelebrationText(
                this.buyPod.cx,
                this.buyPod.cy - 68,
                `-${formatGold(nextTier.cost)}`,
                '#fca5a5',
                850,
                22
            );
            return;
        }

        const newLv = vipLv + 1;
        const isMax = newLv >= VIP_MAX_LEVEL;
        this.progress.upgradeVip(nextTier.cost, newLv);
        this.scene.hud?.syncLastObservedGold(this.progress.gold);

        this.playBumpAnimation(this.buyPod?.bumpContainer, true);
        soundFX.playVipAscend(newLv, isMax);
        if (isMax) {
            this.progress.celebratedMaxFloors?.add?.('bonus_3');
            cgSDK.happytime(true);
        }

        // Epic celebration!
        this.scene.cameras.main.shake(isMax ? 380 : 220, isMax ? 0.014 : 0.008);
        this.scene.spawnFinishShockwave(this.centerX, this.monumentBounds.y + 120, true);
        this.spawnSparks(this.centerX, this.monumentBounds.y + 80, THEME.gold, isMax ? 42 : 26);
        this.spawnSparks(this.centerX, this.monumentBounds.y + 80, THEME.magenta, isMax ? 30 : 18);

        if (this.crownContainer?.active) {
            this.scene.tweens.add({
                targets: this.crownContainer,
                scaleX: 1.45,
                scaleY: 1.45,
                duration: 240,
                yoyo: true,
                ease: 'Back.easeOut'
            });
        }

        this.scene.spawnCelebrationText(
            this.centerX,
            this.monumentBounds.y + 30,
            isMax ? `★ VIP ${VIP_MAX_LEVEL} MAX! ★` : t('vipUnlocked', { lv: newLv }),
            '#fef08a',
            isMax ? 1600 : 1200,
            48
        );

        this.scene.refreshAllUI();
        this.refreshAllDisplays();
        this.scene.hud?.goldHUD?.updateVipBadge?.(true);
        this.playVipFlyToHud(newLv, isMax);
    }

    playVipFlyToHud(vipLv, isMax) {
        const s = this.scene;
        const cam = s.cameras.main;
        const originX = this.centerX - cam.scrollX;
        const originY = (this.monumentBounds.y + 120) - cam.scrollY;
        const goldPos = s.hud?.getGoldIconScreenPos?.() || { x: 41, y: 38 };
        const targetX = goldPos.x + 38;
        const targetY = goldPos.y + 42;

        const flyLabel = s.add.text(originX, originY, `VIP ${vipLv}`, {
            fontFamily: UI_FONT,
            fontSize: isMax ? '34px' : '28px',
            fontStyle: 'bold',
            color: '#fef08a',
            stroke: '#160514',
            strokeThickness: 6,
            padding: TEXT_PAD,
            resolution: this.textResolution
        }).setOrigin(0.5).setScrollFactor(0).setDepth(85).setScale(0.6);

        const ctrlX = (originX + targetX) * 0.5 - 80;
        const ctrlY = Math.min(originY, targetY) - 75;

        const flyTw = s.tweens.addCounter({
            from: 0,
            to: 1,
            duration: 600,
            ease: 'Quad.easeInOut',
            onUpdate: (tw) => {
                if (!flyLabel.active) return;
                const t = tw.getValue();
                const inv = 1 - t;
                flyLabel.x = inv * inv * originX + 2 * inv * t * ctrlX + t * t * targetX;
                flyLabel.y = inv * inv * originY + 2 * inv * t * ctrlY + t * t * targetY;
                const sc = t < 0.35
                    ? Phaser.Math.Linear(0.6, 1.35, t / 0.35)
                    : Phaser.Math.Linear(1.35, 0.72, (t - 0.35) / 0.65);
                flyLabel.setScale(sc);
            },
            onComplete: () => {
                if (flyLabel.active) flyLabel.destroy();
                const badge = s.hud?.goldHUD?.vipContainer;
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
            }
        });
        this._activeTweens.push(flyTw);
    }

    spawnSparks(x, y, color, count = 14) {
        const s = this.scene;
        if (!s.textures.exists('particle_soft')) return;
        const emitter = s.add.particles(x, y, 'particle_soft', {
            speed: { min: 65, max: 250 },
            scale: { start: 0.85, end: 0 },
            alpha: { start: 1, end: 0 },
            tint: [color, 0xfef08a, 0xffffff],
            lifespan: 460,
            quantity: count,
            emitting: false
        }).setDepth(22);
        emitter.explode(count);
        const timer = s.time.delayedCall(520, () => {
            if (emitter.active) emitter.destroy();
        });
        this._pendingTimers.push(timer);
    }

    resetVisualState() {
        this._pendingTimers.forEach((t) => t?.remove?.(false));
        this._pendingTimers = [];
        this.refreshAllDisplays();
    }

    update(dtMs) {
        this._marqueeTime += dtMs;
        const dtSec = dtMs / 1000;

        if (this.bulbGraphics && this.bulbPositions) {
            const g = this.bulbGraphics;
            g.clear();
            const isMax = (this.progress.vipLevel || 0) >= VIP_MAX_LEVEL;
            const speedMs = isMax ? 120 : 250;
            const phase = Math.floor(this._marqueeTime / speedMs);
            this.bulbPositions.forEach((pos, idx) => {
                const isLit = (idx + phase) % 3 === 0;
                const color = idx % 2 === 0 ? THEME.gold : THEME.magenta;
                g.fillStyle(color, isLit ? 0.96 : 0.18).fillCircle(pos.x, pos.y, isLit ? 4.2 : 2.8);
            });
        }

        for (let i = 0; i < this.ambientParticles.length; i++) {
            const p = this.ambientParticles[i];
            if (!p.dot.active) continue;
            p.dot.y -= p.speedY * dtSec;
            p.dot.x = p.baseX + Math.sin(this._marqueeTime * 0.001 + p.phase) * p.driftAmp;
            if (p.dot.y < 30) {
                p.dot.y = 565;
            }
        }
    }

    refreshTextResolution() {
        const res = getTextResolution(this.scene);
        if (res === this.textResolution) return;
        this.textResolution = res;

        applyTextResolution(this.headerText, res);
        applyTextResolution(this.subHeaderText, res);
        applyTextResolution(this.gemLabel, res);
        this.statCards.forEach((c) => {
            applyTextResolution(c.title, res);
            applyTextResolution(c.currentVal, res);
            applyTextResolution(c.nextVal, res);
        });
        this.infoCard?.texts?.forEach((t) => applyTextResolution(t, res));
        applyTextResolution(this.milestonesBoard?.header, res);
        applyTextResolution(this.milestonesBoard?.countTag, res);
        this.tierRows.forEach((r) => {
            applyTextResolution(r.label, res);
            applyTextResolution(r.multTxt, res);
        });
        if (this.buyPod) {
            applyTextResolution(this.buyPod.mainText, res);
            applyTextResolution(this.buyPod.priceText, res);
        }
    }

    destroy() {
        this._pendingTimers.forEach((t) => t?.remove?.(false));
        this._pendingTimers = [];
        this._activeTweens.forEach((tw) => tw?.stop?.());
        this._activeTweens = [];

        if (this.buyPod?.glowRing) this.scene.tweens?.killTweensOf(this.buyPod.glowRing);
        if (this.buyPod?.bumpContainer) this.scene.tweens?.killTweensOf(this.buyPod.bumpContainer);
        if (this.crownContainer) this.scene.tweens?.killTweensOf(this.crownContainer);

        this.buyPod?.root?.destroy();
        this.crownContainer?.destroy();
        this.headerText?.destroy();
        this.subHeaderText?.destroy();
        this.gemLabel?.destroy();
        this.gemGraphics?.destroy();
        this.statCards.forEach((c) => c.container?.destroy());
        this.statCards = [];
        this.infoCard?.card?.destroy();
        this.milestonesBoard?.board?.destroy();
        this.dustLayer?.destroy();
        this.ambientParticles = [];
        this.root?.destroy();
    }
}
