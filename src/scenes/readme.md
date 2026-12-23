```text
scenes/
├── LoadingScene.js              # Écran de chargement initial et préchargement
├── GameScene.js                 # Orchestrateur (cycle de vie, boucle update, progression, API publique conservée)
└── game/
    ├── levelRegistry.js         # Registre LEVELS_BY_ID + liste / position d'entrée
    ├── CameraController.js      # Bounds dynamiques hub/niveau, lerp indépendant du FPS
    ├── ElevatorController.js    # Proximité, raccourcis clavier, transition et arrivée
    ├── CloneController.js       # Sync des clones, phases et gains (actifs + background)
    ├── RunTracker.js            # Entrée/sortie niveau, chrono, enregistrement replay (40 ms)
    ├── WorldEffects.js          # Shockwaves, bursts de particules et textes flottants (cleanup sûr)
    └── InputController.js       # Clavier AZERTY/QWERTY/Flèches + fusion tactile