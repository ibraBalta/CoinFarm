import { cgSDK } from '../../sdk/crazygames.js';
import { UI_FONT, TEXT_PAD, CRISP_SHADOW, applyTextResolution, isTouchDeviceType } from '../uiTheme.js';

export class TouchControls {
    constructor(scene, progress, textResolution, safeInsets = { top: 0, right: 0, bottom: 0, left: 0 }) {
        this.scene = scene;
        this.progress = progress;
        this._textResolution = textResolution;
        this._scaleFactor = 1;
        this._texts = [];

        this.input = {
            left: false,
            right: false,
            jump: false,
            dashJustPressed: false,
            respawnJustPressed: false
        };

        this.controls = null;
        this._build(safeInsets);
    }

    get isEnabled() {
        return Boolean(this.controls);
    }

    _computeScaleFactor(w, h) {
        return Math.max(0.76, Math.min(1, Math.min(w / 800, h / 450)));
    }

    _build(safeInsets) {
        // Strictly obey CrazyGames SDK device detection rule (no ontouchstart / maxTouchPoints)
        if (!isTouchDeviceType(cgSDK.getDeviceType())) {
            this.controls = null;
            return;
        }

        const s = this.scene;
        s.input.addPointer(3);
        const { width: w, height: h } = s.scale;
        this._scaleFactor = this._computeScaleFactor(w, h);

        const root = s.add.container(0, 0).setScrollFactor(0).setDepth(55);

        const makeCircleButton = ({ radius, symbol, label = '', accentColor, symbolColor = '#fef08a', symbolSize = null, symbolOffsetY = 0 }) => {
            const container = s.add.container(0, 0);
            const bg = s.add.graphics();

            const draw = (pressed = false) => {
                bg.clear();
                bg.fillStyle(0x020617, pressed ? 0.55 : 0.35).fillCircle(0, 3, radius + 1);
                bg.fillStyle(pressed ? 0x1e293b : 0x0b1222, pressed ? 0.88 : 0.66).fillCircle(0, 0, radius);
                bg.fillStyle(accentColor, pressed ? 0.24 : 0.08).fillCircle(0, 0, radius - 4);
                bg.lineStyle(pressed ? 3.5 : 2.5, accentColor, pressed ? 1 : 0.88).strokeCircle(0, 0, radius);
                if (pressed) {
                    bg.lineStyle(1.5, 0xffffff, 0.55).strokeCircle(0, 0, radius - 5);
                }
            };
            draw(false);

            const fontSize = symbolSize ?? Math.round(radius * 0.64);
            const symTxt = s.add.text(0, label ? symbolOffsetY - 8 : symbolOffsetY, symbol, {
                fontFamily: UI_FONT,
                fontSize: `${fontSize}px`,
                fontStyle: 'bold',
                color: symbolColor,
                padding: TEXT_PAD,
                shadow: CRISP_SHADOW,
                resolution: this._textResolution
            }).setOrigin(0.5);
            this._texts.push(symTxt);

            const children = [bg, symTxt];
            if (label) {
                const subTxt = s.add.text(0, Math.round(radius * 0.34), label, {
                    fontFamily: UI_FONT,
                    fontSize: `${Math.max(10, Math.round(radius * 0.23))}px`,
                    fontStyle: 'bold',
                    color: '#f8fafc',
                    padding: TEXT_PAD,
                    shadow: CRISP_SHADOW,
                    resolution: this._textResolution
                }).setOrigin(0.5);
                this._texts.push(subTxt);
                children.push(subTxt);
            }

            container.add(children);
            root.add(container);
            return { container, bg, draw, cx: 0, cy: 0, radius, pressed: false, baseScale: 1 };
        };

        const leftBtn = makeCircleButton({
            radius: 56,
            symbol: '◀',
            accentColor: 0xfbbf24,
            symbolColor: '#fef08a',
            symbolSize: 40,
            symbolOffsetY: 0
        });
        const rightBtn = makeCircleButton({
            radius: 56,
            symbol: '▶',
            accentColor: 0xfbbf24,
            symbolColor: '#fef08a',
            symbolSize: 40,
            symbolOffsetY: 0
        });
        const jumpBtn = makeCircleButton({
            radius: 66,
            symbol: '▲',
            label: 'JUMP',
            accentColor: 0x34d399,
            symbolColor: '#6ee7b7',
            symbolSize: 40,
            symbolOffsetY: -5
        });
        const dashBtn = makeCircleButton({
            radius: 48,
            symbol: 'DASH',
            accentColor: 0x38bdf8,
            symbolColor: '#7dd3fc',
            symbolSize: 18,
            symbolOffsetY: 0
        });
        const resetBtn = makeCircleButton({
            radius: 33,
            symbol: '↻',
            accentColor: 0x38bdf8,
            symbolColor: '#bae6fd',
            symbolSize: 30,
            symbolOffsetY: -1
        });

        const bindTapButton = (btn, hitSize, onPress) => {
            const hit = s.add.zone(0, 0, hitSize, hitSize).setScrollFactor(0).setInteractive();
            btn.container.add(hit);
            const setPressed = (isDown) => {
                if (btn.pressed === isDown) return;
                btn.pressed = isDown;
                btn.draw(isDown);
                const bs = btn.baseScale ?? this._scaleFactor;
                btn.container.setScale(isDown ? bs * 0.91 : bs).setAlpha(isDown ? 1 : 0.84);
            };
            hit.on('pointerdown', () => {
                onPress();
                setPressed(true);
            });
            hit.on('pointerup', () => setPressed(false));
            hit.on('pointerupoutside', () => setPressed(false));
            hit.on('pointerout', () => setPressed(false));
            hit.on('pointercancel', () => setPressed(false));
        };

        bindTapButton(dashBtn, 116, () => {
            if (this.progress.hasDash) {
                this.input.dashJustPressed = true;
            }
        });
        bindTapButton(resetBtn, 78, () => {
            this.input.respawnJustPressed = true;
        });

        this.controls = { root, leftBtn, rightBtn, jumpBtn, dashBtn, resetBtn };
        this.onResize(w, h, safeInsets);
    }

