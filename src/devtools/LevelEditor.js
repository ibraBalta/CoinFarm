import Phaser from 'phaser';

export class LevelEditor {
    constructor(scene, options = {}) {
        this.scene = scene;
        this.showLauncher = options.showLauncher !== false;
        this.onQuitCallback = options.onQuit || null;
        this.isEditorActive = false;
        this.isMinimized = false;
        this.isTesting = false;
        this.isConfirmOpen = false;
        this._confirmAction = null;

        this.dragSnap = 10;

        this.testRunMs = 0;
        this.testTimerFrozen = false;
        this._wasTestingDead = false;
        this._wasTestingCompleted = false;
        this._lastTimerKey = '';

        // Sélection : null | { kind: 'platform', index } | { kind: 'spawn' } | { kind: 'goal' }
        this.selection = null;
        this.dragState = null;
        this.panState = null;
        this.savedGameLevel = null;

        this.levelData = this.createBlankLevel();

        this.overlayGraphics = scene.add.graphics();
        this.overlayGraphics.setDepth(120);

        this.injectStyles();
        if (this.showLauncher) {
            this.createLauncherButton();
        }
        this.createTopRightControls();
        this.createRunTimer();
        this.createDock();
        this.createConfirmModal();
        this.bindCanvasEvents();
    }

    snap(v) {
        return Math.round(v / this.dragSnap) * this.dragSnap;
    }

    createBlankLevel() {
        return {
            id: 1,
            name: 'Custom Stage',
            worldWidth: 1280,
            worldHeight: 720,
            theme: {
                skyTop: 0x3b0712,
                skyMid: 0x7c1618,
                skyBottom: 0xc2410c,
                spotlight: 0xfbbf24,
                floorTop: 0xc08552,
                floorTrim: 0xe6b88a,
                floorBody: 0x9c6234
            },
            spawn: { x: 30, y: 580 },
            goal: { x: 1060, y: 480 },
            platforms: [
                { x: 0, y: 580, width: 180, height: 30, type: 'block', angle: 0, z: 0 }
            ]
        };
    }

    injectStyles() {
        if (this.styleEl) return;
        this.styleEl = document.createElement('style');
        this.styleEl.textContent = `
            .le-ui, .le-ui * {
                box-sizing: border-box;
                font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
                user-select: none;
                -webkit-user-select: none;
                -moz-user-select: none;
                -ms-user-select: none;
            }
            .le-btn {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 5px;
                height: 30px;
                padding: 0 10px;
                border-radius: 7px;
                border: 1px solid rgba(148, 163, 184, 0.22);
                background: rgba(30, 41, 59, 0.92);
                color: #e2e8f0;
                font-size: 11.5px;
                font-weight: 700;
                cursor: pointer;
                white-space: nowrap;
                transition: transform 0.08s ease, background 0.14s ease, border-color 0.14s ease;
            }
            .le-btn:hover {
                background: rgba(51, 65, 85, 0.96);
                border-color: rgba(248, 250, 252, 0.35);
            }
            .le-btn:active {
                transform: scale(0.96);
            }
            .le-btn-test {
                background: #16a34a;
                border-color: #22c55e;
                color: #ffffff;
                min-width: 96px;
            }
            .le-btn-test:hover {
                background: #15803d;
            }
            .le-btn-test.is-testing {
                background: #ea580c;
                border-color: #fb923c;
            }
            .le-btn-test.is-testing:hover {
                background: #c2410c;
            }
            .le-btn-accent {
                background: rgba(217, 119, 6, 0.22);
                border-color: rgba(251, 191, 36, 0.55);
                color: #fde68a;
            }
            .le-btn-accent:hover {
                background: rgba(217, 119, 6, 0.36);
                border-color: rgba(251, 191, 36, 0.85);
            }
            .le-btn-danger {
                background: rgba(127, 29, 29, 0.72);
                border-color: rgba(248, 113, 113, 0.45);
                color: #fecaca;
            }
            .le-btn-danger:hover {
                background: rgba(185, 28, 28, 0.9);
                border-color: rgba(248, 113, 113, 0.85);
            }
            .le-btn-solid-danger {
                background: #dc2626;
                border-color: #ef4444;
                color: #ffffff;
            }
            .le-btn-solid-danger:hover {
                background: #b91c1c;
            }
            .le-btn-icon {
                width: 28px;
                height: 28px;
                padding: 0;
            }
            .le-sep {
                width: 1px;
                height: 18px;
                background: rgba(148, 163, 184, 0.22);
                margin: 0 2px;
                flex-shrink: 0;
            }
            .le-chip {
                display: inline-flex;
                align-items: center;
                gap: 5px;
                height: 28px;
                padding: 0 8px;
                border-radius: 7px;
                background: rgba(2, 6, 23, 0.55);
                border: 1px solid rgba(148, 163, 184, 0.18);
                color: #94a3b8;
                font-size: 11px;
                font-weight: 700;
            }
            .le-input {
                width: 60px;
                height: 22px;
                background: rgba(15, 23, 42, 0.95);
                border: 1px solid rgba(148, 163, 184, 0.25);
                border-radius: 5px;
                color: #f8fafc;
                font-size: 11px;
                font-weight: 700;
                font-variant-numeric: tabular-nums;
                padding: 0 4px;
                text-align: center;
                outline: none;
            }
            .le-input-map {
                width: 94px;
            }
            .le-input-coord {
                width: 80px;
            }
            .le-input-size {
                width: 66px;
            }
            .le-input:focus {
                border-color: #fbbf24;
            }
            .le-swatch {
                width: 10px;
                height: 10px;
                border-radius: 3px;
                flex-shrink: 0;
                box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.25);
            }
            .le-code-area {
                flex: 1;
                background: rgba(2, 6, 23, 0.96);
                color: #38bdf8;
                border: 1px solid rgba(56, 189, 248, 0.28);
                border-radius: 8px;
                padding: 8px;
                font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
                font-size: 11px;
                resize: vertical;
                outline: none;
                user-select: text !important;
                -webkit-user-select: text !important;
                -moz-user-select: text !important;
                -ms-user-select: text !important;
            }
        `;
        document.head.appendChild(this.styleEl);
    }

