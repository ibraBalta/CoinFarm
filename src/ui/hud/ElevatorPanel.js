import { soundFX } from '../../audio/SoundFX.js';
import { t } from '../../config/i18n.js';
import { drawVectorStar } from '../RecordScreen.js';
import {
    MAX_AVAILABLE_LEVEL,
    LEVELS_PER_PAGE,
    isBonusLevel,
    getBonusUnlockLevel,
    getPageForLevel,
    getPageFloors,
    formatFloorLabel
} from '../../managers/ProgressManager.js';
import { UI_FONT, TEXT_PAD, applyTextResolution } from '../uiTheme.js';

const SLOTS_PER_PAGE = LEVELS_PER_PAGE + 1;

export class ElevatorPanel {
    constructor(scene, progress, textResolution, { hasTouchControls = false, safeInsets = { top: 0, right: 0, bottom: 0, left: 0 }, onRequestVisibilitySync = () => {} } = {}) {
        this.scene = scene;
        this.progress = progress;
        this._textResolution = textResolution;
        this._hasTouchControls = hasTouchControls;
        this._safeInsets = safeInsets;
        this._onRequestVisibilitySync = onRequestVisibilitySync;

        this.visible = false;
        this.page = 0;
        this._panelW = 310;
        this._panelH = 480;
        this._baseY = 96;
        this._arrowBtns = [];
        this.floorButtons = [];

        this._build();
    }

    _build() {
        const s = this.scene;
        const visibleSlots = SLOTS_PER_PAGE;
        const totalPages = Math.max(1, Math.ceil(MAX_AVAILABLE_LEVEL / LEVELS_PER_PAGE));
        const hasPagination = totalPages > 1;

        const panelW = 310;
        const padX = 16;
        const btnW = panelW - padX * 2;
        const btnH = 52;
        const rowStep = 60;
        const startY = 66;
        const rowsBottom = startY + visibleSlots * rowStep - (rowStep - btnH);
        const footerY = rowsBottom + 12;
        const panelH = hasPagination ? footerY + 50 : rowsBottom + 14;

        this._panelW = panelW;
        this._panelH = panelH;
        this._arrowBtns = [];

        this.container = s.add.container(176, 96)
            .setScrollFactor(0)
            .setDepth(60)
            .setVisible(false);

        const panelBg = s.add.graphics()
            .fillStyle(0x000000, 0.36).fillRoundedRect(-2, 4, panelW + 4, panelH + 4, 22)
            .fillStyle(0x0a101d, 0.95).fillRoundedRect(0, 0, panelW, panelH, 20)
            .fillStyle(0xffffff, 0.035).fillRoundedRect(1, 1, panelW - 2, 54, { tl: 19, tr: 19, bl: 0, br: 0 })
            .lineStyle(2, 0xfbbf24, 0.56).strokeRoundedRect(0, 0, panelW, panelH, 20)
            .fillStyle(0xfbbf24, 0.85).fillRoundedRect(panelW * 0.5 - 22, 10, 44, 4, 2)
            .lineStyle(1, 0x334155, 0.65).lineBetween(18, 54, panelW - 18, 54);

        this.titleText = s.add.text(panelW * 0.5, 34, t('elevator'), {
            fontFamily: UI_FONT,
            fontSize: '17px',
            fontStyle: 'bold',
            color: '#fef3c7',
            padding: TEXT_PAD,
            resolution: this._textResolution
        }).setOrigin(0.5);
        if (typeof this.titleText.setLetterSpacing === 'function') {
            this.titleText.setLetterSpacing(2.6);
        }

        this.container.add([panelBg, this.titleText]);

        if (hasPagination) {
            const footerDivider = s.add.graphics()
                .lineStyle(1, 0x334155, 0.55)
                .lineBetween(18, footerY, panelW - 18, footerY);

            const centerY = footerY + 25;
            this.pageText = s.add.text(panelW * 0.5, centerY, '', {
                fontFamily: UI_FONT,
                fontSize: '16px',
                fontStyle: 'bold',
                color: '#cbd5e1',
                padding: TEXT_PAD,
                resolution: this._textResolution
            }).setOrigin(0.5);

            this.container.add([footerDivider, this.pageText]);
            this._makeArrowBtn(42, centerY, -1);
            this._makeArrowBtn(panelW - 42, centerY, 1);
        }

        this.floorButtons = [];
        for (let idx = 0; idx < visibleSlots; idx++) {
            const y = startY + idx * rowStep;
            const rowContainer = s.add.container(padX, y);
            const btnBg = s.add.graphics();

            const label = s.add.text(28, Math.round(btnH * 0.5), '', {
                fontFamily: UI_FONT,
                fontSize: '17px',
                fontStyle: 'bold',
                color: '#f1f5f9',
                padding: TEXT_PAD,
                resolution: this._textResolution
            }).setOrigin(0, 0.5);

            const badge = s.add.text(btnW - 14, Math.round(btnH * 0.5), '', {
                fontFamily: UI_FONT,
                fontSize: '14px',
                fontStyle: 'bold',
                color: '#64748b',
                padding: TEXT_PAD,
                resolution: this._textResolution
            }).setOrigin(1, 0.5);

            rowContainer.add([btnBg, label, badge]);

            const hit = s.add.zone(padX + btnW * 0.5, y + btnH * 0.5, btnW, btnH)
                .setScrollFactor(0)
                .setInteractive({ useHandCursor: true });

            const slotObj = {
                floorId: null,
                visible: false,
                rowContainer,
                baseX: padX,
                baseY: y,
                btnBg,
                label,
                badge,
                hit,
                btnW,
                btnH,
                state: 'missing',
                hovered: false,
                isBonus: false,
                isMaxed: false,
                starsCount: 0,
                showStars: false,
                guideHighlight: false,
                reqLevel: 0,
                flashTimer: null
            };

            hit.on('pointerdown', () => {
                const targetFloor = slotObj.floorId;
                if (targetFloor === null || targetFloor === undefined) return;

                if (slotObj.state === 'missing') {
                    soundFX.playBump();
                    this._shakeSlot(slotObj, false);
                    return;
                }
                if (slotObj.state === 'locked') {
                    soundFX.playBump();
                    this._shakeSlot(slotObj, true);
                    return;
                }
                if (slotObj.state === 'current') {
                    soundFX.playUiClick(false);
                    this.setVisible(false);
                    return;
                }

                soundFX.playUiClick(true);
                this.setVisible(false);
                this.scene.travelToLevelFloor(targetFloor);
            });

            this.container.add([rowContainer, hit]);
            this.floorButtons.push(slotObj);
        }

        this._onPointerMove = (pointer) => this._updateHover(pointer);
        this._onGameOut = () => this._clearHover();
        s.input.on('pointermove', this._onPointerMove);
        s.input.on('gameout', this._onGameOut);

        this.layout(s.scale.width, s.scale.height, this._safeInsets);
        this.refresh();
    }

