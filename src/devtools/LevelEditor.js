import Phaser from 'phaser';

export class LevelEditor {
    constructor(scene, options = {}) {
        this.scene = scene;
        this.showLauncher = options.showLauncher !== false;
        this.onQuitCallback = options.onQuit || null;
        this.isEditorActive = false;
        this.isMinimized = false;
        this.isTesting = false;
        this.snapSize = 10;

        // Sélection : null | { kind: 'platform', index } | { kind: 'spawn' } | { kind: 'goal' }
        this.selection = null;
        this.dragState = null;
        this.panState = null;
        this.savedGameLevel = null;

        this.levelData = this.createBlankLevel();

        this.overlayGraphics = scene.add.graphics();
        this.overlayGraphics.setDepth(120);

        if (this.showLauncher) {
            this.createLauncherButton();
        }
        this.createHorizontalBar();
        this.bindCanvasEvents();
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
            spawn: { x: 220, y: 580 },
            goal: { x: 1060, y: 480 },
            platforms: [
                { x: 40, y: 580, width: 180, height: 36, type: 'block', angle: 0, z: 0 },
                { x: 220, y: 580, width: 180, height: 36, type: 'block', angle: 0, z: 0 }
            ]
        };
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
        this.launcherBtn.textContent = '🛠️ Ouvrir Editor';
        this.launcherBtn.tabIndex = -1;
        Object.assign(this.launcherBtn.style, {
            position: 'fixed',
            bottom: '12px',
            left: '12px',
            zIndex: '99999',
            padding: '8px 14px',
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '12px',
            fontWeight: '700',
            color: '#fbbf24',
            backgroundColor: 'rgba(15, 23, 42, 0.92)',
            border: '1px solid rgba(251, 191, 36, 0.5)',
            borderRadius: '8px',
            boxShadow: '0 6px 18px rgba(0, 0, 0, 0.45)',
            cursor: 'pointer',
            userSelect: 'none',
            WebkitUserSelect: 'none'
        });

