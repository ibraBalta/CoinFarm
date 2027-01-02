export class DevToolsPanel {
    constructor(scene, levelEditor) {
        this.scene = scene;
        this.levelEditor = levelEditor;
        this.isDropdownOpen = false;
        this.isCollapsed = false;
        this.optionButtons = [];
        this._inputErrorTimer = null;
        this.createPanel();
    }

    parseGoldAmount(raw) {
        const cleaned = String(raw || '').trim().replace(/[\s,_]+/g, '').toLowerCase();
        if (!cleaned) return NaN;

        const match = cleaned.match(/^(\d+(?:\.\d+)?)([kmbt])?$/);
        if (match) {
            const base = Number(match[1]);
            const suffix = match[2];
            const mult = suffix === 'k' ? 1e3
                : suffix === 'm' ? 1e6
                    : suffix === 'b' ? 1e9
                        : suffix === 't' ? 1e12
                            : 1;
            const value = base * mult;
            return Number.isFinite(value) && value > 0 ? value : NaN;
        }

        const value = Number(cleaned);
        return Number.isFinite(value) && value > 0 ? value : NaN;
    }

    flashGoldInputError() {
        if (!this.goldInput) return;
        this.goldInput.style.borderColor = '#ef4444';
        if (this._inputErrorTimer) clearTimeout(this._inputErrorTimer);
        this._inputErrorTimer = setTimeout(() => {
            if (this.goldInput) {
                this.goldInput.style.borderColor = 'rgba(16, 185, 129, 0.55)';
            }
            this._inputErrorTimer = null;
        }, 500);
    }

    addCustomGold() {
        const amount = this.parseGoldAmount(this.goldInput?.value);
        if (!Number.isFinite(amount) || amount <= 0) {
            this.flashGoldInputError();
            return;
        }

        this.setDropdownOpen(false);
        if (this.scene.addGold) {
            this.scene.addGold(amount, true, true);
        } else if (this.scene.progress) {
            this.scene.progress.addGold(amount, true);
            this.scene.refreshAllUI?.();
        }
        this.releaseFocus();
    }

    resetGoldToZero() {
        this.setDropdownOpen(false);
        this.scene.hud?.clearRewardFx?.();
        if (this.scene.setGold) {
            this.scene.setGold(0, true);
        } else if (this.scene.progress) {
            this.scene.progress.gold = 0;
            this.scene.progress.save(false, 1, true);
            this.scene.refreshAllUI?.();
        }
        this.releaseFocus();
    }

    createPanel() {
        this.container = document.createElement('div');
        Object.assign(this.container.style, {
            position: 'fixed',
            bottom: '12px',
            left: '12px',
            zIndex: '99999',
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'nowrap',
            gap: '6px',
            maxWidth: 'calc(100vw - 24px)',
            boxSizing: 'border-box',
            padding: '6px 8px',
            backgroundColor: 'rgba(15, 23, 42, 0.92)',
            border: '1px solid rgba(251, 191, 36, 0.45)',
            borderRadius: '10px',
            boxShadow: '0 8px 22px rgba(0, 0, 0, 0.45)',
            fontFamily: 'system-ui, -apple-system, sans-serif',
            userSelect: 'none',
            webkitUserSelect: 'none',
            mozUserSelect: 'none',
            msUserSelect: 'none'
        });

        ['pointerdown', 'pointermove', 'pointerup', 'mousedown', 'mouseup', 'click', 'wheel'].forEach((evt) => {
            this.container.addEventListener(evt, (e) => e.stopPropagation());
        });

        const makeBtn = (label, bg, color, borderColor) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.textContent = label;
            btn.tabIndex = -1;
            Object.assign(btn.style, {
                padding: '6px 10px',
                fontSize: '11px',
                fontWeight: '800',
                color,
                backgroundColor: bg,
                border: `1px solid ${borderColor}`,
                borderRadius: '7px',
                cursor: 'pointer'
            });
            btn.addEventListener('mousedown', (e) => e.preventDefault());
            return btn;
        };

        this.toggleCollapseBtn = makeBtn('◀', '#1e293b', '#e2e8f0', 'rgba(148, 163, 184, 0.5)');
        this.toggleCollapseBtn.style.flexShrink = '0';
        this.toggleCollapseBtn.style.whiteSpace = 'nowrap';
        this.toggleCollapseBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.setCollapsed(!this.isCollapsed);
            this.releaseFocus();
        });

        this.controlsWrapper = document.createElement('div');
        Object.assign(this.controlsWrapper.style, {
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '6px',
            minWidth: '0'
        });

        this.levels = this.scene.getAvailableLevels
            ? this.scene.getAvailableLevels()
            : Object.keys(this.scene.levelsById || {})
                .map((id) => Number(id))
                .sort((a, b) => a - b)
                .map((id) => ({ id, label: `Level ${id}` }));

        this.dropdownWrapper = document.createElement('div');
        Object.assign(this.dropdownWrapper.style, {
            position: 'relative',
            display: 'inline-block'
        });

        this.dropdownTrigger = makeBtn('⚡ Level 1 ▲', '#0c4a6e', '#7dd3fc', '#0ea5e9');
        this.dropdownTrigger.style.minWidth = '112px';
        this.dropdownTrigger.style.textAlign = 'left';

        this.dropdownMenu = document.createElement('div');
        Object.assign(this.dropdownMenu.style, {
            position: 'absolute',
            bottom: 'calc(100% + 6px)',
            left: '0',
            minWidth: '100%',
            display: 'none',
            flexDirection: 'column',
            gap: '3px',
            padding: '4px',
            backgroundColor: 'rgba(15, 23, 42, 0.98)',
            border: '1px solid rgba(56, 189, 248, 0.65)',
            borderRadius: '8px',
            boxShadow: '0 8px 20px rgba(0, 0, 0, 0.55)',
            maxHeight: '220px',
            overflowY: 'auto'
        });

        this.levels.forEach(({ id, label }) => {
            const optBtn = makeBtn(label, 'transparent', '#e2e8f0', 'transparent');
            optBtn.dataset.levelId = String(id);
            Object.assign(optBtn.style, {
                width: '100%',
                textAlign: 'left',
                whiteSpace: 'nowrap',
                padding: '5px 8px'
            });

            optBtn.addEventListener('mouseenter', () => {
                if (String(this.scene.currentLevelId) !== String(id)) {
                    optBtn.style.backgroundColor = 'rgba(56, 189, 248, 0.18)';
                }
            });
            optBtn.addEventListener('mouseleave', () => {
                this.syncActiveLevel();
            });

            optBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.setDropdownOpen(false);
                if (this.scene.teleportToLevel) {
                    this.scene.teleportToLevel(id);
                }
                this.syncActiveLevel();
                this.releaseFocus();
            });

            this.optionButtons.push(optBtn);
            this.dropdownMenu.appendChild(optBtn);
        });

        this.dropdownTrigger.addEventListener('click', (e) => {
            e.stopPropagation();
            this.setDropdownOpen(!this.isDropdownOpen);
            this.releaseFocus();
        });

        this.onDocumentPointerDown = (e) => {
            if (this.isDropdownOpen && !this.dropdownWrapper.contains(e.target)) {
                this.setDropdownOpen(false);
            }
        };
        document.addEventListener('pointerdown', this.onDocumentPointerDown);

        this.dropdownWrapper.appendChild(this.dropdownMenu);
        this.dropdownWrapper.appendChild(this.dropdownTrigger);

        this.maxLevelBtn = makeBtn('⬆️ Max Current Level', '#4c1d95', '#ddd6fe', '#8b5cf6');
        this.maxLevelBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.setDropdownOpen(false);
            if (this.scene.maxCurrentLevel) {
                this.scene.maxCurrentLevel();
            }
            this.releaseFocus();
        });

        this.maxAllLevelsBtn = makeBtn('👑 Max All Levels', '#312e81', '#c7d2fe', '#6366f1');
        this.maxAllLevelsBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.setDropdownOpen(false);
            if (this.scene.maxAllLevels) {
                this.scene.maxAllLevels();
            }
            this.releaseFocus();
        });

        this.resetBtn = makeBtn('🔄 Reset Game', '#7f1d1d', '#fecaca', '#ef4444');
        this.resetBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.setDropdownOpen(false);
            if (this.scene.resetGameProgress) {
                this.scene.resetGameProgress();
            }
            this.syncActiveLevel();
            this.releaseFocus();
        });

        this.resetKeep5Btn = makeBtn('🧹 Reset > Lvl 5', '#9a3412', '#fed7aa', '#f97316');
        this.resetKeep5Btn.title = 'Reset gold and levels 6+ (keep levels 1-5 and skills)';
        this.resetKeep5Btn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.setDropdownOpen(false);
            if (this.scene.resetAfterLevel5) {
                this.scene.resetAfterLevel5();
            }
            this.syncActiveLevel();
            this.releaseFocus();
        });

        this.resetKeep10Btn = makeBtn('🧹 Reset > Lvl 10', '#92400e', '#fde68a', '#f59e0b');
        this.resetKeep10Btn.title = 'Reset gold and levels 11+ (keep levels 1-10 and skills)';
        this.resetKeep10Btn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.setDropdownOpen(false);
            if (this.scene.resetAfterLevel10) {
                this.scene.resetAfterLevel10();
            }
            this.syncActiveLevel();
            this.releaseFocus();
        });

        this.resetThisLevelBtn = makeBtn('↺ Reset This Level', '#881337', '#fecdd3', '#f43f5e');
        this.resetThisLevelBtn.title = 'Reset upgrades, record, replay and completion for the current level (keeps gold)';
        this.resetThisLevelBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.setDropdownOpen(false);
            if (this.scene.resetCurrentLevel) {
                this.scene.resetCurrentLevel();
            }
            this.syncActiveLevel();
            this.releaseFocus();
        });

        this.resetNextLevelsBtn = makeBtn('⏭️ Reset Next Levels', '#7c2d12', '#ffedd5', '#fb923c');
        this.resetNextLevelsBtn.title = 'Reset upgrades, record, replay and completion for the current level and all higher levels (keeps gold)';
        this.resetNextLevelsBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.setDropdownOpen(false);
            if (this.scene.resetFromCurrentLevel) {
                this.scene.resetFromCurrentLevel();
            }
            this.syncActiveLevel();
            this.releaseFocus();
        });

        this.zeroGoldBtn = makeBtn('0️⃣ 0 Gold', '#78350f', '#fde68a', '#f59e0b');
        this.zeroGoldBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.resetGoldToZero();
        });

        this.testOfflineBtn = makeBtn('⏳ Test Offline (2h)', '#134e4a', '#99f6e4', '#14b8a6');
        this.testOfflineBtn.title = 'Simulate max 2h offline earnings (7200s × 10%) and open claim modal';
        this.testOfflineBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.setDropdownOpen(false);
            if (this.scene.testOfflineEarningsMax) {
                this.scene.testOfflineEarningsMax();
            }
            this.releaseFocus();
        });

        this.goldGroup = document.createElement('div');
        Object.assign(this.goldGroup.style, {
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px'
        });

        this.goldInput = document.createElement('input');
        this.goldInput.type = 'text';
        this.goldInput.inputMode = 'decimal';
        this.goldInput.placeholder = 'Amount';
        this.goldInput.value = '99999999999999';
        this.goldInput.autocomplete = 'off';
        this.goldInput.spellcheck = false;
        this.goldInput.setAttribute('aria-label', 'Gold amount');
        Object.assign(this.goldInput.style, {
            width: '86px',
            padding: '5px 8px',
            fontSize: '11px',
            fontWeight: '700',
            color: '#fef08a',
            backgroundColor: 'rgba(2, 6, 23, 0.9)',
            border: '1px solid rgba(16, 185, 129, 0.55)',
            borderRadius: '7px',
            outline: 'none',
            boxSizing: 'border-box',
            userSelect: 'text',
            webkitUserSelect: 'text',
            mozUserSelect: 'text',
            msUserSelect: 'text'
        });

        this.goldInput.addEventListener('focus', () => {
            this.scene.input?.keyboard?.resetKeys?.();
        });

        ['keydown', 'keyup', 'keypress'].forEach((evt) => {
            this.goldInput.addEventListener(evt, (e) => {
                e.stopPropagation();
                if (evt === 'keydown' && e.key === 'Enter') {
                    e.preventDefault();
                    this.addCustomGold();
                }
            });
        });

        this.goldBtn = makeBtn('💰 + Gold', '#064e3b', '#6ee7b7', '#10b981');
        this.goldBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.addCustomGold();
        });

        this.goldGroup.appendChild(this.goldInput);
        this.goldGroup.appendChild(this.goldBtn);

        this.editorBtn = makeBtn('🛠️ Open Editor', '#1e293b', '#fbbf24', 'rgba(251, 191, 36, 0.5)');
        this.editorBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.setDropdownOpen(false);
            if (this.levelEditor) {
                this.setVisible(false);
                this.levelEditor.openEditorOnBlankMap();
            }
        });

        this.controlsWrapper.appendChild(this.dropdownWrapper);
        this.controlsWrapper.appendChild(this.maxLevelBtn);
        this.controlsWrapper.appendChild(this.maxAllLevelsBtn);
        this.controlsWrapper.appendChild(this.resetBtn);
        this.controlsWrapper.appendChild(this.resetKeep5Btn);
        this.controlsWrapper.appendChild(this.resetKeep10Btn);
        this.controlsWrapper.appendChild(this.resetThisLevelBtn);
        this.controlsWrapper.appendChild(this.resetNextLevelsBtn);
        this.controlsWrapper.appendChild(this.zeroGoldBtn);
        this.controlsWrapper.appendChild(this.testOfflineBtn);
        this.controlsWrapper.appendChild(this.goldGroup);
        this.controlsWrapper.appendChild(this.editorBtn);

        this.container.appendChild(this.toggleCollapseBtn);
        this.container.appendChild(this.controlsWrapper);
        document.body.appendChild(this.container);

        this.setCollapsed(false);
        this.syncActiveLevel();
    }

    setCollapsed(collapsed) {
        this.isCollapsed = Boolean(collapsed);
        if (this.isCollapsed) {
            this.setDropdownOpen(false);
        }
        if (this.controlsWrapper) {
            this.controlsWrapper.style.display = this.isCollapsed ? 'none' : 'flex';
        }
        if (this.container) {
            this.container.style.padding = this.isCollapsed ? '4px' : '6px 8px';
        }
        if (this.toggleCollapseBtn) {
            this.toggleCollapseBtn.textContent = this.isCollapsed ? '🛠️ Dev' : '◀';
            this.toggleCollapseBtn.title = this.isCollapsed ? 'Expand DevTools' : 'Collapse DevTools';
            this.toggleCollapseBtn.setAttribute('aria-label', this.toggleCollapseBtn.title);
            this.toggleCollapseBtn.setAttribute('aria-expanded', String(!this.isCollapsed));
        }
    }

    setDropdownOpen(open) {
        this.isDropdownOpen = Boolean(open);
        if (this.dropdownMenu) {
            this.dropdownMenu.style.display = this.isDropdownOpen ? 'flex' : 'none';
        }
        this.syncActiveLevel();
    }

    syncActiveLevel() {
        const currentId = String(this.scene.currentLevelId || 1);
        const currentObj = this.levels.find((l) => String(l.id) === currentId);
        const label = currentObj ? currentObj.label : `Level ${currentId}`;

        if (this.dropdownTrigger) {
            this.dropdownTrigger.textContent = `⚡ ${label} ${this.isDropdownOpen ? '▼' : '▲'}`;
        }

        this.optionButtons.forEach((btn) => {
            const isCurrent = btn.dataset.levelId === currentId;
            btn.style.backgroundColor = isCurrent ? '#0284c7' : 'transparent';
            btn.style.color = isCurrent ? '#fef08a' : '#e2e8f0';
        });
    }

    releaseFocus() {
        if (document.activeElement && document.activeElement !== document.body) {
            document.activeElement.blur();
        }
        if (this.scene.game && this.scene.game.canvas) {
            this.scene.game.canvas.focus();
        }
    }

    setVisible(visible) {
        if (this.container) {
            if (!visible) this.setDropdownOpen(false);
            this.container.style.display = visible ? 'flex' : 'none';
            if (visible) this.syncActiveLevel();
        }
    }

    destroy() {
        if (this._inputErrorTimer) {
            clearTimeout(this._inputErrorTimer);
            this._inputErrorTimer = null;
        }
        if (this.onDocumentPointerDown) {
            document.removeEventListener('pointerdown', this.onDocumentPointerDown);
            this.onDocumentPointerDown = null;
        }
        if (this.container?.parentNode) {
            this.container.parentNode.removeChild(this.container);
        }
    }
}