    _makeArrowBtn(cx, cy, dir) {
        const s = this.scene;
        const visual = s.add.container(cx, cy);
        const bg = s.add.graphics();
        const icon = s.add.graphics();

        const draw = (hovered) => {
            bg.clear();
            bg.fillStyle(hovered ? 0x1e293b : 0x0f172a, hovered ? 0.95 : 0.72)
                .fillRoundedRect(-26, -20, 52, 40, 9);
            if (hovered) {
                bg.lineStyle(1.6, 0xfbbf24, 0.7).strokeRoundedRect(-26, -20, 52, 40, 9);
            }

            icon.clear();
            icon.lineStyle(2.8, hovered ? 0xfef08a : 0x94a3b8, 1);
            icon.beginPath();
            if (dir < 0) {
                icon.moveTo(4.5, -7).lineTo(-4, 0).lineTo(4.5, 7);
            } else {
                icon.moveTo(-4.5, -7).lineTo(4, 0).lineTo(-4.5, 7);
            }
            icon.strokePath();
        };

        draw(false);
        visual.add([bg, icon]);

        const hit = s.add.zone(cx, cy, 56, 44).setScrollFactor(0).setInteractive({ useHandCursor: true });
        hit.on('pointerdown', () => {
            soundFX.playUiClick(false);
            const pages = Math.max(1, Math.ceil(MAX_AVAILABLE_LEVEL / LEVELS_PER_PAGE));
            this.page = (this.page + dir + pages) % pages;
            this.refresh();
        });

        this.container.add([visual, hit]);
        this._arrowBtns.push({ cx, cy, hitW: 56, hitH: 44, hovered: false, draw });
    }

