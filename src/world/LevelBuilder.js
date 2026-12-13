import { UpgradeBlock } from '../entities/UpgradeBlock.js';
import { RecordScreen } from '../ui/RecordScreen.js';
import { ELEVATOR_ZONE, LEVEL1_ENTRY_X, LEVEL2_HUB_OFFSET_X } from '../levels/level1.js';

export class LevelBuilder {
    constructor(scene) {
        this.scene = scene;
    }

    _ensureBackgroundTextures() {
        const s = this.scene;

        if (!s.textures.exists('casino_modern_grid')) {
            const size = 160;
            const g = s.make.graphics({ x: 0, y: 0, add: false });

            g.lineStyle(1, 0xfbbf24, 0.045);
            g.beginPath();
            g.moveTo(0, 0).lineTo(0, size).moveTo(size * 0.5, 0).lineTo(size * 0.5, size).strokePath();

            const cx = size * 0.5;
            const cy = size * 0.5;
            g.lineStyle(1.2, 0xfbbf24, 0.075);
            g.beginPath()
                .moveTo(cx, cy - 34).lineTo(cx + 24, cy).lineTo(cx, cy + 34).lineTo(cx - 24, cy)
                .closePath().strokePath();

            g.lineStyle(1, 0xfef3c7, 0.045);
            g.beginPath()
                .moveTo(cx, cy - 22).lineTo(cx + 15, cy).lineTo(cx, cy + 22).lineTo(cx - 15, cy)
                .closePath().strokePath();

            g.fillStyle(0xfbbf24, 0.12);
            g.fillCircle(0, 0, 1.8).fillCircle(cx, 0, 1.5).fillCircle(0, cy, 1.5);

            g.generateTexture('casino_modern_grid', size, size);
            g.destroy();
        }

        if (!s.textures.exists('casino_modern_arches')) {
            const w = 480;
            const h = 720;
            const g = s.make.graphics({ x: 0, y: 0, add: false });

            const archCenterX = w * 0.5;
            const archW = 280;
            const archRadius = archW * 0.5;
            const archTopY = 175;

            g.lineStyle(1.5, 0xfbbf24, 0.14);
            g.beginPath()
                .moveTo(archCenterX - archRadius, h)
                .lineTo(archCenterX - archRadius, archTopY + archRadius)
                .arc(archCenterX, archTopY + archRadius, archRadius, Math.PI, 0, false)
                .lineTo(archCenterX + archRadius, h)
                .strokePath();

            const innerR = archRadius - 12;
            g.lineStyle(1, 0xfef3c7, 0.06);
            g.beginPath()
                .moveTo(archCenterX - innerR, h)
                .lineTo(archCenterX - innerR, archTopY + archRadius)
                .arc(archCenterX, archTopY + archRadius, innerR, Math.PI, 0, false)
                .lineTo(archCenterX + innerR, h)
                .strokePath();

            g.fillStyle(0x09040c, 0.35).fillRect(0, 0, 14, h).fillRect(w - 14, 0, 14, h);
            g.fillStyle(0x08030a, 0.55).fillRect(0, h - 54, w, 54);
            g.lineStyle(1.5, 0xfbbf24, 0.15).beginPath().moveTo(0, h - 54).lineTo(w, h - 54).strokePath();

            g.generateTexture('casino_modern_arches', w, h);
            g.destroy();
        }
    }

    createCasinoBackground(level) {
        const s = this.scene;
        const { width, height } = s.scale;

        this._ensureBackgroundTextures();

        const backdrop = s.add.graphics().setScrollFactor(0).setDepth(0);
        const patternLayer = s.add.tileSprite(0, 0, width, height, 'casino_modern_grid')
            .setOrigin(0, 0).setScrollFactor(0).setDepth(0.4);
        const archesLayer = s.add.tileSprite(0, 0, width, height, 'casino_modern_arches')
            .setOrigin(0, 0).setScrollFactor(0).setDepth(0.8);
        const frameLayer = s.add.graphics().setScrollFactor(0).setDepth(1.2);

        const redrawResponsiveLayers = (w, h) => {
            backdrop.clear();
            backdrop.fillGradientStyle(0x0b0510, 0x0b0510, 0x1e0916, 0x1e0916, 1);
            backdrop.fillRect(0, 0, w, h * 0.58);
            backdrop.fillGradientStyle(0x1e0916, 0x1e0916, 0x331119, 0x331119, 1);
            backdrop.fillRect(0, h * 0.57, w, h * 0.44);

            patternLayer.setSize(w, h);
            archesLayer.setSize(w, h);
            archesLayer.tileScaleY = h / 720;
            archesLayer.tileScaleX = h / 720;

            frameLayer.clear();
            frameLayer.fillStyle(0x050208, 0.38).fillRect(0, 0, w, 26).fillRect(0, h - 20, w, 20);
        };

        redrawResponsiveLayers(width, height);

        const onPostUpdate = () => {
            const camX = s.cameras.main.scrollX;
            patternLayer.tilePositionX = camX * 0.08;
            archesLayer.tilePositionX = (camX * 0.22) / archesLayer.tileScaleX;
        };

        const onResize = (gameSize) => redrawResponsiveLayers(gameSize.width, gameSize.height);

        s.events.on('postupdate', onPostUpdate);
        s.scale.on('resize', onResize);

        s.events.once('shutdown', () => {
            s.events.off('postupdate', onPostUpdate);
            s.scale.off('resize', onResize);
        });
    }

