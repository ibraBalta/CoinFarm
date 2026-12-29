# Coin Odyssey (JumpFarm)

Jeu HTML5 (Phaser 4 + Vite) combinant plateforme de précision et farming incrémental par clones fantômes, conçu pour CrazyGames (SDK v3).

```text
JumpFarm/
├── index.html        # Conteneur HTML5, styles safe-area mobile et chargement du SDK CrazyGames v3
├── vite.config.js    # Configuration Vite (chemins relatifs pour publication portail)
├── consignes         # Spécifications techniques et règles QA CrazyGames (SDK v3)
└── src/              # Code source modulaire du jeu (voir src/readme.md)
    ├── main.js       # Point d'entrée Phaser et configuration 16:9 (1280x720)
    ├── audio/        # Synthétiseur Web Audio procédural (effets sonores et musique lounge)
    ├── config/       # Réglages physiques du joueur et localisation (EN/FR)
    ├── devtools/     # Outils de debug et éditeur de niveaux intégré (développement)
    ├── entities/     # Joueur, clones, blocs d'upgrade et salles bonus (Plinko, Slots, VIP)
    ├── levels/       # Générateur de hub (biomes) et définitions des 15 étages + 3 bonus
    ├── managers/     # Sauvegarde, progression, médailles chrono, replays et gains hors-ligne
    ├── scenes/       # Scènes Phaser (chargement, jeu et contrôleurs dédiés)
    ├── sdk/          # Wrapper CrazyGames SDK v3 (data, audio, happytime cooldown, ads)
    ├── ui/           # HUD, écran de records, ascenseur, contrôles tactiles et bannières
    └── world/        # Construction procédurale du décor, onboarding mural, plateformes et portail
```