    stopUiPropagation(el) {
        ['pointerdown', 'pointermove', 'pointerup', 'mousedown', 'click', 'wheel'].forEach((evt) => {
            el.addEventListener(evt, (e) => e.stopPropagation());
        });
        el.addEventListener('keydown', (e) => {
            if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) {
                e.stopPropagation();
            }
        });
    }

    releaseFocusToGame() {
        if (document.activeElement && document.activeElement !== document.body) {
            document.activeElement.blur();
        }
        if (this.scene.game && this.scene.game.canvas) {
            this.scene.game.canvas.focus();
        }
    }

    createLauncherButton() {
        this.launcherBtn = document.createElement('button');
        this.launcherBtn.className = 'le-ui le-btn le-btn-accent';
        this.launcherBtn.textContent = '🛠️ Editor';
        this.launcherBtn.tabIndex = -1;
        Object.assign(this.launcherBtn.style, {
            position: 'fixed',
            bottom: 'max(12px, env(safe-area-inset-bottom))',
            left: 'max(12px, env(safe-area-inset-left))',
            zIndex: '99999',
            boxShadow: '0 8px 22px rgba(0, 0, 0, 0.45)'
        });

        this.launcherBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
        this.launcherBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.openEditorOnBlankMap();
        });

        document.body.appendChild(this.launcherBtn);
    }

    createTopRightControls() {
        this.topRightBar = document.createElement('div');
        this.topRightBar.className = 'le-ui';
        Object.assign(this.topRightBar.style, {
            position: 'fixed',
            top: 'max(12px, env(safe-area-inset-top))',
            right: 'max(12px, env(safe-area-inset-right))',
            zIndex: '100000',
            display: 'none',
            alignItems: 'center',
            gap: '6px',
            padding: '5px',
            borderRadius: '10px',
            backgroundColor: 'rgba(15, 23, 42, 0.9)',
            border: '1px solid rgba(148, 163, 184, 0.25)',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.45)',
            backdropFilter: 'blur(10px)'
        });

        this.stopUiPropagation(this.topRightBar);

        this.topRightBar.innerHTML = `
            <button id="le-min-btn" class="le-btn le-btn-accent" tabindex="-1">▾ Réduire</button>
            <button id="le-quit-btn" class="le-btn le-btn-danger" tabindex="-1">✕ Quitter</button>
        `;

        document.body.appendChild(this.topRightBar);

        this.topRightBar.querySelector('#le-min-btn').addEventListener('click', () => {
            this.toggleMinimize(!this.isMinimized);
        });

        this.topRightBar.querySelector('#le-quit-btn').addEventListener('click', () => {
            this.openConfirmModal({
                title: 'Quitter l’éditeur ?',
                desc: 'Les modifications non exportées seront perdues.',
                confirmLabel: 'Quitter',
                onConfirm: () => this.quitEditor()
            });
        });
    }

    createRunTimer() {
        this.timerEl = document.createElement('div');
        this.timerEl.className = 'le-ui';
        Object.assign(this.timerEl.style, {
            position: 'fixed',
            top: 'max(12px, env(safe-area-inset-top))',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: '99999',
            display: 'none',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '7px',
            minWidth: '132px',
            padding: '7px 16px',
            borderRadius: '999px',
            backgroundColor: 'rgba(15, 23, 42, 0.92)',
            border: '1.5px solid rgba(56, 189, 248, 0.78)',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(8px)',
            pointerEvents: 'none'
        });

        this.timerEl.innerHTML = `
            <span id="le-timer-icon" style="font-size:13px;line-height:1;">⏱</span>
            <span id="le-timer-val" style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:18px;font-weight:900;color:#f8fafc;font-variant-numeric:tabular-nums;letter-spacing:0.3px;">0.00 s</span>
        `;

        document.body.appendChild(this.timerEl);
    }

    createDock() {
        this.dock = document.createElement('div');
        this.dock.className = 'le-ui';
        Object.assign(this.dock.style, {
            position: 'fixed',
            bottom: 'max(10px, env(safe-area-inset-bottom))',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: '99999',
            display: 'none',
            flexDirection: 'column',
            gap: '7px',
            width: 'min(1060px, calc(100vw - 20px))',
            maxHeight: '46vh',
            overflowY: 'auto',
            padding: '9px 10px',
            backgroundColor: 'rgba(15, 23, 42, 0.92)',
            border: '1px solid rgba(251, 191, 36, 0.35)',
            borderRadius: '14px',
            boxShadow: '0 16px 40px rgba(0, 0, 0, 0.62)',
            backdropFilter: 'blur(12px)'
        });

        this.stopUiPropagation(this.dock);

        this.dock.innerHTML = `
            <!-- Ligne 1 : actions principales -->
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    <button id="le-test-btn" class="le-btn le-btn-test" tabindex="-1">▶ Tester</button>
                    <div class="le-sep"></div>
                    <button id="le-spawn-here-btn" class="le-btn" tabindex="-1" style="border-color:rgba(251,191,36,0.45);color:#fef08a;">🚩 Spawn ici</button>
                    <button id="le-goal-here-btn" class="le-btn" tabindex="-1" style="border-color:rgba(52,211,153,0.45);color:#6ee7b7;">🌀 Fin ici</button>
                    <div class="le-sep"></div>
                    <div class="le-chip">
                        <span>Map</span>
                        <input id="le-world-w" class="le-input le-input-map" type="number" step="100" min="1280" value="1280" />
                        <span>×</span>
                        <input id="le-world-h" class="le-input le-input-map" type="number" step="100" min="720" value="720" />
                    </div>
                </div>

                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    <button id="le-clear-btn" class="le-btn le-btn-danger" tabindex="-1">🆕 Vierge</button>
                    <button id="le-export-btn" class="le-btn le-btn-accent" tabindex="-1">📋 Copier JS</button>
                    <button id="le-import-btn" class="le-btn" tabindex="-1">📥 Importer</button>
                </div>
            </div>

            <!-- Ligne 2 : palette -->
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <button class="le-btn le-add-btn" data-type="block" tabindex="-1"><span class="le-swatch" style="background:#c08552;"></span>Bloc</button>
                <button class="le-btn le-add-btn" data-type="spikes" tabindex="-1"><span class="le-swatch" style="background:#f87171;"></span>Piques</button>
                <button class="le-btn le-add-btn" data-type="trampoline" tabindex="-1"><span class="le-swatch" style="background:#a855f7;"></span>Trampoline</button>
                <button class="le-btn le-add-btn" data-type="ice" tabindex="-1"><span class="le-swatch" style="background:#38bdf8;"></span>Glace</button>
                <button class="le-btn le-add-btn" data-type="chocolate" tabindex="-1"><span class="le-swatch" style="background:#8c3b1e;"></span>Chocolat</button>
            </div>

            <!-- Ligne 3 : inspecteur (affiché uniquement quand un élément est sélectionné) -->
            <div id="le-inspector" style="display:none;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:6px 8px;border-radius:9px;background:rgba(30,41,59,0.78);border:1px solid rgba(148,163,184,0.2);">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    <span id="le-sel-label" style="font-size:11px;font-weight:900;color:#fbbf24;padding-right:2px;">BLOC</span>

                    <div class="le-chip"><span>X</span><input id="le-in-x" class="le-input le-input-coord" type="number" step="1" /></div>
                    <div class="le-chip"><span>Y</span><input id="le-in-y" class="le-input le-input-coord" type="number" step="1" /></div>

                    <div id="le-plat-only" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                        <div class="le-chip"><span>L</span><input id="le-in-w" class="le-input le-input-size" type="number" step="10" min="10" /></div>
                        <div class="le-chip"><span>H</span><input id="le-in-h" class="le-input le-input-size" type="number" step="10" min="10" /></div>
                        <div class="le-chip"><span>°</span><input id="le-in-angle" class="le-input" type="number" step="15" style="width:56px;" /></div>

                        <div class="le-chip" style="gap:3px;">
                            <span>Z</span>
                            <button id="le-z-down" class="le-btn le-btn-icon" tabindex="-1" style="width:20px;height:20px;font-size:10px;border-radius:4px;">−</button>
                            <input id="le-in-z" class="le-input" type="number" step="1" style="width:48px;" />
                            <button id="le-z-up" class="le-btn le-btn-icon" tabindex="-1" style="width:20px;height:20px;font-size:10px;border-radius:4px;">+</button>
                        </div>

                        <div id="le-bounce-wrap" class="le-chip" style="display:none;color:#d8b4fe;gap:6px;">
                            <span>Rebond</span>
                            <input id="le-in-bounce" type="range" min="650" max="1650" step="25" value="1050" style="width:76px;cursor:pointer;accent-color:#a855f7;" />
                            <span id="le-bounce-txt" style="min-width:30px;text-align:right;">1050</span>
                        </div>
                    </div>
                </div>

                <div style="display:flex;align-items:center;gap:5px;">
                    <button id="le-dup-btn" class="le-btn le-btn-icon" tabindex="-1" title="Dupliquer">⧉</button>
                    <button id="le-del-btn" class="le-btn le-btn-icon le-btn-danger" tabindex="-1" title="Supprimer">🗑</button>
                </div>
            </div>

            <!-- Tiroir import / export -->
            <div id="le-io-drawer" style="display:none;flex-direction:column;gap:5px;">
                <div style="display:flex;gap:6px;align-items:stretch;">
                    <textarea id="le-code-area" class="le-code-area" rows="3" placeholder="Colle le code JS d’un niveau ici..."></textarea>
                    <div style="display:flex;flex-direction:column;gap:5px;">
                        <button id="le-apply-import" class="le-btn" tabindex="-1" style="background:#0284c7;border-color:#38bdf8;color:#fff;flex:1;">Charger</button>
                        <button id="le-io-close" class="le-btn" tabindex="-1" style="height:26px;">Fermer</button>
                    </div>
                </div>
                <span id="le-io-status" style="display:none;font-size:11px;font-weight:700;color:#fca5a5;"></span>
            </div>
        `;

        document.body.appendChild(this.dock);
        this.bindDockEvents();
    }

    createConfirmModal() {
        this.confirmModal = document.createElement('div');
        this.confirmModal.className = 'le-ui';
        Object.assign(this.confirmModal.style, {
            position: 'fixed',
            inset: '0',
            zIndex: '100001',
            display: 'none',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            backgroundColor: 'rgba(2, 6, 23, 0.62)',
            backdropFilter: 'blur(4px)'
        });

        this.stopUiPropagation(this.confirmModal);

        this.confirmModal.innerHTML = `
            <div style="width:min(340px, 100%);padding:16px 18px;border-radius:14px;background:rgba(15,23,42,0.98);border:1px solid rgba(251,191,36,0.45);box-shadow:0 20px 50px rgba(0,0,0,0.65);display:flex;flex-direction:column;gap:12px;">
                <div style="display:flex;flex-direction:column;gap:4px;">
                    <span id="le-confirm-title" style="font-size:15px;font-weight:800;color:#f8fafc;">Confirmer</span>
                    <span id="le-confirm-desc" style="font-size:12px;color:#94a3b8;line-height:1.4;"></span>
                </div>
                <div style="display:flex;justify-content:flex-end;gap:8px;">
                    <button id="le-confirm-cancel" class="le-btn" tabindex="-1">Annuler</button>
                    <button id="le-confirm-ok" class="le-btn le-btn-solid-danger" tabindex="-1">Confirmer</button>
                </div>
            </div>
        `;

        document.body.appendChild(this.confirmModal);

        this.confirmModal.querySelector('#le-confirm-cancel').addEventListener('click', () => {
            this.closeConfirmModal();
        });

        this.confirmModal.querySelector('#le-confirm-ok').addEventListener('click', () => {
            const action = this._confirmAction;
            this.closeConfirmModal();
            if (typeof action === 'function') action();
        });

        this.confirmModal.addEventListener('click', (e) => {
            if (e.target === this.confirmModal) this.closeConfirmModal();
        });
    }

    openConfirmModal({ title, desc, confirmLabel = 'Confirmer', onConfirm }) {
        this.isConfirmOpen = true;
        this._confirmAction = onConfirm;
        this.confirmModal.querySelector('#le-confirm-title').textContent = title;
        this.confirmModal.querySelector('#le-confirm-desc').textContent = desc;
        this.confirmModal.querySelector('#le-confirm-ok').textContent = confirmLabel;
        this.confirmModal.style.display = 'flex';
    }

    closeConfirmModal() {
        this.isConfirmOpen = false;
        this._confirmAction = null;
        this.confirmModal.style.display = 'none';
        this.releaseFocusToGame();
    }

    formatTimer(ms) {
        const safeMs = Math.max(0, ms);
        const totalSec = safeMs / 1000;
        if (totalSec >= 60) {
            const mins = Math.floor(totalSec / 60);
            const secs = (totalSec - mins * 60).toFixed(2).padStart(5, '0');
            return `${mins}:${secs}`;
        }
        return `${totalSec.toFixed(2)} s`;
    }

    resetTestTimer() {
        this.testRunMs = 0;
        this.testTimerFrozen = false;
        this._renderTimer(false);
    }

    _renderTimer(isCompleted) {
        const key = `${isCompleted ? 1 : 0}:${Math.floor(this.testRunMs / 10)}`;
        if (key === this._lastTimerKey) return;
        this._lastTimerKey = key;

        const iconEl = this.timerEl.querySelector('#le-timer-icon');
        const valEl = this.timerEl.querySelector('#le-timer-val');
        valEl.textContent = this.formatTimer(this.testRunMs);

        if (isCompleted) {
            this.timerEl.style.borderColor = 'rgba(52, 211, 153, 0.95)';
            iconEl.textContent = '✓';
            valEl.style.color = '#34d399';
        } else {
            this.timerEl.style.borderColor = 'rgba(56, 189, 248, 0.78)';
            iconEl.textContent = '⏱';
            valEl.style.color = '#f8fafc';
        }
    }

    getCameraCenterWorld() {
        const cam = this.scene.cameras.main;
        const pt = cam.getWorldPoint(cam.x + cam.width * 0.5, cam.y + cam.height * 0.5);
        return {
            x: Phaser.Math.Clamp(this.snap(pt.x), 0, this.levelData.worldWidth),
            y: Phaser.Math.Clamp(this.snap(pt.y), 0, this.levelData.worldHeight)
        };
    }

    placeSpawnHere() {
        if (this.isTesting) this.setTestingMode(false);
        this.scene.cameras.main.stopFollow();
        const pos = this.getCameraCenterWorld();
        this.levelData.spawn = { x: pos.x, y: pos.y };
        this.selection = { kind: 'spawn' };
        this.applyToScene(true);
        this.refreshInspector();
        this.releaseFocusToGame();
    }

    placeGoalHere() {
        if (this.isTesting) this.setTestingMode(false);
        this.scene.cameras.main.stopFollow();
        const pos = this.getCameraCenterWorld();
        this.levelData.goal = { x: pos.x, y: pos.y };
        this.selection = { kind: 'goal' };
        this.applyToScene(false);
        this.refreshInspector();
        this.releaseFocusToGame();
    }

    openEditorOnBlankMap() {
        if (!this.savedGameLevel && this.scene.currentLevelData) {
            this.savedGameLevel = JSON.parse(JSON.stringify(this.scene.currentLevelData));
        }

        this.isEditorActive = true;
        this.isMinimized = false;
        if (this.launcherBtn) this.launcherBtn.style.display = 'none';
        this.topRightBar.style.display = 'flex';
        this.topRightBar.querySelector('#le-min-btn').textContent = '▾ Réduire';
        this.dock.style.display = 'flex';

        this.levelData = this.createBlankLevel();
        this.dock.querySelector('#le-world-w').value = this.levelData.worldWidth;
        this.dock.querySelector('#le-world-h').value = this.levelData.worldHeight;
        this.selection = null;
        this.setTestingMode(false);
        this.refreshInspector();
        this.releaseFocusToGame();
    }

    quitEditor() {
        this.closeConfirmModal();
        this.isEditorActive = false;
        this.isMinimized = false;
        this.isTesting = false;
        this.selection = null;
        this.dragState = null;
        this.panState = null;

        this.overlayGraphics.clear();
        this.dock.style.display = 'none';
        this.topRightBar.style.display = 'none';
        this.timerEl.style.display = 'none';
        this.resetTestTimer();
        if (this.launcherBtn) this.launcherBtn.style.display = 'inline-flex';

        this.scene.physics.world.isPaused = false;

        if (this.savedGameLevel) {
            const restored = JSON.parse(JSON.stringify(this.savedGameLevel));
            this.savedGameLevel = null;
            this.scene.rebuildLevelFromEditor(restored, true);
            this.scene.setupCamera(restored);
        }

        if (this.onQuitCallback) {
            this.onQuitCallback();
        }

        this.releaseFocusToGame();
    }

    toggleMinimize(minimize) {
        this.isMinimized = minimize;
        const minBtn = this.topRightBar.querySelector('#le-min-btn');
        if (minimize) {
            this.dock.style.display = 'none';
            minBtn.textContent = '▴ Éditeur';
        } else {
            this.dock.style.display = 'flex';
            minBtn.textContent = '▾ Réduire';
        }
        this.releaseFocusToGame();
    }

    setTestingMode(testing) {
        this.isTesting = testing;
        const btn = this.dock.querySelector('#le-test-btn');
        this.scene.physics.world.isPaused = !testing;
        this._wasTestingDead = false;
        this._wasTestingCompleted = false;

        if (testing) {
            this.selection = null;
            this.refreshInspector();
            btn.textContent = '⏸ Éditer';
            btn.classList.add('is-testing');
            this.applyToScene(true);
            this.scene.setupCamera(this.levelData);
            this.resetTestTimer();
            this.timerEl.style.display = 'flex';
        } else {
            btn.textContent = '▶ Tester';
            btn.classList.remove('is-testing');
            this.timerEl.style.display = 'none';
            this.resetTestTimer();
            this.scene.cameras.main.stopFollow();
            this.applyToScene(true);
        }

        this.releaseFocusToGame();
    }

    sortPlatformsByZ() {
        const selectedObj = this.selection?.kind === 'platform'
            ? this.levelData.platforms[this.selection.index]
            : null;

        this.levelData.platforms.sort((a, b) => (a.z || 0) - (b.z || 0));

        if (selectedObj) {
            const newIndex = this.levelData.platforms.indexOf(selectedObj);
            this.selection = newIndex >= 0 ? { kind: 'platform', index: newIndex } : null;
        }
    }

    setSelectedZ(newZ) {
        if (this.selection?.kind !== 'platform') return;
        const p = this.levelData.platforms[this.selection.index];
        if (!p) return;

        p.z = Math.round(Number(newZ) || 0);
        this.sortPlatformsByZ();
        this.applyToScene();
        this.refreshInspector();
    }

    showIoStatus(message, isError = true) {
        const statusEl = this.dock.querySelector('#le-io-status');
        statusEl.textContent = message;
        statusEl.style.color = isError ? '#fca5a5' : '#6ee7b7';
        statusEl.style.display = message ? 'block' : 'none';
    }

    bindDockEvents() {
        const $ = (sel) => this.dock.querySelector(sel);

        $('#le-test-btn').addEventListener('click', () => {
            this.setTestingMode(!this.isTesting);
        });

        $('#le-spawn-here-btn').addEventListener('click', () => this.placeSpawnHere());
        $('#le-goal-here-btn').addEventListener('click', () => this.placeGoalHere());

        $('#le-clear-btn').addEventListener('click', () => {
            this.openConfirmModal({
                title: 'Réinitialiser la map ?',
                desc: 'Tout le niveau actuel sera remplacé par une map vierge.',
                confirmLabel: 'Remettre à zéro',
                onConfirm: () => {
                    this.levelData = this.createBlankLevel();
                    this.selection = null;
                    $('#le-world-w').value = this.levelData.worldWidth;
                    $('#le-world-h').value = this.levelData.worldHeight;
                    this.setTestingMode(false);
                    this.refreshInspector();
                }
            });
        });

        $('#le-world-w').addEventListener('change', (e) => {
            this.levelData.worldWidth = Math.max(1280, Number(e.target.value) || 1280);
            this.applyToScene();
        });

        $('#le-world-h').addEventListener('change', (e) => {
            this.levelData.worldHeight = Math.max(720, Number(e.target.value) || 720);
            this.applyToScene();
        });

        this.dock.querySelectorAll('.le-add-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                if (this.isTesting) this.setTestingMode(false);
                this.addPlatform(btn.dataset.type);
                this.releaseFocusToGame();
            });
        });

        // X / Y basés sur le centre pour les plateformes
        $('#le-in-x').addEventListener('input', (e) => {
            const val = Math.round(Number(e.target.value) || 0);
            if (!this.selection) return;
            if (this.selection.kind === 'spawn') {
                this.levelData.spawn.x = val;
                this.applyToScene(true);
            } else if (this.selection.kind === 'goal' && this.levelData.goal) {
                this.levelData.goal.x = val;
                this.applyToScene();
            } else if (this.selection.kind === 'platform') {
                const p = this.levelData.platforms[this.selection.index];
                p.x = Math.round(val - p.width / 2);
                this.applyToScene();
            }
        });

        $('#le-in-y').addEventListener('input', (e) => {
            const val = Math.round(Number(e.target.value) || 0);
            if (!this.selection) return;
            if (this.selection.kind === 'spawn') {
                this.levelData.spawn.y = val;
                this.applyToScene(true);
            } else if (this.selection.kind === 'goal' && this.levelData.goal) {
                this.levelData.goal.y = val;
                this.applyToScene();
            } else if (this.selection.kind === 'platform') {
                const p = this.levelData.platforms[this.selection.index];
                p.y = Math.round(val - p.height / 2);
                this.applyToScene();
            }
        });

        // Redimensionnement depuis l'inspecteur en gardant le centre fixe
        $('#le-in-w').addEventListener('input', (e) => {
            if (this.selection?.kind !== 'platform') return;
            const p = this.levelData.platforms[this.selection.index];
            const cx = p.x + p.width / 2;
            p.width = Math.max(10, Number(e.target.value) || 10);
            p.x = Math.round(cx - p.width / 2);
            this.applyToScene();
        });

        $('#le-in-h').addEventListener('input', (e) => {
            if (this.selection?.kind !== 'platform') return;
            const p = this.levelData.platforms[this.selection.index];
            const cy = p.y + p.height / 2;
            p.height = Math.max(10, Number(e.target.value) || 10);
            p.y = Math.round(cy - p.height / 2);
            this.applyToScene();
        });

        $('#le-in-angle').addEventListener('input', (e) => {
            if (this.selection?.kind !== 'platform') return;
            this.levelData.platforms[this.selection.index].angle = ((Number(e.target.value) || 0) % 360 + 360) % 360;
            this.applyToScene();
        });

        $('#le-in-z').addEventListener('input', (e) => {
            this.setSelectedZ(e.target.value);
        });

        $('#le-z-down').addEventListener('click', () => {
            if (this.selection?.kind !== 'platform') return;
            const currentZ = this.levelData.platforms[this.selection.index].z || 0;
            this.setSelectedZ(currentZ - 1);
            this.releaseFocusToGame();
        });

        $('#le-z-up').addEventListener('click', () => {
            if (this.selection?.kind !== 'platform') return;
            const currentZ = this.levelData.platforms[this.selection.index].z || 0;
            this.setSelectedZ(currentZ + 1);
            this.releaseFocusToGame();
        });

        $('#le-in-bounce').addEventListener('input', (e) => {
            if (this.selection?.kind !== 'platform') return;
            const val = Number(e.target.value);
            $('#le-bounce-txt').textContent = val;
            this.levelData.platforms[this.selection.index].bounceForce = -val;
            this.applyToScene();
        });

        $('#le-dup-btn').addEventListener('click', () => {
            this.duplicateSelected();
            this.releaseFocusToGame();
        });

        $('#le-del-btn').addEventListener('click', () => {
            this.deleteSelected();
            this.releaseFocusToGame();
        });

        $('#le-export-btn').addEventListener('click', async () => {
            const code = `export const LEVEL_CUSTOM = ${JSON.stringify(this.levelData, null, 2)};`;
            const drawer = $('#le-io-drawer');
            const area = $('#le-code-area');
            drawer.style.display = 'flex';
            area.value = code;
            area.select();
            try {
                await navigator.clipboard.writeText(code);
                $('#le-export-btn').textContent = '✅ Copié';
                this.showIoStatus('Code copié dans le presse-papiers.', false);
                setTimeout(() => { $('#le-export-btn').textContent = '📋 Copier JS'; }, 1600);
            } catch {
                this.showIoStatus('Sélectionne le texte et copie manuellement.', false);
            }
        });

        $('#le-import-btn').addEventListener('click', () => {
            const drawer = $('#le-io-drawer');
            const opening = drawer.style.display === 'none';
            drawer.style.display = opening ? 'flex' : 'none';
            if (opening) this.showIoStatus('');
        });

        $('#le-io-close').addEventListener('click', () => {
            $('#le-io-drawer').style.display = 'none';
            this.showIoStatus('');
            this.releaseFocusToGame();
        });

        $('#le-apply-import').addEventListener('click', () => {
            const raw = $('#le-code-area').value.trim();
            if (!raw) return;
            try {
                const match = raw.match(/\{[\s\S]*\}/);
                if (!match) throw new Error('Objet invalide');
                const parsed = new Function(`return (${match[0]});`)();
                if (!parsed || !Array.isArray(parsed.platforms)) {
                    throw new Error('Tableau platforms manquant');
                }
                parsed.platforms = parsed.platforms.map((p) => ({ ...p, z: Number(p.z) || 0 }));
                this.levelData = parsed;
                this.selection = null;
                this.sortPlatformsByZ();
                $('#le-world-w').value = parsed.worldWidth || 1280;
                $('#le-world-h').value = parsed.worldHeight || 720;
                this.showIoStatus('Niveau chargé.', false);
                this.setTestingMode(false);
                this.refreshInspector();
            } catch (err) {
                this.showIoStatus(`Format invalide : ${err.message}`, true);
            }
        });
    }

    addPlatform(type) {
        const center = this.getCameraCenterWorld();
        const presets = {
            block: { width: 180, height: 30, type: 'block', angle: 0, z: 0 },
            spikes: { width: 120, height: 30, type: 'spikes', angle: 0, z: 0 },
            trampoline: { width: 180, height: 30, type: 'trampoline', bounceForce: -1050, angle: 0, z: 0 },
            ice: { width: 180, height: 30, type: 'ice', angle: 0, z: 0 },
            chocolate: { width: 180, height: 30, type: 'chocolate', angle: 0, z: 0 }
        };

        const preset = presets[type] || presets.block;
        const x = Math.round(center.x - preset.width * 0.5);
        const y = Math.round(center.y - preset.height * 0.5);

        this.levelData.platforms.push({ x, y, ...preset });
        this.selection = { kind: 'platform', index: this.levelData.platforms.length - 1 };
        this.sortPlatformsByZ();
        this.applyToScene();
        this.refreshInspector();
    }

    duplicateSelected() {
        if (this.selection?.kind !== 'platform') return;
        const src = this.levelData.platforms[this.selection.index];
        this.levelData.platforms.push({ ...src, x: src.x + 20, y: src.y - 20, z: src.z || 0 });
        this.selection = { kind: 'platform', index: this.levelData.platforms.length - 1 };
        this.sortPlatformsByZ();
        this.applyToScene();
        this.refreshInspector();
    }

    deleteSelected() {
        if (!this.selection) return;
        if (this.selection.kind === 'platform') {
            this.levelData.platforms.splice(this.selection.index, 1);
            this.selection = null;
            this.applyToScene();
            this.refreshInspector();
        } else if (this.selection.kind === 'goal') {
            this.levelData.goal = null;
            this.selection = null;
            this.applyToScene();
            this.refreshInspector();
        }
    }

    worldToLocal(wx, wy, p) {
        const cx = p.x + p.width / 2;
        const cy = p.y + p.height / 2;
        const rad = -Phaser.Math.DegToRad(p.angle || 0);
        const dx = wx - cx;
        const dy = wy - cy;
        return {
            x: dx * Math.cos(rad) - dy * Math.sin(rad),
            y: dx * Math.sin(rad) + dy * Math.cos(rad)
        };
    }

    localToWorld(lx, ly, p) {
        const cx = p.x + p.width / 2;
        const cy = p.y + p.height / 2;
        const rad = Phaser.Math.DegToRad(p.angle || 0);
        return {
            x: cx + lx * Math.cos(rad) - ly * Math.sin(rad),
            y: cy + lx * Math.sin(rad) + ly * Math.cos(rad)
        };
    }

    findPlatformAt(wx, wy) {
        for (let i = this.levelData.platforms.length - 1; i >= 0; i--) {
            const p = this.levelData.platforms[i];
            const local = this.worldToLocal(wx, wy, p);
            if (Math.abs(local.x) <= p.width / 2 && Math.abs(local.y) <= p.height / 2) {
                return i;
            }
        }
        return -1;
    }

    hitTestSpawn(wx, wy) {
        if (!this.levelData.spawn) return false;
        const dx = wx - this.levelData.spawn.x;
        const dy = wy - (this.levelData.spawn.y - 30);
        return Math.hypot(dx, dy) <= 34;
    }

    hitTestGoal(wx, wy) {
        if (!this.levelData.goal) return false;
        const dx = wx - this.levelData.goal.x;
        const dy = wy - this.levelData.goal.y;
        return Math.hypot(dx, dy) <= 42;
    }

    getLocalHandles(p) {
        const hw = p.width / 2;
        const hh = p.height / 2;
        return [
            { id: 'nw', lx: -hw, ly: -hh },
            { id: 'n', lx: 0, ly: -hh },
            { id: 'ne', lx: hw, ly: -hh },
            { id: 'e', lx: hw, ly: 0 },
            { id: 'se', lx: hw, ly: hh },
            { id: 's', lx: 0, ly: hh },
            { id: 'sw', lx: -hw, ly: hh },
            { id: 'w', lx: -hw, ly: 0 }
        ];
    }

    hitTestHandle(wx, wy, p) {
        const local = this.worldToLocal(wx, wy, p);
        for (const h of this.getLocalHandles(p)) {
            if (Math.abs(local.x - h.lx) <= 9 && Math.abs(local.y - h.ly) <= 9) {
                return h.id;
            }
        }
        return null;
    }

    bindCanvasEvents() {
        this.scene.input.mouse.disableContextMenu();

        this.onPointerDown = (pointer) => {
            if (!this.isEditorActive || this.isTesting || this.isConfirmOpen) return;

            this.releaseFocusToGame();

            if (pointer.rightButtonDown()) {
                const cam = this.scene.cameras.main;
                this.panState = {
                    startX: pointer.x,
                    startY: pointer.y,
                    scrollX: cam.scrollX,
                    scrollY: cam.scrollY
                };
                return;
            }

            const worldPt = this.scene.cameras.main.getWorldPoint(pointer.x, pointer.y);

            if (this.selection?.kind === 'platform' && this.levelData.platforms[this.selection.index]) {
                const p = this.levelData.platforms[this.selection.index];
                const handle = this.hitTestHandle(worldPt.x, worldPt.y, p);
                if (handle) {
                    this.dragState = {
                        mode: 'resize',
                        handle,
                        startWorldX: worldPt.x,
                        startWorldY: worldPt.y,
                        orig: { ...p }
                    };
                    return;
                }
            }

            if (this.hitTestSpawn(worldPt.x, worldPt.y)) {
                this.selection = { kind: 'spawn' };
                this.dragState = {
                    mode: 'move-spawn',
                    startWorldX: worldPt.x,
                    startWorldY: worldPt.y,
                    origX: this.levelData.spawn.x,
                    origY: this.levelData.spawn.y
                };
                this.refreshInspector();
                return;
            }

            if (this.hitTestGoal(worldPt.x, worldPt.y)) {
                this.selection = { kind: 'goal' };
                this.dragState = {
                    mode: 'move-goal',
                    startWorldX: worldPt.x,
                    startWorldY: worldPt.y,
                    origX: this.levelData.goal.x,
                    origY: this.levelData.goal.y
                };
                this.refreshInspector();
                return;
            }

            const idx = this.findPlatformAt(worldPt.x, worldPt.y);
            if (idx >= 0) {
                this.selection = { kind: 'platform', index: idx };
                const p = this.levelData.platforms[idx];
                this.dragState = {
                    mode: 'move-platform',
                    startWorldX: worldPt.x,
                    startWorldY: worldPt.y,
                    origCx: p.x + p.width / 2,
                    origCy: p.y + p.height / 2
                };
            } else {
                this.selection = null;
            }

            this.refreshInspector();
        };

        this.onPointerMove = (pointer) => {
            if (!this.isEditorActive || this.isTesting || this.isConfirmOpen) return;

            if (this.panState) {
                const cam = this.scene.cameras.main;
                cam.stopFollow();
                cam.scrollX = Phaser.Math.Clamp(
                    this.panState.scrollX - (pointer.x - this.panState.startX),
                    0,
                    Math.max(0, this.levelData.worldWidth - cam.width)
                );
                cam.scrollY = Phaser.Math.Clamp(
                    this.panState.scrollY - (pointer.y - this.panState.startY),
                    0,
                    Math.max(0, this.levelData.worldHeight - cam.height)
                );
                return;
            }

            if (!this.dragState || !this.selection) return;
            const worldPt = this.scene.cameras.main.getWorldPoint(pointer.x, pointer.y);

            if (this.dragState.mode === 'move-spawn') {
                const dx = this.snap(worldPt.x - this.dragState.startWorldX);
                const dy = this.snap(worldPt.y - this.dragState.startWorldY);
                const nx = this.dragState.origX + dx;
                const ny = this.dragState.origY + dy;
                if (nx === this.levelData.spawn.x && ny === this.levelData.spawn.y) return;
                this.levelData.spawn.x = nx;
                this.levelData.spawn.y = ny;
                this.applyToScene(true);
                this.refreshInspector();
                return;
            }

            if (this.dragState.mode === 'move-goal' && this.levelData.goal) {
                const dx = this.snap(worldPt.x - this.dragState.startWorldX);
                const dy = this.snap(worldPt.y - this.dragState.startWorldY);
                const nx = this.dragState.origX + dx;
                const ny = this.dragState.origY + dy;
                if (nx === this.levelData.goal.x && ny === this.levelData.goal.y) return;
                this.levelData.goal.x = nx;
                this.levelData.goal.y = ny;
                this.applyToScene(false);
                this.refreshInspector();
                return;
            }

            if (this.selection.kind !== 'platform') return;
            const p = this.levelData.platforms[this.selection.index];
            if (!p) return;

            if (this.dragState.mode === 'move-platform') {
                const dx = this.snap(worldPt.x - this.dragState.startWorldX);
                const dy = this.snap(worldPt.y - this.dragState.startWorldY);
                const nx = Math.round((this.dragState.origCx + dx) - p.width / 2);
                const ny = Math.round((this.dragState.origCy + dy) - p.height / 2);
                if (nx === p.x && ny === p.y) return;
                p.x = nx;
                p.y = ny;
            } else if (this.dragState.mode === 'resize') {
                const o = this.dragState.orig;
                const h = this.dragState.handle;
                const startLocal = this.worldToLocal(this.dragState.startWorldX, this.dragState.startWorldY, o);
                const currLocal = this.worldToLocal(worldPt.x, worldPt.y, o);
                const dx = this.snap(currLocal.x - startLocal.x);
                const dy = this.snap(currLocal.y - startLocal.y);

                let newW = o.width;
                let newH = o.height;
                let shiftLocalX = 0;
                let shiftLocalY = 0;

                if (h.includes('e')) {
                    newW = Math.max(10, o.width + dx);
                    shiftLocalX = (newW - o.width) / 2;
                }
                if (h.includes('w')) {
                    newW = Math.max(10, o.width - dx);
                    shiftLocalX = -(newW - o.width) / 2;
                }
                if (h.includes('s')) {
                    newH = Math.max(10, o.height + dy);
                    shiftLocalY = (newH - o.height) / 2;
                }
                if (h.includes('n')) {
                    newH = Math.max(10, o.height - dy);
                    shiftLocalY = -(newH - o.height) / 2;
                }

                const newCenter = this.localToWorld(shiftLocalX, shiftLocalY, o);
                const newX = Math.round(newCenter.x - newW / 2);
                const newY = Math.round(newCenter.y - newH / 2);

                if (newW === p.width && newH === p.height && newX === p.x && newY === p.y) return;

                p.width = newW;
                p.height = newH;
                p.x = newX;
                p.y = newY;
            }

            this.applyToScene();
            this.refreshInspector();
        };

        this.onPointerUp = () => {
            this.dragState = null;
            this.panState = null;
        };

        this.onWheel = (pointer, gameObjects, deltaX, deltaY) => {
            if (!this.isEditorActive || this.isTesting || this.isConfirmOpen) return;

            const worldPt = this.scene.cameras.main.getWorldPoint(pointer.x, pointer.y);
            const hoveredIdx = this.findPlatformAt(worldPt.x, worldPt.y);

            if (hoveredIdx >= 0) {
                this.selection = { kind: 'platform', index: hoveredIdx };
            }

            if (this.selection?.kind !== 'platform') return;
            const p = this.levelData.platforms[this.selection.index];
            if (!p) return;

            const step = pointer.event?.shiftKey ? 5 : 15;
            const dir = deltaY > 0 ? 1 : -1;
            p.angle = (((p.angle || 0) + dir * step) % 360 + 360) % 360;

            this.applyToScene();
            this.refreshInspector();
        };

        this.onKeyDown = (e) => {
            if (!this.isEditorActive || this.isConfirmOpen) return;
            if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return;

            if (this.isTesting) {
                if (e.key === 'r' || e.key === 'R') {
                    this.resetTestTimer();
                }
                return;
            }

            if (e.key === 'Delete' || e.key === 'Backspace') {
                this.deleteSelected();
                return;
            }

            if (!this.selection) return;

            const moveMap = {
                ArrowLeft: [-1, 0],
                ArrowRight: [1, 0],
                ArrowUp: [0, -1],
                ArrowDown: [0, 1]
            };

            const delta = moveMap[e.key];
            if (!delta) return;

            e.preventDefault();
            e.stopPropagation();

            const step = e.shiftKey ? 10 : 1;
            const dx = delta[0] * step;
            const dy = delta[1] * step;

            if (this.selection.kind === 'platform') {
                const p = this.levelData.platforms[this.selection.index];
                if (!p) return;
                p.x += dx;
                p.y += dy;
                this.applyToScene();
                this.refreshInspector();
            } else if (this.selection.kind === 'spawn') {
                this.levelData.spawn.x += dx;
                this.levelData.spawn.y += dy;
                this.applyToScene(true);
                this.refreshInspector();
            } else if (this.selection.kind === 'goal' && this.levelData.goal) {
                this.levelData.goal.x += dx;
                this.levelData.goal.y += dy;
                this.applyToScene(false);
                this.refreshInspector();
            }
        };

        this.scene.input.on('pointerdown', this.onPointerDown);
        this.scene.input.on('pointermove', this.onPointerMove);
        this.scene.input.on('pointerup', this.onPointerUp);
        this.scene.input.on('wheel', this.onWheel);
        window.addEventListener('keydown', this.onKeyDown, { capture: true });
    }

    refreshInspector() {
        const $ = (sel) => this.dock.querySelector(sel);
        const inspector = $('#le-inspector');
        const platOnly = $('#le-plat-only');
        const dupBtn = $('#le-dup-btn');
        const delBtn = $('#le-del-btn');

        if (!this.selection) {
            inspector.style.display = 'none';
            return;
        }

        inspector.style.display = 'flex';

        if (this.selection.kind === 'spawn') {
            platOnly.style.display = 'none';
            dupBtn.style.display = 'none';
            delBtn.style.display = 'none';
            $('#le-sel-label').textContent = '🚩 SPAWN';
            $('#le-in-x').value = this.levelData.spawn.x;
            $('#le-in-y').value = this.levelData.spawn.y;
            return;
        }

        if (this.selection.kind === 'goal' && this.levelData.goal) {
            platOnly.style.display = 'none';
            dupBtn.style.display = 'none';
            delBtn.style.display = 'inline-flex';
            $('#le-sel-label').textContent = '🌀 FIN';
            $('#le-in-x').value = this.levelData.goal.x;
            $('#le-in-y').value = this.levelData.goal.y;
            return;
        }

        const p = this.levelData.platforms[this.selection.index];
        if (!p) {
            this.selection = null;
            this.refreshInspector();
            return;
        }

        platOnly.style.display = 'flex';
        dupBtn.style.display = 'inline-flex';
        delBtn.style.display = 'inline-flex';
        $('#le-sel-label').textContent = p.type.toUpperCase();
        $('#le-in-x').value = Math.round(p.x + p.width / 2);
        $('#le-in-y').value = Math.round(p.y + p.height / 2);
        $('#le-in-w').value = p.width;
        $('#le-in-h').value = p.height;
        $('#le-in-angle').value = p.angle || 0;
        $('#le-in-z').value = p.z || 0;

        $('#le-bounce-wrap').style.display = p.type === 'trampoline' ? 'inline-flex' : 'none';
        if (p.type === 'trampoline') {
            const absForce = Math.abs(p.bounceForce || 1050);
            $('#le-in-bounce').value = absForce;
            $('#le-bounce-txt').textContent = absForce;
        }
    }

    applyToScene(resetPlayer = false) {
        if (this.scene.rebuildLevelFromEditor) {
            this.scene.rebuildLevelFromEditor(this.levelData, resetPlayer);
        }
    }

    update(deltaMs) {
        this.overlayGraphics.clear();
        if (!this.isEditorActive) return;

        if (this.isTesting) {
            const dt = Math.min(Math.max(Number.isFinite(deltaMs) ? deltaMs : (this.scene.game?.loop?.delta || 0), 0), 50);
            const isDead = Boolean(this.scene.isDead);
            const isCompleted = Boolean(this.scene.levelCompleted);
            const fellOut = Boolean(this.scene.player && this.scene.player.y > this.levelData.worldHeight + 90);
            const touchReset = Boolean(this.scene.hud?.touchInput?.respawnJustPressed);

            if ((this._wasTestingDead && !isDead) || (this._wasTestingCompleted && !isCompleted) || fellOut || touchReset) {
                this.resetTestTimer();
            } else if (isCompleted) {
                this.testTimerFrozen = true;
            } else if (!isDead && !this.testTimerFrozen && !this.scene.physics.world.isPaused) {
                this.testRunMs += dt;
            }

            this._wasTestingDead = isDead;
            this._wasTestingCompleted = isCompleted;
            this._renderTimer(isCompleted);
            return;
        }

        if (this.levelData.spawn) {
            const { x, y } = this.levelData.spawn;
            const isSpawnSel = this.selection?.kind === 'spawn';
            this.overlayGraphics.lineStyle(isSpawnSel ? 3 : 2, isSpawnSel ? 0xffffff : 0xfbbf24, 0.95);
            this.overlayGraphics.strokeCircle(x, y - 32, 24);
            this.overlayGraphics.beginPath();
            this.overlayGraphics.moveTo(x - 14, y);
            this.overlayGraphics.lineTo(x + 14, y);
            this.overlayGraphics.strokePath();
        }

        if (this.levelData.goal && this.selection?.kind === 'goal') {
            const { x, y } = this.levelData.goal;
            this.overlayGraphics.lineStyle(3, 0x34d399, 1);
            this.overlayGraphics.strokeCircle(x, y, 42);
        }

        if (this.selection?.kind !== 'platform') return;
        const p = this.levelData.platforms[this.selection.index];
        if (!p) return;

        const corners = [
            this.localToWorld(-p.width / 2, -p.height / 2, p),
            this.localToWorld(p.width / 2, -p.height / 2, p),
            this.localToWorld(p.width / 2, p.height / 2, p),
            this.localToWorld(-p.width / 2, p.height / 2, p)
        ];

        this.overlayGraphics.lineStyle(2, 0xfef08a, 1);
        this.overlayGraphics.beginPath();
        this.overlayGraphics.moveTo(corners[0].x, corners[0].y);
        for (let i = 1; i < corners.length; i++) {
            this.overlayGraphics.lineTo(corners[i].x, corners[i].y);
        }
        this.overlayGraphics.closePath();
        this.overlayGraphics.strokePath();

        // Point de repère au centre de l'objet
        const cx = p.x + p.width / 2;
        const cy = p.y + p.height / 2;
        this.overlayGraphics.fillStyle(0xfbbf24, 0.95);
        this.overlayGraphics.fillCircle(cx, cy, 3);

        this.getLocalHandles(p).forEach((h) => {
            const wp = this.localToWorld(h.lx, h.ly, p);
            this.overlayGraphics.fillStyle(0xffffff, 1);
            this.overlayGraphics.fillRect(wp.x - 4.5, wp.y - 4.5, 9, 9);
            this.overlayGraphics.lineStyle(1.5, 0x0f172a, 1);
            this.overlayGraphics.strokeRect(wp.x - 4.5, wp.y - 4.5, 9, 9);
        });
    }

    destroy() {
        this.scene.input.off('pointerdown', this.onPointerDown);
        this.scene.input.off('pointermove', this.onPointerMove);
        this.scene.input.off('pointerup', this.onPointerUp);
        this.scene.input.off('wheel', this.onWheel);
        window.removeEventListener('keydown', this.onKeyDown, { capture: true });
        if (this.overlayGraphics) this.overlayGraphics.destroy();
        if (this.styleEl?.parentNode) this.styleEl.parentNode.removeChild(this.styleEl);
        if (this.launcherBtn?.parentNode) this.launcherBtn.parentNode.removeChild(this.launcherBtn);
        if (this.topRightBar?.parentNode) this.topRightBar.parentNode.removeChild(this.topRightBar);
        if (this.timerEl?.parentNode) this.timerEl.parentNode.removeChild(this.timerEl);
        if (this.dock?.parentNode) this.dock.parentNode.removeChild(this.dock);
        if (this.confirmModal?.parentNode) this.confirmModal.parentNode.removeChild(this.confirmModal);
    }
}