import { cgSDK } from '../../sdk/crazygames.js';
import { t } from '../../config/i18n.js';
import {
    UI_FONT,
    MONO_FONT,
    TEXT_PAD,
    CRISP_SHADOW,
    applyTextResolution,
    formatRunTime,
    isTouchDeviceType
} from '../uiTheme.js';

const TIMER_Y = 16;
const TIMER_HALF_W = 100;
const TIMER_H = 52;
const TIMER_HIDE_MARGIN = 36;

export class TimerHUD {
    constructor(scene, textResolution, safeInsets = { top: 0 }) {
        this.scene = scene;
        this._textResolution = textResolution;
        this._hiddenByPlayer = false;

        this._build(safeInsets);
    }

    _build(safeInsets) {
        const s = this.scene;
        this.container = s.add.container(
            Math.round(s.scale.width * 0.5),
            TIMER_Y + safeInsets.top
        ).setScrollFactor(0).setDepth(50);

        const bg = s.add.graphics();
        bg.fillStyle(0x0a101d, 0.9).fillRoundedRect(-TIMER_HALF_W, 0, TIMER_HALF_W * 2, TIMER_H, 12);
        bg.lineStyle(1.5, 0x38bdf8, 0.65).strokeRoundedRect(-TIMER_HALF_W, 0, TIMER_HALF_W * 2, TIMER_H, 12);

        this.valueText = s.add.text(0, 19, '0.00 s', {
            fontFamily: MONO_FONT,
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#f8fafc',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this._textResolution
        }).setOrigin(0.5);

        this.recordText = s.add.text(0, 39, t('best', { time: formatRunTime(null) }), {
            fontFamily: UI_FONT,
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#fbbf24',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this._textResolution
        }).setOrigin(0.5);

        const children = [bg, this.valueText, this.recordText];
        this.retryHintText = null;

        if (!isTouchDeviceType(cgSDK.getDeviceType())) {
            const hintBg = s.add.graphics();
            this.retryHintText = s.add.text(0, TIMER_H + 12, t('retryHint'), {
                fontFamily: UI_FONT,
                fontSize: '10px',
                fontStyle: 'bold',
                color: '#cbd5e1',
                padding: { x: 4, y: 1 },
                resolution: this._textResolution
            }).setOrigin(0.5);
            const pillW = Math.max(76, Math.ceil(this.retryHintText.width + 16));
            hintBg.fillStyle(0x0a101d, 0.76).fillRoundedRect(-pillW * 0.5, TIMER_H + 3, pillW, 18, 6);
            hintBg.lineStyle(1, 0x334155, 0.75).strokeRoundedRect(-pillW * 0.5, TIMER_H + 3, pillW, 18, 6);
            children.push(hintBg, this.retryHintText);
        }

        this.container.add(children);
    }

    setTimerMs(ms) {
        if (!this.valueText) return;
        const next = formatRunTime(ms);
        if (this.valueText.text !== next) {
            this.valueText.setText(next);
        }
    }

    setBestTimeMs(ms) {
        if (!this.recordText) return;
        const next = t('best', { time: formatRunTime(ms) });
        if (this.recordText.text !== next) {
            this.recordText.setText(next);
        }
    }

    syncVisibility(showTimer) {
        if (!this.container) return;
        this.container.setVisible(showTimer);
        this._updateProximityFade(showTimer);
    }

    _updateProximityFade(showTimer) {
        const container = this.container;
        if (!container) return;

        if (!showTimer) {
            if (this._hiddenByPlayer || container.alpha !== 1) {
                this._hiddenByPlayer = false;
                this.scene.tweens.killTweensOf(container);
                container.setAlpha(1);
            }
            return;
        }

        const player = this.scene.player;
        const cam = this.scene.cameras?.main;
        let near = false;

        if (player && player.visible && cam) {
            const zoom = cam.zoom || 1;
            const capH = player.capsuleHeight || 56;
            const halfW = (player.capsuleWidth || 32) * 0.5;
            const screenX = (player.x - cam.worldView.x) * zoom + cam.x;
            const screenTop = (player.y - capH - cam.worldView.y) * zoom + cam.y;
            const screenBot = (player.y - cam.worldView.y) * zoom + cam.y;

            const left = container.x - TIMER_HALF_W - TIMER_HIDE_MARGIN;
            const right = container.x + TIMER_HALF_W + TIMER_HIDE_MARGIN;
            const top = container.y - TIMER_HIDE_MARGIN;
            const bottom = container.y + TIMER_H + TIMER_HIDE_MARGIN;

            near =
                screenX + halfW * zoom >= left &&
                screenX - halfW * zoom <= right &&
                screenBot >= top &&
                screenTop <= bottom;
        }

        if (near !== this._hiddenByPlayer) {
            this._hiddenByPlayer = near;
            this.scene.tweens.killTweensOf(container);
            this.scene.tweens.add({
                targets: container,
                alpha: near ? 0 : 1,
                duration: near ? 110 : 160,
                ease: 'Quad.easeOut'
            });
        }
    }

    onResize(width, safeInsets) {
        if (this.container) {
            this.container.setPosition(Math.round(width * 0.5), TIMER_Y + safeInsets.top);
        }
    }

    refreshTextResolution(nextRes) {
        this._textResolution = nextRes;
        applyTextResolution(this.valueText, nextRes);
        applyTextResolution(this.recordText, nextRes);
        if (this.retryHintText) applyTextResolution(this.retryHintText, nextRes);
    }

    destroy() {
        if (this.container) {
            this.scene.tweens.killTweensOf(this.container);
            this.container.destroy();
            this.container = null;
        }
    }
}