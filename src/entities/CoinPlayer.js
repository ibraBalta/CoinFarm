import Phaser from 'phaser';
import { PLAYER_CONFIG } from '../config/playerConfig.js';
import { soundFX } from '../audio/SoundFX.js';

const MAX_SUBSTEP_SEC = 1 / 120;
const T_CANDIDATES = new Float64Array(16);

export class CoinPlayer extends Phaser.GameObjects.Container {
    constructor(scene, x, y, customConfig = {}) {
        super(scene, x, y);
        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.config = {
            dashSpeed: 760,
            dashDurationMs: 155,
            dashCooldownMs: 650,
            ...PLAYER_CONFIG,
            ...customConfig,
            abilities: {
                dash: false,
                ...PLAYER_CONFIG.abilities,
                ...(customConfig.abilities || {})
            }
        };

        const { width, height, offsetX, offsetY } = this.config.hitbox;
        this.capsuleRadius = width * 0.5;
        this.capsuleHeight = height;

        // Corps Arcade synchronisé (zones/triggers uniquement, solveur OBB dédié)
        this.body.setSize(width, height);
        this.body.setOffset(offsetX, offsetY);
        this.body.setAllowGravity(false);
        this.body.moves = false;

        // Vélocité physique indépendante du taux de rafraîchissement
        this.vx = 0;
        this.vy = 0;
        this.hasExternalMomentum = false;
        this.wallJumpTimerMs = 0;

        this.facing = 1;
        this.turnAngle = 1;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.wallCoyoteTimer = 0;
        this.lastWallNormalX = 0;
        this.lastWallSurface = 'block';
        this.trampolineCooldownMs = 0;
        this.wasGrounded = false;
        this.lastAirVelocityY = 0;

        // État du Dash
        this.dashTimerMs = 0;
        this.dashCooldownMs = 0;
        this.dashDir = 1;
        this.canAirDash = true;
        this.dashTrailAccumMs = 0;

        // État des contacts sur les 4 faces (Haut, Bas, Gauche, Droite)
        this.isGrounded = false;
        this.isSteepSliding = false;
        this.surfaceType = 'block';
        this.surfaceFriction = 0.5;
        this.surfaceSlopeDeg = 0;
        this.surfaceDownhillDir = 0;
        this.groundNormal = { x: 0, y: -1 };
        this.currentPlatform = null;

        this.onWall = false;
        this.wallNormalX = 0;
        this.wallSurfaceType = 'block';

        this.onCeiling = false;
        this.ceilingSurfaceType = 'block';

        // État visuel & expressivité mascotte
        this.playFootsteps = customConfig.playFootsteps !== false;
        this._lastStepIdx = 0;
        this._blinkCooldown = 2.8;
        this._blinkRemaining = 0;
        this.walkCycle = 0;
        this.idleCycle = 0;
        this.scaleXVisual = 1;
        this.scaleYVisual = 1;
        this.coinTilt = 0;
        this.shimmerPhase = 0;
        this.afterimages = [];

        this.groundShadow = scene.add.graphics();
        this.groundShadow.setDepth(4);

        this.afterimageGraphics = scene.add.graphics();
        this.afterimageGraphics.setDepth(9);

        this.setDepth(10);
        this.visualRoot = scene.add.container(0, 0);
        this.add(this.visualRoot);

        this.backLegGraphics = scene.add.graphics();
        this.coinGraphics = scene.add.graphics();
        this.frontLegGraphics = scene.add.graphics();

        this.visualRoot.add([this.backLegGraphics, this.coinGraphics, this.frontLegGraphics]);

        this.dustEmitter = scene.add.particles(0, 0, 'particle_soft', {
            speedX: { min: -55, max: 55 },
            speedY: { min: -45, max: -10 },
            scale: { start: 0.7, end: 0 },
            alpha: { start: 0.55, end: 0 },
            tint: [0xfef3c7, 0xfdba74],
            lifespan: 300,
            emitting: false
        });
        this.dustEmitter.setDepth(9);

        this.drawCoinBody(0);
        this.drawCartoonLegs({ swing: 0, lift: 0 }, { swing: 0, lift: 0 }, 0, 0, false, 0);
    }

    get isDashing() {
        return this.dashTimerMs > 0;
    }

    unlockAbility(abilityName, value = true) {
        this.config.abilities[abilityName] = Boolean(value);
    }

    applyExternalForce(fx, fy, additive = true) {
        if (additive) {
            this.vx += fx;
            this.vy += fy;
        } else {
            this.vx = fx;
            this.vy = fy;
        }
        if (Math.abs(this.vx) > 10) {
            this.hasExternalMomentum = true;
        }
    }

    syncArcadeBody() {
        if (!this.body) return;
        this.body.velocity.set(this.vx, this.vy);
        this.body.updateFromGameObject();
    }

    getMaxSlopeForSurface(type) {
        if (type === 'chocolate') return this.config.maxChocolateSlopeDeg;
        if (type === 'ice') return this.config.maxIceSlopeDeg;
        return this.config.maxWalkableSlopeDeg;
    }

    tryStartDash(moveDir) {
        if (!this.config.abilities.dash) return false;
        if (this.isDashing || this.dashCooldownMs > 0) return false;
        if (!this.isGrounded && !this.onWall && !this.canAirDash) return false;

        let dir = moveDir !== 0 ? moveDir : this.facing;
        if (!this.isGrounded && this.onWall && moveDir === 0) {
            dir = Math.sign(this.wallNormalX) || dir;
        }

        this.dashDir = dir;
        this.facing = dir;
        this.dashTimerMs = this.config.dashDurationMs;
        this.dashCooldownMs = this.config.dashCooldownMs;
        this.dashTrailAccumMs = 0;
        this.hasExternalMomentum = false;
        this.wallJumpTimerMs = 0;
        this.vy = 0;
        this.vx = dir * this.config.dashSpeed;

        if (!this.isGrounded && !this.onWall) {
            this.canAirDash = false;
        }

        this.isGrounded = false;
        this.isSteepSliding = false;
        this.coyoteTimer = 0;
        this.currentPlatform = null;

        this.triggerSquash(1.38, 0.72);
        this.emitSurfaceDust(10, [0x34d399, 0xfef08a, 0x38bdf8]);
        soundFX.playDash();
        return true;
    }

    // Rebond vectoriel exact selon la normale de contact du trampoline
    bounce(force = -1050, nx = 0, ny = -1, platformData = null) {
        const absForce = Math.abs(force);

        const tx = -ny;
        const ty = nx;

        const vNormalIn = this.vx * nx + this.vy * ny;
        const vTangentIn = this.vx * tx + this.vy * ty;

        const impactBoost = vNormalIn < 0 ? Math.min(360, Math.abs(vNormalIn) * 0.28) : 0;
        const outNormalSpeed = absForce + impactBoost;
        const outTangentSpeed = vTangentIn * 0.92;

        this.vx = nx * outNormalSpeed + tx * outTangentSpeed;
        this.vy = ny * outNormalSpeed + ty * outTangentSpeed;

        this.x += nx * 3;
        this.y += ny * 3;

        this.dashTimerMs = 0;
        this.wallJumpTimerMs = 0;
        this.canAirDash = true;
        this.hasExternalMomentum = Math.abs(nx) > 0.05 || Math.abs(this.vx) > this.config.moveSpeed;
        this.isGrounded = false;
        this.isSteepSliding = false;
        this.onWall = false;
        this.onCeiling = false;
        this.wasGrounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.wallCoyoteTimer = 0;
        this.trampolineCooldownMs = 95;
        this.currentPlatform = null;

        if (Math.abs(nx) > 0.25) {
            this.facing = Math.sign(nx);
        }

        this.syncArcadeBody();
        this.triggerSquash(0.62, 1.44);
        this.emitSurfaceDust(11, [0xa855f7, 0xd8b4fe, 0x7c3aed]);
        soundFX.playBounce();

        if (platformData && platformData._onBounce) {
            platformData._onBounce();
        }
    }

    resetState(x, y) {
        this.setPosition(x, y);
        this.vx = 0;
        this.vy = 0;
        this.hasExternalMomentum = false;
        this.wallJumpTimerMs = 0;
        this.isGrounded = false;
        this.isSteepSliding = false;
        this.wasGrounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.wallCoyoteTimer = 0;
        this.trampolineCooldownMs = 0;
        this.dashTimerMs = 0;
        this.dashCooldownMs = 0;
        this.canAirDash = true;
        this.scaleXVisual = 1;
        this.scaleYVisual = 1;
        this.coinTilt = 0;
        this.afterimages = [];
        if (this.afterimageGraphics) this.afterimageGraphics.clear();
        this.surfaceType = 'block';
        this.surfaceFriction = 0.5;
        this.surfaceSlopeDeg = 0;
        this.surfaceDownhillDir = 0;
        this.groundNormal = { x: 0, y: -1 };
        this.currentPlatform = null;
        this.onWall = false;
        this.wallNormalX = 0;
        this.onCeiling = false;
        this.syncArcadeBody();
    }