    createCampaignDecor(progress) {
        const s = this.scene;
        s.campaignDecorContainer.removeAll(true);
        s.campaignForegroundContainer.removeAll(true);
        if (s.recordScreen) {
            s.recordScreen.destroy();
            s.recordScreen = null;
        }

        // Ascenseur à gauche du hub
        const elevTopY = ELEVATOR_ZONE.y - ELEVATOR_ZONE.height;
        const elevW = ELEVATOR_ZONE.width;
        const elevH = ELEVATOR_ZONE.height;
        const elevLeft = ELEVATOR_ZONE.x - elevW * 0.5;

        const elevG = s.add.graphics();
        elevG.fillStyle(0x0f172a, 0.85).fillRoundedRect(elevLeft, elevTopY, elevW, elevH, 10);
        elevG.lineStyle(2, 0xfbbf24, 0.85).strokeRoundedRect(elevLeft, elevTopY, elevW, elevH, 10);
        elevG.lineStyle(1, 0x94a3b8, 0.35).beginPath().moveTo(ELEVATOR_ZONE.x, elevTopY + 8).lineTo(ELEVATOR_ZONE.x, elevTopY + elevH - 8).strokePath();

        const elevLabel = s.add.text(ELEVATOR_ZONE.x, elevTopY - 14, 'LIFT ▲▼', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '11px',
            fontWeight: '900',
            color: '#fef08a',
            resolution: Math.max(2, Math.min(window.devicePixelRatio || 2, 3))
        }).setOrigin(0.5);

        s.campaignDecorContainer.add([elevG, elevLabel]);

