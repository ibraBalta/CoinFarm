export class DevToolsPanel {
    constructor(scene, levelEditor) {
        this.scene = scene;
        this.levelEditor = levelEditor;
        this.isDropdownOpen = false;
        this.optionButtons = [];
        this.createPanel();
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
            flexWrap: 'wrap',
            gap: '6px',
            padding: '6px 8px',
            backgroundColor: 'rgba(15, 23, 42, 0.92)',
            border: '1px solid rgba(251, 191, 36, 0.45)',
            borderRadius: '10px',
            boxShadow: '0 8px 22px rgba(0, 0, 0, 0.45)',
            fontFamily: 'system-ui, -apple-system, sans-serif',
            userSelect: 'none',
            webkitUserSelect: 'none'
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

        this.levels = this.scene.getAvailableLevels
            ? this.scene.getAvailableLevels()
            : Object.keys(this.scene.levelsById || {})
                .map((id) => Number(id))
                .sort((a, b) => a - b)
                .map((id) => ({ id, label: `Level ${id}` }));

        // Conteneur du menu déroulant custom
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
            if (this.scene.maxCurrentLevel) {
                this.scene.maxCurrentLevel();
            }
            this.releaseFocus();
        });

        this.maxAllLevelsBtn = makeBtn('👑 Max All Levels', '#312e81', '#c7d2fe', '#6366f1');
        this.maxAllLevelsBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (this.scene.maxAllLevels) {
                this.scene.maxAllLevels();
            }
            this.releaseFocus();
        });

        this.resetBtn = makeBtn('🔄 Reset Game', '#7f1d1d', '#fecaca', '#ef4444');
        this.goldBtn = makeBtn('💰 +100,000 Gold', '#064e3b', '#6ee7b7', '#10b981');
        this.editorBtn = makeBtn('🛠️ Open Editor', '#1e293b', '#fbbf24', 'rgba(251, 191, 36, 0.5)');

        this.resetBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (this.scene.resetGameProgress) {
                this.scene.resetGameProgress();
            }
            this.releaseFocus();
        });

        this.goldBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (this.scene.addGold) {
                this.scene.addGold(900000000000000000000, true);
            }
            this.releaseFocus();
        });

        this.editorBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.setDropdownOpen(false);
            if (this.levelEditor) {
                this.setVisible(false);
                this.levelEditor.openEditorOnBlankMap();
            }
        });

        this.container.appendChild(this.dropdownWrapper);
        this.container.appendChild(this.maxLevelBtn);
        this.container.appendChild(this.maxAllLevelsBtn);
        this.container.appendChild(this.resetBtn);
        this.container.appendChild(this.goldBtn);
        this.container.appendChild(this.editorBtn);
        document.body.appendChild(this.container);

        this.syncActiveLevel();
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
        if (this.onDocumentPointerDown) {
            document.removeEventListener('pointerdown', this.onDocumentPointerDown);
            this.onDocumentPointerDown = null;
        }
        if (this.container?.parentNode) {
            this.container.parentNode.removeChild(this.container);
        }
    }
}