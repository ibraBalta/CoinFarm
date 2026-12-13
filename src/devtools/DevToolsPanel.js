export class DevToolsPanel {
    constructor(scene, levelEditor) {
        this.scene = scene;
        this.levelEditor = levelEditor;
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

        ['pointerdown', 'pointermove', 'pointerup', 'mousedown', 'mouseup', 'click', 'wheel', 'keydown', 'keyup', 'keypress'].forEach((evt) => {
            this.container.addEventListener(evt, (e) => e.stopPropagation());
        });

        const makeBtn = (label, bg, color, borderColor) => {
            const btn = document.createElement('button');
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
            return btn;
        };

        this.levelSelect = document.createElement('select');
        this.levelSelect.tabIndex = -1;
        Object.assign(this.levelSelect.style, {
            padding: '5px 8px',
            fontSize: '11px',
            fontWeight: '800',
            color: '#e2e8f0',
            backgroundColor: '#1e293b',
            border: '1px solid rgba(56, 189, 248, 0.55)',
            borderRadius: '7px',
            cursor: 'pointer',
            outline: 'none'
        });

        const levels = this.scene.getAvailableLevels
            ? this.scene.getAvailableLevels()
            : Object.keys(this.scene.levelsById || {})
                .map((id) => Number(id))
                .sort((a, b) => a - b)
                .map((id) => ({ id, label: `Level ${id}` }));

        levels.forEach(({ id, label }) => {
            const opt = document.createElement('option');
            opt.value = String(id);
            opt.textContent = label;
            this.levelSelect.appendChild(opt);
        });

        if (this.scene.currentLevelId) {
            this.levelSelect.value = String(this.scene.currentLevelId);
        }

        const triggerTeleport = () => {
            const targetId = Number(this.levelSelect.value);
            if (this.scene.teleportToLevel && Number.isFinite(targetId)) {
                this.scene.teleportToLevel(targetId);
            }
            this.releaseFocus();
        };

        this.levelSelect.addEventListener('change', (e) => {
            e.stopPropagation();
            triggerTeleport();
        });

        this.tpBtn = makeBtn('⚡ TP', '#0c4a6e', '#7dd3fc', '#0ea5e9');
        this.tpBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            triggerTeleport();
        });

        this.unlockBtn = makeBtn('🔓 Unlock All Levels', '#312e81', '#c7d2fe', '#6366f1');
        this.unlockBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (this.scene.unlockAllLevels) {
                this.scene.unlockAllLevels();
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
                this.scene.addGold(100000, true);
            }
            this.releaseFocus();
        });

        this.editorBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (this.levelEditor) {
                this.setVisible(false);
                this.levelEditor.openEditorOnBlankMap();
            }
        });

        this.container.appendChild(this.levelSelect);
        this.container.appendChild(this.tpBtn);
        this.container.appendChild(this.unlockBtn);
        this.container.appendChild(this.resetBtn);
        this.container.appendChild(this.goldBtn);
        this.container.appendChild(this.editorBtn);
        document.body.appendChild(this.container);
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
            this.container.style.display = visible ? 'flex' : 'none';
        }
    }

    destroy() {
        if (this.container?.parentNode) {
            this.container.parentNode.removeChild(this.container);
        }
    }
}