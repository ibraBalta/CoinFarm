import { cgSDK } from '../../sdk/crazygames.js';
import { soundFX } from '../../audio/SoundFX.js';
import { t } from '../../config/i18n.js';
import {
    UI_FONT,
    TEXT_PAD,
    CRISP_SHADOW,
    applyTextResolution,
    fitTextToWidth,
    formatGold
} from '../uiTheme.js';

function formatAwayDuration(seconds) {
    const mins = Math.max(1, Math.round(seconds / 60));
    if (mins < 60) return `${mins}m`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export class OfflineEarningsBanner {
    constructor(scene, textResolution, safeInsets = { top: 0 }) {
        this.scene = scene;
        this._textResolution = textResolution;
        this._safeInsets = safeInsets;
        this._backdrop = null;
        this._container = null;
        this._texts = [];
        this._pulseTweens = [];
        this._buttons = [];
        this._keyHandler = null;
        this._pointerMoveHandler = null;
        this._pointerDownHandler = null;
        this._claiming = false;
    }

    get isVisible() {
        return Boolean(this._container?.active && this._container.visible);
    }

    show({ gold = 0, awaySeconds = 0 } = {}, { onClaim } = {}) {
        if (!Number.isFinite(gold) || gold < 1) return;
        this.clear();
        this._claiming = false;

        const s = this.scene;
        const canDoubleWithAd = cgSDK.canOfferRewardedAd();
        const w = s.scale.width;
        const h = s.scale.height;
        const cx = Math.round(w * 0.5);
        const cy = Math.round(h * 0.5);

        // Fond assombri bloquant les clics derrière la fenêtre
        const backdrop = s.add.rectangle(cx, cy, w, h, 0x040711, 1)
            .setScrollFactor(0)
            .setDepth(65)
            .setAlpha(0)
            .setInteractive();
        this._backdrop = backdrop;

        const container = s.add.container(cx, cy).setScrollFactor(0).setDepth(66);
        this._container = container;

        const headerText = s.add.text(0, -68, t('welcomeBack'), {
            fontFamily: UI_FONT,
            fontSize: '21px',
            fontStyle: 'bold',
            color: '#fef08a',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this._textResolution
        }).setOrigin(0.5);

        const subText = s.add.text(0, -40, t('offlineSub', { time: formatAwayDuration(awaySeconds) }), {
            fontFamily: UI_FONT,
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#cbd5e1',
            padding: TEXT_PAD,
            resolution: this._textResolution
        }).setOrigin(0.5);

        const rateNoteText = s.add.text(0, -18, t('offlineRateNote'), {
            fontFamily: UI_FONT,
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#94a3b8',
            padding: TEXT_PAD,
            resolution: this._textResolution
        }).setOrigin(0.5);

        const goldText = s.add.text(0, 26, t('goldEarned', { gold: formatGold(gold) }), {
            fontFamily: UI_FONT,
            fontSize: '30px',
            fontStyle: 'bold',
            color: '#34d399',
            stroke: '#022c22',
            strokeThickness: 4,
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this._textResolution
        }).setOrigin(0.5);

        this._texts = [headerText, subText, rateNoteText, goldText];

        const contentW = Math.max(headerText.width, subText.width, goldText.width);
        const cardW = Math.max(canDoubleWithAd ? 392 : 352, Math.min(480, Math.ceil(contentW + 76)));
        const cardH = 266;
        fitTextToWidth(goldText, cardW - 64, 30, 20);
        fitTextToWidth(subText, cardW - 44, 13, 11);

        // Panneau casino Art-Déco
        const bg = s.add.graphics();
        bg.fillStyle(0x020617, 0.72).fillRoundedRect(-cardW * 0.5 + 4, -cardH * 0.5 + 8, cardW, cardH, 20);
        bg.fillStyle(0x0b1222, 0.98).fillRoundedRect(-cardW * 0.5, -cardH * 0.5, cardW, cardH, 18);
        bg.fillStyle(0x132038, 0.55).fillRoundedRect(-cardW * 0.5 + 2, -cardH * 0.5 + 2, cardW - 4, 86, 16);
        bg.lineStyle(2.5, 0xfbbf24, 0.98).strokeRoundedRect(-cardW * 0.5, -cardH * 0.5, cardW, cardH, 18);
        bg.lineStyle(1, 0xfef08a, 0.38).strokeRoundedRect(-cardW * 0.5 + 6, -cardH * 0.5 + 6, cardW - 12, cardH - 12, 14);

        // Losanges dorés décoratifs aux 4 coins intérieurs
        const dx = cardW * 0.5 - 16;
        const dy = cardH * 0.5 - 16;
        [[-dx, -dy], [dx, -dy], [-dx, dy], [dx, dy]].forEach(([px, py]) => {
            bg.fillStyle(0xfbbf24, 0.72);
            bg.fillPoints([
                { x: px, y: py - 4 },
                { x: px + 4, y: py },
                { x: px, y: py + 4 },
                { x: px - 4, y: py }
            ], true);
        });

        // Encadré lumineux pour le montant d'or
        const boxW = cardW - 48;
        const boxH = 54;
        const boxY = 26;
        bg.fillStyle(0x04241a, 0.92).fillRoundedRect(-boxW * 0.5, boxY - boxH * 0.5, boxW, boxH, 12);
        bg.lineStyle(1.5, 0x34d399, 0.8).strokeRoundedRect(-boxW * 0.5, boxY - boxH * 0.5, boxW, boxH, 12);

        // Emblème pièce d'or en haut de la fenêtre avec halo pulsant
        const coinY = -cardH * 0.5 + 2;
        const halo = s.add.graphics().setPosition(0, coinY);
        halo.fillStyle(0xfbbf24, 0.24).fillCircle(0, 0, 42);
        halo.fillStyle(0xfef08a, 0.16).fillCircle(0, 0, 30);

        const emblem = s.add.graphics().setPosition(0, coinY);
        emblem.fillStyle(0xb45309, 1).fillCircle(2, 3, 24);
        emblem.fillStyle(0xfbbf24, 1).fillCircle(0, 0, 24);
        emblem.lineStyle(3, 0xfef08a, 0.98).strokeCircle(0, 0, 19);
        emblem.fillStyle(0x92400e, 0.9).fillRoundedRect(-3.5, -11, 7, 22, 3);
        emblem.fillStyle(0xffffff, 0.55).fillCircle(-7, -8, 4.5);

        const children = [bg, halo, emblem, headerText, subText, rateNoteText, goldText];

        const triggerClaim = (multiplier = 1) => {
            if (this._claiming) return;
            this._claiming = true;
            this._removeKeyboardHook();
            const originX = container.active ? container.x : Math.round(s.scale.width * 0.5);
            const originY = container.active ? container.y : Math.round(s.scale.height * 0.5);
            soundFX.playUiClick(true);
            onClaim?.(multiplier, originX, originY);
            this.dismiss(true);
        };

        // Création des boutons d'action
        const btnY = 92;
        const btnH = 44;

        const createButton = ({ x, width, label, fillNormal, fillHover, border, textCol, onClick, pulse = false }) => {
            const btnContainer = s.add.container(x, btnY).setScrollFactor(0);
            const btnBg = s.add.graphics();
            const drawBtn = (hovered) => {
                btnBg.clear();
                btnBg.fillStyle(0x020617, 0.55).fillRoundedRect(-width * 0.5 + 1, -btnH * 0.5 + 4, width, btnH, 12);
                btnBg.fillStyle(hovered ? fillHover : fillNormal, 1).fillRoundedRect(-width * 0.5, -btnH * 0.5, width, btnH, 12);
                btnBg.fillStyle(0xffffff, hovered ? 0.2 : 0.12).fillRoundedRect(-width * 0.5 + 3, -btnH * 0.5 + 3, width - 6, btnH * 0.42, 9);
                btnBg.lineStyle(2, border, 1).strokeRoundedRect(-width * 0.5, -btnH * 0.5, width, btnH, 12);
            };
            drawBtn(false);

            const txt = s.add.text(0, 0, label, {
                fontFamily: UI_FONT,
                fontSize: '16px',
                fontStyle: 'bold',
                color: textCol,
                padding: TEXT_PAD,
                shadow: CRISP_SHADOW,
                resolution: this._textResolution
            }).setOrigin(0.5);
            fitTextToWidth(txt, width - 20, 16, 12);
            this._texts.push(txt);

            btnContainer.add([btnBg, txt]);
            if (pulse) {
                const tw = s.tweens.add({
                    targets: btnContainer,
                    scaleX: 1.035,
                    scaleY: 1.035,
                    duration: 720,
                    yoyo: true,
                    repeat: -1,
                    ease: 'Sine.easeInOut'
                });
                this._pulseTweens.push(tw);
            }

            this._buttons.push({
                x,
                y: btnY,
                hw: width * 0.5,
                hh: btnH * 0.5,
                container: btnContainer,
                drawBtn,
                hovered: false,
                onClick
            });
            return btnContainer;
        };

        if (canDoubleWithAd) {
            const btnGap = 14;
            const singleW = Math.floor((cardW - 48 - btnGap) * 0.5);
            children.push(
                createButton({
                    x: -(singleW + btnGap) * 0.5,
                    width: singleW,
                    label: t('claimReward'),
                    fillNormal: 0xb45309,
                    fillHover: 0xd97706,
                    border: 0xfef08a,
                    textCol: '#fffbeb',
                    onClick: () => triggerClaim(1),
                    pulse: false
                }),
                createButton({
                    x: (singleW + btnGap) * 0.5,
                    width: singleW,
                    label: t('claimDouble'),
                    fillNormal: 0x047857,
                    fillHover: 0x059669,
                    border: 0x6ee7b7,
                    textCol: '#ecfdf5',
                    onClick: () => {
                        if (this._claiming) return;
                        soundFX.playUiClick(true);
                        cgSDK.requestAd('rewarded', {
                            onFinish: () => triggerClaim(2),
                            onError: () => triggerClaim(1)
                        });
                    },
                    pulse: true
                })
            );
        } else {
            children.push(
                createButton({
                    x: 0,
                    width: 210,
                    label: t('claimReward'),
                    fillNormal: 0xd97706,
                    fillHover: 0xf59e0b,
                    border: 0xfef08a,
                    textCol: '#fffbeb',
                    onClick: () => triggerClaim(1),
                    pulse: true
                })
            );
        }

        container.add(children);
        container.setScale(0.72);
        container.setAlpha(0);

        s.tweens.add({
            targets: backdrop,
            alpha: 0.62,
            duration: 210,
            ease: 'Quad.easeOut'
        });
        s.tweens.add({
            targets: container,
            scaleX: 1,
            scaleY: 1,
            alpha: 1,
            duration: 280,
            ease: 'Back.easeOut'
        });

        const haloTween = s.tweens.add({
            targets: halo,
            scaleX: 1.18,
            scaleY: 1.18,
            alpha: 0.55,
            duration: 950,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
        this._pulseTweens.push(haloTween);

        // Hit-test écran direct (fiable en Phaser 4 quelle que soit la position caméra / échelle)
        const findButtonAt = (pointer) => {
            if (!container.active || !pointer) return null;
            const sx = container.scaleX || 1;
            const sy = container.scaleY || 1;
            const lx = (pointer.x - container.x) / sx;
            const ly = (pointer.y - container.y) / sy;
            for (let i = 0; i < this._buttons.length; i++) {
                const btn = this._buttons[i];
                if (
                    lx >= btn.x - btn.hw - 6 &&
                    lx <= btn.x + btn.hw + 6 &&
                    ly >= btn.y - btn.hh - 6 &&
                    ly <= btn.y + btn.hh + 6
                ) {
                    return btn;
                }
            }
            return null;
        };

        this._pointerMoveHandler = (pointer) => {
            if (this._claiming || !this._container?.active) return;
            const hitBtn = findButtonAt(pointer);
            this._buttons.forEach((btn) => {
                const isHovered = btn === hitBtn;
                if (isHovered !== btn.hovered) {
                    btn.hovered = isHovered;
                    btn.drawBtn(isHovered);
                }
            });
            if (s.input?.manager?.canvas) {
                s.input.manager.canvas.style.cursor = hitBtn ? 'pointer' : 'default';
            }
        };

        this._pointerDownHandler = (pointer) => {
            if (this._claiming || !this._container?.active) return;
            const hitBtn = findButtonAt(pointer);
            if (!hitBtn) return;
            hitBtn.container.setScale(0.95);
            hitBtn.onClick();
        };

        if (s.input) {
            s.input.on('pointermove', this._pointerMoveHandler);
            s.input.on('pointerdown', this._pointerDownHandler);
        }

        // Permet aussi de récupérer instantanément avec Entrée ou Espace
        this._keyHandler = (ev) => {
            if (ev.code === 'Enter' || ev.code === 'Space') {
                ev.preventDefault();
                triggerClaim(1);
            }
        };
        if (s.input?.keyboard) {
            s.input.keyboard.on('keydown', this._keyHandler);
        }
    }

    _removeInputHooks() {
        if (this._keyHandler && this.scene?.input?.keyboard) {
            this.scene.input.keyboard.off('keydown', this._keyHandler);
        }
        this._keyHandler = null;
        if (this._pointerMoveHandler && this.scene?.input) {
            this.scene.input.off('pointermove', this._pointerMoveHandler);
        }
        this._pointerMoveHandler = null;
        if (this._pointerDownHandler && this.scene?.input) {
            this.scene.input.off('pointerdown', this._pointerDownHandler);
        }
        this._pointerDownHandler = null;
        if (this.scene?.input?.manager?.canvas) {
            this.scene.input.manager.canvas.style.cursor = 'default';
        }
    }

    _removeKeyboardHook() {
        this._removeInputHooks();
    }

    dismiss(popBurst = false) {
        this._removeInputHooks();
        this._pulseTweens.forEach((tw) => tw?.stop?.());
        this._pulseTweens = [];
        this._buttons = [];

        const container = this._container;
        const backdrop = this._backdrop;
        this._container = null;
        this._backdrop = null;
        this._texts = [];

        if (backdrop?.active) {
            this.scene.tweens.killTweensOf(backdrop);
            this.scene.tweens.add({
                targets: backdrop,
                alpha: 0,
                duration: popBurst ? 220 : 200,
                ease: 'Quad.easeIn',
                onComplete: () => {
                    if (backdrop.active) backdrop.destroy();
                }
            });
        }

        if (container?.active) {
            this.scene.tweens.killTweensOf(container);
            this.scene.tweens.add({
                targets: container,
                scaleX: popBurst ? 1.09 : 0.9,
                scaleY: popBurst ? 1.09 : 0.9,
                alpha: 0,
                duration: popBurst ? 200 : 220,
                ease: popBurst ? 'Quad.easeOut' : 'Cubic.easeIn',
                onComplete: () => {
                    if (container.active) container.destroy();
                }
            });
        }
    }

    onResize(width, heightOrSafeInsets, maybeSafeInsets) {
        const hasHeight = typeof heightOrSafeInsets === 'number';
        const height = hasHeight ? heightOrSafeInsets : this.scene.scale.height;
        this._safeInsets = hasHeight ? (maybeSafeInsets || this._safeInsets) : (heightOrSafeInsets || this._safeInsets);
        const cx = Math.round(width * 0.5);
        const cy = Math.round(height * 0.5);
        if (this._backdrop?.active) {
            this._backdrop.setPosition(cx, cy).setSize(width, height);
        }
        if (this._container?.active) {
            this._container.setPosition(cx, cy);
        }
    }

    refreshTextResolution(nextRes) {
        this._textResolution = nextRes;
        this._texts.forEach((txt) => applyTextResolution(txt, nextRes));
    }

    clear() {
        this._removeInputHooks();
        this._pulseTweens.forEach((tw) => tw?.stop?.());
        this._pulseTweens = [];
        this._buttons = [];
        this._claiming = false;

        if (this._backdrop) {
            this.scene.tweens?.killTweensOf(this._backdrop);
            if (this._backdrop.active) this._backdrop.destroy();
            this._backdrop = null;
        }
        if (this._container) {
            this.scene.tweens?.killTweensOf(this._container);
            if (this._container.active) this._container.destroy();
            this._container = null;
        }
        this._texts = [];
    }

    destroy() {
        this.clear();
    }
}