        this.launcherBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
        this.launcherBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.openEditorOnBlankMap();
        });

        document.body.appendChild(this.launcherBtn);
    }

    createHorizontalBar() {
        this.dock = document.createElement('div');
        Object.assign(this.dock.style, {
            position: 'fixed',
            bottom: '10px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: '99999',
            display: 'none',
            flexDirection: 'column',
            width: 'min(1260px, calc(100vw - 24px))',
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '12px',
            color: '#f8fafc',
            backgroundColor: 'rgba(15, 23, 42, 0.95)',
            border: '1px solid rgba(251, 191, 36, 0.45)',
            borderRadius: '10px',
            boxShadow: '0 10px 30px rgba(0, 0, 0, 0.6)',
            backdropFilter: 'blur(6px)',
            userSelect: 'none',
            WebkitUserSelect: 'none'
        });

        ['pointerdown', 'pointermove', 'pointerup', 'mousedown', 'click', 'wheel'].forEach((evt) => {
            this.dock.addEventListener(evt, (e) => e.stopPropagation());
        });

        this.dock.addEventListener('keydown', (e) => {
            if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) {
                e.stopPropagation();
            }
        });

        this.dock.innerHTML = `
      <!-- Barre supérieure -->
      <div style="display:flex;align-items:center;justify-content:space-between;padding:6px 10px;background:#1e293b;border-bottom:1px solid #334155;border-radius:10px 10px 0 0;gap:8px;flex-wrap:wrap;">
        <div style="display:flex;align-items:center;gap:6px;">
          <span style="font-weight:800;color:#fbbf24;margin-right:4px;">🛠️ EDITOR</span>
          <button id="le-test-btn" style="padding:5px 12px;border:none;border-radius:6px;background:#16a34a;color:#fff;font-weight:700;cursor:pointer;">▶ Tester la map</button>
          <button id="le-clear-btn" style="padding:5px 9px;border:1px solid #475569;border-radius:6px;background:#0f172a;color:#cbd5e1;font-weight:600;cursor:pointer;">🆕 Vierge</button>
          <label style="display:flex;align-items:center;gap:4px;background:#0f172a;padding:4px 8px;border-radius:6px;border:1px solid #334155;cursor:pointer;font-size:11px;">
            <input id="le-snap-chk" type="checkbox" checked />
            <span>Grille</span>
          </label>
          <label style="display:flex;align-items:center;gap:4px;font-size:11px;color:#94a3b8;">
            Map:
            <input id="le-world-w" type="number" step="100" min="1280" value="1280" style="width:58px;background:#0f172a;border:1px solid #334155;color:#fff;padding:3px 4px;border-radius:4px;"/>
            ×
            <input id="le-world-h" type="number" step="100" min="720" value="720" style="width:54px;background:#0f172a;border:1px solid #334155;color:#fff;padding:3px 4px;border-radius:4px;"/>
          </label>
        </div>

        <div style="display:flex;align-items:center;gap:6px;">
          <span style="font-size:11px;color:#94a3b8;">Glisser = Déplacer • Flèches = 1px • Molette = Pivoter • Clic droit = Caméra</span>
          <button id="le-export-btn" style="padding:5px 10px;border:none;border-radius:6px;background:#d97706;color:#fff;font-weight:700;cursor:pointer;">📋 Copier JS</button>
          <button id="le-import-btn" style="padding:5px 9px;border:1px solid #475569;border-radius:6px;background:#0f172a;color:#cbd5e1;font-weight:600;cursor:pointer;">📥 Importer</button>
          <button id="le-min-btn" style="padding:5px 10px;border:1px solid #fbbf24;border-radius:6px;background:#0f172a;color:#fbbf24;font-weight:700;cursor:pointer;">▾ Réduire</button>
          <button id="le-quit-btn" style="padding:5px 10px;border:1px solid #ef4444;border-radius:6px;background:#7f1d1d;color:#fecaca;font-weight:700;cursor:pointer;">✕ Quitter</button>
        </div>
      </div>

      <!-- Corps horizontal -->
      <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;gap:10px;flex-wrap:wrap;">
        <!-- Palette -->
        <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
          <button class="le-add-btn" data-type="block" style="padding:6px 10px;border:1px solid #475569;border-radius:6px;background:#9c6234;color:#fff;font-weight:700;cursor:pointer;">🧱 Bloc</button>
          <button class="le-add-btn" data-type="spikes" style="padding:6px 10px;border:1px solid #475569;border-radius:6px;background:#334155;color:#f87171;font-weight:700;cursor:pointer;">🔺 Piques</button>
          <button class="le-add-btn" data-type="trampoline" style="padding:6px 10px;border:1px solid #475569;border-radius:6px;background:#6d28d9;color:#e9d5ff;font-weight:700;cursor:pointer;">🟣 Trampoline</button>
          <button class="le-add-btn" data-type="ice" style="padding:6px 10px;border:1px solid #475569;border-radius:6px;background:#0369a1;color:#bae6fd;font-weight:700;cursor:pointer;">❄️ Glace</button>
          <button class="le-add-btn" data-type="chocolate" style="padding:6px 10px;border:1px solid #475569;border-radius:6px;background:#4e1c0d;color:#fde68a;font-weight:700;cursor:pointer;">🍫 Chocolat</button>
          <button id="le-toggle-goal" style="padding:6px 10px;border:1px solid #475569;border-radius:6px;background:#1e293b;color:#34d399;font-weight:700;cursor:pointer;">🌀 Fin : ON</button>
        </div>

        <!-- Inspecteur de sélection -->
        <div style="display:flex;align-items:center;gap:8px;background:#1e293b;padding:5px 10px;border-radius:7px;border:1px solid #334155;min-height:36px;flex-wrap:wrap;">
          <span id="le-no-sel" style="color:#94a3b8;font-size:11px;">Clique et glisse un bloc, le Spawn (🚩) ou la Fin (🌀)</span>

          <div id="le-sel-controls" style="display:none;align-items:center;gap:8px;flex-wrap:wrap;">
            <span id="le-sel-label" style="font-weight:700;color:#fbbf24;font-size:11px;">BLOC</span>

            <label style="font-size:11px;color:#94a3b8;">X:<input id="le-in-x" type="number" step="1" style="width:54px;margin-left:3px;background:#0f172a;border:1px solid #475569;color:#fff;padding:2px 4px;border-radius:4px;"/></label>
            <label style="font-size:11px;color:#94a3b8;">Y:<input id="le-in-y" type="number" step="1" style="width:54px;margin-left:3px;background:#0f172a;border:1px solid #475569;color:#fff;padding:2px 4px;border-radius:4px;"/></label>

            <!-- Contrôles spécifiques aux plateformes -->
            <div id="le-plat-only" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <label style="font-size:11px;color:#94a3b8;">L:<input id="le-in-w" type="number" step="10" min="16" style="width:50px;margin-left:3px;background:#0f172a;border:1px solid #475569;color:#fff;padding:2px 4px;border-radius:4px;"/></label>
              <label style="font-size:11px;color:#94a3b8;">H:<input id="le-in-h" type="number" step="10" min="12" style="width:50px;margin-left:3px;background:#0f172a;border:1px solid #475569;color:#fff;padding:2px 4px;border-radius:4px;"/></label>
              <label style="font-size:11px;color:#94a3b8;">Rot°:<input id="le-in-angle" type="number" step="15" style="width:48px;margin-left:3px;background:#0f172a;border:1px solid #475569;color:#fff;padding:2px 4px;border-radius:4px;"/></label>

              <div style="display:flex;align-items:center;gap:3px;">
                <label style="font-size:11px;color:#94a3b8;">Z:<input id="le-in-z" type="number" step="1" style="width:42px;margin-left:3px;background:#0f172a;border:1px solid #475569;color:#fff;padding:2px 4px;border-radius:4px;"/></label>
                <button id="le-z-down" title="Reculer (Z - 1)" style="padding:2px 5px;border:1px solid #475569;border-radius:4px;background:#0f172a;color:#cbd5e1;font-size:10px;cursor:pointer;">▼</button>
                <button id="le-z-up" title="Avancer (Z + 1)" style="padding:2px 5px;border:1px solid #475569;border-radius:4px;background:#0f172a;color:#cbd5e1;font-size:10px;cursor:pointer;">▲</button>
              </div>

              <div id="le-bounce-wrap" style="display:none;align-items:center;gap:4px;">
                <span style="font-size:11px;color:#d8b4fe;">Rebond:</span>
                <input id="le-in-bounce" type="range" min="650" max="1650" step="25" value="1050" style="width:85px;cursor:pointer;"/>
                <span id="le-bounce-txt" style="font-size:11px;font-weight:700;color:#d8b4fe;">1050</span>
              </div>

              <button id="le-dup-btn" title="Dupliquer" style="padding:3px 7px;border:none;border-radius:4px;background:#334155;color:#fff;cursor:pointer;">⧉</button>
              <button id="le-del-btn" title="Supprimer (Suppr)" style="padding:3px 7px;border:none;border-radius:4px;background:#dc2626;color:#fff;cursor:pointer;">🗑</button>
            </div>
          </div>
        </div>
      </div>

      <!-- Zone code export/import -->
      <div id="le-io-drawer" style="display:none;padding:0 10px 8px 10px;">
        <div style="display:flex;gap:6px;">
          <textarea id="le-code-area" rows="3" placeholder="Colle le code JS d'un niveau ici puis clique sur Charger..." style="flex:1;background:#020617;color:#38bdf8;border:1px solid #334155;border-radius:6px;padding:6px;font-family:monospace;font-size:11px;user-select:text;-webkit-user-select:text;"></textarea>
          <button id="le-apply-import" style="padding:0 12px;border:none;border-radius:6px;background:#0284c7;color:#fff;font-weight:700;cursor:pointer;">Charger</button>
        </div>
      </div>
    `;

        this.dock.querySelectorAll('button').forEach((btn) => {
            btn.tabIndex = -1;
        });

        document.body.appendChild(this.dock);

        this.minimizedPill = document.createElement('button');
        this.minimizedPill.textContent = '🛠️ Editor ▴';
        this.minimizedPill.tabIndex = -1;
        Object.assign(this.minimizedPill.style, {
            position: 'fixed',
            bottom: '12px',
            left: '12px',
            zIndex: '99999',
            display: 'none',
            padding: '7px 13px',
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '12px',
            fontWeight: '700',
            color: '#fbbf24',
            backgroundColor: 'rgba(15, 23, 42, 0.94)',
            border: '1px solid rgba(251, 191, 36, 0.55)',
            borderRadius: '8px',
            boxShadow: '0 6px 18px rgba(0, 0, 0, 0.45)',
            cursor: 'pointer',
            userSelect: 'none',
            WebkitUserSelect: 'none'
        });
        this.minimizedPill.addEventListener('pointerdown', (e) => e.stopPropagation());
        this.minimizedPill.addEventListener('click', (e) => {
            e.stopPropagation();
            this.toggleMinimize(false);
        });
        document.body.appendChild(this.minimizedPill);

        this.bindDockEvents();
    }

    openEditorOnBlankMap() {
        if (!this.savedGameLevel && this.scene.currentLevelData) {
            this.savedGameLevel = JSON.parse(JSON.stringify(this.scene.currentLevelData));
        }

        this.isEditorActive = true;
        this.isMinimized = false;
        if (this.launcherBtn) this.launcherBtn.style.display = 'none';
        this.dock.style.display = 'flex';
        this.minimizedPill.style.display = 'none';

        this.levelData = this.createBlankLevel();
        this.selection = null;
        this.setTestingMode(false);
        this.refreshInspector();
        this.releaseFocusToGame();
    }

    quitEditor() {
        this.isEditorActive = false;
        this.isMinimized = false;
        this.isTesting = false;
        this.selection = null;
        this.dragState = null;
        this.panState = null;

        this.overlayGraphics.clear();
        this.dock.style.display = 'none';
        this.minimizedPill.style.display = 'none';
        if (this.launcherBtn) this.launcherBtn.style.display = 'block';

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
        if (minimize) {
            this.dock.style.display = 'none';
            this.minimizedPill.style.display = 'block';
        } else {
            this.minimizedPill.style.display = 'none';
            this.dock.style.display = 'flex';
        }
        this.releaseFocusToGame();
    }

    setTestingMode(testing) {
        this.isTesting = testing;
        const btn = this.dock.querySelector('#le-test-btn');
        this.scene.physics.world.isPaused = !testing;

        if (testing) {
            this.selection = null;
            this.refreshInspector();
            btn.textContent = '⏸ Stop & Éditer';
            btn.style.background = '#ea580c';
            this.applyToScene(true);
            this.scene.setupCamera(this.levelData);
        } else {
            btn.textContent = '▶ Tester la map';
            btn.style.background = '#16a34a';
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

    bindDockEvents() {
        const $ = (sel) => this.dock.querySelector(sel);

        $('#le-quit-btn').addEventListener('click', () => this.quitEditor());
        $('#le-min-btn').addEventListener('click', () => this.toggleMinimize(true));

        $('#le-test-btn').addEventListener('click', () => {
            this.setTestingMode(!this.isTesting);
        });

        $('#le-clear-btn').addEventListener('click', () => {
            this.levelData = this.createBlankLevel();
            this.selection = null;
            $('#le-world-w').value = 1280;
            $('#le-world-h').value = 720;
            $('#le-toggle-goal').textContent = '🌀 Fin : ON';
            this.setTestingMode(false);
            this.refreshInspector();
        });

        $('#le-snap-chk').addEventListener('change', (e) => {
            this.snapSize = e.target.checked ? 10 : 1;
            this.releaseFocusToGame();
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

        $('#le-toggle-goal').addEventListener('click', () => {
            if (this.isTesting) this.setTestingMode(false);
            if (this.levelData.goal) {
                this.levelData.goal = null;
                if (this.selection?.kind === 'goal') this.selection = null;
                $('#le-toggle-goal').textContent = '🌀 Fin : OFF';
            } else {
                const cam = this.scene.cameras.main;
                this.levelData.goal = {
                    x: this.snap(cam.scrollX + cam.width * 0.75),
                    y: this.snap(cam.scrollY + cam.height * 0.5)
                };
                this.selection = { kind: 'goal' };
                $('#le-toggle-goal').textContent = '🌀 Fin : ON';
            }
            this.applyToScene();
            this.refreshInspector();
            this.releaseFocusToGame();
        });

        $('#le-in-x').addEventListener('input', (e) => {
            const val = Number(e.target.value) || 0;
            if (!this.selection) return;
            if (this.selection.kind === 'spawn') {
                this.levelData.spawn.x = val;
                this.applyToScene(true);
            } else if (this.selection.kind === 'goal' && this.levelData.goal) {
                this.levelData.goal.x = val;
                this.applyToScene();
            } else if (this.selection.kind === 'platform') {
                this.levelData.platforms[this.selection.index].x = val;
                this.applyToScene();
            }
        });

        $('#le-in-y').addEventListener('input', (e) => {
            const val = Number(e.target.value) || 0;
            if (!this.selection) return;
            if (this.selection.kind === 'spawn') {
                this.levelData.spawn.y = val;
                this.applyToScene(true);
            } else if (this.selection.kind === 'goal' && this.levelData.goal) {
                this.levelData.goal.y = val;
                this.applyToScene();
            } else if (this.selection.kind === 'platform') {
                this.levelData.platforms[this.selection.index].y = val;
                this.applyToScene();
            }
        });

        $('#le-in-w').addEventListener('input', (e) => {
            if (this.selection?.kind !== 'platform') return;
            this.levelData.platforms[this.selection.index].width = Math.max(16, Number(e.target.value) || 16);
            this.applyToScene();
        });

        $('#le-in-h').addEventListener('input', (e) => {
            if (this.selection?.kind !== 'platform') return;
            this.levelData.platforms[this.selection.index].height = Math.max(12, Number(e.target.value) || 12);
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
            drawer.style.display = 'block';
            area.value = code;
            area.select();
            try {
                await navigator.clipboard.writeText(code);
                $('#le-export-btn').textContent = '✅ Copié !';
                setTimeout(() => { $('#le-export-btn').textContent = '📋 Copier JS'; }, 1600);
            } catch {
                // Fallback textarea sélectionné
            }
        });

        $('#le-import-btn').addEventListener('click', () => {
            const drawer = $('#le-io-drawer');
            drawer.style.display = drawer.style.display === 'none' ? 'block' : 'none';
        });

        $('#le-apply-import').addEventListener('click', () => {
            const raw = $('#le-code-area').value.trim();
            if (!raw) return;
            try {
                const match = raw.match(/\{[\s\S]*\}/);
                if (!match) throw new Error('Objet invalide');
                const parsed = new Function(`return (${match[0]});`)();
                if (parsed && Array.isArray(parsed.platforms)) {
                    parsed.platforms = parsed.platforms.map((p) => ({ ...p, z: Number(p.z) || 0 }));
                    this.levelData = parsed;
                    this.selection = null;
                    this.sortPlatformsByZ();
                    $('#le-world-w').value = parsed.worldWidth || 1280;
                    $('#le-world-h').value = parsed.worldHeight || 720;
                    $('#le-toggle-goal').textContent = parsed.goal ? '🌀 Fin : ON' : '🌀 Fin : OFF';
                    this.setTestingMode(false);
                    this.refreshInspector();
                }
            } catch (err) {
                alert('Format invalide : ' + err.message);
            }
        });
    }

    snap(v) {
        return Math.round(v / this.snapSize) * this.snapSize;
    }

    addPlatform(type) {
        const cam = this.scene.cameras.main;
        const cx = this.snap(cam.scrollX + cam.width * 0.5 - 80);
        const cy = this.snap(cam.scrollY + cam.height * 0.5 - 20);

        const presets = {
            block: { x: cx, y: cy, width: 180, height: 36, type: 'block', angle: 0, z: 0 },
            spikes: { x: cx, y: cy, width: 120, height: 28, type: 'spikes', angle: 0, z: 0 },
            trampoline: { x: cx, y: cy, width: 96, height: 28, type: 'trampoline', bounceForce: -1050, angle: 0, z: 0 },
            ice: { x: cx, y: cy, width: 180, height: 32, type: 'ice', angle: 0, z: 0 },
            chocolate: { x: cx, y: cy, width: 180, height: 36, type: 'chocolate', angle: 0, z: 0 }
        };

        this.levelData.platforms.push(presets[type] || presets.block);
        this.selection = { kind: 'platform', index: this.levelData.platforms.length - 1 };
        this.sortPlatformsByZ();
        this.applyToScene();
        this.refreshInspector();
    }

    duplicateSelected() {
        if (this.selection?.kind !== 'platform') return;
        const src = this.levelData.platforms[this.selection.index];
        this.levelData.platforms.push({ ...src, x: src.x + 24, y: src.y - 24, z: src.z || 0 });
        this.selection = { kind: 'platform', index: this.levelData.platforms.length - 1 };
        this.sortPlatformsByZ();
        this.applyToScene();
        this.refreshInspector();
    }

    deleteSelected() {
        if (this.selection?.kind !== 'platform') return;
        this.levelData.platforms.splice(this.selection.index, 1);
        this.selection = null;
        this.applyToScene();
        this.refreshInspector();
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
            if (!this.isEditorActive || this.isTesting) return;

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
                    offsetX: worldPt.x - this.levelData.spawn.x,
                    offsetY: worldPt.y - this.levelData.spawn.y
                };
                this.refreshInspector();
                return;
            }

            if (this.hitTestGoal(worldPt.x, worldPt.y)) {
                this.selection = { kind: 'goal' };
                this.dragState = {
                    mode: 'move-goal',
                    offsetX: worldPt.x - this.levelData.goal.x,
                    offsetY: worldPt.y - this.levelData.goal.y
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
                    offsetX: worldPt.x - p.x,
                    offsetY: worldPt.y - p.y
                };
            } else {
                this.selection = null;
            }

            this.refreshInspector();
        };

        this.onPointerMove = (pointer) => {
            if (!this.isEditorActive || this.isTesting) return;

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
                this.levelData.spawn.x = this.snap(worldPt.x - this.dragState.offsetX);
                this.levelData.spawn.y = this.snap(worldPt.y - this.dragState.offsetY);
                this.applyToScene(true);
                this.refreshInspector();
                return;
            }

            if (this.dragState.mode === 'move-goal' && this.levelData.goal) {
                this.levelData.goal.x = this.snap(worldPt.x - this.dragState.offsetX);
                this.levelData.goal.y = this.snap(worldPt.y - this.dragState.offsetY);
                this.applyToScene(false);
                this.refreshInspector();
                return;
            }

            if (this.selection.kind !== 'platform') return;
            const p = this.levelData.platforms[this.selection.index];
            if (!p) return;

            if (this.dragState.mode === 'move-platform') {
                p.x = this.snap(worldPt.x - this.dragState.offsetX);
                p.y = this.snap(worldPt.y - this.dragState.offsetY);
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
                    newW = Math.max(16, o.width + dx);
                    shiftLocalX = (newW - o.width) / 2;
                }
                if (h.includes('w')) {
                    newW = Math.max(16, o.width - dx);
                    shiftLocalX = -(newW - o.width) / 2;
                }
                if (h.includes('s')) {
                    newH = Math.max(12, o.height + dy);
                    shiftLocalY = (newH - o.height) / 2;
                }
                if (h.includes('n')) {
                    newH = Math.max(12, o.height - dy);
                    shiftLocalY = -(newH - o.height) / 2;
                }

                const newCenter = this.localToWorld(shiftLocalX, shiftLocalY, o);
                p.width = newW;
                p.height = newH;
                p.x = Math.round(newCenter.x - newW / 2);
                p.y = Math.round(newCenter.y - newH / 2);
            }

            this.applyToScene();
            this.refreshInspector();
        };

        this.onPointerUp = () => {
            this.dragState = null;
            this.panState = null;
        };

        this.onWheel = (pointer, gameObjects, deltaX, deltaY) => {
            if (!this.isEditorActive || this.isTesting) return;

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
            if (!this.isEditorActive || this.isTesting) return;
            if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return;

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
        const noSel = $('#le-no-sel');
        const controls = $('#le-sel-controls');
        const platOnly = $('#le-plat-only');

        if (!this.selection) {
            noSel.style.display = 'inline';
            controls.style.display = 'none';
            return;
        }

        noSel.style.display = 'none';
        controls.style.display = 'flex';

        if (this.selection.kind === 'spawn') {
            platOnly.style.display = 'none';
            $('#le-sel-label').textContent = '🚩 SPAWN';
            $('#le-in-x').value = this.levelData.spawn.x;
            $('#le-in-y').value = this.levelData.spawn.y;
            return;
        }

        if (this.selection.kind === 'goal' && this.levelData.goal) {
            platOnly.style.display = 'none';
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
        $('#le-sel-label').textContent = p.type.toUpperCase();
        $('#le-in-x').value = p.x;
        $('#le-in-y').value = p.y;
        $('#le-in-w').value = p.width;
        $('#le-in-h').value = p.height;
        $('#le-in-angle').value = p.angle || 0;
        $('#le-in-z').value = p.z || 0;

        $('#le-bounce-wrap').style.display = p.type === 'trampoline' ? 'flex' : 'none';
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

    update() {
        this.overlayGraphics.clear();
        if (!this.isEditorActive || this.isTesting) return;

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
        if (this.launcherBtn?.parentNode) this.launcherBtn.parentNode.removeChild(this.launcherBtn);
        if (this.dock?.parentNode) this.dock.parentNode.removeChild(this.dock);
        if (this.minimizedPill?.parentNode) this.minimizedPill.parentNode.removeChild(this.minimizedPill);
    }
}