    onResize(w, h, safeInsets) {
        if (!this.controls) return;
        const sf = this._computeScaleFactor(w, h);
        this._scaleFactor = sf;

        const { leftBtn, rightBtn, jumpBtn, dashBtn, resetBtn } = this.controls;
        const applyBtn = (btn, x, y, scale = sf) => {
            btn.cx = x;
            btn.cy = y;
            btn.baseScale = scale;
            btn.container.setPosition(x, y).setScale(scale).setAlpha(0.84);
        };

        // Left thumb: larger side-by-side directional buttons with clean gap
        applyBtn(leftBtn, safeInsets.left + Math.round(84 * sf), h - safeInsets.bottom - Math.round(86 * sf));
        applyBtn(rightBtn, safeInsets.left + Math.round(214 * sf), h - safeInsets.bottom - Math.round(86 * sf));

        // Right thumb: extra-large JUMP primary + comfortable DASH diagonally above-left
        applyBtn(jumpBtn, w - safeInsets.right - Math.round(96 * sf), h - safeInsets.bottom - Math.round(92 * sf));
        applyBtn(dashBtn, w - safeInsets.right - Math.round(224 * sf), h - safeInsets.bottom - Math.round(138 * sf));

        // Top-right under enlarged MuteButton: easy to reach, out of the way of accidental resets
        applyBtn(resetBtn, Math.round(w - 46 - safeInsets.right), Math.round(safeInsets.top + 114), 1);
    }

    updateInputState() {
        if (!this.controls || !this.controls.root.visible) {
            this.input.left = false;
            this.input.right = false;
            this.input.jump = false;
            return;
        }

        const { leftBtn, rightBtn, jumpBtn } = this.controls;
        const pointers = this.scene.input.manager?.pointers || [this.scene.input.activePointer];
        const sf = this._scaleFactor;

        const isInside = (px, py, btn) => {
            const dx = px - btn.cx;
            const dy = py - btn.cy;
            const hitR = (btn.radius + 16) * sf;
            return dx * dx + dy * dy <= hitR * hitR;
        };

        let leftDown = false;
        let rightDown = false;
        let jumpDown = false;

        for (let i = 0; i < pointers.length; i++) {
            const p = pointers[i];
            if (!p || !p.isDown) continue;
            if (isInside(p.x, p.y, leftBtn)) leftDown = true;
            if (isInside(p.x, p.y, rightBtn)) rightDown = true;
            if (isInside(p.x, p.y, jumpBtn)) jumpDown = true;
        }

        this.input.left = leftDown;
        this.input.right = rightDown;
        this.input.jump = jumpDown;

        const applyVisual = (btn, isDown) => {
            if (btn.pressed !== isDown) {
                btn.pressed = isDown;
                btn.draw(isDown);
            }
            btn.container.setScale(isDown ? sf * 0.91 : sf).setAlpha(isDown ? 1 : 0.84);
        };

        applyVisual(leftBtn, leftDown);
        applyVisual(rightBtn, rightDown);
        applyVisual(jumpBtn, jumpDown);
    }

    syncVisibility(visible) {
        if (!this.controls) return;
        this.controls.root.setVisible(visible);
        this.controls.dashBtn?.container.setVisible(Boolean(this.progress.hasDash));
    }

    refreshTextResolution(nextRes) {
        this._textResolution = nextRes;
        this._texts.forEach((txt) => applyTextResolution(txt, nextRes));
    }

    destroy() {
        if (this.controls?.root) {
            this.controls.root.destroy();
            this.controls = null;
        }
        this._texts = [];
    }
}
