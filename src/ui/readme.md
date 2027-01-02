```text
ui/
├── uiTheme.js                  # Polices, styles, formatage, résolution texte, safe-area, détection mobile
├── GameHUD.js                  # Orchestrateur HUD, flèche de guidage tuto et annonce d'étage débloqué
├── RecordScreen.js             # Panneau world-space (records, 3 étoiles chrono, gains)
└── hud/
    ├── GoldHUD.js              # Pastille d'or, badges bonus actifs, tooltip (/s, /min, /h)
    ├── GoldRewardFX.js         # Textures FX, particules, vol des pièces (run & hors-ligne) et compteur animé
    ├── TimerHUD.js             # Chrono + best time + rappel [R] Retry + fondu de proximité
    ├── MuteButton.js           # Bouton mute (respecte le mute prioritaire du SDK)
    ├── SettingsPanel.js        # Bouton ⚙ + modale paramètres (langue, mute global/musique, volumes)
    ├── ElevatorPanel.js        # Ascenseur paginé, étoiles, badges MAX, surbrillance tuto Bonus 1
    ├── RunSummaryBanner.js     # Panneau récapitulatif en fin de run (temps, record, étoiles, or)
    ├── OfflineEarningsBanner.js# Modale centrée de récupération des gains hors-ligne des clones
    └── TouchControls.js        # Pad tactile multi-touch (mobile/tablette uniquement)
```
