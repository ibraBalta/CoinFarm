import { cgSDK } from '../../sdk/crazygames.js';
import { soundFX } from '../../audio/SoundFX.js';
import { t, detectLang } from '../../config/i18n.js';
import {
    UI_FONT,
    MONO_FONT,
    TEXT_PAD,
    CRISP_SHADOW,
    applyTextResolution,
    isTouchDeviceType
} from '../uiTheme.js';

const CARD_W = 392;
const CARD_H = 382;
const SLIDER_W = 190;
const SLIDER_H = 10;

export class SettingsPanel {
    constructor(scene, progress, textResolution, safeInsets = { top: 0, right: 0 }, opts = {}) {
        this.scene = scene;
        this.progress = progress;
        this._textResolution = textResolution;
        this._safeInsets = safeInsets;
        this._onVisibilityChange = opts.onVisibilityChange || null;
        const isTouch = isTouchDeviceType(cgSDK.getDeviceType());
        this._btnScale = isTouch ? 1.28 : 1;
        this._modalScale = isTouch ? 1.26 : 1;

        this.visible = false;
        this._draggingSlider = null;
        this._texts = [];
        this._hitZones = [];
        this._sliders = [];
        this._langBtns = [];
        this._activeLang = detectLang();

        this._buildButton(safeInsets);
        this._buildModal();
        this._installInputHooks();
    }

    _getButtonX(width, safeInsets) {
        const offset = this._btnScale > 1 ? 140 : 114;
        return Math.round(width - offset - safeInsets.right);
    }

    _buildButton(safeInsets) {
        const s = this.scene;
        this.buttonContainer = s.add.container(
            this._getButtonX(s.scale.width, safeInsets),
            16 + safeInsets.top
        ).setScrollFactor(0).setDepth(50).setScale(this._btnScale);

        this.btnBg = s.add.graphics();
        this.btnIcon = s.add.graphics();
        this._drawGearButton(false);

        const hitZone = s.add.zone(22, 22, 44, 44)
            .setScrollFactor(0)
            .setInteractive({ useHandCursor: true });

        hitZone.on('pointerover', () => this._drawGearButton(true));
        hitZone.on('pointerout', () => this._drawGearButton(false));
        hitZone.on('pointerdown', () => {
            soundFX.playUiClick(true);
            this.toggle();
        });

        this.buttonContainer.add([this.btnBg, this.btnIcon, hitZone]);
    }

    _drawGearButton(hovered) {
        const g = this.btnBg;
        const icon = this.btnIcon;
        if (!g || !icon) return;

        g.clear();
        g.fillStyle(hovered ? 0x1e293b : 0x0f172a, 0.92).fillRoundedRect(0, 0, 44, 44, 12);
        g.lineStyle(2, this.visible ? 0x38bdf8 : (hovered ? 0xfef08a : 0xfbbf24), 0.92)
            .strokeRoundedRect(0, 0, 44, 44, 12);

        icon.clear();
        const cx = 22;
        const cy = 22;
        const teeth = 8;
        const outerR = 11.5;
        const innerR = 8.4;
        const pts = [];
        for (let i = 0; i < teeth * 2; i++) {
            const ang = (i / (teeth * 2)) * Math.PI * 2;
            const r = i % 2 === 0 ? outerR : innerR;
            pts.push({ x: cx + Math.cos(ang) * r, y: cy + Math.sin(ang) * r });
        }
        icon.fillStyle(this.visible ? 0x7dd3fc : 0xfef08a, 1);
        icon.fillPoints(pts, true);
        icon.fillStyle(hovered ? 0x1e293b : 0x0f172a, 1).fillCircle(cx, cy, 4.4);
        icon.lineStyle(1.4, this.visible ? 0x7dd3fc : 0xfef08a, 0.95).strokeCircle(cx, cy, 4.4);
    }

