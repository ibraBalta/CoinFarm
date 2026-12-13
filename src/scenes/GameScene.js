import Phaser from 'phaser';
import { CoinPlayer } from '../entities/CoinPlayer.js';
import { LEVEL_1 } from '../levels/level1.js';
import { cgSDK } from '../sdk/crazygames.js';
import { soundFX } from '../audio/SoundFX.js';
import { LevelEditor } from '../devtools/LevelEditor.js'; // DEVTOOL

export class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');
        this.currentLevelData = LEVEL_1;
        this.activeColliders = [];
    }

    init(data) {
        if (data && data.levelData) {
            this.currentLevelData = data.levelData;
        }
        this.levelCompleted = false;
        this.isDead = false;
        this.jumpWasDown = false;
    }

    preload() {
        if (!this.textures.exists('particle_soft')) {
            const g = this.make.graphics({ x: 0, y: 0, add: false });
            g.fillStyle(0xffffff, 1);
            g.fillCircle(8, 8, 8);
            g.generateTexture('particle_soft', 16, 16);
            g.destroy();
        }
    }

    create() {
        const level = this.currentLevelData;

        this.physics.world.setBounds(0, -500, level.worldWidth, level.worldHeight + 700);

        // 1. Fond casino rouge-orangé
        this.createCasinoBackground(level);

        // 2. Conteneur visuel et liste unifiée des plateformes OBB
        this.levelVisuals = this.add.container(0, 0);
        this.levelVisuals.setDepth(5);
        this.activeColliders = [];
        this.goalContainer = null;

        // 3. Joueur
        this.player = new CoinPlayer(this, level.spawn.x, level.spawn.y);

        // 4. Construction des éléments du niveau
        this.buildLevelEntities(level);

        // 5. Caméra
        this.setupCamera(level);

        // 6. Contrôles simultanés QWERTY / AZERTY / Flèches / Espace (règle CrazyGames)
        this.setupInputs();

        // 7. CrazyGames SDK v3
        cgSDK.setGameContext({ level: level.id });
        cgSDK.gameplayStart();

        // 8. DevTool Éditeur de niveau (à supprimer avant publication)
        this.levelEditor = new LevelEditor(this); // DEVTOOL
        this.events.once('shutdown', () => {
            if (this.levelEditor) this.levelEditor.destroy(); // DEVTOOL
        });
    }

    setupCamera(level) {
        this.cameras.main.setBounds(0, 0, level.worldWidth, level.worldHeight);
        if (level.worldWidth > this.scale.width || level.worldHeight > this.scale.height) {
            this.cameras.main.startFollow(this.player, false, 0.14, 0.14);
            this.cameras.main.setFollowOffset(-50, 30);
        } else {
            this.cameras.main.stopFollow();
            this.cameras.main.setScroll(0, 0);
        }
    }

    rebuildLevelFromEditor(newLevelData, resetPlayer = false) {
        this.currentLevelData = newLevelData;
        this.physics.world.setBounds(0, -500, newLevelData.worldWidth, newLevelData.worldHeight + 700);

        this.levelVisuals.removeAll(true);
        this.activeColliders = [];

        if (this.goalContainer) {
            this.goalContainer.destroy();
            this.goalContainer = null;
        }

        this.buildLevelEntities(newLevelData);
        this.cameras.main.setBounds(0, 0, newLevelData.worldWidth, newLevelData.worldHeight);

        if (resetPlayer && newLevelData.spawn) {
            this.player.resetState(newLevelData.spawn.x, newLevelData.spawn.y);
        }
    }

    createCasinoBackground(level) {
        const { width, height } = this.scale;
        const t = level.theme || LEVEL_1.theme;

        const bg = this.add.graphics();
        bg.fillGradientStyle(t.skyTop, t.skyTop, t.skyBottom, t.skyBottom, 1);
        bg.fillRect(0, 0, width, height);
        bg.setScrollFactor(0);
        bg.setDepth(0);

        const glow = this.add.graphics();
        glow.fillStyle(t.spotlight, 0.08);
        glow.fillCircle(width * 0.5, height * 0.42, 420);
        glow.fillStyle(t.spotlight, 0.07);
        glow.fillCircle(width * 0.5, height * 0.42, 230);
        glow.setScrollFactor(0);
        glow.setDepth(1);

        const beams = this.add.graphics();
        beams.fillStyle(0xfef3c7, 0.035);
        beams.fillTriangle(width * 0.2, 0, width * 0.35, 0, width * 0.65, height);
        beams.fillTriangle(width * 0.8, 0, width * 0.65, 0, width * 0.35, height);
        beams.setScrollFactor(0);
        beams.setDepth(1);
    }

    buildLevelEntities(level) {
        this.activeColliders = [];

        (level.platforms || []).forEach((p) => {
            if (p.type === 'spikes') {
                this.createRotatedSpikes(p);
                this.activeColliders.push(p);
            } else if (p.type === 'trampoline') {
                const slimeVis = this.createRotatedTrampoline(p);
                this.activeColliders.push({
                    ...p,
                    _onBounce: () => {
                        this.tweens.killTweensOf(slimeVis);
                        slimeVis.y = 4;
                        slimeVis.scaleY = 0.76;
                        this.tweens.add({
                            targets: slimeVis,
                            y: 0,
                            scaleY: 1,
                            duration: 280,
                            ease: 'Elastic.easeOut'
                        });
                    }
                });
            } else if (p.type === 'ice') {
                this.createRotatedIce(p);
                this.activeColliders.push(p);
            } else if (p.type === 'chocolate') {
                this.createRotatedChocolate(p);
                this.activeColliders.push(p);
            } else {
                this.createRotatedBlock(p);
                this.activeColliders.push(p);
            }
        });

        if (level.goal) {
            this.createGoalPortal(level.goal);
        }
    }

    // 1. BLOC DE BASE (Friction 0.5)
    createRotatedBlock(p) {
        const cx = p.x + p.width / 2;
        const cy = p.y + p.height / 2;
        const hw = p.width / 2;
        const hh = p.height / 2;

        const container = this.add.container(cx, cy);
        container.setAngle(p.angle || 0);
        this.levelVisuals.add(container);

        const g = this.add.graphics();
        container.add(g);

        g.fillStyle(0x180408, 0.28);
        g.fillRoundedRect(-hw + 3, -hh + 5, p.width, p.height, 8);

        g.fillStyle(0x9c6234, 1);
        g.fillRoundedRect(-hw, -hh, p.width, p.height, 8);

        const topH = Math.min(20, p.height);
        g.fillStyle(0xc08552, 1);
        g.fillRoundedRect(-hw, -hh, p.width, topH, { tl: 8, tr: 8, bl: 3, br: 3 });

        g.fillStyle(0xe6b88a, 0.7);
        g.fillRect(-hw + 4, -hh + 2, Math.max(0, p.width - 8), 3.5);

        g.lineStyle(2.5, 0x29170b, 1);
        g.strokeRoundedRect(-hw, -hh, p.width, p.height, 8);
    }

    // 2. PIQUES MORTELLES
    createRotatedSpikes(p) {
        const cx = p.x + p.width / 2;
        const cy = p.y + p.height / 2;
        const hw = p.width / 2;
        const hh = p.height / 2;

        const container = this.add.container(cx, cy);
        container.setAngle(p.angle || 0);
        this.levelVisuals.add(container);

        const g = this.add.graphics();
        container.add(g);

        const count = Math.max(1, Math.floor(p.width / 18));
        const step = p.width / count;

        g.fillStyle(0x1e293b, 1);
        g.fillRect(-hw, hh - 6, p.width, 6);

        for (let i = 0; i < count; i++) {
            const x1 = -hw + i * step;
            const y1 = hh - 5;
            const x2 = x1 + step * 0.5;
            const y2 = -hh;
            const x3 = x1 + step;

            g.fillStyle(0xe2e8f0, 1);
            g.fillTriangle(x1, y1, x2, y2, x3, y1);

            g.fillStyle(0x94a3b8, 0.75);
            g.fillTriangle((x1 + x3) * 0.5, y1, x2, y2, x3, y1);

            g.lineStyle(2, 0x18181b, 1);
            g.strokeTriangle(x1, y1, x2, y2, x3, y1);
        }
    }

    // 3. TRAMPOLINE : Bloc violet avec texture gluante (Friction 0.2)
    createRotatedTrampoline(p) {
        const cx = p.x + p.width / 2;
        const cy = p.y + p.height / 2;
        const hw = p.width / 2;
        const hh = p.height / 2;

        const container = this.add.container(cx, cy);
        container.setAngle(p.angle || 0);
        this.levelVisuals.add(container);

        const g = this.add.graphics();
        container.add(g);

        g.fillStyle(0x180408, 0.28);
        g.fillRoundedRect(-hw + 3, -hh + 5, p.width, p.height, 9);

        g.fillStyle(0x5b21b6, 1);
        g.fillRoundedRect(-hw, -hh, p.width, p.height, 9);

        g.fillStyle(0x7c3aed, 0.92);
        g.fillRoundedRect(-hw + 3, -hh + 3, Math.max(0, p.width - 6), Math.max(4, p.height - 6), 7);

        g.fillStyle(0xc4b5fd, 0.35);
        for (let bx = -hw + 16; bx < hw - 14; bx += 28) {
            const r = 2.5 + (Math.abs(Math.round(bx)) % 3);
            g.fillCircle(bx, 2, r);
            if (p.height > 24) {
                g.fillCircle(bx + 10, -3, r * 0.75);
            }
        }

        const slimeVis = this.add.graphics();
        const slimeH = Math.min(13, p.height * 0.5);
        slimeVis.fillStyle(0xa855f7, 1);
        slimeVis.fillRoundedRect(-hw, -hh, p.width, slimeH, { tl: 9, tr: 9, bl: 4, br: 4 });

        for (let dx = -hw + 12; dx < hw - 12; dx += 20) {
            const dripLen = 5 + ((Math.abs(Math.round(dx)) * 5) % 8);
            if (slimeH + dripLen < p.height + 4) {
                slimeVis.fillRoundedRect(dx - 3.5, -hh + slimeH - 2, 7, dripLen, 3.5);
            }
        }

        slimeVis.fillStyle(0xf3e8ff, 0.72);
        slimeVis.fillRoundedRect(-hw + 6, -hh + 2.5, Math.max(0, p.width - 12), 3, 2);

        container.add(slimeVis);

        g.lineStyle(2.5, 0x2e1065, 1);
        g.strokeRoundedRect(-hw, -hh, p.width, p.height, 9);

        return slimeVis;
    }

    // 4. GLACE (Friction 0)
    createRotatedIce(p) {
        const cx = p.x + p.width / 2;
        const cy = p.y + p.height / 2;
        const hw = p.width / 2;
        const hh = p.height / 2;

        const container = this.add.container(cx, cy);
        container.setAngle(p.angle || 0);
        this.levelVisuals.add(container);

        const g = this.add.graphics();
        container.add(g);

        g.fillStyle(0x0284c7, 0.92);
        g.fillRoundedRect(-hw, -hh, p.width, p.height, 8);

        g.fillStyle(0x38bdf8, 0.85);
        g.fillRoundedRect(-hw + 2, -hh + 2, Math.max(0, p.width - 4), Math.max(4, p.height - 6), 6);

        g.fillStyle(0xe0f2fe, 0.95);
        g.fillRoundedRect(-hw, -hh, p.width, Math.min(8, p.height * 0.35), { tl: 8, tr: 8, bl: 2, br: 2 });

        g.fillStyle(0xffffff, 0.45);
        for (let sx = -hw + 14; sx < hw - 20; sx += 44) {
            g.beginPath();
            g.moveTo(sx, -hh + 4);
            g.lineTo(sx + 10, -hh + 4);
            g.lineTo(sx + 2, hh - 4);
            g.lineTo(sx - 8, hh - 4);
            g.closePath();
            g.fillPath();
        }

        g.lineStyle(2.4, 0x0c4a6e, 1);
        g.strokeRoundedRect(-hw, -hh, p.width, p.height, 8);
    }

    // 5. CHOCOLAT : Tablette moulée & glaçage (Friction 1)
    createRotatedChocolate(p) {
        const cx = p.x + p.width / 2;
        const cy = p.y + p.height / 2;
        const hw = p.width / 2;
        const hh = p.height / 2;

        const container = this.add.container(cx, cy);
        container.setAngle(p.angle || 0);
        this.levelVisuals.add(container);

        const g = this.add.graphics();
        container.add(g);

        g.fillStyle(0x180408, 0.3);
        g.fillRoundedRect(-hw + 3, -hh + 5, p.width, p.height, 8);

        g.fillStyle(0x2d0e06, 1);
        g.fillRoundedRect(-hw, -hh, p.width, p.height, 8);

        g.fillStyle(0x4e1c0d, 1);
        g.fillRoundedRect(-hw + 2, -hh + 2, Math.max(0, p.width - 4), Math.max(4, p.height - 4), 6);

        const tileW = 28;
        const padX = 6;
        const innerTop = -hh + 11;
        const innerH = Math.max(6, p.height - 16);

        if (p.height >= 22) {
            for (let tx = -hw + padX; tx < hw - padX - 10; tx += tileW) {
                const wCell = Math.min(tileW - 4, hw - padX - tx);
                if (wCell <= 6) continue;

                g.fillStyle(0x240a04, 0.9);
                g.fillRoundedRect(tx, innerTop, wCell, innerH, 3);

                g.fillStyle(0x632613, 1);
                g.fillRoundedRect(tx + 2, innerTop + 2, Math.max(2, wCell - 4), Math.max(2, innerH - 4), 2);

                g.fillStyle(0x8c3b1e, 0.65);
                g.fillRect(tx + 2, innerTop + 2, Math.max(2, wCell - 4), 2);
            }
        }

        const glazeH = Math.min(12, p.height * 0.45);
        g.fillStyle(0x6b2814, 1);
        g.fillRoundedRect(-hw, -hh, p.width, glazeH, { tl: 8, tr: 8, bl: 3, br: 3 });

        for (let dx = -hw + 14; dx < hw - 14; dx += 24) {
            const dripH = 4 + ((Math.abs(Math.round(dx)) * 7) % 7);
            if (glazeH + dripH < p.height - 2) {
                g.fillRoundedRect(dx - 4, -hh + glazeH - 2, 8, dripH, 4);
            }
        }

        g.fillStyle(0xd97706, 0.42);
        g.fillRoundedRect(-hw + 6, -hh + 2.5, Math.max(0, p.width - 12), 2.8, 2);

        g.lineStyle(2.5, 0x180804, 1);
        g.strokeRoundedRect(-hw, -hh, p.width, p.height, 8);
    }

    createGoalPortal(goal) {
        this.goalContainer = this.add.container(goal.x, goal.y);
        this.goalContainer.setDepth(6);

        const aura = this.add.graphics();
        aura.fillStyle(0xfbbf24, 0.22);
        aura.fillCircle(0, 0, 40);

        const ring = this.add.graphics();
        ring.lineStyle(4, 0xfbbf24, 1);
        ring.strokeCircle(0, 0, 30);

        const innerRing = this.add.graphics();
        innerRing.lineStyle(2, 0xfef08a, 0.9);
        innerRing.strokeCircle(0, 0, 20);

        this.goalContainer.add([aura, ring, innerRing]);

        this.tweens.add({
            targets: [aura, ring],
            scaleX: 1.1,
            scaleY: 1.1,
            alpha: 0.78,
            duration: 950,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
    }

    checkGoalOverlap() {
        const goal = this.currentLevelData.goal;
        if (!goal || this.levelCompleted || this.isDead) return;

        const playerCenterY = this.player.y - this.player.capsuleHeight * 0.5;
        const dx = Math.abs(this.player.x - goal.x);
        const dy = Math.abs(playerCenterY - goal.y);

        if (dx <= 34 && dy <= 48) {
            this.handleLevelComplete();
        }
    }

    handleSpikeHit() {
        if (this.isDead || this.levelCompleted) return;
        this.isDead = true;

        soundFX.playHurt();
        this.cameras.main.shake(180, 0.012);

        const burst = this.add.particles(this.player.x, this.player.y - 28, 'particle_soft', {
            speed: { min: 80, max: 240 },
            scale: { start: 0.85, end: 0 },
            alpha: { start: 1, end: 0 },
            tint: [0xfbbf24, 0xef4444, 0xffffff],
            lifespan: 380,
            quantity: 16,
            emitting: false
        });
        burst.setDepth(20);
        burst.explode(16);

        this.player.setVisible(false);
        this.player.vx = 0;
        this.player.vy = 0;

        this.time.delayedCall(420, () => {
            burst.destroy();
            this.player.setVisible(true);
            this.respawnPlayer();
            this.isDead = false;
        });
    }

    setupInputs() {
        this.keys = this.input.keyboard.addKeys({
            leftArrow: Phaser.Input.Keyboard.KeyCodes.LEFT,
            rightArrow: Phaser.Input.Keyboard.KeyCodes.RIGHT,
            upArrow: Phaser.Input.Keyboard.KeyCodes.UP,
            a: Phaser.Input.Keyboard.KeyCodes.A,
            q: Phaser.Input.Keyboard.KeyCodes.Q,
            d: Phaser.Input.Keyboard.KeyCodes.D,
            w: Phaser.Input.Keyboard.KeyCodes.W,
            z: Phaser.Input.Keyboard.KeyCodes.Z,
            space: Phaser.Input.Keyboard.KeyCodes.SPACE,
            r: Phaser.Input.Keyboard.KeyCodes.R
        });
    }

    handleLevelComplete() {
        if (this.levelCompleted || this.isDead) return;
        this.levelCompleted = true;
        cgSDK.gameplayStop();
        cgSDK.happytime();
        soundFX.playWin();
        this.time.delayedCall(1200, () => {
            this.respawnPlayer();
            this.levelCompleted = false;
            cgSDK.gameplayStart();
        });
    }

    respawnPlayer() {
        this.player.resetState(this.currentLevelData.spawn.x, this.currentLevelData.spawn.y);
    }

    update(time, delta) {
        const clampedDelta = Math.min(delta, 50);

        if (this.levelEditor) {
            this.levelEditor.update(clampedDelta); // DEVTOOL
        }

        if (this.physics.world.isPaused || this.isDead || this.levelCompleted) return;

        if (this.player.y > this.currentLevelData.worldHeight + 90 || Phaser.Input.Keyboard.JustDown(this.keys.r)) {
            this.respawnPlayer();
        }

        const left = this.keys.leftArrow.isDown || this.keys.a.isDown || this.keys.q.isDown;
        const right = this.keys.rightArrow.isDown || this.keys.d.isDown;
        const jumpDown =
            this.keys.upArrow.isDown ||
            this.keys.w.isDown ||
            this.keys.z.isDown ||
            this.keys.space.isDown;

        const inputState = {
            left,
            right,
            jumpDown,
            jumpJustPressed: jumpDown && !this.jumpWasDown,
            jumpJustReleased: !jumpDown && this.jumpWasDown
        };

        this.jumpWasDown = jumpDown;

        this.player.update(
            clampedDelta,
            inputState,
            this.activeColliders,
            this.currentLevelData.worldWidth,
            () => this.handleSpikeHit()
        );

        this.checkGoalOverlap();
    }
}