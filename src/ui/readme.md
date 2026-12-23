```text
ui/
├── uiTheme.js            # Polices, styles, formatage, résolution texte, safe-area, détection mobile
├── GameHUD.js            # Orchestrateur léger (API identique à l'original)
├── RecordScreen.js       # Panneau world-space (+ ré-exports rétrocompatibles)
└── hud/
    ├── GoldHUD.js        # Pastille d'or, tooltip (/s, /min, /h), mini-gains flottants
    ├── GoldRewardFX.js   # Textures FX, particules, vol des pièces et compteur animé
    ├── TimerHUD.js       # Chrono + best time + fondu de proximité joueur
    ├── MuteButton.js     # Bouton mute (respecte le mute prioritaire du SDK)
    ├── ElevatorPanel.js     # Ascenseur paginé, états, hover et animations
    ├── RunSummaryBanner.js  # Panneau récapitulatif persistant en fin de run (temps, record, or)
    └── TouchControls.js     # Pad tactile multi-touch (mobile/tablette uniquement)