    _buildModal() {
        const s = this.scene;
        const w = s.scale.width;
        const h = s.scale.height;
        const cx = Math.round(w * 0.5);
        const cy = Math.round(h * 0.5);

        this.backdrop = s.add.rectangle(cx, cy, w, h, 0x040711, 0.66)
            .setScrollFactor(0)
            .setDepth(68)
            .setVisible(false)
            .setInteractive();

        this.container = s.add.container(cx, cy)
            .setScrollFactor(0)
            .setDepth(69)
            .setVisible(false);

        const bg = s.add.graphics();
        bg.fillStyle(0x020617, 0.78).fillRoundedRect(-CARD_W * 0.5 + 4, -CARD_H * 0.5 + 8, CARD_W, CARD_H, 20);
        bg.fillStyle(0x0b1222, 0.98).fillRoundedRect(-CARD_W * 0.5, -CARD_H * 0.5, CARD_W, CARD_H, 18);
        bg.fillStyle(0x132038, 0.55).fillRoundedRect(-CARD_W * 0.5 + 2, -CARD_H * 0.5 + 2, CARD_W - 4, 56, 16);
        bg.lineStyle(2.4, 0xfbbf24, 0.96).strokeRoundedRect(-CARD_W * 0.5, -CARD_H * 0.5, CARD_W, CARD_H, 18);
        bg.lineStyle(1, 0xfef08a, 0.32).strokeRoundedRect(-CARD_W * 0.5 + 6, -CARD_H * 0.5 + 6, CARD_W - 12, CARD_H - 12, 14);
        this.container.add(bg);

        const titleTxt = s.add.text(0, -CARD_H * 0.5 + 31, `⚙  ${t('settingsTitle')}`, {
            fontFamily: UI_FONT,
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#fef08a',
            padding: TEXT_PAD,
            shadow: CRISP_SHADOW,
            resolution: this._textResolution
        }).setOrigin(0.5);
        this.container.add(titleTxt);
        this._texts.push(titleTxt);

        // Bouton fermer (croix en haut à droite)
        const closeX = CARD_W * 0.5 - 28;
        const closeY = -CARD_H * 0.5 + 31;
        this._closeBg = s.add.graphics();
        this._closeTxt = s.add.text(closeX, closeY, '✕', {
            fontFamily: UI_FONT,
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#fca5a5',
            padding: TEXT_PAD,
            resolution: this._textResolution
        }).setOrigin(0.5);
        this._drawCloseBtn(false);
        this.container.add([this._closeBg, this._closeTxt]);
        this._texts.push(this._closeTxt);
        this._hitZones.push({
            id: 'close',
            x: closeX,
            y: closeY,
            hw: 18,
            hh: 18,
            onHover: (hv) => this._drawCloseBtn(hv),
            onClick: () => {
                soundFX.playUiClick(false);
                this.setVisible(false);
            }
        });

        const leftX = -CARD_W * 0.5 + 26;
        const rightX = CARD_W * 0.5 - 26;

        // --- 1. LANGUE ---
        const langY = -100;
        const langLbl = s.add.text(leftX, langY, t('settingsLang'), {
            fontFamily: UI_FONT,
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#cbd5e1',
            padding: TEXT_PAD,
            resolution: this._textResolution
        }).setOrigin(0, 0.5);
        this.container.add(langLbl);
        this._texts.push(langLbl);

        const langOptions = [
            { value: 'auto', label: t('settingsLangAuto') },
            { value: 'en', label: 'EN' },
            { value: 'fr', label: 'FR' }
        ];
        const segW = 60;
        const segH = 30;
        const segGap = 6;
        const totalSegW = langOptions.length * segW + (langOptions.length - 1) * segGap;
        const segStartX = rightX - totalSegW + segW * 0.5;

        this._langBtns = langOptions.map((opt, idx) => {
            const bx = segStartX + idx * (segW + segGap);
            const g = s.add.graphics();
            const txt = s.add.text(bx, langY, opt.label, {
                fontFamily: UI_FONT,
                fontSize: '12px',
                fontStyle: 'bold',
                color: '#e2e8f0',
                padding: TEXT_PAD,
                resolution: this._textResolution
            }).setOrigin(0.5);
            this.container.add([g, txt]);
            this._texts.push(txt);
            const item = { value: opt.value, x: bx, y: langY, w: segW, h: segH, g, txt, hovered: false };
            this._hitZones.push({
                id: `lang_${opt.value}`,
                x: bx,
                y: langY,
                hw: segW * 0.5,
                hh: segH * 0.5,
                onHover: (hv) => {
                    item.hovered = hv;
                    this._refreshLangButtons();
                },
                onClick: () => this._handleLanguageChange(opt.value)
            });
            return item;
        });

        // Séparateur horizontal
        const sep = s.add.graphics();
        sep.lineStyle(1, 0x334155, 0.75)
            .beginPath()
            .moveTo(leftX, -62).lineTo(rightX, -62)
            .moveTo(leftX, 34).lineTo(rightX, 34)
            .strokePath();
        this.container.add(sep);

        // --- 2. MUTE ALL ---
        this._muteAllRow = this._buildToggleRow({
            id: 'mute_all',
            y: -34,
            label: t('settingsMuteAll'),
            leftX,
            rightX,
            onClick: () => {
                if (cgSDK.isPlatformMuted()) return;
                const nowMuted = cgSDK.toggleUserMute();
                this.progress.saveMutePreference(cgSDK.userMuted);
                soundFX.syncMute();
                this.scene.hud?.refreshMuteButton?.();
                this.refresh();
                if (!nowMuted) soundFX.playUiClick(true);
            }
        });

        this._platformLockTxt = s.add.text(leftX, -14, t('settingsPlatformLock'), {
            fontFamily: UI_FONT,
            fontSize: '10px',
            fontStyle: 'bold',
            color: '#f87171',
            padding: TEXT_PAD,
            resolution: this._textResolution
        }).setOrigin(0, 0.5).setVisible(false);
        this.container.add(this._platformLockTxt);
        this._texts.push(this._platformLockTxt);

        // --- 3. MUSIC ONLY ---
        this._muteMusicRow = this._buildToggleRow({
            id: 'mute_music',
            y: 12,
            label: t('settingsMuteMusic'),
            leftX,
            rightX,
            onClick: () => {
                const cur = this.progress.getSettings();
                const nextMuted = !cur.musicMuted;
                this.progress.updateSettings({ musicMuted: nextMuted });
                this.refresh();
                soundFX.playUiClick(!nextMuted);
            }
        });

        // --- 4. SLIDERS VOLUME ---
        this._sliders.push(
            this._buildSliderRow({
                id: 'music_vol',
                y: 66,
                label: t('settingsMusicVol'),
                accent: 0x38bdf8,
                leftX,
                rightX,
                getValue: () => this.progress.getSettings().musicVolume,
                onChange: (val) => {
                    const patch = { musicVolume: val };
                    if (val > 0 && this.progress.getSettings().musicMuted) {
                        patch.musicMuted = false;
                    }
                    this.progress.updateSettings(patch);
                    this.refresh();
                }
            }),
            this._buildSliderRow({
                id: 'sfx_vol',
                y: 118,
                label: t('settingsSfxVol'),
                accent: 0x34d399,
                leftX,
                rightX,
                getValue: () => this.progress.getSettings().sfxVolume,
                onChange: (val) => {
                    this.progress.updateSettings({ sfxVolume: val });
                    this.refresh();
                },
                onRelease: () => {
                    soundFX.playUiClick(true);
                }
            })
        );

        // Note de sauvegarde automatique par joueur
        const savedNote = s.add.text(0, CARD_H * 0.5 - 22, t('settingsSavedNote'), {
            fontFamily: UI_FONT,
            fontSize: '10px',
            fontStyle: 'bold',
            color: '#64748b',
            padding: TEXT_PAD,
            resolution: this._textResolution
        }).setOrigin(0.5);
        this.container.add(savedNote);
        this._texts.push(savedNote);

        this.refresh();
    }