    _drawFloorPrestige(slot) {
        const { btnBg, badge, btnW, btnH, isMaxed, starsCount, showStars, guideHighlight } = slot;
        const cy = btnH * 0.5;

        if (guideHighlight) {
            badge.setText(t('guideBonus1Btn')).setColor('#fef08a');
            return;
        }

        if (isMaxed) {
            badge.setText(t('maxBadge')).setColor('#ddd6fe');
        } else {
            badge.setText('');
        }

        if (!showStars) return;
        const step = 15;
        const rightStarX = isMaxed ? (btnW - 14 - Math.ceil(badge.width) - 12) : (btnW - 16);
        for (let i = 0; i < 3; i++) {
            const sx = rightStarX - (2 - i) * step;
            drawVectorStar(btnBg, sx, cy, 5.8, i < starsCount);
        }
    }

    _drawFloorButton(slot) {
        const { btnBg, label, badge, btnW, btnH, state, hovered, isBonus, isMaxed, guideHighlight, reqLevel } = slot;
        const r = 9;
        btnBg.clear();

        if (state === 'missing') {
            btnBg.fillStyle(0x0f172a, 0.35).fillRoundedRect(0, 0, btnW, btnH, r);
            btnBg.lineStyle(1, 0x1e293b, 0.5).strokeRoundedRect(0, 0, btnW, btnH, r);
            label.setX(14).setColor('#475569');
            badge.setText(t('soon')).setColor('#334155');
            return;
        }

        if (state === 'locked') {
            btnBg.fillStyle(0x0f172a, 0.6).fillRoundedRect(0, 0, btnW, btnH, r);
            btnBg.lineStyle(1, 0x1e293b, 0.85).strokeRoundedRect(0, 0, btnW, btnH, r);
            btnBg.fillStyle(0x334155, 0.9).fillCircle(12, btnH * 0.5, 2.5);
            label.setX(23).setColor('#64748b');
            badge.setText(t('lvReq', { n: reqLevel })).setColor('#64748b');
            return;
        }

        if (state === 'current') {
            btnBg.fillStyle(isBonus ? 0x2a1b47 : 0x1c2538, 0.96).fillRoundedRect(0, 0, btnW, btnH, r);
            btnBg.lineStyle(1.5, 0xfbbf24, 0.92).strokeRoundedRect(0, 0, btnW, btnH, r);
            btnBg.fillStyle(0xfbbf24, 1).fillRoundedRect(6, 9, 3, btnH - 18, 1.5);
            if (!isMaxed && !slot.showStars) {
                btnBg.fillStyle(0xfbbf24, 1).fillCircle(btnW - 13, btnH * 0.5, 3);
            }
            label.setX(18).setColor('#fef08a');
            this._drawFloorPrestige(slot);
            return;
        }

        if (state === 'bonus') {
            if (guideHighlight) {
                btnBg.fillStyle(0xfbbf24, 0.16).fillRoundedRect(-2, -2, btnW + 4, btnH + 4, r + 2);
                btnBg.fillStyle(hovered ? 0x3b236e : 0x2c1957, 0.98).fillRoundedRect(0, 0, btnW, btnH, r);
                btnBg.lineStyle(2.2, 0xfbbf24, 1).strokeRoundedRect(0, 0, btnW, btnH, r);
                btnBg.fillStyle(0xfef08a, 1).fillCircle(12, btnH * 0.5, 3.6);
                label.setX(23).setColor('#fef08a');
                this._drawFloorPrestige(slot);
                return;
            }
            btnBg.fillStyle(hovered ? 0x352063 : 0x221540, 0.94).fillRoundedRect(0, 0, btnW, btnH, r);
            btnBg.lineStyle(hovered ? 1.5 : 1, hovered ? 0xc084fc : 0x7c3aed, hovered ? 0.95 : 0.65)
                .strokeRoundedRect(0, 0, btnW, btnH, r);
            btnBg.fillStyle(0xc084fc, hovered ? 1 : 0.85).fillCircle(12, btnH * 0.5, 3);
            label.setX(23).setColor(hovered ? '#ffffff' : '#ede9fe');
            this._drawFloorPrestige(slot);
            return;
        }

        if (guideHighlight) {
            btnBg.fillStyle(0xfbbf24, 0.16).fillRoundedRect(-2, -2, btnW + 4, btnH + 4, r + 2);
            btnBg.fillStyle(hovered ? 0x263a59 : 0x1b2b45, 0.98).fillRoundedRect(0, 0, btnW, btnH, r);
            btnBg.lineStyle(2.2, 0xfbbf24, 1).strokeRoundedRect(0, 0, btnW, btnH, r);
            btnBg.fillStyle(0xfef08a, 1).fillCircle(12, btnH * 0.5, 3.6);
            label.setX(23).setColor('#fef08a');
            this._drawFloorPrestige(slot);
            return;
        }

        const borderCol = hovered ? 0x34d399 : (isMaxed ? 0xa78bfa : 0x334155);
        btnBg.fillStyle(hovered ? 0x1f304a : 0x142033, 0.92).fillRoundedRect(0, 0, btnW, btnH, r);
        btnBg.lineStyle(hovered ? 1.5 : 1, borderCol, hovered ? 0.9 : 0.78)
            .strokeRoundedRect(0, 0, btnW, btnH, r);
        btnBg.fillStyle(isMaxed ? 0xfbbf24 : 0x34d399, hovered ? 1 : 0.85).fillCircle(12, btnH * 0.5, 3);
        label.setX(23).setColor(hovered ? '#ffffff' : '#e2e8f0');
        this._drawFloorPrestige(slot);
    }

