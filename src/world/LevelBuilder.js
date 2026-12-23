import { UpgradeBlock } from '../entities/UpgradeBlock.js';
import { SlotMachine } from '../entities/SlotMachine.js';
import { RecordScreen } from '../ui/RecordScreen.js';
import {
    getFloorOrder,
    getMaxFloorOrder,
    formatFloorLabel
} from '../managers/ProgressManager.js';

const TEXT_RESOLUTION = Math.max(1, Math.min(window.devicePixelRatio || 1, 2));

export class LevelBuilder {
    constructor(scene) {
        this.scene = scene;
    }

    _hash(a, b = 0, c = 0) {
        const n = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
        return n - Math.floor(n);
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

    _ensureBlockTextures() {
        const s = this.scene;

        // Grain de bois acajou / laiton (planches chaudes cohérentes avec le décor)
        if (!s.textures.exists('block_wood_tile')) {
            const w = 128;
            const h = 64;
            const g = s.make.graphics({ x: 0, y: 0, add: false });

            // Jointures de planches horizontales
            const seams = [21, 43];
            seams.forEach((sy) => {
                g.fillStyle(0x3a1c0a, 0.42).fillRect(0, sy, w, 1.5);
                g.fillStyle(0xfde68a, 0.12).fillRect(0, sy + 1.5, w, 1);
            });

            // Jointures verticales décalées
            g.fillStyle(0x3a1c0a, 0.32);
            g.fillRect(42, 0, 1.5, 21);
            g.fillRect(98, 21, 1.5, 22);
            g.fillRect(24, 43, 1.5, 21);

            // Fibres du bois subtiles
            const fibers = [
                { x: 4, y: 6, len: 30, a: 0.22 },
                { x: 54, y: 9, len: 48, a: 0.18 },
                { x: 18, y: 15, len: 20, a: 0.16 },
                { x: 10, y: 27, len: 62, a: 0.2 },
                { x: 82, y: 34, len: 34, a: 0.16 },
                { x: 36, y: 50, len: 56, a: 0.22 },
                { x: 4, y: 57, len: 22, a: 0.15 }
            ];
            fibers.forEach((f) => {
                g.fillStyle(0x4a240e, f.a).fillRoundedRect(f.x, f.y, f.len, 2, 1);
                g.fillStyle(0xf3c898, f.a * 0.65).fillRect(f.x + 2, f.y + 2, Math.max(0, f.len - 4), 1);
            });

            // Petit nœud de bois discret
            g.lineStyle(1, 0x3a1c0a, 0.22).strokeEllipse(74, 12, 10, 4);
            g.lineStyle(1, 0x3a1c0a, 0.18).strokeEllipse(112, 52, 9, 4);

            g.generateTexture('block_wood_tile', w, h);
            g.destroy();
        }

        // Facettes cristallines de glace (1 seule draw call même sur un mur de 10 000 px)
        if (!s.textures.exists('block_ice_tile')) {
            const size = 128;
            const g = s.make.graphics({ x: 0, y: 0, add: false });

            // Bandes diagonales de réfraction
            g.fillStyle(0xe0f2fe, 0.18);
            g.beginPath()
                .moveTo(8, 0).lineTo(36, 0).lineTo(0, 36).lineTo(0, 8)
                .closePath().fillPath();
            g.beginPath()
                .moveTo(128, 8).lineTo(128, 36).lineTo(36, 128).lineTo(8, 128)
                .closePath().fillPath();

            g.fillStyle(0xffffff, 0.16);
            g.beginPath()
                .moveTo(68, 0).lineTo(84, 0).lineTo(0, 84).lineTo(0, 68)
                .closePath().fillPath();
            g.beginPath()
                .moveTo(128, 68).lineTo(128, 84).lineTo(84, 128).lineTo(68, 128)
                .closePath().fillPath();

            // Facettes sombres profondes
            g.fillStyle(0x0284c7, 0.2);
            g.fillTriangle(26, 46, 56, 30, 48, 66);
            g.fillTriangle(86, 92, 114, 72, 106, 110);

            // Micro-étincelles de givre
            const sparkles = [
                [24, 24, 4], [96, 30, 3], [52, 86, 3.5], [108, 104, 2.5], [14, 100, 2.5]
            ];
            sparkles.forEach(([sx, sy, sr]) => {
                g.fillStyle(0xffffff, 0.55);
                g.fillRect(sx - sr, sy - 0.6, sr * 2, 1.2);
                g.fillRect(sx - 0.6, sy - sr, 1.2, sr * 2);
            });

            g.lineStyle(1, 0xffffff, 0.16);
            g.beginPath()
                .moveTo(18, 60).lineTo(44, 44).lineTo(60, 54)
                .moveTo(74, 22).lineTo(100, 42)
                .strokePath();

            g.generateTexture('block_ice_tile', size, size);
            g.destroy();
        }

        // Bulles translucides de gelée / slime pour les trampolines
        if (!s.textures.exists('block_slime_tile')) {
            const w = 128;
            const h = 64;
            const g = s.make.graphics({ x: 0, y: 0, add: false });

            const bubbles = [
                [18, 18, 8], [54, 14, 5], [88, 22, 9], [116, 14, 4],
                [36, 44, 6], [70, 48, 7], [106, 46, 5], [10, 48, 4]
            ];
            bubbles.forEach(([bx, by, br]) => {
                g.fillStyle(0x2e1065, 0.24).fillCircle(bx, by + 1, br + 0.8);
                g.fillStyle(0xc4b5fd, 0.18).fillCircle(bx, by, br);
                g.fillStyle(0xf5f3ff, 0.55).fillCircle(bx - br * 0.34, by - br * 0.34, Math.max(1.2, br * 0.26));
            });

            g.generateTexture('block_slime_tile', w, h);
            g.destroy();
        }

        // Carré de chocolat moulé en relief (biseau 3D satiné)
        if (!s.textures.exists('block_choco_tile')) {
            const size = 36;
            const g = s.make.graphics({ x: 0, y: 0, add: false });

            g.fillStyle(0x240a04, 0.92).fillRect(0, 0, size, size);
            g.fillStyle(0x6e2b16, 1).fillRoundedRect(2, 2, size - 4, size - 4, 4);
            // Face centrale surélevée
            g.fillStyle(0x521d0d, 1).fillRoundedRect(5, 5, size - 10, size - 10, 2);
            // Biseau haut / gauche lumineux
            g.fillStyle(0x9c4524, 0.72).fillRect(4, 2.5, size - 8, 2.5);
            g.fillStyle(0x8a3a1c, 0.55).fillRect(2.5, 4, 2.5, size - 8);
            // Biseau bas / droite sombre
            g.fillStyle(0x2d0d05, 0.78).fillRect(4, size - 5, size - 8, 2.5);
            g.fillStyle(0x2d0d05, 0.65).fillRect(size - 5, 4, 2.5, size - 8);
            // Reflet satiné discret
            g.fillStyle(0xfde68a, 0.16).fillRoundedRect(6, 5.5, 10, 2, 1);

            g.generateTexture('block_choco_tile', size, size);
            g.destroy();
        }
    }

    createCasinoBackground(level) {
        const s = this.scene;
        const { width, height } = s.scale;
        const theme = level?.theme || {};
        const topColor = theme.skyTop ?? 0x0b0510;
        const midColor = theme.skyMid ?? 0x1e0916;
        const bottomColor = theme.skyBottom ?? 0x331119;

        this._ensureBackgroundTextures();

        const backdrop = s.add.graphics().setScrollFactor(0).setDepth(0);
        const patternLayer = s.add.tileSprite(0, 0, width, height, 'casino_modern_grid')
            .setOrigin(0, 0).setScrollFactor(0).setDepth(0.4);
        const archesLayer = s.add.tileSprite(0, 0, width, height, 'casino_modern_arches')
            .setOrigin(0, 0).setScrollFactor(0).setDepth(0.8);
        const frameLayer = s.add.graphics().setScrollFactor(0).setDepth(1.2);

        const redrawResponsiveLayers = (w, h) => {
            backdrop.clear();
            backdrop.fillGradientStyle(topColor, topColor, midColor, midColor, 1);
            backdrop.fillRect(0, 0, w, h * 0.58);
            backdrop.fillGradientStyle(midColor, midColor, bottomColor, bottomColor, 1);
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

    createCampaignDecor(progress, startDoorsClosed = false) {
        const s = this.scene;
        s.tweens.killTweensOf(s.campaignForegroundContainer.list);
        s.campaignDecorContainer.removeAll(true);
        s.campaignForegroundContainer.removeAll(true);
        s.elevatorShaft = null;

        if (s.recordScreen) {
            s.recordScreen.destroy();
            s.recordScreen = null;
        }
        if (s.elevatorCabin) {
            s.tweens.killTweensOf(s.elevatorCabin);
            s.elevatorCabin.destroy();
            s.elevatorCabin = null;
        }
        if (s.elevatorDoorContainer) {
            s.tweens.killTweensOf(s.elevatorDoorContainer);
            s.elevatorDoorContainer.destroy();
            s.elevatorDoorContainer = null;
        }
        if (s.elevatorShaftMask) {
            s.tweens.killTweensOf(s.elevatorShaftMask);
            s.elevatorShaftMask.destroy();
            s.elevatorShaftMask = null;
        }

        const level = s.currentLevelData;
        const hub = level?.hub;
        if (!hub) return;

        const floorId = level.id || 1;
        const floorOrder = getFloorOrder(floorId);
        const hubHeight = hub.height || 720;
        const elev = hub.elevatorZone;
        const elevW = elev.width;
        const elevH = elev.height;
        const halfW = elevW * 0.5;
        const elevLeft = elev.x - halfW;
        const elevRight = elev.x + halfW;
        const elevTopY = elev.y - elevH;

        // --- CAGE D'ASCENSEUR (Art Déco Casino) ---
        const shaftG = s.add.graphics();
        const shaftTop = floorOrder < getMaxFloorOrder() ? -40 : elevTopY - 28;
        const shaftBottom = floorOrder > 1 ? hubHeight + 40 : elev.y;
        const shaftH = shaftBottom - shaftTop;

        // Fond profond + ombres latérales de la gaine
        shaftG.fillStyle(0x070309, 0.82).fillRect(elevLeft + 4, shaftTop, elevW - 8, shaftH);
        shaftG.fillStyle(0x020104, 0.55)
            .fillRect(elevLeft + 4, shaftTop, 8, shaftH)
            .fillRect(elevRight - 12, shaftTop, 8, shaftH);

        // Traverses structurelles horizontales
        for (let by = shaftTop + 28; by < shaftBottom - 16; by += 64) {
            shaftG.fillStyle(0x1f1422, 0.72).fillRect(elevLeft + 8, by, elevW - 16, 4);
            shaftG.fillStyle(0x92622a, 0.28).fillRect(elevLeft + 8, by, elevW - 16, 1);
        }

        // Rails de guidage en acier sombre avec liseré laiton
        shaftG.fillStyle(0x271e2b, 0.95)
            .fillRect(elevLeft + 6, shaftTop, 4, shaftH)
            .fillRect(elevRight - 10, shaftTop, 4, shaftH);
        shaftG.lineStyle(1, 0xfbbf24, 0.35)
            .beginPath()
            .moveTo(elevLeft + 10, shaftTop).lineTo(elevLeft + 10, shaftBottom)
            .moveTo(elevRight - 10, shaftTop).lineTo(elevRight - 10, shaftBottom)
            .strokePath();

        // Double câble de traction avec reflet métallique
        const cableOffsets = [-11, 11];
        cableOffsets.forEach((cx) => {
            shaftG.lineStyle(3, 0x334155, 0.72)
                .beginPath().moveTo(elev.x + cx, shaftTop).lineTo(elev.x + cx, elevTopY - 4).strokePath();
            shaftG.lineStyle(1, 0xe2e8f0, 0.58)
                .beginPath().moveTo(elev.x + cx - 0.5, shaftTop).lineTo(elev.x + cx - 0.5, elevTopY - 4).strokePath();
        });

        // Tambour de poulie en haut du dernier étage
        if (floorOrder >= getMaxFloorOrder()) {
            shaftG.fillStyle(0x1e293b, 1).fillRoundedRect(elev.x - 24, shaftTop, 48, 9, 3);
            shaftG.lineStyle(1.5, 0xfbbf24, 0.7).strokeRoundedRect(elev.x - 24, shaftTop, 48, 9, 3);
        }

        // Piliers extérieurs Art Déco + corniche supérieure + seuil doré
        shaftG.fillStyle(0x1b0b12, 1)
            .fillRect(elevLeft - 10, elevTopY, 10, elevH + 4)
            .fillRect(elevRight, elevTopY, 10, elevH + 4);
        shaftG.lineStyle(1.5, 0xd97706, 0.85)
            .strokeRect(elevLeft - 10, elevTopY, 10, elevH + 4)
            .strokeRect(elevRight, elevTopY, 10, elevH + 4);

        // Rivets en laiton sur les piliers
        const rivetRows = [elevTopY + 18, elevTopY + elevH * 0.5, elev.y - 16];
        rivetRows.forEach((ry) => {
            [elevLeft - 5, elevRight + 5].forEach((rx) => {
                shaftG.fillStyle(0xfbbf24, 0.9).fillCircle(rx, ry, 1.8);
                shaftG.fillStyle(0xfef3c7, 0.9).fillCircle(rx - 0.4, ry - 0.4, 0.7);
            });
        });

        // Corniche supérieure + petit losange Art Déco
        shaftG.fillStyle(0x210d17, 1).fillRoundedRect(elevLeft - 14, elevTopY - 11, elevW + 28, 12, 3);
        shaftG.lineStyle(1.8, 0xfbbf24, 0.92).strokeRoundedRect(elevLeft - 14, elevTopY - 11, elevW + 28, 12, 3);
        shaftG.fillStyle(0xfef08a, 0.95);
        shaftG.beginPath()
            .moveTo(elev.x, elevTopY - 9)
            .lineTo(elev.x + 6, elevTopY - 5)
            .lineTo(elev.x, elevTopY - 1)
            .lineTo(elev.x - 6, elevTopY - 5)
            .closePath().fillPath();

        // Reflet lumineux au sol + plaque de seuil biseautée
        shaftG.fillStyle(0xfbbf24, 0.14).fillRoundedRect(elevLeft - 12, elev.y - 1, elevW + 24, 10, 4);
        shaftG.fillStyle(0xd97706, 1).fillRoundedRect(elevLeft - 10, elev.y - 3, elevW + 20, 7, 2);
        shaftG.fillStyle(0xfef3c7, 0.68).fillRect(elevLeft - 8, elev.y - 2, elevW + 16, 1.6);
        shaftG.lineStyle(1.6, 0x16050a, 1).strokeRoundedRect(elevLeft - 10, elev.y - 3, elevW + 20, 7, 2);

        s.campaignDecorContainer.add(shaftG);
        s.elevatorShaft = shaftG;

        // --- CABINE D'ASCENSEUR ---
        const cabin = s.add.container(elev.x, elev.y).setDepth(6);
        const cabinBg = s.add.graphics();
        const innerX = -halfW + 6;
        const innerW = elevW - 12;
        const interiorTop = -elevH + 24;
        const interiorBottom = -6;
        const interiorH = interiorBottom - interiorTop;

        // Étrier de fixation des câbles sur le toit
        cabinBg.fillStyle(0x1f1422, 1).fillRoundedRect(-17, -elevH - 6, 34, 7, 2);
        cabinBg.lineStyle(1.5, 0xfbbf24, 0.85).strokeRoundedRect(-17, -elevH - 6, 34, 7, 2);
        cableOffsets.forEach((cx) => {
            cabinBg.fillStyle(0xd97706, 1).fillCircle(cx, -elevH - 5, 2.2);
        });

        // Coque principale en acajou-obsidienne + ombre
        cabinBg.fillStyle(0x050208, 0.45).fillRoundedRect(-halfW + 2, -elevH + 2, elevW, elevH, 8);
        cabinBg.fillStyle(0x1b0b12, 0.98).fillRoundedRect(-halfW, -elevH, elevW, elevH, 8);

        // Paroi intérieure bordeaux velours + boiserie basse
        cabinBg.fillStyle(0x2b1019, 1).fillRect(innerX, interiorTop, innerW, interiorH);
        const wainscotH = Math.round(interiorH * 0.36);
        const wainscotY = interiorBottom - wainscotH;
        cabinBg.fillStyle(0x451a14, 1).fillRect(innerX, wainscotY, innerW, wainscotH);
        cabinBg.fillStyle(0xfbbf24, 0.55).fillRect(innerX, wainscotY, innerW, 1.8);

        // Cannelures verticales discrètes sur la paroi du fond
        const panelStep = Math.max(14, innerW / 4);
        cabinBg.lineStyle(1, 0xfde68a, 0.08);
        for (let px = innerX + panelStep; px < innerX + innerW - 4; px += panelStep) {
            cabinBg.beginPath().moveTo(px, interiorTop + 4).lineTo(px, interiorBottom - 2).strokePath();
        }

        // Halo de plafonnier chaud pour détacher la silhouette du joueur
        cabinBg.fillStyle(0xfbbf24, 0.05).fillRect(innerX + 2, interiorTop + 2, innerW - 4, interiorH - 4);
        cabinBg.fillStyle(0xfef08a, 0.09);
        cabinBg.beginPath()
            .moveTo(-innerW * 0.28, interiorTop + 2)
            .lineTo(innerW * 0.28, interiorTop + 2)
            .lineTo(innerW * 0.46, interiorBottom)
            .lineTo(-innerW * 0.46, interiorBottom)
            .closePath().fillPath();
        cabinBg.fillStyle(0xfef08a, 0.92).fillRoundedRect(-halfW + 14, interiorTop + 1, elevW - 28, 3.5, 1.5);

        // Main courante intérieure en laiton
        const railY = wainscotY + 6;
        cabinBg.fillStyle(0x1e0805, 0.65).fillRect(innerX + 6, railY + 1.5, innerW - 12, 2.5);
        cabinBg.fillStyle(0xd97706, 0.9).fillRect(innerX + 6, railY, innerW - 12, 2.4);
        cabinBg.fillStyle(0xfef3c7, 0.7).fillRect(innerX + 8, railY, innerW - 16, 1);

        // Plancher biseauté en laiton
        cabinBg.fillStyle(0x4d2812, 1).fillRect(innerX, interiorBottom, innerW, 6);
        cabinBg.fillStyle(0xfbbf24, 0.8).fillRect(innerX, interiorBottom, innerW, 2);
        cabinBg.fillStyle(0xfef3c7, 0.55).fillRect(innerX + 2, interiorBottom, innerW - 4, 1);

        // Encadrement extérieur double laiton / encre
        cabinBg.lineStyle(3, 0x16050a, 1).strokeRoundedRect(-halfW, -elevH, elevW, elevH, 8);
        cabinBg.lineStyle(2.2, 0xfbbf24, 0.96).strokeRoundedRect(-halfW, -elevH, elevW, elevH, 8);
        cabinBg.lineStyle(1, 0xfef3c7, 0.35).strokeRoundedRect(-halfW + 2, -elevH + 2, elevW - 4, elevH - 4, 6);

        // Plaque lumineuse d'affichage d'étage
        const plaqueW = Math.min(elevW - 10, 88);
        const plaqueH = 20;
        const plaqueTop = -elevH + 3;
        cabinBg.fillStyle(0xfbbf24, 0.16).fillRoundedRect(-plaqueW * 0.5 - 2, plaqueTop - 1, plaqueW + 4, plaqueH + 2, 5);
        cabinBg.fillStyle(0x0c050a, 1).fillRoundedRect(-plaqueW * 0.5, plaqueTop, plaqueW, plaqueH, 4);
        cabinBg.lineStyle(1.6, 0xfbbf24, 0.95).strokeRoundedRect(-plaqueW * 0.5, plaqueTop, plaqueW, plaqueH, 4);
        cabinBg.fillStyle(0xfef3c7, 0.25).fillRect(-plaqueW * 0.5 + 4, plaqueTop + 1.5, plaqueW - 8, 1);

        if (plaqueW >= 78) {
            const dotX = plaqueW * 0.5 - 6;
            const dotY = plaqueTop + plaqueH * 0.5;
            cabinBg.fillStyle(0x34d399, 0.92).fillCircle(-dotX, dotY, 1.8).fillCircle(dotX, dotY, 1.8);
            cabinBg.fillStyle(0xffffff, 0.8).fillCircle(-dotX - 0.5, dotY - 0.5, 0.7).fillCircle(dotX - 0.5, dotY - 0.5, 0.7);
        }

        const floorDisplay = s.add.text(0, Math.round(plaqueTop + plaqueH * 0.5), formatFloorLabel(floorId), {
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#fef08a',
            stroke: '#1e0b05',
            strokeThickness: 2,
            padding: { x: 4, y: 2 },
            resolution: TEXT_RESOLUTION
        }).setOrigin(0.5);

        cabin.add([cabinBg, floorDisplay]);
        s.elevatorCabin = cabin;
        s.elevatorCabinDisplay = floorDisplay;

        // --- MASQUE DE TRANSITION (Palette bordeaux-obsidienne assortie) ---
        const shaftMask = s.add.graphics().setPosition(elev.x, elev.y).setDepth(11.5);
        const span = 4000;
        shaftMask.fillStyle(0x0e0610, 1);
        shaftMask.fillRect(-span, -span, span * 2, span - elevH);
        shaftMask.fillRect(-span, 0, span * 2, span);
        shaftMask.fillRect(-span, -elevH, span - halfW, elevH);
        shaftMask.fillRect(halfW, -elevH, span, elevH);

        // Colonnes latérales dorées autour de la cabine pendant le trajet
        shaftMask.fillStyle(0x1b0b12, 1)
            .fillRect(-halfW - 22, -span, 16, span * 2)
            .fillRect(halfW + 6, -span, 16, span * 2);
        shaftMask.lineStyle(1.5, 0xd97706, 0.4)
            .strokeRoundedRect(-halfW - 8, -elevH - 8, elevW + 16, elevH + 16, 12);
        shaftMask.lineStyle(3.5, 0x050208, 1).strokeRoundedRect(-halfW - 2, -elevH - 2, elevW + 4, elevH + 4, 10);
        shaftMask.lineStyle(2, 0xfbbf24, 0.9).strokeRoundedRect(-halfW - 2, -elevH - 2, elevW + 4, elevH + 4, 10);

        shaftMask.setAlpha(startDoorsClosed ? 1 : 0);
        shaftMask.setVisible(startDoorsClosed);
        s.elevatorShaftMask = shaftMask;

        // --- PORTES COULISSANTES ART DÉCO ---
        const doorContainer = s.add.container(elev.x, elev.y).setDepth(12);
        const doorW = innerW * 0.5;
        const openScale = 0.2;
        const doorTop = -elevH + 23;
        const doorBottom = 1;
        const doorH = doorBottom - doorTop;

        const buildDoor = (isLeft) => {
            const d = s.add.graphics();
            const radii = isLeft
                ? { tl: 2, tr: 0, bl: 0, br: 0 }
                : { tl: 0, tr: 2, bl: 0, br: 0 };

            // Base métal bronze-noir brossé (100% opaque pour masquer totalement le joueur)
            d.fillStyle(0x1c1218, 1).fillRoundedRect(0, doorTop, doorW, doorH, radii);
            d.fillStyle(0x2e1d27, 0.65).fillRect(doorW * 0.16, doorTop + 2, doorW * 0.34, doorH - 4);

            // Plinthe basse pleine + joint sombre (cache complètement les pieds jusqu'au seuil)
            const kickH = Math.min(10, Math.max(6, Math.round(doorH * 0.1)));
            const kickTop = doorBottom - kickH;
            d.fillStyle(0x10080d, 1).fillRect(0, kickTop, doorW, kickH);
            d.fillStyle(0xfbbf24, 0.68).fillRect(0, kickTop, doorW, 1.5);
            d.fillStyle(0x060306, 1).fillRect(0, doorBottom - 2, doorW, 2);

            if (doorW >= 24 && doorH >= 44) {
                // Panneau encastré opaque
                const padX = 5;
                const padY = 6;
                const panelH = kickTop - (doorTop + padY) - 4;
                if (panelH >= 12) {
                    d.fillStyle(0x120a10, 1).fillRect(padX, doorTop + padY, doorW - padX * 2, panelH);
                    d.lineStyle(1, 0xfbbf24, 0.55).strokeRect(padX, doorTop + padY, doorW - padX * 2, panelH);
                }

                // Fine fente vitrée chaude près de la jointure centrale (sur fond opaque)
                const slitX = isLeft ? doorW - 9 : 5;
                const slitTop = doorTop + 12;
                const slitH = kickTop - slitTop - 8;
                if (slitH >= 10) {
                    d.fillStyle(0xfef08a, 0.16).fillRect(slitX, slitTop, 4, slitH);
                    d.lineStyle(1, 0xfbbf24, 0.62).strokeRect(slitX, slitTop, 4, slitH);
                }
            }

            // Baguette laiton sur le bord central de fermeture
            const lipX = isLeft ? doorW - 2.5 : 0;
            d.fillStyle(0xfbbf24, 0.92).fillRect(lipX, doorTop + 1, 2.5, doorH - 2);
            d.fillStyle(0xfef08a, 0.65).fillRect(isLeft ? doorW - 1.5 : 0.8, doorTop + 2, 0.8, doorH - 4);

            // Bordure dorée de la porte
            d.lineStyle(1.5, 0xfbbf24, 0.82).strokeRoundedRect(0, doorTop, doorW, doorH, radii);
            return d;
        };

        const leftDoor = buildDoor(true);
        const rightDoor = buildDoor(false);

        const closedLeftX = -doorW;
        const closedRightX = 0;
        const openLeftX = -doorW;
        const openRightX = doorW * (1 - openScale);

        leftDoor.scaleX = startDoorsClosed ? 1 : openScale;
        rightDoor.scaleX = startDoorsClosed ? 1 : openScale;
        leftDoor.x = startDoorsClosed ? closedLeftX : openLeftX;
        rightDoor.x = startDoorsClosed ? closedRightX : openRightX;

        doorContainer.add([leftDoor, rightDoor]);
        s.elevatorDoorContainer = doorContainer;
        s.elevatorDoors = {
            leftDoor,
            rightDoor,
            closedLeftX,
            closedRightX,
            openLeftX,
            openRightX,
            openScale,
            isClosed: startDoorsClosed
        };

        if (hub.hasStage !== false && hub.recordScreen) {
            s.recordScreen = new RecordScreen(s, hub.recordScreen.x, hub.recordScreen.y, floorId);
            s.recordScreen.updateData(
                progress.getBestTimeMs(floorId),
                progress.getCloneGoldPerRun(floorId),
                progress.getGoldPerRun(floorId)
            );
        }

        if (hub.hasStage !== false && hub.entryX != null) {
            const gateTopY = 438;
            const gateBottomY = 580;
            const gateHeight = gateBottomY - gateTopY;

            const gateBeam = s.add.graphics();
            gateBeam.fillStyle(0x34d399, 0.16).fillRect(hub.entryX - 8, gateTopY, 16, gateHeight);
            gateBeam.fillStyle(0x6ee7b7, 0.55).fillRect(hub.entryX - 1.5, gateTopY, 3, gateHeight);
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
    }

    setElevatorDoorsClosed(closed, durationMs = 220, onComplete = null) {
        const s = this.scene;
        const doors = s.elevatorDoors;
        if (!doors) {
            if (onComplete) onComplete();
            return;
        }
        if (doors.isClosed === closed) {
            if (onComplete) onComplete();
            return;
        }
        doors.isClosed = closed;

        const openScale = doors.openScale ?? 0.2;
        s.tweens.killTweensOf([doors.leftDoor, doors.rightDoor]);
        if (s.elevatorShaftMask) {
            s.tweens.killTweensOf(s.elevatorShaftMask);
            s.elevatorShaftMask.setVisible(true);
            s.tweens.add({
                targets: s.elevatorShaftMask,
                alpha: closed ? 1 : 0,
                duration: durationMs,
                ease: 'Cubic.easeOut',
                onComplete: () => {
                    if (!closed && s.elevatorShaftMask) {
                        s.elevatorShaftMask.setVisible(false);
                    }
                }
            });
        }

        s.tweens.add({
            targets: doors.leftDoor,
            x: closed ? doors.closedLeftX : doors.openLeftX,
            scaleX: closed ? 1 : openScale,
            duration: durationMs,
            ease: 'Cubic.easeOut'
        });
        s.tweens.add({
            targets: doors.rightDoor,
            x: closed ? doors.closedRightX : doors.openRightX,
            scaleX: closed ? 1 : openScale,
            duration: durationMs,
            ease: 'Cubic.easeOut',
            onComplete: () => {
                if (onComplete) onComplete();
            }
        });
    }

    buildLevelEntities(level, progress) {
        const s = this.scene;
        this._ensureBlockTextures();
        s.activeColliders = [];
        let hasSlotMachine = false;
        const sortedPlatforms = [...(level.platforms || [])].sort((a, b) => (a.z || 0) - (b.z || 0));

        sortedPlatforms.forEach((p) => {
            if (p.type === 'slot_bet' || p.type === 'slot_play') {
                hasSlotMachine = true;
                s.activeColliders.push(p);
            } else if (p.type === 'upgrade_block') {
                const lvlId = p.levelId || level.id || 1;
                const initialLvl = progress.getUpgradeLevel(p.id, lvlId);
                const ub = new UpgradeBlock(s, p, initialLvl, progress.gold);
                s.upgradeBlocks.push(ub);
                s.upgradeBlockByPlatform.set(p, ub);
                s.activeColliders.push(p);
            } else if (p.type === 'spikes') {
                this.createRotatedSpikes(p);
                s.activeColliders.push(p);
            } else if (p.type === 'trampoline') {
                const slimeVis = this.createRotatedTrampoline(p);
                const baseY = -p.height / 2;
                s.activeColliders.push({
                    ...p,
                    _onBounce: () => {
                        s.tweens.killTweensOf(slimeVis);
                        slimeVis.y = baseY + 2;
                        slimeVis.scaleY = 0.72;
                        s.tweens.add({
                            targets: slimeVis,
                            y: baseY,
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

        if (hasSlotMachine) {
            s.slotMachine = new SlotMachine(s, level, progress);
        }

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
        const { container, g, hw, hh } = this._createPlatformGraphics(p);
        const r = Math.min(8, hw * 0.5, hh * 0.5);
        const extrude = Math.min(8, p.height * 0.24);
        const frontH = Math.max(4, p.height - extrude);
        const rBot = Math.min(r, 4);

        // Ombre portée douce + tranche inférieure en bois sombre (relief 3D)
        g.fillStyle(0x090206, 0.36).fillRoundedRect(-hw + 3, -hh + 5, p.width, p.height, r);
        g.fillStyle(0x4d2812, 1).fillRoundedRect(-hw, -hh, p.width, p.height, r);

        // Face principale acajou chaud
        g.fillStyle(0x874e28, 1).fillRoundedRect(-hw, -hh, p.width, frontH, { tl: r, tr: r, bl: rBot, br: rBot });
        const upperH = Math.min(20, frontH * 0.58);
        if (upperH >= 3) {
            g.fillStyle(0xa86839, 0.92).fillRoundedRect(-hw, -hh, p.width, upperH, { tl: r, tr: r, bl: Math.min(2, r), br: Math.min(2, r) });
        }

        // Texture de planches en bois (inset 3px = reste strictement dans les coins arrondis)
        if (p.width >= 24 && p.height >= 18) {
            const tileTop = -hh + 3;
            const tileBottom = Math.max(tileTop + 8, hh - 3 - extrude * 0.4);
            const tileH = tileBottom - tileTop;
            const tileCy = (tileTop + tileBottom) * 0.5;
            const ts = this.scene.add.tileSprite(0, tileCy, p.width - 6, tileH, 'block_wood_tile')
                .setAlpha(0.75);
            container.add(ts);
        }

        const topG = this.scene.add.graphics();
        container.add(topG);

        // Corniche supérieure biseautée + liseré laiton/or casino
        const deckH = Math.min(8, Math.max(4, p.height * 0.25));
        const deckR = Math.max(1, r - 1);
        topG.fillStyle(0xd99b5e, 0.96).fillRoundedRect(-hw + 1, -hh + 1, Math.max(2, p.width - 2), deckH, {
            tl: deckR,
            tr: deckR,
            bl: Math.min(2, deckR),
            br: Math.min(2, deckR)
        });
        const hiPad = Math.max(4, r * 0.7);
        if (p.width > hiPad * 2 + 4) {
            topG.fillStyle(0xfef3c7, 0.74).fillRoundedRect(-hw + hiPad, -hh + 2, p.width - hiPad * 2, Math.min(2.5, deckH * 0.45), 1);
        }
        if (p.height >= 20) {
            topG.fillStyle(0xfbbf24, 0.44).fillRect(-hw + 3, -hh + deckH + 1, Math.max(0, p.width - 6), 1.5);
        }

        // Rivets en laiton (coins + espacement plafonné pour les grandes plateformes)
        const drawRivet = (rx, ry) => {
            topG.fillStyle(0x291509, 0.75).fillCircle(rx, ry + 0.8, 2.4);
            topG.fillStyle(0xd97706, 1).fillCircle(rx, ry, 2.1);
            topG.fillStyle(0xfef08a, 0.85).fillCircle(rx - 0.6, ry - 0.6, 0.8);
        };
        if (p.width >= 44 && p.height >= 24) {
            const rxOff = Math.min(10, hw - 6);
            const ryTop = -hh + deckH + 6;
            const ryBot = hh - Math.max(6, extrude + 4);
            drawRivet(-hw + rxOff, ryTop);
            drawRivet(hw - rxOff, ryTop);
            if (p.height >= 48 && ryBot > ryTop + 12) {
                drawRivet(-hw + rxOff, ryBot);
                drawRivet(hw - rxOff, ryBot);
            }
            if (p.width >= 200) {
                const span = p.width - rxOff * 2;
                const midCount = Math.min(14, Math.floor(span / 160));
                for (let i = 1; i <= midCount; i++) {
                    const rx = -hw + rxOff + (span * i) / (midCount + 1);
                    drawRivet(rx, ryTop);
                }
            }
        }

        // Liseré interne lumineux + contour encre net
        if (p.width >= 10 && p.height >= 10) {
            topG.lineStyle(1, 0xfde68a, 0.22).strokeRoundedRect(-hw + 2, -hh + 2, p.width - 4, p.height - 4, Math.max(1, r - 1.5));
        }
        topG.lineStyle(2.5, 0x1c0d05, 1).strokeRoundedRect(-hw, -hh, p.width, p.height, r);
    }

    createRotatedSpikes(p) {
        const { g, hw, hh } = this._createPlatformGraphics(p);
        const baseH = Math.max(7, Math.min(16, p.height * 0.24));
        const count = Math.min(48, Math.max(1, Math.round(p.width / 22)));
        const step = p.width / count;

        // Lames d'acier forgé facettées avec pointes de danger peintes
        for (let i = 0; i < count; i++) {
            const x1 = -hw + i * step;
            const y1 = hh - baseH + 1;
            const x2 = x1 + step * 0.5;
            const y2 = -hh;
            const x3 = x1 + step;
            const hBlade = y1 - y2;

            // Ombre décalée de la lame
            g.fillStyle(0x090d16, 0.35).fillTriangle(x1 + 2, y1, x2 + 2, y2 + 2, x3 + 2, y1);

            // Facette gauche claire / facette droite ombrée
            g.fillStyle(0xf1f5f9, 1).fillTriangle(x1, y1, x2, y2, x2, y1);
            g.fillStyle(0x94a3b8, 1).fillTriangle(x2, y1, x2, y2, x3, y1);

            // Assombrissement métallique près de la base
            const baseShadeY = y1 - hBlade * 0.26;
            const shadeHalf = step * 0.37;
            g.fillStyle(0x475569, 0.36);
            g.beginPath()
                .moveTo(x1, y1).lineTo(x2 - shadeHalf, baseShadeY).lineTo(x2 + shadeHalf, baseShadeY).lineTo(x3, y1)
                .closePath().fillPath();

            // Pointe de sécurité rouge-carmin
            const tipRatio = 0.24;
            const tipY = y2 + hBlade * tipRatio;
            const tipHalf = step * 0.5 * tipRatio;
            g.fillStyle(0xfb7185, 1).fillTriangle(x2 - tipHalf, tipY, x2, y2, x2, tipY);
            g.fillStyle(0xe11d48, 1).fillTriangle(x2, tipY, x2, y2, x2 + tipHalf, tipY);

            // Reflet rasoir sur l'arête gauche
            g.lineStyle(1.3, 0xffffff, 0.85).beginPath().moveTo(x1 + 1.5, y1 - 1).lineTo(x2, y2 + 1.5).strokePath();

            // Contour encre
            g.lineStyle(2, 0x0f172a, 1).strokeTriangle(x1, y1, x2, y2, x3, y1);
        }

        // Socle industriel rayé noir/ambre
        const baseTop = hh - baseH;
        const baseR = { tl: 2, tr: 2, bl: Math.min(4, baseH * 0.5), br: Math.min(4, baseH * 0.5) };
        g.fillStyle(0x18181b, 1).fillRoundedRect(-hw, baseTop, p.width, baseH, baseR);

        if (p.width >= 16 && baseH >= 7) {
            const stripeCount = Math.min(36, Math.max(2, Math.floor(p.width / 16)));
            const stripeStep = p.width / stripeCount;
            g.fillStyle(0xf59e0b, 0.78);
            for (let i = 0; i < stripeCount; i++) {
                const sx = -hw + i * stripeStep + 2;
                const sw = Math.min(6, stripeStep * 0.48);
                g.fillRect(sx, baseTop + 3.5, sw, Math.max(2, baseH - 5.5));
            }
        }

        // Rail supérieur acier brossé + contour
        g.fillStyle(0x64748b, 0.9).fillRect(-hw + 1, baseTop + 1, Math.max(0, p.width - 2), 2);
        g.lineStyle(2, 0x09090b, 1).strokeRoundedRect(-hw, baseTop, p.width, baseH, baseR);
    }

    createRotatedTrampoline(p) {
        const { container, g, hw, hh } = this._createPlatformGraphics(p);
        const r = Math.min(10, hw * 0.5, hh * 0.5);

        // Aura néon violet + ombre portée
        g.fillStyle(0xa855f7, 0.14).fillRoundedRect(-hw - 3, -hh - 2, p.width + 6, p.height + 6, r + 2);
        g.fillStyle(0x12031f, 0.36).fillRoundedRect(-hw + 3, -hh + 5, p.width, p.height, r);

        // Corps gélatineux violet profond à lumineux
        g.fillStyle(0x4c1d95, 1).fillRoundedRect(-hw, -hh, p.width, p.height, r);
        const innerR = Math.max(1, r - 2);
        if (p.width > 5 && p.height > 5) {
            g.fillStyle(0x6d28d9, 0.96).fillRoundedRect(-hw + 2.5, -hh + 2.5, p.width - 5, p.height - 5, innerR);
            const glowH = Math.max(4, (p.height - 6) * 0.45);
            g.fillStyle(0x8b5cf6, 0.55).fillRoundedRect(-hw + 3, -hh + 3, Math.max(2, p.width - 6), glowH, innerR);
        }

        // Texture de bulles suspendues (performante même sur les grands trampolines)
        if (p.width >= 24 && p.height >= 24) {
            const ts = this.scene.add.tileSprite(0, 0, p.width - 6, p.height - 6, 'block_slime_tile')
                .setAlpha(0.88);
            container.add(ts);
        }

        // Nappe de slime supérieure (ancrée en haut à -hh pour un squash propre sur toutes tailles)
        const slimeVis = this.scene.add.graphics().setPosition(0, -hh);
        const slimeH = Math.min(14, Math.max(7, p.height * 0.36));
        const capR = { tl: r, tr: r, bl: Math.min(4, slimeH * 0.4), br: Math.min(4, slimeH * 0.4) };

        slimeVis.fillStyle(0x3b0764, 0.38).fillRoundedRect(-hw + 2, 2.5, Math.max(2, p.width - 4), slimeH, capR);
        slimeVis.fillStyle(0xa855f7, 1).fillRoundedRect(-hw, 0, p.width, slimeH, capR);
        slimeVis.fillStyle(0xc084fc, 0.95).fillRoundedRect(-hw + 1.5, 1, Math.max(2, p.width - 3), Math.max(3, slimeH * 0.56), {
            tl: Math.max(1, r - 1),
            tr: Math.max(1, r - 1),
            bl: Math.min(3, r),
            br: Math.min(3, r)
        });

        // Gouttes organiques plafonnées avec micro-reflet sur la pointe
        const dripPad = Math.max(8, r + 2);
        if (p.width > dripPad * 2 + 8) {
            const maxDrips = 36;
            const span = p.width - dripPad * 2;
            const step = Math.max(22, span / maxDrips);
            for (let dx = -hw + dripPad; dx <= hw - dripPad; dx += step) {
                const seed = this._hash(p.x, p.y, Math.round(dx));
                const dripLen = 4 + Math.round(seed * 9);
                if (slimeH + dripLen < p.height - 2) {
                    const dw = 6 + (seed > 0.6 ? 2 : 0);
                    slimeVis.fillStyle(0x3b0764, 0.25).fillRoundedRect(dx - dw * 0.5, slimeH - 1, dw, dripLen + 1.5, dw * 0.5);
                    slimeVis.fillStyle(0xa855f7, 1).fillRoundedRect(dx - dw * 0.5, slimeH - 2, dw, dripLen, dw * 0.5);
                    slimeVis.fillStyle(0xf3e8ff, 0.65).fillCircle(dx - dw * 0.16, slimeH + dripLen - 4.5, 1.2);
                }
            }
        }

        // Reflets gélifiés brillants en haut de la nappe
        const hiPad = Math.max(6, r * 0.8);
        if (p.width > hiPad * 2 + 6) {
            slimeVis.fillStyle(0xf5f3ff, 0.82).fillRoundedRect(-hw + hiPad, 2.5, p.width - hiPad * 2, Math.min(3, slimeH * 0.26), 1.5);
            if (p.width >= 60) {
                slimeVis.fillStyle(0xffffff, 0.9).fillCircle(-hw + hiPad + 4, 4, 1.4);
            }
        }
        container.add(slimeVis);

        // Contour net par-dessus
        const topG = this.scene.add.graphics();
        if (p.width >= 10 && p.height >= 10) {
            topG.lineStyle(1.2, 0xd8b4fe, 0.32).strokeRoundedRect(-hw + 2, -hh + 2, p.width - 4, p.height - 4, Math.max(1, r - 1.5));
        }
        topG.lineStyle(2.5, 0x1e0945, 1).strokeRoundedRect(-hw, -hh, p.width, p.height, r);
        container.add(topG);

        return slimeVis;
    }

    createRotatedIce(p) {
        const { container, g, hw, hh } = this._createPlatformGraphics(p);
        const r = Math.min(8, hw * 0.5, hh * 0.5);

        // Ombre froide + volume glaciaire bleu profond -> cyan lumineux
        g.fillStyle(0x04121f, 0.34).fillRoundedRect(-hw + 3, -hh + 5, p.width, p.height, r);
        g.fillStyle(0x0369a1, 0.96).fillRoundedRect(-hw, -hh, p.width, p.height, r);
        if (p.width > 5 && p.height > 5) {
            const innerR = Math.max(1, r - 2);
            g.fillStyle(0x0ea5e9, 0.92).fillRoundedRect(-hw + 2.5, -hh + 2.5, p.width - 5, p.height - 5, innerR);
            g.fillStyle(0x38bdf8, 0.65).fillRoundedRect(-hw + 3, -hh + 3, Math.max(2, p.width - 6), Math.max(4, (p.height - 6) * 0.42), innerR);
        }

        // Texture de facettes cristallines (ultra légère même sur les murs 10 000 px)
        if (p.width >= 24 && p.height >= 20) {
            const ts = this.scene.add.tileSprite(0, 0, p.width - 6, p.height - 6, 'block_ice_tile')
                .setAlpha(0.92);
            container.add(ts);
        }

        const topG = this.scene.add.graphics();
        container.add(topG);

        // Reflets diagonaux larges façon verre poli (plafonnés et confinés dans le bloc)
        if (p.width >= 36 && p.height >= 20) {
            const maxGlares = 12;
            const span = p.width - 28;
            const step = Math.max(76, span / maxGlares);
            const slant = Math.min(18, (p.height - 8) * 0.35);
            topG.fillStyle(0xffffff, 0.24);
            for (let gx = -hw + 14; gx + slant + 10 < hw - 8; gx += step) {
                topG.beginPath()
                    .moveTo(gx + slant, -hh + 3).lineTo(gx + slant + 11, -hh + 3)
                    .lineTo(gx + 11, hh - 3).lineTo(gx, hh - 3)
                    .closePath().fillPath();
            }
        }

        // Croûte de givre neigeux supérieure + petits glaçons (plafonnés)
        const crustH = Math.min(10, Math.max(5, p.height * 0.26));
        const crustR = { tl: r, tr: r, bl: Math.min(2, r), br: Math.min(2, r) };
        topG.fillStyle(0x0284c7, 0.36).fillRoundedRect(-hw + 1, -hh + 2, Math.max(2, p.width - 2), crustH + 1.5, crustR);
        topG.fillStyle(0xe0f2fe, 0.96).fillRoundedRect(-hw, -hh, p.width, crustH, crustR);
        topG.fillStyle(0xffffff, 0.9).fillRoundedRect(-hw + 2, -hh + 1.5, Math.max(0, p.width - 4), Math.min(3, crustH * 0.44), 1.5);

        if (p.height >= 28 && p.width >= 32) {
            const span = p.width - 18;
            const step = Math.max(24, span / 36);
            topG.fillStyle(0xe0f2fe, 0.88);
            for (let ix = -hw + 9; ix <= hw - 9; ix += step) {
                const seed = this._hash(p.x, p.y, Math.round(ix));
                const icicleH = 4 + Math.round(seed * 7);
                if (crustH + icicleH < p.height - 4) {
                    topG.fillTriangle(ix - 4, -hh + crustH - 1, ix + 4, -hh + crustH - 1, ix, -hh + crustH + icicleH);
                }
            }
        }

        // Liseré de givre brillant + contour bleu arctique
        if (p.width >= 10 && p.height >= 10) {
            topG.lineStyle(1.4, 0xf0f9ff, 0.52).strokeRoundedRect(-hw + 2, -hh + 2, p.width - 4, p.height - 4, Math.max(1, r - 1.5));
        }
        topG.lineStyle(2.5, 0x082f49, 1).strokeRoundedRect(-hw, -hh, p.width, p.height, r);
    }

    createRotatedChocolate(p) {
        const { container, g, hw, hh } = this._createPlatformGraphics(p);
        const r = Math.min(8, hw * 0.5, hh * 0.5);

        // Ombre espresso + coque chocolat noir / lait
        g.fillStyle(0x100402, 0.38).fillRoundedRect(-hw + 3, -hh + 5, p.width, p.height, r);
        g.fillStyle(0x240a04, 1).fillRoundedRect(-hw, -hh, p.width, p.height, r);
        if (p.width > 5 && p.height > 5) {
            g.fillStyle(0x4a1a0c, 1).fillRoundedRect(-hw + 2.5, -hh + 2.5, p.width - 5, p.height - 5, Math.max(1, r - 2));
        }

        // Carrés moulés biseautés : tileSprite sur les grands blocs, cellules vectorielles sur les fins/petits
        if (p.width >= 48 && p.height >= 48) {
            const ts = this.scene.add.tileSprite(0, 0, p.width - 6, p.height - 6, 'block_choco_tile')
                .setAlpha(0.95);
            container.add(ts);
        } else if (p.width >= 20 && p.height >= 20) {
            const padX = 5;
            const innerTop = -hh + 8;
            const innerH = Math.max(6, p.height - 13);
            const span = p.width - padX * 2;
            const count = Math.min(32, Math.max(1, Math.round(span / 28)));
            const cellStep = span / count;

            for (let i = 0; i < count; i++) {
                const tx = -hw + padX + i * cellStep;
                const wCell = Math.max(4, cellStep - 3);
                g.fillStyle(0x240a04, 0.92).fillRoundedRect(tx, innerTop, wCell, innerH, 3);
                g.fillStyle(0x6e2b16, 1).fillRoundedRect(tx + 1.5, innerTop + 1.5, Math.max(2, wCell - 3), Math.max(2, innerH - 3), 2);
                g.fillStyle(0x521d0d, 1).fillRoundedRect(tx + 3, innerTop + 3, Math.max(1, wCell - 6), Math.max(1, innerH - 6), 1.5);
                g.fillStyle(0x9c4524, 0.68).fillRect(tx + 2, innerTop + 1.5, Math.max(1, wCell - 4), 1.8);
            }
        }

        const topG = this.scene.add.graphics();
        container.add(topG);

        // Glaçage ganache brillant et coulures 3D ombrées (plafonnées)
        const glazeH = Math.min(13, Math.max(6, p.height * 0.34));
        const glazeR = { tl: r, tr: r, bl: Math.min(3, r), br: Math.min(3, r) };
        topG.fillStyle(0x1c0703, 0.48).fillRoundedRect(-hw + 1, -hh + 2.5, Math.max(2, p.width - 2), glazeH + 1, glazeR);
        topG.fillStyle(0x6b2814, 1).fillRoundedRect(-hw, -hh, p.width, glazeH, glazeR);
        topG.fillStyle(0x8d3b1e, 0.9).fillRoundedRect(-hw + 1.5, -hh + 1, Math.max(2, p.width - 3), Math.max(3, glazeH * 0.56), {
            tl: Math.max(1, r - 1),
            tr: Math.max(1, r - 1),
            bl: Math.min(2, r),
            br: Math.min(2, r)
        });

        const dripPad = Math.max(9, r + 2);
        if (p.width > dripPad * 2 + 8) {
            const span = p.width - dripPad * 2;
            const step = Math.max(24, span / 34);
            for (let dx = -hw + dripPad; dx <= hw - dripPad; dx += step) {
                const seed = this._hash(p.x, p.y, Math.round(dx));
                const dripH = 4 + Math.round(seed * 8);
                if (glazeH + dripH < p.height - 2) {
                    const dw = 7 + (seed > 0.65 ? 2 : 0);
                    topG.fillStyle(0x1c0703, 0.42).fillRoundedRect(dx - dw * 0.5, -hh + glazeH - 0.5, dw, dripH + 1.5, dw * 0.5);
                    topG.fillStyle(0x6b2814, 1).fillRoundedRect(dx - dw * 0.5, -hh + glazeH - 2, dw, dripH, dw * 0.5);
                    topG.fillStyle(0xf59e0b, 0.42).fillCircle(dx - dw * 0.16, -hh + glazeH + dripH - 4.5, 1.3);
                }
            }
        }

        // Reflets ambre/crème satinés
        const hiPad = Math.max(6, r * 0.8);
        if (p.width > hiPad * 2 + 6) {
            topG.fillStyle(0xf59e0b, 0.36).fillRoundedRect(-hw + hiPad, -hh + 2.5, p.width - hiPad * 2, Math.min(2.6, glazeH * 0.25), 1.3);
            if (p.width >= 56) {
                topG.fillStyle(0xfef3c7, 0.55).fillRoundedRect(-hw + hiPad + 4, -hh + 2.8, Math.min(24, p.width * 0.18), 1.5, 0.8);
            }
        }

        // Liseré interne chaud + contour cacao net
        if (p.width >= 10 && p.height >= 10) {
            topG.lineStyle(1.1, 0xd97706, 0.24).strokeRoundedRect(-hw + 2, -hh + 2, p.width - 4, p.height - 4, Math.max(1, r - 1.5));
        }
        topG.lineStyle(2.5, 0x160703, 1).strokeRoundedRect(-hw, -hh, p.width, p.height, r);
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