    _drawCloseBtn(hovered) {
        const x = CARD_W * 0.5 - 28;
        const y = -CARD_H * 0.5 + 31;
        this._closeBg.clear();
        this._closeBg.fillStyle(hovered ? 0x7f1d1d : 0x1e293b, 0.92).fillCircle(x, y, 14);
        this._closeBg.lineStyle(1.4, hovered ? 0xf87171 : 0x475569, 0.9).strokeCircle(x, y, 14);
    }

    _buildToggleRow({ id, y, label, leftX, rightX, onClick }) {
        const s = this.scene;
        const lbl = s.add.text(leftX, y, label, {
            fontFamily: UI_FONT,
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#e2e8f0',
            padding: TEXT_PAD,
            resolution: this._textResolution
        }).setOrigin(0, 0.5);

        const pillW = 92;
        const pillH = 28;
        const px = rightX - pillW * 0.5;
        const g = s.add.graphics();
        const txt = s.add.text(px, y, '', {
            fontFamily: UI_FONT,
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#ffffff',
            padding: TEXT_PAD,
            resolution: this._textResolution
        }).setOrigin(0.5);

        this.container.add([lbl, g, txt]);
        this._texts.push(lbl, txt);

        const row = { id, px, py: y, w: pillW, h: pillH, g, txt, hovered: false };
        this._hitZones.push({
            id,
            x: px,
            y,
            hw: pillW * 0.5 + 4,
            hh: pillH * 0.5 + 4,
            onHover: (hv) => {
                row.hovered = hv;
                this.refresh();
            },
            onClick
        });
        return row;
    }