        // Pancarte Hub Level 2
        const l2Sign = s.add.text(LEVEL2_HUB_OFFSET_X + 260, 445, 'LEVEL 2 HUB', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '16px',
            fontWeight: '900',
            color: '#c4b5fd',
            resolution: Math.max(2, Math.min(window.devicePixelRatio || 2, 3))
        }).setOrigin(0.5);
        s.campaignDecorContainer.add(l2Sign);

        // Record monitor Level 1
        s.recordScreen = new RecordScreen(s, 1075, 580);
        s.recordScreen.updateData(progress.bestTimeMs, progress.cloneGoldPerRun, progress.goldPerRun);

        // Portail d'entrée Level 1 aligné dans l'ouverture (y: 438 -> sol y: 580)
        const gateTopY = 438;
        const gateBottomY = 580;
        const gateHeight = gateBottomY - gateTopY;

        const gateBeam = s.add.graphics();
        gateBeam.fillStyle(0x34d399, 0.16).fillRect(LEVEL1_ENTRY_X - 8, gateTopY, 16, gateHeight);
        gateBeam.fillStyle(0x6ee7b7, 0.55).fillRect(LEVEL1_ENTRY_X - 1.5, gateTopY, 3, gateHeight);
        s.campaignForegroundContainer.add(gateBeam);

        s.tweens.add({
            targets: gateBeam,
            alpha: 0.45,
            duration: 750,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
    }

    buildLevelEntities(level, progress) {
        const s = this.scene;
        s.activeColliders = [];
        const sortedPlatforms = [...(level.platforms || [])].sort((a, b) => (a.z || 0) - (b.z || 0));

        sortedPlatforms.forEach((p) => {
            if (p.type === 'upgrade_block') {
                const initialLvl = progress.getUpgradeLevel(p.id);
                const ub = new UpgradeBlock(s, p, initialLvl, progress.gold);
                s.upgradeBlocks.push(ub);
                s.upgradeBlockByPlatform.set(p, ub);
                s.activeColliders.push(p);
            } else if (p.type === 'spikes') {
                this.createRotatedSpikes(p);
                s.activeColliders.push(p);
            } else if (p.type === 'trampoline') {
                const slimeVis = this.createRotatedTrampoline(p);
                s.activeColliders.push({
                    ...p,
                    _onBounce: () => {
                        s.tweens.killTweensOf(slimeVis);
                        slimeVis.y = 4;
                        slimeVis.scaleY = 0.76;
                        s.tweens.add({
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
                s.activeColliders.push(p);
            } else if (p.type === 'chocolate') {
                this.createRotatedChocolate(p);
                s.activeColliders.push(p);
            } else {
                this.createRotatedBlock(p);
                s.activeColliders.push(p);
            }
        });

        if (level.goal) {
            this.createGoalPortal(level.goal);
        }
    }

    _createPlatformGraphics(p) {
        const cx = p.x + p.width / 2;
        const cy = p.y + p.height / 2;
        const container = this.scene.add.container(cx, cy).setAngle(p.angle || 0);
        this.scene.levelVisuals.add(container);
        const g = this.scene.add.graphics();
        container.add(g);
        return { container, g, hw: p.width / 2, hh: p.height / 2 };
    }

    createRotatedBlock(p) {
        const { g, hw, hh } = this._createPlatformGraphics(p);
        g.fillStyle(0x180408, 0.28).fillRoundedRect(-hw + 3, -hh + 5, p.width, p.height, 8);
        g.fillStyle(0x9c6234, 1).fillRoundedRect(-hw, -hh, p.width, p.height, 8);
        g.fillStyle(0xc08552, 1).fillRoundedRect(-hw, -hh, p.width, Math.min(20, p.height), { tl: 8, tr: 8, bl: 3, br: 3 });
        g.fillStyle(0xe6b88a, 0.7).fillRect(-hw + 4, -hh + 2, Math.max(0, p.width - 8), 3.5);
        g.lineStyle(2.5, 0x29170b, 1).strokeRoundedRect(-hw, -hh, p.width, p.height, 8);
    }

    createRotatedSpikes(p) {
        const { g, hw, hh } = this._createPlatformGraphics(p);
        const count = Math.max(1, Math.floor(p.width / 18));
        const step = p.width / count;

        g.fillStyle(0x1e293b, 1).fillRect(-hw, hh - 6, p.width, 6);
        for (let i = 0; i < count; i++) {
            const x1 = -hw + i * step;
            const y1 = hh - 5;
            const x2 = x1 + step * 0.5;
            const y2 = -hh;
            const x3 = x1 + step;

            g.fillStyle(0xe2e8f0, 1).fillTriangle(x1, y1, x2, y2, x3, y1);
            g.fillStyle(0x94a3b8, 0.75).fillTriangle((x1 + x3) * 0.5, y1, x2, y2, x3, y1);
            g.lineStyle(2, 0x18181b, 1).strokeTriangle(x1, y1, x2, y2, x3, y1);
        }
    }

    createRotatedTrampoline(p) {
        const { container, g, hw, hh } = this._createPlatformGraphics(p);
        g.fillStyle(0x180408, 0.28).fillRoundedRect(-hw + 3, -hh + 5, p.width, p.height, 9);
        g.fillStyle(0x5b21b6, 1).fillRoundedRect(-hw, -hh, p.width, p.height, 9);
        g.fillStyle(0x7c3aed, 0.92).fillRoundedRect(-hw + 3, -hh + 3, Math.max(0, p.width - 6), Math.max(4, p.height - 6), 7);

        g.fillStyle(0xc4b5fd, 0.35);
        for (let bx = -hw + 16; bx < hw - 14; bx += 28) {
            const r = 2.5 + (Math.abs(Math.round(bx)) % 3);
            g.fillCircle(bx, 2, r);
            if (p.height > 24) g.fillCircle(bx + 10, -3, r * 0.75);
        }

        const slimeVis = this.scene.add.graphics();
        const slimeH = Math.min(13, p.height * 0.5);
        slimeVis.fillStyle(0xa855f7, 1).fillRoundedRect(-hw, -hh, p.width, slimeH, { tl: 9, tr: 9, bl: 4, br: 4 });

        for (let dx = -hw + 12; dx < hw - 12; dx += 20) {
            const dripLen = 5 + ((Math.abs(Math.round(dx)) * 5) % 8);
            if (slimeH + dripLen < p.height + 4) {
                slimeVis.fillRoundedRect(dx - 3.5, -hh + slimeH - 2, 7, dripLen, 3.5);
            }
        }
        slimeVis.fillStyle(0xf3e8ff, 0.72).fillRoundedRect(-hw + 6, -hh + 2.5, Math.max(0, p.width - 12), 3, 2);
        container.add(slimeVis);

        g.lineStyle(2.5, 0x2e1065, 1).strokeRoundedRect(-hw, -hh, p.width, p.height, 9);
        return slimeVis;
    }

    createRotatedIce(p) {
        const { g, hw, hh } = this._createPlatformGraphics(p);
        g.fillStyle(0x0284c7, 0.92).fillRoundedRect(-hw, -hh, p.width, p.height, 8);
        g.fillStyle(0x38bdf8, 0.85).fillRoundedRect(-hw + 2, -hh + 2, Math.max(0, p.width - 4), Math.max(4, p.height - 6), 6);
        g.fillStyle(0xe0f2fe, 0.95).fillRoundedRect(-hw, -hh, p.width, Math.min(8, p.height * 0.35), { tl: 8, tr: 8, bl: 2, br: 2 });

        g.fillStyle(0xffffff, 0.45);
        for (let sx = -hw + 14; sx < hw - 20; sx += 44) {
            g.beginPath()
                .moveTo(sx, -hh + 4).lineTo(sx + 10, -hh + 4)
                .lineTo(sx + 2, hh - 4).lineTo(sx - 8, hh - 4)
                .closePath().fillPath();
        }
        g.lineStyle(2.4, 0x0c4a6e, 1).strokeRoundedRect(-hw, -hh, p.width, p.height, 8);
    }

    createRotatedChocolate(p) {
        const { g, hw, hh } = this._createPlatformGraphics(p);
        g.fillStyle(0x180408, 0.3).fillRoundedRect(-hw + 3, -hh + 5, p.width, p.height, 8);
        g.fillStyle(0x2d0e06, 1).fillRoundedRect(-hw, -hh, p.width, p.height, 8);
        g.fillStyle(0x4e1c0d, 1).fillRoundedRect(-hw + 2, -hh + 2, Math.max(0, p.width - 4), Math.max(4, p.height - 4), 6);

        const tileW = 28;
        const padX = 6;
        const innerTop = -hh + 11;
        const innerH = Math.max(6, p.height - 16);

        if (p.height >= 22) {
            for (let tx = -hw + padX; tx < hw - padX - 10; tx += tileW) {
                const wCell = Math.min(tileW - 4, hw - padX - tx);
                if (wCell <= 6) continue;
                g.fillStyle(0x240a04, 0.9).fillRoundedRect(tx, innerTop, wCell, innerH, 3);
                g.fillStyle(0x632613, 1).fillRoundedRect(tx + 2, innerTop + 2, Math.max(2, wCell - 4), Math.max(2, innerH - 4), 2);
                g.fillStyle(0x8c3b1e, 0.65).fillRect(tx + 2, innerTop + 2, Math.max(2, wCell - 4), 2);
            }
        }

        const glazeH = Math.min(12, p.height * 0.45);
        g.fillStyle(0x6b2814, 1).fillRoundedRect(-hw, -hh, p.width, glazeH, { tl: 8, tr: 8, bl: 3, br: 3 });

        for (let dx = -hw + 14; dx < hw - 14; dx += 24) {
            const dripH = 4 + ((Math.abs(Math.round(dx)) * 7) % 7);
            if (glazeH + dripH < p.height - 2) {
                g.fillRoundedRect(dx - 4, -hh + glazeH - 2, 8, dripH, 4);
            }
        }
        g.fillStyle(0xd97706, 0.42).fillRoundedRect(-hw + 6, -hh + 2.5, Math.max(0, p.width - 12), 2.8, 2);
        g.lineStyle(2.5, 0x180804, 1).strokeRoundedRect(-hw, -hh, p.width, p.height, 8);
    }

    createGoalPortal(goal) {
        const s = this.scene;
        s.goalContainer = s.add.container(goal.x, goal.y).setDepth(6);

        const aura = s.add.graphics().fillStyle(0xfbbf24, 0.22).fillCircle(0, 0, 40);
        const ring = s.add.graphics().lineStyle(4, 0xfbbf24, 1).strokeCircle(0, 0, 30);
        const innerRing = s.add.graphics().lineStyle(2, 0xfef08a, 0.9).strokeCircle(0, 0, 20);

        s.goalContainer.add([aura, ring, innerRing]);
        s.tweens.add({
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
}