    _shakeSlot(slot, flashRed = false) {
        const { rowContainer, baseX, badge } = slot;
        this.scene.tweens.killTweensOf(rowContainer);
        rowContainer.setX(baseX);
        this.scene.tweens.add({
            targets: rowContainer,
            x: baseX + 4,
            duration: 42,
            yoyo: true,
            repeat: 2,
            ease: 'Sine.easeInOut',
            onComplete: () => {
                if (rowContainer.active) rowContainer.setX(baseX);
            }
        });

        if (flashRed && badge?.active) {
            slot.flashTimer?.remove?.();
            badge.setColor('#f87171');
            slot.flashTimer = this.scene.time.delayedCall(450, () => {
                slot.flashTimer = null;
                if (badge.active && slot.state === 'locked') {
                    badge.setColor('#64748b');
                }
            });
        }
    }

    _getLocalPoint(pointer) {
        const c = this.container;
        if (!c || !c.visible || !pointer) return null;
        if (typeof pointer.x !== 'number' || typeof pointer.y !== 'number') return null;
        const sx = c.scaleX || 1;
        const sy = c.scaleY || 1;
        return {
            x: (pointer.x - c.x) / sx,
            y: (pointer.y - c.y) / sy
        };
    }

    _clearHover() {
        this.floorButtons.forEach((slot) => {
            if (slot.hovered) {
                slot.hovered = false;
                if (slot.visible && (slot.state === 'unlocked' || slot.state === 'bonus')) {
                    this._drawFloorButton(slot);
                }
            }
        });
        this._arrowBtns.forEach((arrow) => {
            if (arrow.hovered) {
                arrow.hovered = false;
                arrow.draw(false);
            }
        });
    }

    _updateHover(pointer) {
        if (!this.container?.visible) {
            this._clearHover();
            return;
        }
        const local = this._getLocalPoint(pointer);
        if (!local) {
            this._clearHover();
            return;
        }

        this.floorButtons.forEach((slot) => {
            const inside = Boolean(
                slot.visible &&
                local.x >= slot.baseX &&
                local.x <= slot.baseX + slot.btnW &&
                local.y >= slot.baseY &&
                local.y <= slot.baseY + slot.btnH
            );
            if (inside !== slot.hovered) {
                slot.hovered = inside;
                if (slot.state === 'unlocked' || slot.state === 'bonus') {
                    this._drawFloorButton(slot);
                }
            }
        });

        this._arrowBtns.forEach((arrow) => {
            const inside =
                Math.abs(local.x - arrow.cx) <= arrow.hitW * 0.5 &&
                Math.abs(local.y - arrow.cy) <= arrow.hitH * 0.5;
            if (inside !== arrow.hovered) {
                arrow.hovered = inside;
                arrow.draw(inside);
            }
        });
    }