    _buildSliderRow({ id, y, label, accent, leftX, rightX, getValue, onChange, onRelease }) {
        const s = this.scene;
        const lbl = s.add.text(leftX, y - 14, label, {
            fontFamily: UI_FONT,
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#cbd5e1',
            padding: TEXT_PAD,
            resolution: this._textResolution
        }).setOrigin(0, 0.5);

        const pctTxt = s.add.text(rightX, y - 14, '100%', {
            fontFamily: MONO_FONT,
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#fef08a',
            padding: TEXT_PAD,
            resolution: this._textResolution
        }).setOrigin(1, 0.5);

        const trackW = rightX - leftX;
        const trackY = y + 8;
        const g = s.add.graphics();

        this.container.add([lbl, pctTxt, g]);
        this._texts.push(lbl, pctTxt);

        return {
            id,
            leftX,
            rightX,
            trackW,
            trackY,
            accent,
            g,
            pctTxt,
            getValue,
            onChange,
            onRelease
        };
    }

    _refreshLangButtons() {
        const pref = this.progress.getSettings().lang || 'auto';
        this._langBtns.forEach((btn) => {
            const active = btn.value === pref;
            btn.g.clear();
            btn.g.fillStyle(active ? 0x0284c7 : (btn.hovered ? 0x1e293b : 0x0f172a), 0.96)
                .fillRoundedRect(btn.x - btn.w * 0.5, btn.y - btn.h * 0.5, btn.w, btn.h, 8);
            btn.g.lineStyle(active ? 2 : 1.2, active ? 0x7dd3fc : (btn.hovered ? 0x94a3b8 : 0x334155), 0.95)
                .strokeRoundedRect(btn.x - btn.w * 0.5, btn.y - btn.h * 0.5, btn.w, btn.h, 8);
            btn.txt.setColor(active ? '#fef08a' : '#cbd5e1');
        });
    }

    _drawTogglePill(row, isOn, locked = false) {
        const { px, py, w, h, g, txt, hovered } = row;
        g.clear();
        const fill = locked
            ? 0x1e293b
            : (isOn ? (hovered ? 0x059669 : 0x047857) : (hovered ? 0x991b1b : 0x7f1d1d));
        const border = locked
            ? 0x475569
            : (isOn ? 0x6ee7b7 : 0xfca5a5);

        g.fillStyle(fill, locked ? 0.6 : 0.96).fillRoundedRect(px - w * 0.5, py - h * 0.5, w, h, 8);
        g.lineStyle(1.6, border, locked ? 0.5 : 0.95).strokeRoundedRect(px - w * 0.5, py - h * 0.5, w, h, 8);

        txt.setText(isOn ? t('settingsOn') : t('settingsOff'));
        txt.setColor(locked ? '#64748b' : (isOn ? '#ecfdf5' : '#fee2e2'));
    }

    _refreshSliders() {
        const settings = this.progress.getSettings();
        this._sliders.forEach((sl) => {
            const rawVal = Math.max(0, Math.min(1, sl.getValue()));
            const dimmed = (sl.id === 'music_vol' && settings.musicMuted) || cgSDK.isMuted();
            const fillW = Math.max(0, Math.round(sl.trackW * rawVal));
            const knobX = sl.leftX + fillW;

            sl.g.clear();
            sl.g.fillStyle(0x1e293b, 0.96)
                .fillRoundedRect(sl.leftX, sl.trackY - SLIDER_H * 0.5, sl.trackW, SLIDER_H, 5);
            if (fillW > 2) {
                sl.g.fillStyle(dimmed ? 0x475569 : sl.accent, dimmed ? 0.6 : 0.98)
                    .fillRoundedRect(sl.leftX, sl.trackY - SLIDER_H * 0.5, fillW, SLIDER_H, 5);
            }
            sl.g.fillStyle(dimmed ? 0x94a3b8 : 0xfef08a, 1)
                .fillCircle(knobX, sl.trackY, 9.5);
            sl.g.lineStyle(2, dimmed ? 0x334155 : 0x0f172a, 0.9)
                .strokeCircle(knobX, sl.trackY, 9.5);

            sl.pctTxt.setText(`${Math.round(rawVal * 100)}%`);
            sl.pctTxt.setColor(dimmed ? '#64748b' : '#fef08a');
        });
    }

