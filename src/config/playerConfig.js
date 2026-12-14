export const PLAYER_CONFIG = {
    // Déplacement horizontal (pixels / seconde)
    moveSpeed: 265,
    groundAcceleration: 2350,
    groundDrag: 2100,
    airAcceleration: 1550,
    airDrag: 200,

    // Saut & Gravité (nerveux et naturel, inspiré de Transformice)
    gravityY: 1680,
    jumpForce: -645,
    jumpCutMultiplier: 0.48,
    maxFallSpeed: 1020,

    // Confort de plateforme (Game Feel)
    coyoteTimeMs: 115,
    jumpBufferMs: 125,
    wallCoyoteTimeMs: 115,
    contactSkinPx: 1.5,
    slopeSnapDistance: 12,
    cornerForgivenessPx: 8,

    // Friction murale & Wall-Jump symétriques (style Transformice)
    wallSlideSpeedBlockIdle: 245,
    wallSlideSpeedBlockPush: 145,
    wallSlideSpeedChocolate: 12,
    wallJumpForceXBlock: 310,
    wallJumpForceYBlock: -610,
    wallJumpForceXChocolate: 335,
    wallJumpForceYChocolate: -655,

    // Vitesses & Frictions par surface (glisse infinie naturelle sur glace)
    iceMaxRunSpeed: 340,
    iceMaxSlideSpeed: Infinity,
    iceRunAccel: 720,
    iceBrakeAccel: 1080,
    iceClimbAccel: 940,
    surfaceFrictions: {
        block: 0.5,
        chocolate: 1.0,
        trampoline: 0.2,
        ice: 0.0
    },
    maxWalkableSlopeDeg: 48,
    maxIceSlopeDeg: 42,
    maxChocolateSlopeDeg: 75,

    // Hitbox capsule du personnage (pieds alignés à y = 0)
    hitbox: {
        width: 28,
        height: 56,
        offsetX: -14,
        offsetY: -56
    },

    // Capacités
    abilities: {
        doubleJump: false,
        dash: false,
        wallJump: false,
        groundPound: false
    }
};