    intersectCapsuleOBB(px, py, p, extraSkin = 0) {
        const r = this.capsuleRadius;
        const effectiveR = r + extraSkin;
        const h = this.capsuleHeight;

        const cx = p.x + p.width * 0.5;
        const cy = p.y + p.height * 0.5;
        const hw = p.width * 0.5;
        const hh = p.height * 0.5;

        const rad = Phaser.Math.DegToRad(p.angle || 0);
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);

        const axW = px - cx;
        const ayW = py - r - cy;
        const bxW = px - cx;
        const byW = py - h + r - cy;

        const axL = axW * cos + ayW * sin;
        const ayL = -axW * sin + ayW * cos;
        const bxL = bxW * cos + byW * sin;
        const byL = -bxW * sin + byW * cos;

        const dxL = bxL - axL;
        const dyL = byL - ayL;

        // Candidats exacts pour la distance segment-AABB 2D :
        // extrémités, intersections avec les 4 faces, projections des 4 coins
        let count = 0;
        T_CANDIDATES[count++] = 0;
        T_CANDIDATES[count++] = 1;

        if (Math.abs(dxL) > 1e-6) {
            const t1 = (-hw - axL) / dxL;
            const t2 = (hw - axL) / dxL;
            if (t1 > 0 && t1 < 1) T_CANDIDATES[count++] = t1;
            if (t2 > 0 && t2 < 1) T_CANDIDATES[count++] = t2;
        }

        if (Math.abs(dyL) > 1e-6) {
            const t3 = (-hh - ayL) / dyL;
            const t4 = (hh - ayL) / dyL;
            if (t3 > 0 && t3 < 1) T_CANDIDATES[count++] = t3;
            if (t4 > 0 && t4 < 1) T_CANDIDATES[count++] = t4;
        }

        const segLenSq = dxL * dxL + dyL * dyL;
        if (segLenSq > 1e-6) {
            const invLenSq = 1 / segLenSq;
            for (let sxSign = -1; sxSign <= 1; sxSign += 2) {
                for (let sySign = -1; sySign <= 1; sySign += 2) {
                    const cornerX = sxSign * hw;
                    const cornerY = sySign * hh;
                    const tc = ((cornerX - axL) * dxL + (cornerY - ayL) * dyL) * invLenSq;
                    if (tc > 0 && tc < 1) T_CANDIDATES[count++] = tc;
                }
            }
        }

        let bestDistSq = Infinity;
        let bestQx = 0;
        let bestQy = 0;
        let bestPx = axL;
        let bestPy = ayL;
        let insideT = -1;

        for (let i = 0; i < count; i++) {
            const t = T_CANDIDATES[i];
            const sx = axL + dxL * t;
            const sy = ayL + dyL * t;

            if (Math.abs(sx) <= hw && Math.abs(sy) <= hh) {
                insideT = t;
                bestPx = sx;
                bestPy = sy;
                bestDistSq = 0;
                break;
            }

            const qx = sx < -hw ? -hw : (sx > hw ? hw : sx);
            const qy = sy < -hh ? -hh : (sy > hh ? hh : sy);
            const ddx = sx - qx;
            const ddy = sy - qy;
            const dSq = ddx * ddx + ddy * ddy;

            if (dSq < bestDistSq) {
                bestDistSq = dSq;
                bestQx = qx;
                bestQy = qy;
                bestPx = sx;
                bestPy = sy;
            }
        }

        let nlx = 0;
        let nly = -1;
        let penetration = 0;

        if (insideT >= 0) {
            const penX = hw - Math.abs(bestPx);
            const penY = hh - Math.abs(bestPy);
            if (penX < penY) {
                nlx = bestPx >= 0 ? 1 : -1;
                nly = 0;
                penetration = penX + effectiveR;
            } else {
                nlx = 0;
                nly = bestPy >= 0 ? 1 : -1;
                penetration = penY + effectiveR;
            }
            bestQx = bestPx;
            bestQy = bestPy;
        } else {
            const dist = Math.sqrt(bestDistSq);
            if (dist >= effectiveR) return null;

            penetration = effectiveR - dist;
            if (dist > 1e-6) {
                nlx = (bestPx - bestQx) / dist;
                nly = (bestPy - bestQy) / dist;
            } else {
                nlx = 0;
                nly = -1;
            }
        }

        const isCorner = insideT < 0 && Math.abs(nlx) > 0.02 && Math.abs(nly) > 0.02;
        const nx = nlx * cos - nly * sin;
        const ny = nlx * sin + nly * cos;
        const contactWorldY = cy + bestQx * sin + bestQy * cos;