    refresh() {
        if (!this.container) return;
        this._drawGearButton(false);
        this._refreshLangButtons();

        const platformMuted = cgSDK.isPlatformMuted();
        const allMuted = cgSDK.isMuted();
        const musicMuted = Boolean(this.progress.getSettings().musicMuted);

        this._drawTogglePill(this._muteAllRow, !allMuted, platformMuted);
        this._platformLockTxt?.setVisible(platformMuted);
        this._drawTogglePill(this._muteMusicRow, !musicMuted, false);
        this._refreshSliders();
    }

    _handleLanguageChange(newPref) {
        const prevEffective = detectLang();
        this.progress.updateSettings({ lang: newPref });
        const nextEffective = detectLang(true);
        soundFX.playUiClick(true);
        this._refreshLangButtons();

        if (nextEffective !== prevEffective) {
            this.progress.flushPendingSave(true);
            this.setVisible(false);
            this.scene.scene.restart({ levelData: this.scene.currentLevelData });
        }
    }

    _getLocalPoint(pointer) {
        const c = this.container;
        if (!c || !this.visible || !pointer) return null;
        const sx = c.scaleX || 1;
        const sy = c.scaleY || 1;
        return {
            x: (pointer.x - c.x) / sx,
            y: (pointer.y - c.y) / sy
        };
    }

    _findSliderAt(lx, ly) {
        for (let i = 0; i < this._sliders.length; i++) {
            const sl = this._sliders[i];
            if (lx >= sl.leftX - 10 && lx <= sl.rightX + 10 && Math.abs(ly - sl.trackY) <= 18) {
                return sl;
            }
        }
        return null;
    }

    _updateSliderFromLocalX(sl, lx) {
        const ratio = Math.max(0, Math.min(1, (lx - sl.leftX) / sl.trackW));
        sl.onChange(ratio);
    }

    _installInputHooks() {
        const s = this.scene;
        this._onPointerMove = (pointer) => {
            if (!this.visible) return;
            const pt = this._getLocalPoint(pointer);
            if (!pt) return;

            if (this._draggingSlider) {
                this._updateSliderFromLocalX(this._draggingSlider, pt.x);
                return;
            }

            let anyHover = false;
            this._hitZones.forEach((hz) => {
                const inside =
                    pt.x >= hz.x - hz.hw &&
                    pt.x <= hz.x + hz.hw &&
                    pt.y >= hz.y - hz.hh &&
                    pt.y <= hz.y + hz.hh;
                if (inside) anyHover = true;
                if (inside !== hz._hovered) {
                    hz._hovered = inside;
                    hz.onHover?.(inside);
                }
            });
            const overSlider = Boolean(this._findSliderAt(pt.x, pt.y));
            if (s.input?.manager?.canvas) {
                s.input.manager.canvas.style.cursor = (anyHover || overSlider) ? 'pointer' : 'default';
            }
        };

        this._onPointerDown = (pointer) => {
            if (!this.visible) return;
            const bc = this.buttonContainer;
            const bSize = 44 * this._btnScale;
            if (bc?.visible && pointer.x >= bc.x && pointer.x <= bc.x + bSize && pointer.y >= bc.y && pointer.y <= bc.y + bSize) {
                return;
            }
            const pt = this._getLocalPoint(pointer);
            if (!pt) return;

            // Clic hors de la carte : fermer proprement
            if (Math.abs(pt.x) > CARD_W * 0.5 || Math.abs(pt.y) > CARD_H * 0.5) {
                soundFX.playUiClick(false);
                this.setVisible(false);
                return;
            }

            const sl = this._findSliderAt(pt.x, pt.y);
            if (sl) {
                this._draggingSlider = sl;
                this._updateSliderFromLocalX(sl, pt.x);
                return;
            }

            for (let i = 0; i < this._hitZones.length; i++) {
                const hz = this._hitZones[i];
                if (
                    pt.x >= hz.x - hz.hw &&
                    pt.x <= hz.x + hz.hw &&
                    pt.y >= hz.y - hz.hh &&
                    pt.y <= hz.y + hz.hh
                ) {
                    hz.onClick?.();
                    return;
                }
            }
        };

        this._onPointerUp = () => {
            if (!this._draggingSlider) return;
            const released = this._draggingSlider;
            this._draggingSlider = null;
            released.onRelease?.();
        };

        this._onKeyDown = (ev) => {
            if (this.visible && ev.code === 'Escape') {
                soundFX.playUiClick(false);
                this.setVisible(false);
            }
        };

        if (s.input) {
            s.input.on('pointermove', this._onPointerMove);
            s.input.on('pointerdown', this._onPointerDown);
            s.input.on('pointerup', this._onPointerUp);
        }
        if (s.input?.keyboard) {
            s.input.keyboard.on('keydown', this._onKeyDown);
        }
    }

