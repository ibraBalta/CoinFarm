import Phaser from 'phaser';
import { GameScene } from './scenes/GameScene.js';
import { cgSDK } from './sdk/crazygames.js';

async function bootstrap() {
    await cgSDK.init();

    const config = {
        type: Phaser.AUTO,
        parent: 'game-container',
        width: 1280,
        height: 720,
        backgroundColor: '#2d070e',
        scale: {
            mode: Phaser.Scale.FIT,
            autoCenter: Phaser.Scale.CENTER_BOTH
        },
        physics: {
            default: 'arcade',
            arcade: {
                gravity: { y: 1680 },
                debug: false
            }
        },
        render: {
            antialias: true,
            roundPixels: false
        },
        scene: [GameScene]
    };

    const game = new Phaser.Game(config);

    if (cgSDK.isMuted()) {
        game.sound.mute = true;
    }
}

bootstrap();