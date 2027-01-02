import { cgSDK } from '../sdk/crazygames.js';

const STRINGS = {
    en: {
        loading: 'LOADING...',
        floor: 'FLOOR {n}',
        floorShort: 'FL.{n}',
        bonus: 'BONUS {n}',
        elevator: 'ELEVATOR',
        soon: 'SOON',
        lvReq: 'LV {n}',
        maxBadge: 'MAX',
        best: 'BEST {time}',
        retryHint: '[R] RETRY',
        perSec: '/ sec',
        perMin: '/ min',
        perHour: '/ hour',
        slotHudBadge: '★ +{pct}% GOLD  {time}',
        plinkoHudBadge: '★ ×{mult} RUN  {time}',

        // Run summary & 3-star system
        runComplete: 'RUN COMPLETE',
        firstClear: '★ FIRST CLEAR! ★',
        newRecord: '★ NEW RECORD! ★',
        rushJackpot: '★ RUSH ×{mult} JACKPOT! ★',
        rushBig: '★ RUSH ×{mult}! ★',
        rushActive: '★ RUSH ×{mult} ACTIVE ★',
        goldEarned: '+{gold} GOLD',
        bonusEarned: '(+{bonus} BONUS)',
        starsNewOne: '★ 1 STAR EARNED! ★',
        starsNewMany: '★ {n} STARS EARNED! ★',
        nextStarTarget: 'NEXT ({n}★): {time}',
        allStarsBeaten: '★★★ 3/3 PERFECT TIME!',
        floorUnlockedTitle: '🔓 {floor} UNLOCKED!',
        bonusUnlockedTitle: '🔓 {bonus} UNLOCKED!',
        floorUnlockedSub: 'AVAILABLE IN THE ELEVATOR',
        floorAndBonusUnlockedSub: '+ {bonus} UNLOCKED IN ELEVATOR!',

        // Record screen
        levelRecord: '★ FLOOR {id} • RECORD ★',
        bestTime: 'BEST TIME',
        cloneGain: 'CLONE GAIN: {val} Gold / run',
        yourGain: 'YOUR GAIN: {val} Gold / run',

        // Upgrades
        up_gold_per_run: 'GOLD / RUN',
        up_gold_per_run_buy: '{val} GOLD / RUN!',
        up_clone_count: 'CLONES',
        up_clone_count_buy: '{val} CLONES!',
        up_clone_gold: 'CLONE GOLD',
        up_clone_gold_buy: '×{val} CLONE MULT!',
        up_clone_global: 'CLONE GOLD (GLOBAL)',
        up_clone_global_buy: '+25% CLONE GOLD (ALL FLOORS)!',
        up_dash: 'DASH SKILL',
        up_dash_buy: 'DASH UNLOCKED! [SPACE / SHIFT]',
        up_walljump: 'WALL JUMP',
        up_walljump_buy: 'WALL JUMP UNLOCKED!',
        up_unlock_floor: 'FLOOR {n}',
        up_unlock_floor_buy: 'FLOOR {n} UNLOCKED!',
        unlockedState: 'UNLOCKED',
        scopeFloor: 'NEXT',
        owned: 'OWNED',
        maxed: 'MAXED',
        active: 'ACTIVE',
        locked: 'LOCKED',
        unlock: 'UNLOCK',
        scopeGlobal: 'GLOBAL',
        scopeSkill: 'SKILL',
        lvPrefix: 'LV.',
        floorMaxedBanner: '★ {floor} MAXED! ★',
        floorMaxedSub: 'ALL UPGRADES COMPLETE!',

        // Onboarding & tutorial guidance
        onboardMove: 'MOVE',
        onboardJump: 'JUMP',
        onboardJumpShort: 'QUICK PRESS',
        onboardJumpHold: 'HOLD LONGER',
        onboardHitBelow: '▲ JUMP TO UPGRADE',
        onboardSkillTop: '★ NEW SKILL!',
        onboardSkillBottom: '▲ TAKE THIS!',
        onboardDashKeys: 'SPACE / SHIFT',
        onboardDashTitle: 'DASH',
        onboardDashTouch: 'TAP [DASH] BUTTON',
        onboardWallJump: 'WALL JUMP',
        onboardWallZigzag: 'ZIG-ZAG',
        onboardWallSame: 'SAME WALL LOOP',
        guideElevator: 'ELEVATOR',
        guideUpgrades: 'UPGRADES',
        guideBonus1: 'TRY BONUS 1!',
        guideBonus1Btn: 'NEW ➔',
        startGate: 'START ➔',

        // Bonus 1 - Plinko (PEGI 12 friendly arcade terminology)
        rushPlinko: 'RUSH PLINKO',
        playerRunsOnly: 'PLAYER RUNS ONLY',
        noClones: '(NO CLONES)',
        perBall: 'PER BALL',
        oneBall: '1 BALL',
        manyBalls: '{n} BALLS',
        plinkoArrowBalls: '▲ BALLS',
        plinkoArrowDrop: '▲ DROP!',
        totalRange: 'TOTAL: ×{min} ➔ ×{max}',
        drop: 'DROP',
        wait: 'WAIT',
        plinkoActiveLed: '×{mult} PLAYER RUNS  •  {time}',
        plinkoIdleLed: 'RUN GOLD ×10 ➔ ×500  •  5 MIN',
        plinkoDroppingLed: '{done}/{total} BALLS  •  ×{sum}',

        // Bonus 2 - Lucky Slots (PEGI 12 friendly arcade terminology)
        luckySlots: 'LUCKY SLOTS',
        globalGoldBoost: 'GLOBAL GOLD BOOST',
        playerPlusClones: '(PLAYER + CLONES)',
        chances: 'CHANCES',
        tierTag: 'TIER {cur}/{max}',
        boostTier: 'BOOST TIER',
        spin: 'SPIN',
        slotActiveLed: '+{pct}% GOLD (GLOBAL)  •  {time}',
        slotIdleLed: 'BONUS GOLD (+10% ➔ +300%)',
        minGuarantee: 'MIN +10%',

        // Bonus 3 - VIP Lounge
        vipLounge: 'VIP LOUNGE',
        permAscension: 'PERMANENT ASCENSION',
        infChain: 'INFINITE CHAIN UNLOCKED',
        goldMult: 'GOLD MULT',
        plinkoCd: 'RUN CD',
        slotsCd: 'GOLD CD',
        ascProgress: 'ASCENSION PROGRESS',
        permBoost: 'PERMANENT BOOST',
        vipSub: '(RUN + CLONES + CD)',
        vipTiers: 'VIP TIERS',
        complete: '★ COMPLETE ★',
        vipUnlocked: 'VIP {lv} UNLOCKED!',

        // Offline earnings
        welcomeBack: '★ WELCOME BACK! ★',
        offlineSub: 'Clones farmed while away ({time})',
        offlineRateNote: '2h max • 10% passive rate',
        claimReward: 'CLAIM',
        claimDouble: '×2 BONUS',

        // Settings panel
        settingsTitle: 'SETTINGS',
        settingsLang: 'LANGUAGE',
        settingsLangAuto: 'AUTO',
        settingsMuteAll: 'MUTE ALL',
        settingsMuteMusic: 'MUSIC',
        settingsMusicVol: 'MUSIC VOLUME',
        settingsSfxVol: 'SFX VOLUME',
        settingsPlatformLock: 'Muted by CrazyGames',
        settingsSavedNote: 'Saved automatically',
        settingsOn: 'ON',
        settingsOff: 'OFF',
        settingsClose: 'CLOSE'
    },
    fr: {
        loading: 'CHARGEMENT...',
        floor: 'ÉTAGE {n}',
        floorShort: 'ÉT.{n}',
        bonus: 'BONUS {n}',
        elevator: 'ASCENSEUR',
        soon: 'BIENTÔT',
        lvReq: 'NIV {n}',
        maxBadge: 'MAX',
        best: 'RECORD {time}',
        retryHint: '[R] REJOUER',
        perSec: '/ sec',
        perMin: '/ min',
        perHour: '/ heure',
        slotHudBadge: '★ +{pct}% OR  {time}',
        plinkoHudBadge: '★ ×{mult} RUN  {time}',

        runComplete: 'RUN TERMINÉE',
        firstClear: '★ 1RE VICTOIRE ! ★',
        newRecord: '★ NOUVEAU RECORD ! ★',
        rushJackpot: '★ RUSH ×{mult} JACKPOT ! ★',
        rushBig: '★ RUSH ×{mult} ! ★',
        rushActive: '★ RUSH ×{mult} ACTIF ★',
        goldEarned: '+{gold} OR',
        bonusEarned: '(+{bonus} BONUS)',
        starsNewOne: '★ 1 ÉTOILE GAGNÉE ! ★',
        starsNewMany: '★ {n} ÉTOILES GAGNÉES ! ★',
        nextStarTarget: 'OBJECTIF {n}★ : {time}',
        allStarsBeaten: '★★★ 3/3 TEMPS PARFAIT !',
        floorUnlockedTitle: '🔓 {floor} DÉBLOQUÉ !',
        bonusUnlockedTitle: '🔓 {bonus} DÉBLOQUÉ !',
        floorUnlockedSub: 'DISPONIBLE DANS L\'ASCENSEUR',
        floorAndBonusUnlockedSub: '+ {bonus} DÉBLOQUÉ À L\'ASCENSEUR !',

        levelRecord: '★ ÉTAGE {id} • RECORD ★',
        bestTime: 'MEILLEUR TEMPS',
        cloneGain: 'GAIN CLONE : {val} Or / run',
        yourGain: 'TON GAIN : {val} Or / run',

        up_gold_per_run: 'OR / RUN',
        up_gold_per_run_buy: '{val} OR / RUN !',
        up_clone_count: 'CLONES',
        up_clone_count_buy: '{val} CLONES !',
        up_clone_gold: 'OR DES CLONES',
        up_clone_gold_buy: '×{val} MULT CLONE !',
        up_clone_global: 'OR CLONES (GLOBAL)',
        up_clone_global_buy: '+25% OR CLONES (PARTOUT) !',
        up_dash: 'COMPÉTENCE DASH',
        up_dash_buy: 'DASH DÉBLOQUÉ ! [ESPACE / SHIFT]',
        up_walljump: 'SAUT MURAL',
        up_walljump_buy: 'SAUT MURAL DÉBLOQUÉ !',
        up_unlock_floor: 'ÉTAGE {n}',
        up_unlock_floor_buy: 'ÉTAGE {n} DÉBLOQUÉ !',
        unlockedState: 'DÉBLOQUÉ',
        scopeFloor: 'ACCÈS',
        owned: 'ACQUIS',
        maxed: 'MAXÉ',
        active: 'ACTIF',
        locked: 'BLOQUÉ',
        unlock: 'DÉBLOQUER',
        scopeGlobal: 'GLOBAL',
        scopeSkill: 'COMP.',
        lvPrefix: 'NIV.',
        floorMaxedBanner: '★ {floor} MAXÉ ! ★',
        floorMaxedSub: 'ÉTAGE 100% AMÉLIORÉ !',

        onboardMove: 'BOUGER',
        onboardJump: 'SAUTER',
        onboardJumpShort: 'APPUI COURT',
        onboardJumpHold: 'APPUI LONG',
        onboardHitBelow: '▲ SAUTE DESSOUS',
        onboardSkillTop: '★ NOUVEAU SKILL !',
        onboardSkillBottom: '▲ PRENDS ÇA !',
        onboardDashKeys: 'ESPACE / SHIFT',
        onboardDashTitle: 'DASH',
        onboardDashTouch: 'BOUTON [DASH]',
        onboardWallJump: 'SAUT MURAL',
        onboardWallZigzag: 'ZIG-ZAG',
        onboardWallSame: 'MÊME MUR EN BOUCLE',
        guideElevator: 'ASCENSEUR',
        guideUpgrades: 'AMÉLIORATIONS',
        guideBonus1: 'ESSAIE LE BONUS 1 !',
        guideBonus1Btn: 'ICI ➔',
        startGate: 'DÉPART ➔',

        rushPlinko: 'RUSH PLINKO',
        playerRunsOnly: 'RUNS JOUEUR SEUL',
        noClones: '(HORS CLONES)',
        perBall: 'PAR BILLE',
        oneBall: '1 BILLE',
        manyBalls: '{n} BILLES',
        plinkoArrowBalls: '▲ BILLES',
        plinkoArrowDrop: '▲ LÂCHER !',
        totalRange: 'TOTAL : ×{min} ➔ ×{max}',
        drop: 'LÂCHER',
        wait: 'ATTENTE',
        plinkoActiveLed: '×{mult} RUNS JOUEUR  •  {time}',
        plinkoIdleLed: 'OR RUN ×10 ➔ ×500  •  5 MIN',
        plinkoDroppingLed: '{done}/{total} BILLES  •  ×{sum}',

        luckySlots: 'LUCKY SLOTS',
        globalGoldBoost: 'BOOST D\'OR GLOBAL',
        playerPlusClones: '(JOUEUR + CLONES)',
        chances: 'CHANCES',
        tierTag: 'PALIER {cur}/{max}',
        boostTier: 'PALIER BOOST',
        spin: 'LANCER',
        slotActiveLed: '+{pct}% OR (GLOBAL)  •  {time}',
        slotIdleLed: 'BONUS OR (+10% ➔ +300%)',
        minGuarantee: 'MIN +10%',

        vipLounge: 'SALON VIP',
        permAscension: 'ASCENSION PERMANENTE',
        infChain: 'ENCHAÎNEMENT INFINI ACTIF',
        goldMult: 'MULT. OR',
        plinkoCd: 'RUN CD',
        slotsCd: 'GOLD CD',
        ascProgress: 'PROGRESSION VIP',
        permBoost: 'BOOST PERMANENT',
        vipSub: '(RUN + CLONES + DÉLAIS)',
        vipTiers: 'PALIERS VIP',
        complete: '★ COMPLET ★',
        vipUnlocked: 'VIP {lv} DÉBLOQUÉ !',

        welcomeBack: '★ BON RETOUR ! ★',
        offlineSub: 'Clones actifs en ton absence ({time})',
        offlineRateNote: 'max 2h • rendement 10%',
        claimReward: 'RÉCUPÉRER',
        claimDouble: '×2 BONUS',

        settingsTitle: 'PARAMÈTRES',
        settingsLang: 'LANGUE',
        settingsLangAuto: 'AUTO',
        settingsMuteAll: 'TOUT COUPER',
        settingsMuteMusic: 'MUSIQUE',
        settingsMusicVol: 'VOLUME MUSIQUE',
        settingsSfxVol: 'VOLUME EFFETS',
        settingsPlatformLock: 'Son coupé par CrazyGames',
        settingsSavedNote: 'Sauvegarde automatique',
        settingsOn: 'ACTIF',
        settingsOff: 'COUPÉ',
        settingsClose: 'FERMER'
    }
};