    toggle() {
        this.setVisible(!this.visible);
    }

    setVisible(visible) {
        const next = Boolean(visible);
        if (next === this.visible) return;
        this.visible = next;
        this._draggingSlider = null;

        if (!next && this.scene?.input?.manager?.canvas) {
            this.scene.input.manager.canvas.style.cursor = 'default';
        }

        if (next) {
            this.refresh();
            this.backdrop?.setVisible(true).setAlpha(0);
            this.container?.setVisible(true).setScale(this._modalScale * 0.84).setAlpha(0);
            this.scene.tweens.killTweensOf([this.backdrop, this.container]);
            this.scene.tweens.add({ targets: this.backdrop, alpha: 0.66, duration: 150, ease: 'Quad.easeOut' });
            this.scene.tweens.add({ targets: this.container, scaleX: this._modalScale, scaleY: this._modalScale, alpha: 1, duration: 190, ease: 'Back.easeOut' });
        } else {
            this.scene.tweens.killTweensOf([this.backdrop, this.container]);
            this.backdrop?.setVisible(false);
            this.container?.setVisible(false);
        }

        this._drawGearButton(false);
        this._onVisibilityChange?.(next);
    }

    syncVisibility(canShowButton) {
        this.buttonContainer?.setVisible(canShowButton);
        if (!canShowButton && this.visible) {
            this.setVisible(false);
        }
    }

    onResize(width, heightOrSafeInsets, maybeSafeInsets) {
        const hasHeight = typeof heightOrSafeInsets === 'number';
        const height = hasHeight ? heightOrSafeInsets : this.scene.scale.height;
        const safeInsets = hasHeight ? (maybeSafeInsets || this._safeInsets) : (heightOrSafeInsets || this._safeInsets);
        this._safeInsets = safeInsets;

        if (this.buttonContainer) {
            this.buttonContainer.setPosition(
                this._getButtonX(width, safeInsets),
                16 + safeInsets.top
            ).setScale(this._btnScale);
        }
        const cx = Math.round(width * 0.5);
        const cy = Math.round(height * 0.5);
        this.backdrop?.setPosition(cx, cy).setSize(width, height);
        this.container?.setPosition(cx, cy);
        if (this.visible) {
            this.container?.setScale(this._modalScale);
        }
    }

    refreshTextResolution(nextRes) {
        this._textResolution = nextRes;
        this._texts.forEach((txt) => applyTextResolution(txt, nextRes));
    }

    destroy() {
        const s = this.scene;
        if (s?.input) {
            if (this._onPointerMove) s.input.off('pointermove', this._onPointerMove);
            if (this._onPointerDown) s.input.off('pointerdown', this._onPointerDown);
            if (this._onPointerUp) s.input.off('pointerup', this._onPointerUp);
        }
        if (s?.input?.keyboard && this._onKeyDown) {
            s.input.keyboard.off('keydown', this._onKeyDown);
        }
        if (s?.input?.manager?.canvas) {
            s.input.manager.canvas.style.cursor = 'default';
        }
        this.buttonContainer?.destroy();
        this.backdrop?.destroy();
        this.container?.destroy();
        this.buttonContainer = null;
        this.backdrop = null;
        this.container = null;
        this._texts = [];
        this._hitZones = [];
        this._sliders = [];
        this._langBtns = [];
    }
}