    layout(w, h, safeInsets = this._safeInsets) {
        if (!this.container || !this._panelH) return;
        this._safeInsets = safeInsets;

        const topSafe = (this._hasTouchControls ? 82 : 74) + safeInsets.top;
        const bottomSafe = (this._hasTouchControls ? 160 : 18) + safeInsets.bottom;
        const maxAvailH = Math.max(140, h - topSafe - bottomSafe);
        const scale = Math.min(1, maxAvailH / this._panelH);
        const scaledW = this._panelW * scale;
        const scaledH = this._panelH * scale;
        const idealY = this._hasTouchControls
            ? Math.round(topSafe)
            : Math.round(Math.max(topSafe, (h - scaledH) * 0.48));
        const minX = 12 + safeInsets.left;
        const maxX = Math.max(minX, w - scaledW - 12 - safeInsets.right);
        const baseX = 176 + safeInsets.left;
        const idealX = Math.round(Math.max(minX, Math.min(baseX, maxX)));

        this._baseY = idealY;
        this.scene.tweens.killTweensOf(this.container);
        this.container.setScale(scale);
        this.container.setPosition(idealX, idealY);
        if (this.visible) {
            this.container.setAlpha(1);
            this._updateHover(this.scene.input?.activePointer);
        }
    }

    refresh() {
        const currentFloor = this.scene.currentLevelData?.id || 1;
        const totalPages = Math.max(1, Math.ceil(MAX_AVAILABLE_LEVEL / LEVELS_PER_PAGE));
        this.page = Math.max(0, Math.min(this.page, totalPages - 1));

        const pageFloors = getPageFloors(this.page);
        const pageLabel = `${this.page + 1} / ${totalPages}`;
        if (this.pageText && this.pageText.text !== pageLabel) {
            this.pageText.setText(pageLabel);
        }

        const local = this.container?.visible
            ? this._getLocalPoint(this.scene.input?.activePointer)
            : null;

        this.floorButtons.forEach((slot, idx) => {
            const floorId = pageFloors[idx];
            const isValid = floorId !== undefined && floorId !== null;
            const prevFloorId = slot.floorId;
            const prevVisible = slot.visible;
            const prevState = slot.state;
            const prevReqLevel = slot.reqLevel;
            const prevIsBonus = slot.isBonus;
            const prevIsMaxed = slot.isMaxed;
            const prevStarsCount = slot.starsCount;
            const prevShowStars = slot.showStars;
            const prevGuideHighlight = slot.guideHighlight;

            slot.floorId = isValid ? floorId : null;
            slot.visible = isValid;
            slot.rowContainer.setVisible(isValid);
            slot.hit.setVisible(isValid);
            if (slot.hit.input) slot.hit.input.enabled = isValid;

            if (!isValid) {
                slot.hovered = false;
                slot.flashTimer?.remove?.();
                slot.flashTimer = null;
                this.scene.tweens.killTweensOf(slot.rowContainer);
                slot.rowContainer.setX(slot.baseX);
                return;
            }

            const isBonus = isBonusLevel(floorId);
            const exists = Boolean(this.scene.levelsById?.[floorId]);
            const unlocked = exists && this.progress.isLevelUnlocked(floorId);
            const isCurrent = floorId === currentFloor;
            const reqLevel = isBonus ? getBonusUnlockLevel(floorId) : floorId - 1;
            const isMaxed = unlocked && Boolean(this.progress.isFloorMaxed?.(floorId));
            const hasBestTime = !isBonus && unlocked && this.progress.getBestTimeMs?.(floorId) !== null;
            const starsObj = (!isBonus && unlocked) ? this.progress.getLevelStars?.(floorId) : null;
            const starsCount = starsObj?.stars || 0;
            const showStars = Boolean(hasBestTime || starsCount > 0);
            const guideBonus1 = floorId === 'bonus_1' && Boolean(this.progress.shouldGuideToBonus1?.(currentFloor));
            const guideFloor2 = floorId === 2 && Boolean(this.progress.shouldGuideToElevatorFromFloor1?.(currentFloor));
            const guideHighlight = unlocked && !isCurrent && (guideBonus1 || guideFloor2);

            let nextState = 'unlocked';
            if (!exists) nextState = 'missing';
            else if (!unlocked) nextState = 'locked';
            else if (isCurrent) nextState = 'current';
            else if (isBonus) nextState = 'bonus';

            const floorChanged = prevFloorId !== floorId || !prevVisible;
            const stateChanged =
                floorChanged ||
                prevState !== nextState ||
                prevReqLevel !== reqLevel ||
                prevIsBonus !== isBonus ||
                prevIsMaxed !== isMaxed ||
                prevStarsCount !== starsCount ||
                prevShowStars !== showStars ||
                prevGuideHighlight !== guideHighlight;

            slot.isBonus = isBonus;
            slot.isMaxed = isMaxed;
            slot.starsCount = starsCount;
            slot.showStars = showStars;
            slot.guideHighlight = guideHighlight;
            slot.reqLevel = reqLevel;
            slot.state = nextState;

            if (floorChanged) {
                slot.label.setText(formatFloorLabel(floorId));
            }
            if (stateChanged) {
                slot.flashTimer?.remove?.();
                slot.flashTimer = null;
                this.scene.tweens.killTweensOf(slot.rowContainer);
                slot.rowContainer.setX(slot.baseX);
                if (guideHighlight) {
                    this.scene.tweens.add({
                        targets: slot.rowContainer,
                        x: slot.baseX + 4,
                        duration: 420,
                        yoyo: true,
                        repeat: -1,
                        ease: 'Sine.easeInOut'
                    });
                }
            }

            const nextCursor = (nextState === 'unlocked' || nextState === 'bonus') ? 'pointer' : 'default';
            if (slot.hit.input && slot.hit.input.cursor !== nextCursor) {
                slot.hit.input.cursor = nextCursor;
            }

            let hoverChanged = false;
            if (local) {
                const inside =
                    local.x >= slot.baseX &&
                    local.x <= slot.baseX + slot.btnW &&
                    local.y >= slot.baseY &&
                    local.y <= slot.baseY + slot.btnH;
                if (inside !== slot.hovered) {
                    slot.hovered = inside;
                    hoverChanged = true;
                }
            }

            if (stateChanged || (hoverChanged && (nextState === 'unlocked' || nextState === 'bonus'))) {
                this._drawFloorButton(slot);
            }
        });
    }