        return { nx, ny, penetration, contactWorldY, isCorner };
    }

    update(dtMs, input, platforms = [], worldWidth = 1280, onSpikeHit = null, onBlockHitFromBelow = null) {
        const totalDt = dtMs / 1000;
        this.trampolineCooldownMs = Math.max(0, this.trampolineCooldownMs - dtMs);
        this.dashCooldownMs = Math.max(0, this.dashCooldownMs - dtMs);

        if (input.jumpJustPressed) {
            this.jumpBufferTimer = this.config.jumpBufferMs;
        } else {
            this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dtMs);
        }

        const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        if (moveDir !== 0 && !this.isDashing) {
            this.facing = moveDir;
        }

        if (input.dashJustPressed) {
            this.tryStartDash(moveDir);
        }

        // Traînée visuelle et fantômes pendant le Dash
        if (this.isDashing) {
            this.dashTrailAccumMs += dtMs;
            if (this.dashTrailAccumMs >= 22) {
                this.dashTrailAccumMs = 0;
                this.dustEmitter.setParticleTint([0x34d399, 0xfef08a]);
                this.dustEmitter.emitParticleAt(this.x, this.y - 26, 2);
                this.afterimages.push({
                    x: this.x,
                    y: this.y - 44,
                    turnAngle: this.turnAngle,
                    tilt: this.coinTilt,
                    scaleX: this.scaleXVisual,
                    scaleY: this.scaleYVisual,
                    alpha: 0.45
                });
            }
        }

        // Sous-pas adaptatifs à la vitesse pour garantir 0 tunneling à vitesse infinie
        const speed = Math.hypot(this.vx, this.vy);
        const maxStepDist = Math.max(4, this.capsuleRadius * 0.6);
        const timeSteps = Math.ceil(totalDt / MAX_SUBSTEP_SEC);
        const distSteps = Math.ceil((speed * totalDt) / maxStepDist);
        const steps = Math.min(32, Math.max(1, timeSteps, distSteps));
        const subDt = totalDt / steps;
        const subDtMs = dtMs / steps;

        let referenceSpeed = this.config.moveSpeed;

        for (let step = 0; step < steps; step++) {
            referenceSpeed = this.stepPhysics(
                subDt,
                subDtMs,
                moveDir,
                input,
                platforms,
                worldWidth,
                onSpikeHit,
                onBlockHitFromBelow
            );
        }

        this.syncArcadeBody();
        this.animate(totalDt, this.isGrounded, referenceSpeed);
        this.updateAfterimages(totalDt);
        this.updateGroundShadow(platforms);
    }

    stepPhysics(dt, dtMs, moveDir, input, platforms, worldWidth, onSpikeHit, onBlockHitFromBelow = null) {
        const prevGrounded = this.isGrounded;
        const prevSteepSliding = this.isSteepSliding;
        let referenceSpeed = this.config.moveSpeed;
        let jumpStrength = this.config.jumpForce;

        this.wallJumpTimerMs = Math.max(0, this.wallJumpTimerMs - dtMs);

        // Gestion de l'impulsion Dash
        if (this.dashTimerMs > 0) {
            this.dashTimerMs = Math.max(0, this.dashTimerMs - dtMs);
            this.vx = this.dashDir * this.config.dashSpeed;
            this.vy = 0;

            if (this.dashTimerMs === 0) {
                this.vx = this.dashDir * this.config.moveSpeed * 1.15;
            }
        } else {
            // 1. Forces (Sol / Pente forte / Air)
            if (this.isGrounded) {
                const slopeRad = Phaser.Math.DegToRad(this.surfaceSlopeDeg);
                const slopeSin = Math.sin(slopeRad);
                const slopeCos = Math.cos(slopeRad);
                const slopeCosSq = slopeCos * slopeCos;
                const downhill = this.surfaceDownhillDir;

                if (this.surfaceType === 'chocolate') {
                    referenceSpeed = this.config.moveSpeed * 0.65;
                    jumpStrength = this.config.jumpForce * 0.86;
                    this.hasExternalMomentum = false;

                    if (moveDir !== 0) {
                        const targetVx = moveDir * referenceSpeed;
                        this.vx = Phaser.Math.Linear(this.vx, targetVx, 1 - Math.exp(-52 * dt));
                        if (Math.random() < 0.08 * dt * 60) {
                            this.emitSurfaceDust(1, [0x4e1c0d, 0x8c3b1e]);
                        }
                    } else {
                        this.vx *= Math.exp(-75 * dt);
                        if (Math.abs(this.vx) < 6) this.vx = 0;
                    }
                } else if (this.surfaceType === 'ice') {
                    referenceSpeed = this.config.iceMaxRunSpeed;

                    // Accélération gravitationnelle naturelle le long de la pente
                    if (this.surfaceSlopeDeg > 0.5) {
                        this.vx += downhill * (this.config.gravityY * slopeSin * slopeCos) * dt;
                    }

                    if (moveDir !== 0) {
                        const goingUphill = downhill !== 0 && moveDir === -downhill;
                        const braking = Math.sign(this.vx) !== 0 && Math.sign(this.vx) !== moveDir;

                        if (braking) {
                            // Freinage progressif contre l'inertie, atténué par l'inclinaison
                            this.vx += moveDir * (this.config.iceBrakeAccel * Math.max(0.2, slopeCos)) * dt;
                            if (Math.abs(this.vx) > 70 && Math.random() < 0.28 * dt * 60) {
                                this.emitSurfaceDust(1, [0xbae6fd, 0xe0f2fe, 0xffffff]);
                            }
                        } else if (goingUphill) {
                            // Remontée atténuée par l'inclinaison (impossible de fuser sur forte pente)
                            const climbCap = this.config.moveSpeed * 0.88 * slopeCos;
                            if (Math.abs(this.vx) < climbCap) {
                                this.vx += moveDir * (this.config.iceClimbAccel * slopeCosSq) * dt;
                                if (Math.sign(this.vx) === moveDir && Math.abs(this.vx) > climbCap) {
                                    this.vx = moveDir * climbCap;
                                }
                            }
                            if (Math.random() < 0.1 * dt * 60) {
                                this.emitSurfaceDust(1, [0xbae6fd, 0xffffff]);
                            }
                        } else {
                            // Poussée jusqu'à iceMaxRunSpeed ; au-delà, conservation de l'élan
                            if (Math.abs(this.vx) < referenceSpeed) {
                                this.vx += moveDir * (this.config.iceRunAccel * slopeCos) * dt;
                                if (Math.sign(this.vx) === moveDir && Math.abs(this.vx) > referenceSpeed) {
                                    this.vx = moveDir * referenceSpeed;
                                }
                            } else if (this.surfaceSlopeDeg <= 0.5) {
                                this.vx *= Math.exp(-0.05 * dt);
                            }
                            if (Math.random() < 0.08 * dt * 60) {
                                this.emitSurfaceDust(1, [0xbae6fd, 0xffffff]);
                            }
                        }
                    } else if (this.surfaceSlopeDeg <= 0.5) {
                        this.vx *= Math.exp(-0.08 * dt);
                        if (Math.abs(this.vx) < 2) this.vx = 0;
                    }

                    if (Number.isFinite(this.config.iceMaxSlideSpeed)) {
                        this.vx = Phaser.Math.Clamp(this.vx, -this.config.iceMaxSlideSpeed, this.config.iceMaxSlideSpeed);
                    }
                } else {
                    referenceSpeed = this.config.moveSpeed;
                    const underExternalForce = this.hasExternalMomentum || Math.abs(this.vx) > referenceSpeed;

                    if (underExternalForce) {
                        if (moveDir !== 0 && Math.sign(this.vx) !== 0 && Math.sign(this.vx) !== moveDir) {
                            const brakeAccel = this.config.groundAcceleration * 1.8;
                            const nextVx = this.vx + moveDir * brakeAccel * dt;
                            if (Math.sign(nextVx) !== Math.sign(this.vx)) {
                                this.hasExternalMomentum = false;
                                this.vx = Phaser.Math.Clamp(nextVx, -referenceSpeed, referenceSpeed);
                            } else {
                                this.vx = nextVx;
                            }
                        } else if (moveDir !== 0) {
                            if (Math.abs(this.vx) > referenceSpeed) {
                                this.vx *= Math.exp(-3.2 * dt);
                            } else {
                                this.hasExternalMomentum = false;
                                this.vx = moveDir * referenceSpeed;
                            }
                        } else {
                            this.vx *= Math.exp(-10 * dt);
                            if (Math.abs(this.vx) <= referenceSpeed) {
                                this.hasExternalMomentum = false;
                                this.vx = 0;
                            }
                        }
                    } else {
                        this.vx = moveDir !== 0 ? moveDir * referenceSpeed : 0;
                    }
                }
            } else if (this.isSteepSliding) {
                // Physique 1D tangentielle exacte : élimine la double gravité et la montée fusée
                const tx = -this.groundNormal.y; // cos(θ) > 0, orienté vers la droite
                const ty = this.groundNormal.x;  // ±sin(θ), positif si la pente descend à droite
                const isIce = this.surfaceType === 'ice';
                const gripFactor = isIce ? 1.0 : 0.82;

                let vt = this.vx * tx + this.vy * ty;
                vt += this.config.gravityY * ty * gripFactor * dt;

                if (moveDir !== 0) {
                    const braking = Math.sign(vt) !== 0 && Math.sign(vt) !== moveDir;
                    const baseAccel = isIce
                        ? (braking ? this.config.iceBrakeAccel : this.config.iceClimbAccel)
                        : 860;
                    vt += moveDir * (baseAccel * tx) * dt;

                    if (isIce && braking && Math.abs(vt) > 70 && Math.random() < 0.28 * dt * 60) {
                        this.emitSurfaceDust(1, [0xbae6fd, 0xe0f2fe, 0xffffff]);
                    }
                } else if (!isIce) {
                    vt *= Math.exp(-0.45 * dt);
                }

                if (isIce && Number.isFinite(this.config.iceMaxSlideSpeed)) {
                    vt = Phaser.Math.Clamp(vt, -this.config.iceMaxSlideSpeed, this.config.iceMaxSlideSpeed);
                }

                this.vx = vt * tx;
                this.vy = vt * ty;

                if (Math.abs(this.vx) > 20) {
                    this.hasExternalMomentum = true;
                }
            } else {
                const maxAirControl = this.onCeiling && this.ceilingSurfaceType === 'chocolate'
                    ? this.config.moveSpeed * 0.65
                    : this.config.moveSpeed;
                const underExternalForce = this.hasExternalMomentum || this.wallJumpTimerMs > 0 || Math.abs(this.vx) > maxAirControl;
                const pushingBlockedWall = this.onWall && moveDir !== 0 && Math.sign(moveDir) === -Math.sign(this.wallNormalX);

                if (moveDir !== 0) {
                    const counterSteering = Math.sign(this.vx) !== 0 && Math.sign(this.vx) !== moveDir;

                    if (underExternalForce && counterSteering) {
                        const brakeAccel = Math.max(900, this.config.airAcceleration * 1.15);
                        const nextVx = this.vx + moveDir * brakeAccel * dt;
                        if (Math.sign(nextVx) !== Math.sign(this.vx)) {
                            this.hasExternalMomentum = false;
                            this.wallJumpTimerMs = 0;
                            this.vx = Phaser.Math.Clamp(nextVx, -maxAirControl, maxAirControl);
                        } else {
                            this.vx = nextVx;
                        }
                    } else if (pushingBlockedWall) {
                        // Empêche d'injecter vx contre un mur/pente quasi verticale (supprime la montée fusée)
                        this.hasExternalMomentum = false;
                        this.wallJumpTimerMs = 0;
                        this.vx = 0;
                    } else if (Math.sign(this.vx) === moveDir && Math.abs(this.vx) > maxAirControl) {
                        this.wallJumpTimerMs = 0;
                        this.vx *= Math.exp(-0.08 * dt);
                    } else {
                        this.hasExternalMomentum = false;
                        this.wallJumpTimerMs = 0;
                        this.vx = moveDir * maxAirControl;
                    }
                } else if (this.onCeiling) {
                    const ceilingDrag = this.ceilingSurfaceType === 'chocolate'
                        ? 36
                        : (this.ceilingSurfaceType === 'ice' ? 0.08 : 12);
                    this.vx *= Math.exp(-ceilingDrag * dt);
                    if (Math.abs(this.vx) < 2) {
                        this.vx = 0;
                        this.hasExternalMomentum = false;
                    }
                } else if (this.hasExternalMomentum) {
                    this.vx *= Math.exp(-0.22 * dt);
                    if (Math.abs(this.vx) < 2) {
                        this.vx = 0;
                        this.hasExternalMomentum = false;
                    }
                } else if (this.wallJumpTimerMs > 0) {
                    // Courte impulsion initiale pour se décoller du mur lors d'un wall-jump neutre
                } else {
                    this.vx = 0;
                    this.hasExternalMomentum = false;
                }
            }

            // 2. Gravité & Friction murale (sautée en isSteepSliding car déjà appliquée le long de la tangente)
            this.applyWallFrictionAndGravity(dt, moveDir);
        }

        // 3. Intégration de position (indépendante du framerate, sans décalage fixe +1.25)
        const followWalkableSurface = !this.isDashing && prevGrounded && !prevSteepSliding && this.vy >= 0;
        if (followWalkableSurface && this.surfaceSlopeDeg > 0.5) {
            const tx = -this.groundNormal.y;
            const ty = this.groundNormal.x;
            const slopeRatio = ty / Math.max(0.25, tx);
            this.x += this.vx * dt;
            this.y += this.vx * slopeRatio * dt;
        } else if (followWalkableSurface) {
            this.x += this.vx * dt;
        } else {
            this.x += this.vx * dt;
            this.y += this.vy * dt;
        }

        // Limites latérales du monde
        const minX = this.capsuleRadius;
        const maxX = worldWidth - this.capsuleRadius;
        if (this.x < minX) {
            this.x = minX;
            if (this.vx < 0) {
                this.vx = 0;
                this.hasExternalMomentum = false;
                this.wallJumpTimerMs = 0;
            }
            if (this.isDashing && this.dashDir < 0) this.dashTimerMs = 0;
        } else if (this.x > maxX) {
            this.x = maxX;
            if (this.vx > 0) {
                this.vx = 0;
                this.hasExternalMomentum = false;
                this.wallJumpTimerMs = 0;
            }
            if (this.isDashing && this.dashDir > 0) this.dashTimerMs = 0;
        }

        // 4. Résolution des collisions exactes (Capsule vs OBB)
        this.resolveCollisions(platforms, onSpikeHit, onBlockHitFromBelow);

        // 5. Détection symétrique des contacts périphériques
        this.detectSurfaceContacts(platforms, moveDir);

        // Stoppe le Dash si impact frontal contre un mur
        if (this.isDashing && this.onWall && Math.sign(this.wallNormalX) === -this.dashDir) {
            this.dashTimerMs = 0;
        }

        // Annule l'élan extérieur si impact frontal contre un mur (hors glissade sur pente)
        if (!this.isDashing && !this.isSteepSliding && this.onWall && Math.sign(this.wallNormalX) === -Math.sign(this.vx)) {
            this.hasExternalMomentum = false;
            this.wallJumpTimerMs = 0;
        }

        if (!this.isDashing && !this.isGrounded && this.onWall && this.vy > 0) {
            const pushingWall = moveDir !== 0 && Math.sign(moveDir) === -Math.sign(this.wallNormalX);
            if (this.wallSurfaceType === 'chocolate' && pushingWall) {
                this.vy = 0;
            } else if (this.wallSurfaceType === 'block' && pushingWall && this.vy > this.config.wallSlideSpeedBlockPush) {
                this.vy = Phaser.Math.Linear(this.vy, this.config.wallSlideSpeedBlockPush, 1 - Math.exp(-28 * dt));
            }
        }

        // 6. Adhérence douce en crête / transition de pente
        if (!this.isDashing && !this.isGrounded && !this.isSteepSliding) {
            if (prevGrounded && this.vy >= 0) {
                this.trySlopeAdhesion(platforms, false);
            } else if (prevSteepSliding) {
                this.trySlopeAdhesion(platforms, true);
            }
        }

        // 7. Timers Coyote / Wall-Coyote & Recharge Air-Dash
        if (this.isGrounded) {
            this.coyoteTimer = this.config.coyoteTimeMs;
            this.wallCoyoteTimer = 0;
            this.canAirDash = true;
        } else {
            this.coyoteTimer = Math.max(0, this.coyoteTimer - dtMs);
        }

        if (!this.isGrounded && this.onWall && this.wallSurfaceType !== 'ice') {
            this.wallCoyoteTimer = this.config.wallCoyoteTimeMs;
            this.lastWallNormalX = this.wallNormalX;
            this.lastWallSurface = this.wallSurfaceType;
            this.canAirDash = true;
        } else {
            this.wallCoyoteTimer = Math.max(0, this.wallCoyoteTimer - dtMs);
        }

        // Atterrissage
        if (this.isGrounded && !this.wasGrounded) {
            this.wallJumpTimerMs = 0;
            if (this.surfaceType === 'chocolate') {
                this.vx *= 0.25;
                this.hasExternalMomentum = false;
            } else if (this.surfaceType !== 'ice') {
                this.hasExternalMomentum = Math.abs(this.vx) > this.config.moveSpeed;
            }
            const impact = Phaser.Math.Clamp(this.lastAirVelocityY / this.config.maxFallSpeed, 0.25, 1);
            this.triggerSquash(1 + 0.3 * impact, 1 - 0.24 * impact);
            this.emitDust(Math.round(5 + impact * 5));
            soundFX.playLand(impact);
        }

        if (!this.isGrounded) {
            this.lastAirVelocityY = Math.max(0, this.vy);
        }

        // Exécution du saut (Sol / Coyote OU Wall-Jump)
        if (this.jumpBufferTimer > 0) {
            if (this.coyoteTimer > 0) {
                this.dashTimerMs = 0;
                this.wallJumpTimerMs = 0;
                this.executeJump(jumpStrength);
                this.coyoteTimer = 0;
                this.jumpBufferTimer = 0;
                this.isGrounded = false;
                this.isSteepSliding = false;
                this.currentPlatform = null;
            } else if (this.config.abilities.wallJump && this.wallCoyoteTimer > 0) {
                this.dashTimerMs = 0;
                this.executeWallJump(this.lastWallNormalX, this.lastWallSurface);
                this.wallCoyoteTimer = 0;
                this.jumpBufferTimer = 0;
            }
        }

        // Saut variable
        if (input.jumpJustReleased && this.vy < -120) {
            this.vy *= this.config.jumpCutMultiplier;
        }

        this.wasGrounded = this.isGrounded;
        return referenceSpeed;
    }

    applyWallFrictionAndGravity(dt, moveDir) {
        if (this.isSteepSliding) {
            return;
        }

        const pushingWall = !this.isGrounded && this.onWall && moveDir !== 0 && Math.sign(moveDir) === -Math.sign(this.wallNormalX);
        const pullingAway = !this.isGrounded && this.onWall && moveDir !== 0 && Math.sign(moveDir) === Math.sign(this.wallNormalX);

        if (!this.isGrounded && this.onWall && this.wallSurfaceType === 'chocolate') {
            if (pushingWall) {
                if (this.vy >= 0) {
                    this.vy = 0;
                } else {
                    this.vy = Math.min(0, this.vy + this.config.gravityY * dt);
                    this.vy *= Math.exp(-10 * dt);
                }
                return;
            }

            if (!pullingAway) {
                this.vy = Math.min(this.config.maxFallSpeed, this.vy + this.config.gravityY * dt);
                if (this.vy > this.config.wallSlideSpeedChocolate) {
                    this.vy = Phaser.Math.Linear(this.vy, this.config.wallSlideSpeedChocolate, 1 - Math.exp(-65 * dt));
                }
                return;
            }
        }

        this.vy = Math.min(this.config.maxFallSpeed, this.vy + this.config.gravityY * dt);

        if (!this.isGrounded && this.onWall && !pullingAway && this.wallSurfaceType === 'block' && this.vy > 0) {
            const targetSlide = pushingWall
                ? this.config.wallSlideSpeedBlockPush
                : this.config.wallSlideSpeedBlockIdle;
            if (this.vy > targetSlide) {
                const gripRate = pushingWall ? 28 : 14;
                this.vy = Phaser.Math.Linear(this.vy, targetSlide, 1 - Math.exp(-gripRate * dt));
            }
        }
    }

    resolveCollisions(platforms, onSpikeHit, onBlockHitFromBelow = null) {
        this.isGrounded = false;
        this.isSteepSliding = false;

        let bestGroundDot = 0;

        for (let pass = 0; pass < 2; pass++) {
            for (let i = 0; i < platforms.length; i++) {
                const p = platforms[i];
                if (!p) continue;

                if (p.type === 'spikes') {
                    if (pass === 0 && onSpikeHit) {
                        const hit = this.intersectCapsuleOBB(this.x, this.y, p, 0);
                        if (hit && hit.penetration > 4.5) {
                            onSpikeHit();
                            return;
                        }
                    }
                    continue;
                }

                const hit = this.intersectCapsuleOBB(this.x, this.y, p, 0);
                if (!hit || hit.penetration <= 0) continue;

                const { nx, ny, penetration, isCorner } = hit;

                if (p.type === 'trampoline') {
                    this.x += nx * penetration;
                    this.y += ny * penetration;
                    if (this.trampolineCooldownMs <= 0) {
                        this.bounce(p.bounceForce || -1050, nx, ny, p);
                    }
                    return;
                }

                if (ny > 0.7 && this.vy < 0 && penetration <= this.config.cornerForgivenessPx) {
                    const cx = p.x + p.width * 0.5;
                    const nudgeDir = this.x < cx ? -1 : 1;
                    const edgeDist = p.width * 0.5 + this.capsuleRadius - Math.abs(this.x - cx);
                    if (edgeDist > 0 && edgeDist <= this.config.cornerForgivenessPx) {
                        this.x += nudgeDir * (edgeDist + 1);
                        continue;
                    }
                }

                this.x += nx * penetration;
                this.y += ny * penetration;

                const slopeDeg = Phaser.Math.RadToDeg(Math.acos(Phaser.Math.Clamp(-ny, -1, 1)));
                const maxSlope = this.getMaxSlopeForSurface(p.type || 'block');

                if (ny < -0.22 && slopeDeg <= maxSlope) {
                    if (this.vy > 0) this.vy = 0;
                    if (-ny >= bestGroundDot) {
                        bestGroundDot = -ny;
                        const isFlatCorner = isCorner && Math.abs(p.angle || 0) <= 0.5;
                        this.isGrounded = true;
                        this.isSteepSliding = false;
                        this.surfaceType = p.type || 'block';
                        this.surfaceFriction = this.config.surfaceFrictions[this.surfaceType] ?? 0.5;
                        this.surfaceSlopeDeg = isFlatCorner ? 0 : slopeDeg;
                        this.surfaceDownhillDir = isFlatCorner || Math.abs(nx) < 0.02 ? 0 : Math.sign(nx);
                        this.groundNormal.x = isFlatCorner ? 0 : nx;
                        this.groundNormal.y = isFlatCorner ? -1 : ny;
                        this.currentPlatform = p;
                    }
                } else if (ny < -0.18 && slopeDeg < 74) {
                    if (isCorner) {
                        // Évite de convertir un effleurement de coin en éjection horizontale ou glissade
                        if (ny < 0 && Math.abs(nx) > 0.05) {
                            if (this.vx * nx < 0) this.vx = 0;
                            if (this.vy > 0) {
                                this.vy = Math.max(0, this.vy * (1 - ny * ny));
                            }
                        } else {
                            const vn = this.vx * nx + this.vy * ny;
                            if (vn < 0) {
                                this.vx -= vn * nx;
                                this.vy -= vn * ny;
                            }
                        }
                        continue;
                    }

                    const vn = this.vx * nx + this.vy * ny;
                    if (vn < 0) {
                        this.vx -= vn * nx;
                        this.vy -= vn * ny;
                    }
                    if (!this.isGrounded) {
                        this.isSteepSliding = true;
                        this.surfaceType = p.type || 'block';
                        this.surfaceSlopeDeg = slopeDeg;
                        this.surfaceDownhillDir = Math.sign(nx);
                        this.groundNormal.x = nx;
                        this.groundNormal.y = ny;
                        this.currentPlatform = p;
                    }
                } else {
                    if (ny > 0.55 && this.vy < 0 && onBlockHitFromBelow) {
                        onBlockHitFromBelow(p);
                    }
                    if (ny < 0 && Math.abs(nx) > 0.5) {
                        // Pente quasi verticale (74°–89.9°) : bloque le pompage vx -> -vy
                        if (this.vx * nx < 0) this.vx = 0;
                        const vn = this.vx * nx + this.vy * ny;
                        if (vn < 0 && this.vy > 0) {
                            this.vx -= vn * nx;
                            this.vy -= vn * ny;
                        }
                    } else {
                        const vn = this.vx * nx + this.vy * ny;
                        if (vn < 0) {
                            this.vx -= vn * nx;
                            this.vy -= vn * ny;
                        }
                    }
                }
            }
        }
    }

    detectSurfaceContacts(platforms, moveDir) {
        this.onWall = false;
        this.wallNormalX = 0;
        this.wallSurfaceType = 'block';
        this.onCeiling = false;
        this.ceilingSurfaceType = 'block';

        const skin = this.config.contactSkinPx;
        let bestWallScore = -Infinity;

        for (let i = 0; i < platforms.length; i++) {
            const p = platforms[i];
            if (!p || p.type === 'spikes' || p.type === 'trampoline') continue;

            const hit = this.intersectCapsuleOBB(this.x, this.y, p, skin);
            if (!hit || hit.penetration <= 0) continue;

            const { nx, ny, contactWorldY } = hit;
            const type = p.type || 'block';
            const slopeDeg = Phaser.Math.RadToDeg(Math.acos(Phaser.Math.Clamp(-ny, -1, 1)));
            const maxSlope = this.getMaxSlopeForSurface(type);

            if (ny < -0.22 && slopeDeg <= maxSlope) continue;

            if (ny > 0.55) {
                this.onCeiling = true;
                this.ceilingSurfaceType = type;
                continue;
            }

            const heightAboveFeet = this.y - contactWorldY;
            if (Math.abs(nx) > 0.5 && heightAboveFeet >= 4) {
                const wallNorm = Math.sign(nx);
                const pushingThisWall = moveDir !== 0 && Math.sign(moveDir) === -wallNorm;
                const frictionPriority = this.config.surfaceFrictions[type] ?? 0.5;
                const score = (pushingThisWall ? 10 : 0) + frictionPriority;

                if (score > bestWallScore) {
                    bestWallScore = score;
                    this.onWall = true;
                    this.wallNormalX = wallNorm;
                    this.wallSurfaceType = type;
                }
            }
        }
    }

    trySlopeAdhesion(platforms, prevSteepSliding = false) {
        const snap = this.config.slopeSnapDistance;

        if (prevSteepSliding) {
            if (this.wallJumpTimerMs > 0 || this.trampolineCooldownMs > 0) return;

            const prevNx = this.groundNormal.x;
            const prevNy = this.groundNormal.y;
            const probeSnap = Math.min(3, Math.max(1.5, snap * 0.35));
            const probeX = this.x - prevNx * probeSnap;
            const probeY = this.y - prevNy * probeSnap;

            let bestShift = Infinity;
            let bestHit = null;
            let bestPlat = null;

            for (let i = 0; i < platforms.length; i++) {
                const p = platforms[i];
                if (!p || p.type === 'spikes' || p.type === 'trampoline') continue;

                const hit = this.intersectCapsuleOBB(probeX, probeY, p, 0);
                if (!hit || hit.penetration <= 0 || hit.isCorner) continue;

                const slopeDeg = Phaser.Math.RadToDeg(Math.acos(Phaser.Math.Clamp(-hit.ny, -1, 1)));
                const maxSlope = this.getMaxSlopeForSurface(p.type || 'block');
                const normalDot = hit.nx * prevNx + hit.ny * prevNy;

                if (hit.ny < -0.18 && slopeDeg > maxSlope && slopeDeg < 74 && normalDot > 0.85) {
                    const shift = probeSnap - hit.penetration;
                    if (shift >= -0.5 && shift < bestShift) {
                        bestShift = shift;
                        bestHit = hit;
                        bestPlat = p;
                    }
                }
            }

            if (bestHit && bestPlat) {
                const appliedShift = Math.max(0, bestShift);
                this.x -= prevNx * appliedShift;
                this.y -= prevNy * appliedShift;
                this.isSteepSliding = true;
                this.surfaceType = bestPlat.type || 'block';
                this.surfaceSlopeDeg = Phaser.Math.RadToDeg(Math.acos(Phaser.Math.Clamp(-bestHit.ny, -1, 1)));
                this.surfaceDownhillDir = Math.sign(bestHit.nx);
                this.groundNormal.x = bestHit.nx;
                this.groundNormal.y = bestHit.ny;
                this.currentPlatform = bestPlat;
            }
            return;
        }

        const probeY = this.y + snap;

        let bestSnap = Infinity;
        let bestHit = null;
        let bestPlat = null;

        for (let i = 0; i < platforms.length; i++) {
            const p = platforms[i];
            if (!p || p.type === 'spikes' || p.type === 'trampoline') continue;

            const hit = this.intersectCapsuleOBB(this.x, probeY, p, 0);
            if (!hit || hit.penetration <= 0) continue;
            if (hit.isCorner && Math.abs(p.angle || 0) <= 0.5) continue;

            const slopeDeg = Phaser.Math.RadToDeg(Math.acos(Phaser.Math.Clamp(-hit.ny, -1, 1)));
            const maxSlope = this.getMaxSlopeForSurface(p.type || 'block');

            if (hit.ny < -0.35 && slopeDeg <= maxSlope) {
                const dropDist = snap - hit.penetration;
                if (dropDist >= -1 && dropDist < bestSnap) {
                    bestSnap = dropDist;
                    bestHit = hit;
                    bestPlat = p;
                }
            }
        }

        if (bestHit && bestPlat) {
            this.y += Math.max(0, bestSnap);
            this.vy = 0;
            this.isGrounded = true;
            this.surfaceType = bestPlat.type || 'block';
            this.surfaceFriction = this.config.surfaceFrictions[this.surfaceType] ?? 0.5;
            this.surfaceSlopeDeg = Phaser.Math.RadToDeg(Math.acos(Phaser.Math.Clamp(-bestHit.ny, -1, 1)));
            this.surfaceDownhillDir = Math.abs(bestHit.nx) < 0.02 ? 0 : Math.sign(bestHit.nx);
            this.groundNormal.x = bestHit.nx;
            this.groundNormal.y = bestHit.ny;
            this.currentPlatform = bestPlat;
        }
    }

    executeJump(force) {
        this.vy = force;
        this.triggerSquash(0.74, 1.3);
        if (this.surfaceType === 'chocolate') {
            this.emitSurfaceDust(7, [0x4e1c0d, 0x8c3b1e]);
        } else if (this.surfaceType === 'ice') {
            this.emitSurfaceDust(6, [0xbae6fd, 0xffffff]);
        } else {
            this.emitDust(5);
        }
        soundFX.playJump(false);
    }

    executeWallJump(wallNormalX, wallSurface) {
        const isChoc = wallSurface === 'chocolate';
        const pushX = isChoc ? this.config.wallJumpForceXChocolate : this.config.wallJumpForceXBlock;
        const jumpY = isChoc ? this.config.wallJumpForceYChocolate : this.config.wallJumpForceYBlock;

        this.vx = wallNormalX * pushX;
        this.vy = jumpY;
        this.hasExternalMomentum = false;
        this.wallJumpTimerMs = 115;
        this.facing = Math.sign(wallNormalX) || this.facing;
        this.isGrounded = false;
        this.isSteepSliding = false;
        this.onWall = false;
        this.currentPlatform = null;

        this.triggerSquash(0.7, 1.34);
        if (isChoc) {
            this.emitSurfaceDust(8, [0x4e1c0d, 0x8c3b1e]);
        } else {
            this.emitDust(7);
        }
        soundFX.playJump(true);
    }

    triggerSquash(sx, sy) {
        this.scaleXVisual = sx;
        this.scaleYVisual = sy;
    }

    emitDust(count) {
        this.emitSurfaceDust(count, [0xfef3c7, 0xfdba74]);
    }

    emitSurfaceDust(count, tints) {
        this.dustEmitter.setParticleTint(tints);
        this.dustEmitter.emitParticleAt(this.x, this.y - 2, count);
    }

    updateAfterimages(dt) {
        const g = this.afterimageGraphics;
        g.clear();

        if (this.afterimages.length === 0) return;

        for (let i = this.afterimages.length - 1; i >= 0; i--) {
            const img = this.afterimages[i];
            img.alpha -= dt * 3.2;
            if (img.alpha <= 0) {
                this.afterimages.splice(i, 1);
                continue;
            }

            const turnAbs = Math.abs(img.turnAngle);
            const rx = (11 + 7.5 * turnAbs) * img.scaleX;
            const ry = 21 * img.scaleY;

            g.save();
            g.translateCanvas(img.x, img.y);
            g.rotateCanvas(img.tilt);
            g.fillStyle(0x34d399, img.alpha * 0.55);
            g.fillEllipse(0, 0, rx * 2, ry * 2);
            g.lineStyle(2, 0xfef08a, img.alpha * 0.75);
            g.strokeEllipse(0, 0, rx * 2, ry * 2);
            g.restore();
        }
    }

    updateGroundShadow(platforms) {
        this.groundShadow.clear();

        let closestGroundY = null;
        for (let i = 0; i < platforms.length; i++) {
            const p = platforms[i];
            if (!p || p.type === 'spikes') continue;

            const hw = p.width * 0.5;
            const hh = p.height * 0.5;
            const cx = p.x + hw;
            if (Math.abs(this.x - cx) > hw + hh + 24) continue;

            const cy = p.y + hh;
            const angle = p.angle || 0;
            if (p._shadowAngle !== angle) {
                const rad = Phaser.Math.DegToRad(angle);
                p._shadowAngle = angle;
                p._shadowCos = Math.cos(rad);
                p._shadowSin = Math.sin(rad);
            }
            const cos = p._shadowCos;
            if (Math.abs(cos) < 0.15) continue;
            const sin = p._shadowSin;

            const dx = this.x - cx;
            const lx = (dx - hh * sin) / cos;
            if (Math.abs(lx) <= hw) {
                const surfaceY = cy + lx * sin - hh * cos;
                if (surfaceY >= this.y - 6 && (closestGroundY === null || surfaceY < closestGroundY)) {
                    closestGroundY = surfaceY;
                }
            }
        }

        if (closestGroundY === null) return;
        const distance = closestGroundY - this.y;
        if (distance < -6 || distance > 300) return;

        const clampedDist = Math.max(0, distance);
        const factor = 1 - clampedDist / 300;
        const speedSquash = 1 - Math.min(0.18, Math.abs(this.vx) / 2500);
        const shadowWidth = 40 * (0.35 + 0.65 * factor) * speedSquash;
        const shadowAlpha = 0.36 * factor * factor;

        this.groundShadow.fillStyle(0x180408, shadowAlpha);
        this.groundShadow.fillEllipse(this.x, closestGroundY + 1, shadowWidth, 7);
    }

    animate(dt, isGrounded, currentMaxSpeed = this.config.moveSpeed) {
        const vx = this.vx;
        const vy = this.vy;
        const absVx = Math.abs(vx);
        const speedRatio = Math.min(1, absVx / Math.max(1, currentMaxSpeed));

        const fastLerp = 1 - Math.exp(-18 * dt);
        const turnLerp = 1 - Math.exp(-16 * dt);

        this.scaleXVisual = Phaser.Math.Linear(this.scaleXVisual, 1, fastLerp);
        this.scaleYVisual = Phaser.Math.Linear(this.scaleYVisual, 1, fastLerp);
        this.turnAngle = Phaser.Math.Linear(this.turnAngle, this.facing, turnLerp);

        const isIceSurface = isGrounded && this.surfaceType === 'ice';
        const isIceBraking = isIceSurface && absVx > 85 && Math.sign(vx) !== this.facing;
        const isIceSurfing = isIceSurface && absVx > this.config.iceMaxRunSpeed * 1.05 && !isIceBraking;

        const airPitch = !isGrounded ? Phaser.Math.Clamp(-vy / 2600, -0.14, 0.14) * this.turnAngle : 0;
        const targetTilt = this.isDashing
            ? this.dashDir * 0.38
            : isIceBraking
                ? Phaser.Math.Clamp((vx / this.config.moveSpeed) * 0.25, -0.4, 0.4)
                : Phaser.Math.Clamp((vx / this.config.moveSpeed) * 0.22 + airPitch, -0.38, 0.38);
        this.coinTilt = Phaser.Math.Linear(this.coinTilt, targetTilt, fastLerp);
        this.shimmerPhase += dt * 2.6;

        // Clignement naturel des yeux
        if (this._blinkRemaining > 0) {
            this._blinkRemaining = Math.max(0, this._blinkRemaining - dt);
        } else {
            this._blinkCooldown -= dt;
            if (this._blinkCooldown <= 0) {
                this._blinkRemaining = 0.11;
                this._blinkCooldown = 2.4 + Math.random() * 2.6;
            }
        }

        // Son discret de frottement (freinage glace ou wall-slide)
        if (this.playFootsteps && this.scene?.scene?.key === 'GameScene') {
            if (isIceBraking && absVx > 95) {
                soundFX.playSlideTick('ice', Math.min(1, absVx / 340));
            } else if (!isGrounded && this.onWall && this.vy > 55 && !this.isDashing) {
                soundFX.playSlideTick('wall', Math.min(1, this.vy / 250));
            }
        }

        let bobOffset = 0;
        let backLeg = { swing: 0, lift: 0 };
        let frontLeg = { swing: 0, lift: 0 };
        let legLift = 0;

        if (this.isDashing) {
            backLeg = { swing: 0.85, lift: 0.35 };
            frontLeg = { swing: -0.85, lift: 0.35 };
            legLift = -3;
        } else if (!isGrounded) {
            const airFactor = Phaser.Math.Clamp(vy / 750, -1, 1);
            backLeg = { swing: 0.65 - airFactor * 0.3, lift: 0.45 };
            frontLeg = { swing: -0.55 + airFactor * 0.25, lift: 0.35 };
            legLift = vy < 0 ? -4 : 1;
        } else if (isIceBraking) {
            backLeg = { swing: -0.7, lift: 0.05 };
            frontLeg = { swing: 0.8, lift: 0.12 };
            bobOffset = 1.6;
        } else if (isIceSurfing) {
            backLeg = { swing: -0.5, lift: 0.12 };
            frontLeg = { swing: 0.5, lift: 0.18 };
            bobOffset = 1.0;
        } else if (speedRatio > 0.05) {
            const strideFreq = this.surfaceType === 'ice'
                ? 5 + speedRatio * 6
                : this.surfaceType === 'chocolate'
                    ? 7 + speedRatio * 6
                    : 10 + speedRatio * 11;
            this.walkCycle += dt * strideFreq;

            const stepIdx = Math.floor(this.walkCycle / Math.PI);
            if (stepIdx !== this._lastStepIdx) {
                this._lastStepIdx = stepIdx;
                if (this.playFootsteps && speedRatio > 0.18 && this.scene?.scene?.key === 'GameScene') {
                    soundFX.playStep(this.surfaceType);
                }
            }

            const backPhase = this.walkCycle;
            const frontPhase = this.walkCycle + Math.PI;

            backLeg = {
                swing: Math.sin(backPhase) * speedRatio,
                lift: Math.max(0, Math.cos(backPhase)) * speedRatio
            };
            frontLeg = {
                swing: Math.sin(frontPhase) * speedRatio,
                lift: Math.max(0, Math.cos(frontPhase)) * speedRatio
            };

            bobOffset = -(1 - Math.cos(this.walkCycle * 2)) * 2.4 * speedRatio;
        } else {
            this.idleCycle += dt * 3.6;
            bobOffset = Math.sin(this.idleCycle) * 1.8;
        }

        this.visualRoot.setScale(this.scaleXVisual, this.scaleYVisual);
        this.drawCoinBody(bobOffset);
        this.drawCartoonLegs(backLeg, frontLeg, bobOffset, legLift, !isGrounded || this.isDashing, speedRatio);
    }

    drawCoinBody(bobOffset) {
        const g = this.coinGraphics;
        g.clear();

        const centerY = -44 + bobOffset;
        const turnAbs = Math.abs(this.turnAngle);
        const radiusX = 11 + 7.5 * turnAbs;
        const radiusY = 21;
        const edgeThickness = -5.8 * this.turnAngle;

        g.save();
        g.translateCanvas(0, centerY);
        g.rotateCanvas(this.coinTilt);

        if (this.isDashing) {
            g.fillStyle(0x34d399, 0.25);
            g.fillEllipse(edgeThickness * 0.5, 0, (radiusX + 5) * 2, (radiusY + 5) * 2);
        }

        // 1. Tranche 3D métallique
        g.fillStyle(0x92400e, 1);
        g.fillEllipse(edgeThickness, 0, radiusX * 2, radiusY * 2);

        g.fillStyle(0xd97706, 0.75);
        g.fillEllipse(edgeThickness * 0.85, -3, (radiusX - 1.5) * 2, (radiusY - 4) * 2);

        if (Math.abs(edgeThickness) > 1.2) {
            g.lineStyle(1.4, 0x451a03, 0.55);
            for (let i = -3; i <= 3; i++) {
                const ry = i * 4.6;
                const edgeAtY = Math.sqrt(Math.max(0, 1 - (ry / radiusY) ** 2));
                const sx = (edgeThickness < 0 ? -radiusX : radiusX) * edgeAtY;
                g.beginPath();
                g.moveTo(sx, ry);
                g.lineTo(sx + edgeThickness * 0.9, ry);
                g.strokePath();
            }
        }

        g.lineStyle(2.8, 0x18181b, 1);
        g.strokeEllipse(edgeThickness, 0, radiusX * 2, radiusY * 2);

        // 2. Face avant
        g.fillStyle(0xf59e0b, 1);
        g.fillEllipse(0, 0, radiusX * 2, radiusY * 2);

        g.fillStyle(0xfbbf24, 1);
        g.fillEllipse(0, -1.5, (radiusX - 1.8) * 2, (radiusY - 2.2) * 2);

        g.fillStyle(0xfde047, 0.65);
        g.fillEllipse(-1.5 * this.turnAngle, -6.5, (radiusX - 4.5) * 2, (radiusY - 9.5) * 2);

        // 3. Listel interne
        const innerRx = radiusX - 3.2;
        const innerRy = radiusY - 3.2;

        g.lineStyle(2.2, 0xb45309, 0.7);
        g.strokeEllipse(0, -0.7, innerRx * 2, innerRy * 2);

        g.lineStyle(2, this.isDashing ? 0x34d399 : 0xfef9c3, 0.95);
        g.strokeEllipse(0, 0.6, innerRx * 2, innerRy * 2);

        g.lineStyle(2.8, 0x18181b, 1);
        g.strokeEllipse(0, 0, radiusX * 2, radiusY * 2);

        // 4. Emblème en filigrane doré subtil + Yeux expressifs cartoon
        const emblemW = Math.max(2.4, 4.4 * turnAbs);
        const emblemH = 18.0;
        g.fillStyle(0xb45309, 0.28);
        g.fillRoundedRect(-emblemW * 0.5 - 1.2 * this.turnAngle, -emblemH * 0.5, emblemW, emblemH, 2);

        if (turnAbs > 0.18) {
            const faceCenterX = 2.5 * this.turnAngle;
            const eyeSpread = 3.7 * turnAbs;
            const eyeY = -1.8;
            const eyeW = Math.max(1.6, 2.7 * turnAbs);
            const isSurprised = (!this.isGrounded && this.vy > 540) ||
                (this.isGrounded && this.surfaceType === 'ice' && Math.abs(this.vx) > 105 && Math.sign(this.vx) !== this.facing);
            const eyeH = isSurprised ? 5.1 : (this.isDashing ? 3.5 : 4.3);
            const pupilShiftX = 0.65 * this.turnAngle;
            const pupilShiftY = !this.isGrounded ? Phaser.Math.Clamp(this.vy / 900, -0.9, 1.1) : 0;

            const eyeXs = [faceCenterX - eyeSpread, faceCenterX + eyeSpread];
            if (this._blinkRemaining > 0 && !this.isDashing && !isSurprised) {
                g.lineStyle(2.1, 0x18181b, 0.95);
                eyeXs.forEach((ex) => {
                    g.beginPath();
                    g.arc(ex, eyeY + 0.8, Math.max(1.4, eyeW * 0.95), Math.PI * 1.1, Math.PI * 1.9, false);
                    g.strokePath();
                });
            } else {
                eyeXs.forEach((ex) => {
                    // Fond blanc ivoire doux + pupille encre brillante
                    g.fillStyle(0xfffbeb, 0.96);
                    g.fillEllipse(ex, eyeY, eyeW * 2.15, eyeH * 2.05);
                    g.lineStyle(1.3, 0x78350f, 0.75);
                    g.strokeEllipse(ex, eyeY, eyeW * 2.15, eyeH * 2.05);

                    const pW = eyeW * (isSurprised ? 1.15 : 1.42);
                    const pH = eyeH * (isSurprised ? 1.15 : 1.48);
                    const px = ex + pupilShiftX;
                    const py = eyeY + pupilShiftY;
                    g.fillStyle(0x18181b, 1);
                    g.fillEllipse(px, py, pW, pH);

                    // Éclat spéculaire vivant dans l'œil
                    g.fillStyle(0xffffff, 0.95);
                    g.fillCircle(px - 0.45 * Math.sign(this.turnAngle || 1), py - pH * 0.22, Math.max(0.7, pW * 0.24));
                });

                // Sourcils déterminés pendant le Dash
                if (this.isDashing && turnAbs > 0.35) {
                    g.lineStyle(2.0, 0x18181b, 0.95);
                    const dir = Math.sign(this.turnAngle || 1);
                    g.beginPath();
                    g.moveTo(eyeXs[0] - eyeW * dir, eyeY - eyeH - 1.2);
                    g.lineTo(eyeXs[0] + eyeW * dir, eyeY - eyeH + 0.5);
                    g.moveTo(eyeXs[1] - eyeW * dir, eyeY - eyeH + 0.5);
                    g.lineTo(eyeXs[1] + eyeW * dir, eyeY - eyeH - 1.2);
                    g.strokePath();
                }
            }
        }

        // 5. Reflet spéculaire
        const shimmerShift = Math.sin(this.shimmerPhase) * 2.2;
        const maxShimmerX = Math.max(2, radiusX - 4.5);
        const sLeft = Phaser.Math.Clamp((-5.5 + shimmerShift) * turnAbs, -maxShimmerX, maxShimmerX);
        const sTopRight = Phaser.Math.Clamp((-1.2 + shimmerShift) * turnAbs, -maxShimmerX, maxShimmerX);
        const sBotRight = Phaser.Math.Clamp((4.2 + shimmerShift) * turnAbs, -maxShimmerX, maxShimmerX);
        const sBotLeft = Phaser.Math.Clamp((0 + shimmerShift) * turnAbs, -maxShimmerX, maxShimmerX);

        g.fillStyle(0xffffff, 0.42);
        g.beginPath();
        g.moveTo(sLeft, -14.5);
        g.lineTo(sTopRight, -15.5);
        g.lineTo(sBotRight, 14.5);
        g.lineTo(sBotLeft, 15.5);
        g.closePath();
        g.fillPath();

        if (turnAbs > 0.35) {
            const glintPulse = 0.65 + 0.35 * Math.sin(this.shimmerPhase * 1.8);
            g.fillStyle(0xffffff, 0.85 * glintPulse);
            g.fillEllipse(-4.5 * this.turnAngle, -12.5, 3.6 * turnAbs, 2.1);
        }

        g.restore();
    }

    drawCartoonLegs(backLeg, frontLeg, bobOffset, legLift, isAirborne, speedRatio) {
        const backState = typeof backLeg === 'object' ? backLeg : { swing: backLeg, lift: 0 };
        const frontState = typeof frontLeg === 'object' ? frontLeg : { swing: frontLeg, lift: 0 };

        this.drawCartoonLimb(
            this.backLegGraphics,
            3.2 * this.turnAngle,
            backState,
            bobOffset,
            legLift,
            isAirborne,
            speedRatio,
            true
        );
        this.drawCartoonLimb(
            this.frontLegGraphics,
            -3.2 * this.turnAngle,
            frontState,
            bobOffset,
            legLift,
            isAirborne,
            speedRatio,
            false
        );
    }

    drawCartoonLimb(g, hipLocalX, legState, bobOffset, liftY, isAirborne, speedRatio, isBack) {
        g.clear();

        const swing = legState.swing || 0;
        const lift = legState.lift || 0;

        const coinCenterY = -44 + bobOffset;
        const hipLocalY = 18.0;
        const cosT = Math.cos(this.coinTilt);
        const sinT = Math.sin(this.coinTilt);

        const hipX = hipLocalX * cosT - hipLocalY * sinT;
        const hipY = coinCenterY + hipLocalX * sinT + hipLocalY * cosT + liftY;

        const baseAnkleY = -6 + liftY;
        const strideX = swing * this.turnAngle * 13;
        const stepLift = isAirborne
            ? -Math.abs(swing) * 3.5
            : lift * 7.5;

        const ankleX = hipX + strideX;
        const ankleY = baseAnkleY - stepLift;

        const kneeBendDir = this.turnAngle;
        const bendAmount = isAirborne
            ? 7.5
            : 4.2 + speedRatio * 3.0 + lift * 4.2;
        const ctrlX = (hipX + ankleX) * 0.5 + kneeBendDir * bendAmount;
        const ctrlY = (hipY + ankleY) * 0.5 - (lift > 0.05 ? 2.5 : 1.0);

        const segments = 10;
        const points = [];
        for (let i = 0; i <= segments; i++) {
            const t = i / segments;
            const invT = 1 - t;
            const px = invT * invT * hipX + 2 * invT * t * ctrlX + t * t * ankleX;
            const py = invT * invT * hipY + 2 * invT * t * ctrlY + t * t * ankleY;
            points.push({ x: px, y: py });
        }

        g.lineStyle(7.6, 0x18181b, 1);
        g.beginPath();
        g.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) {
            g.lineTo(points[i].x, points[i].y);
        }
        g.strokePath();

        g.lineStyle(3.8, isBack ? 0x27272a : 0x3f3f46, 1);
        g.beginPath();
        g.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) {
            g.lineTo(points[i].x, points[i].y);
        }
        g.strokePath();

        g.lineStyle(1.3, isBack ? 0x52525b : 0x71717a, 0.7);
        g.beginPath();
        g.moveTo(points[1].x + this.turnAngle * 0.8, points[1].y);
        for (let i = 2; i < points.length - 1; i++) {
            g.lineTo(points[i].x + this.turnAngle * 0.8, points[i].y);
        }
        g.strokePath();

        const shoeDir = this.turnAngle;
        const shoeTilt = isAirborne
            ? swing * 0.35 * shoeDir
            : (-lift * 0.22 + (lift <= 0.05 ? swing * 0.12 : 0)) * shoeDir;

        g.save();
        g.translateCanvas(ankleX, ankleY + 1);
        g.rotateCanvas(shoeTilt);

        const shoeX = -5.2 + 3.5 * shoeDir;
        const shoeW = 15.2;
        const shoeH = 8.6;

        g.fillStyle(isBack ? 0xe5e7eb : 0xffffff, 1);
        g.fillRoundedRect(-3.8, -5.2, 7.6, 4.2, 2);
        g.lineStyle(2, 0x18181b, 1);
        g.strokeRoundedRect(-3.8, -5.2, 7.6, 4.2, 2);

        g.fillStyle(isBack ? 0xd97706 : 0xfef3c7, 1);
        g.fillRoundedRect(shoeX, -3, shoeW, shoeH, { tl: 4.5, tr: 6.5, bl: 2.5, br: 2.5 });

        g.fillStyle(isBack ? 0xe5e7eb : 0xffffff, 1);
        g.fillRoundedRect(shoeX, 2.6, shoeW, 3.0, 1.5);

        g.lineStyle(1.2, 0x71717a, 0.65);
        g.beginPath();
        g.moveTo(shoeX + 1, 2.6);
        g.lineTo(shoeX + shoeW - 1, 2.6);
        g.strokePath();

        g.fillStyle(0xffffff, isBack ? 0.45 : 0.85);
        g.fillEllipse(shoeX + shoeW * 0.5 + 3.4 * shoeDir, -0.5, 4.6, 2.3);

        g.lineStyle(1.6, 0x18181b, 0.85);
        const laceX = shoeX + shoeW * 0.5 - 0.8 * shoeDir;
        g.beginPath();
        g.moveTo(laceX, -2.5);
        g.lineTo(laceX + 1.4 * shoeDir, -0.6);
        g.strokePath();

        g.lineStyle(2.4, 0x18181b, 1);
        g.strokeRoundedRect(shoeX, -3, shoeW, shoeH, { tl: 4.5, tr: 6.5, bl: 2.5, br: 2.5 });

        g.restore();
    }

    preDestroy() {
        if (this.groundShadow) this.groundShadow.destroy();
        if (this.afterimageGraphics) this.afterimageGraphics.destroy();
        if (this.dustEmitter) this.dustEmitter.destroy();
        super.preDestroy();
    }
}