export const FLOOR_NAMES = {
    en: {
        1: 'Velvet Foyer',
        2: 'Brass Promenade',
        3: 'Cocoa Parlour',
        4: 'Grand Gallery',
        5: 'Crimson Mezzanine',
        6: 'Sapphire Hall',
        7: 'Glacier Shaft',
        8: 'Crystal Bridge',
        9: 'Frost Promenade',
        10: 'Diamond Vault',
        11: 'Royal Atrium',
        12: 'Skyline Sprint',
        13: 'Imperial Suites',
        14: 'Crown Terrace',
        15: 'Golden Abyss'
    },
    fr: {
        1: 'Foyer Velours',
        2: 'Galerie Laiton',
        3: 'Salon Cacao',
        4: 'Grande Nef',
        5: 'Mezzanine Pourpre',
        6: 'Hall Saphir',
        7: 'Puits Glaciaire',
        8: 'Pont de Cristal',
        9: 'Allée Givrée',
        10: 'Coffre Diamant',
        11: 'Atrium Royal',
        12: 'Sprint Céleste',
        13: 'Suites Impériales',
        14: 'Terrasse Couronne',
        15: 'Abîme Doré'
    }
};

let cachedLang = null;
let userLangPreference = 'auto'; // 'auto' | 'en' | 'fr'

