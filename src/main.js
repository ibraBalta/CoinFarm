import Phaser from 'phaser';
import { LoadingScene } from './scenes/LoadingScene.js';
import { GameScene } from './scenes/GameScene.js';

const config = {
    type: Phaser.AUTO,
    parent: 'game-container',
    width: 1280,
    height: 720,
    backgroundColor: '#2d070e',
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        autoRound: true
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
        antialiasGL: true,
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
        pixelArt: false,
        roundPixels: false
    },
    audio: {
        noAudio: true
    },
    scene: [LoadingScene, GameScene]
};

new Phaser.Game(config);