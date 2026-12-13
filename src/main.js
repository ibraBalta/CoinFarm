import Phaser from 'phaser';
import { GameScene } from './scenes/GameScene.js';
import { cgSDK } from './sdk/crazygames.js';
import { soundFX } from './audio/SoundFX.js';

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

    const syncAudioMute = () => {
        const muted = cgSDK.isMuted();
        game.sound.mute = muted;
        soundFX.syncMute();
    };

    syncAudioMute();
    cgSDK.onSettingsChange(syncAudioMute);
}

bootstrap();