    setVisible(visible) {
        const nextVisible = Boolean(visible);
        const justOpened = nextVisible && !this.visible;
        const justClosed = !nextVisible && this.visible;

        if (justOpened) {
            const currentFloor = this.scene.currentLevelData?.id || 1;
            const forcePage0 =
                Boolean(this.progress.shouldGuideToBonus1?.(currentFloor)) ||
                Boolean(this.progress.shouldGuideToElevatorFromFloor1?.(currentFloor));
            this.page = forcePage0 ? 0 : getPageForLevel(currentFloor);
            this.layout(this.scene.scale.width, this.scene.scale.height, this._safeInsets);
        } else if (justClosed) {
            if (this.container) this.scene.tweens.killTweensOf(this.container);
            this._clearHover();
        }

        this.visible = nextVisible;
        this._onRequestVisibilitySync();

        if (justOpened) {
            this.refresh();
            if (this.container) {
                this.scene.tweens.killTweensOf(this.container);
                this.container.setAlpha(0);
                this.container.setY(this._baseY + 8);
                this.scene.tweens.add({
                    targets: this.container,
                    alpha: 1,
                    y: this._baseY,
                    duration: 160,
                    ease: 'Cubic.easeOut'
                });
            }
        }
    }

    syncVisibility(canShow) {
        if (!this.container) return;
        const show = canShow && this.visible;
        this.container.setVisible(show);
        if (!show) this._clearHover();
    }

    refreshTextResolution(nextRes) {
        this._textResolution = nextRes;
        applyTextResolution(this.titleText, nextRes);
        applyTextResolution(this.pageText, nextRes);
        this.floorButtons.forEach((slot) => {
            applyTextResolution(slot.label, nextRes);
            applyTextResolution(slot.badge, nextRes);
        });
    }

    destroy() {
        if (this._onPointerMove) {
            this.scene.input.off('pointermove', this._onPointerMove);
            this._onPointerMove = null;
        }
        if (this._onGameOut) {
            this.scene.input.off('gameout', this._onGameOut);
            this._onGameOut = null;
        }
        this.floorButtons.forEach((slot) => {
            slot.flashTimer?.remove?.();
            this.scene.tweens.killTweensOf(slot.rowContainer);
        });
        if (this.container) {
            this.scene.tweens.killTweensOf(this.container);
            this.container.destroy();
            this.container = null;
        }
    }
}