// Alle instellingen staan op één plek, zodat je de game makkelijk kunt tweaken.
const CONFIG = {
    WIDTH: 320,
    HEIGHT: 180,

    // Besturing per speler. Dit zijn KeyboardEvent.code waarden.
    // Check op de arcadekast welke toetsen de knoppen sturen en pas het hier aan.
    CONTROLS: {
        p1: {
            up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'],
            fire: ['KeyF', 'Space'], start: ['Digit1', 'Enter'], back: ['KeyG', 'Escape', 'Backspace'],
        },
        p2: {
            up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'],
            fire: ['KeyL', 'ShiftRight'], start: ['Digit2'], back: ['KeyK'],
        },
    },

    PLAYER: {
        speed: 55,        // pixels per seconde
        radius: 4,        // grootte voor botsingen
        maxHp: 5,
        invulnTime: 1.0,  // seconden onkwetsbaar na een klap
    },

    // duration = hoe lang je het wapen houdt (0 = altijd)
    WEAPONS: {
        pistol:     { cooldown: 0.28, bullets: 1, spread: 0.05, speed: 220, damage: 1, duration: 0 },
        shotgun:    { cooldown: 0.6,  bullets: 6, spread: 0.45, speed: 200, damage: 1, duration: 12 },
        machinegun: { cooldown: 0.08, bullets: 1, spread: 0.15, speed: 240, damage: 1, duration: 10 },
    },

    // minWave = vanaf welke wave dit type kan verschijnen
    // money = geld voor de shop (wordt meer naarmate de zombies sterker worden)
    ZOMBIES: {
        walker: { speed: 16, hp: 3,  radius: 5, damage: 1, score: 10, money: 5,  color: '#5a8a3c', minWave: 1 },
        runner: { speed: 36, hp: 1,  radius: 4, damage: 1, score: 15, money: 7,  color: '#9ab83c', minWave: 2 },
        brute:  { speed: 11, hp: 14, radius: 8, damage: 2, score: 50, money: 20, color: '#3c6a4a', minWave: 4 },
    },

    // Upgrades in de shop. Prijs = baseCost x (huidig level + 1)
    // perLevel = hoeveel beter per level (0.3 = +30%)
    UPGRADES: [
        { key: 'health',   name: 'HEALTH',    info: '+1 MAX HP',              baseCost: 50, max: 5, perLevel: 1 },
        { key: 'damage',   name: 'DAMAGE',    info: '+30% SCHADE',            baseCost: 60, max: 5, perLevel: 0.3 },
        { key: 'speed',    name: 'SPEED',     info: '+10% LOOPSNELHEID',      baseCost: 40, max: 5, perLevel: 0.1 },
        { key: 'firerate', name: 'FIRE RATE', info: '+15% SNELLER SCHIETEN',  baseCost: 60, max: 5, perLevel: 0.15 },
    ],
    HEAL_COST: 30,  // HP weer helemaal vol
    SHOP_TIME: 30,  // seconden, daarna start de volgende wave vanzelf

    DROP_CHANCE: 0.08, // kans dat een zombie een power-up laat vallen

    // Zet dit op 20 of 50 om de bosses meteen te testen (normaal 1)
    START_WAVE: 1,

    // Hoe de game per wave moeilijker wordt
    SCALING: {
        countPerWave: 4,      // zoveel zombies extra per wave
        maxPerWave: 120,      // maximaal aantal zombies in één wave
        maxAlive: 45,         // maximaal tegelijk op het scherm
        speedPerWave: 0.025,  // +2,5% snelheid per wave...
        maxSpeedWave: 30,     // ...tot wave 30
        hpPer10Waves: 0.25,   // +25% levens per 10 waves
    },

    // Bosses: verschijnen in een bepaalde wave. Het geld krijgt ELKE speler.
    BOSSES: {
        miniboss: { name: 'DE SLAGER',     wave: 20, radius: 12, hp: 150, speed: 14, damage: 2, score: 1000, money: 250,  color: '#7a9a5a' },
        bigboss:  { name: 'MOEDER ZOMBIE', wave: 50, radius: 20, hp: 400, speed: 8,  damage: 3, score: 5000, money: 1000, color: '#4a7a3a' },
    },

    // Keuzes in het OPTIONS menu
    GORE: [
        { name: 'LAAG',    amount: 0.3, pool: 0.6 },
        { name: 'NORMAAL', amount: 1,   pool: 1 },
        { name: 'EXTREEM', amount: 2.5, pool: 1.5 },
    ],

    // Keuzes in het CUSTOMIZATION menu
    LOOKS: {
        shirt: ['#3a7bd5', '#e07b39', '#c02030', '#30a040', '#8040c0', '#e0c020', '#eeeeee', '#303030'],
        skin:  ['#f0c8a0', '#d8a070', '#a86c40', '#704020', '#8ac070'],
        hair:  ['#3a2a1a', '#101010', '#e0c050', '#a03010', '#808080', '#d040a0'],
        hat:   ['GEEN', 'PET', 'BANDANA', 'HELM', 'KROON'],
    },
};

// Korte namen voor de schermgrootte, worden overal gebruikt
const W = CONFIG.WIDTH;
const H = CONFIG.HEIGHT;