export function setLangPreference(pref) {
    const normalized = (pref === 'en' || pref === 'fr') ? pref : 'auto';
    userLangPreference = normalized;
    cachedLang = null;
    return detectLang(true);
}

export function getLangPreference() {
    return userLangPreference;
}

export function detectLang(forceRefresh = false) {
    if (cachedLang && !forceRefresh) return cachedLang;

    if (typeof window !== 'undefined') {
        try {
            const params = new URLSearchParams(window.location.search);
            const forced = params.get('lang');
            if (forced && (forced === 'en' || forced === 'fr')) {
                cachedLang = forced;
                return cachedLang;
            }
        } catch {
            // Ignore URL parse issues
        }
    }

    if (userLangPreference === 'en' || userLangPreference === 'fr') {
        cachedLang = userLangPreference;
        return cachedLang;
    }

    // Strict CrazyGames SDK locale detection with English fallback
    const rawLocale = String(cgSDK.getLocale() || 'en').toLowerCase();
    cachedLang = rawLocale.startsWith('fr') ? 'fr' : 'en';
    return cachedLang;
}

export function refreshLangFromSDK() {
    return detectLang(true);
}

export function isFrench() {
    return detectLang() === 'fr';
}

export function getFloorTitle(levelId) {
    const lang = detectLang();
    return FLOOR_NAMES[lang]?.[levelId] || FLOOR_NAMES.en[levelId] || '';
}

export function t(key, params = null) {
    const lang = detectLang();
    const table = STRINGS[lang] || STRINGS.en;
    let template = table[key] ?? STRINGS.en[key] ?? key;
    if (params && typeof template === 'string') {
        Object.keys(params).forEach((k) => {
            template = template.replaceAll(`{${k}}`, String(params[k]));
        });
    }
    return template;
}
