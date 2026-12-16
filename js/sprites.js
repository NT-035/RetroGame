// Pixel-art sprites, getekend als tekst. Elke letter is een kleur uit een palet,
// een punt (.) is doorzichtig. Alle sprites kijken naar RECHTS; voor links
// worden ze gespiegeld.
//
//   anchor = de kolom die op de x-positie van het object staat (midden van het lijf)
//   foot   = hoeveel pixels onder de y-positie de voeten staan
//
// Letters:  o = outline   s/S/L = huid (normaal/schaduw/licht)
//           c/C/l = kleding   p/P = broek   b = schoenen   h/H = haar
//           e = oog   w = tanden   r/R = bloed
const SPRITES = {
    player: {
        anchor: 6,
        foot: 4,
        frames: [
            [
                '............',
                '............',
                '....oooo....',
                '...ohhhhoo..',
                '..ohhhhhhho.',
                '..ohhssseso.',
                '..oHsssssSo.',
                '...oSsssSo..',
                '..oocccccoo.',
                '.oclllcccCo.',
                '.ocllcccCCo.',
                '.oCcccccCso.',
                '..oCCCCCCo..',
                '..oPPPPPPo..',
                '..opppPPpo..',
                '.oppo..oPpo.',
                '.obbo..obbo.',
                '.oooo..oooo.',
            ],
            [
                '............',
                '............',
                '....oooo....',
                '...ohhhhoo..',
                '..ohhhhhhho.',
                '..ohhssseso.',
                '..oHsssssSo.',
                '...oSsssSo..',
                '..oocccccoo.',
                '.oclllcccCo.',
                '.ocllcccCCo.',
                '.oCcccccCso.',
                '..oCCCCCCo..',
                '..oPPPPPPo..',
                '..opppPPpo..',
                '...oppPPo...',
                '...obbbbo...',
                '...oooooo...',
            ],
        ],
    },

    walker: {
        anchor: 5,
        foot: 5,
        frames: [
            [
                '..............',
                '..............',
                '...ooooo......',
                '..oLssssSo....',
                '..oSsssesso...',
                '..oSssswrwo...',
                '...oSSSSoo....',
                '..occcCoooooo.',
                '.occrcCsssssso',
                '.occccCoSSSSSo',
                '.oCcrcCoooooo.',
                '.oCcccCo......',
                '.oCRccCo......',
                '..oCoCo.......',
                '..oppPo.......',
                '.opo.oPo......',
                '.opo.oPo......',
                '.ooo.ooo......',
            ],
            [
                '..............',
                '..............',
                '...ooooo......',
                '..oLssssSo....',
                '..oSsssesso...',
                '..oSssswrwo...',
                '...oSSSSoo....',
                '..occcCo......',
                '.occrcCoooooo.',
                '.occccCsssssso',
                '.oCcrcCoSSSSSo',
                '.oCcccCoooooo.',
                '.oCRccCo......',
                '..oCoCo.......',
                '..oppPo.......',
                '..opPPo.......',
                '..oPppo.......',
                '..ooooo.......',
            ],
        ],
    },

    runner: {
        anchor: 6,
        foot: 4,
        frames: [
            [
                '.............',
                '.............',
                '......oooo...',
                '.....oLsssoo.',
                '.....oSssseo.',
                '.....oSsrrro.',
                '....ooSSSoo..',
                '...occcco....',
                '..occrcCo....',
                '.osoccCCo....',
                'osSoccrCo....',
                'oo.oCCCo.....',
                '...oCoCo.....',
                '...oppPo.....',
                '..oppoPPo....',
                '.opo...oPo...',
                '.oo.....oo...',
            ],
            [
                '.............',
                '.............',
                '......oooo...',
                '.....oLsssoo.',
                '.....oSssseo.',
                '.....oSsrrro.',
                '....ooSSSoo..',
                '...occcco....',
                '..occrcCo....',
                '..ooccCCo....',
                '.osoccrCo....',
                '.ooSCCCo.....',
                '...oCoCo.....',
                '...oppPo.....',
                '...opPPo.....',
                '...oPppo.....',
                '...ooooo.....',
            ],
        ],
    },

    brute: {
        anchor: 9,
        foot: 8,
        frames: [
            [
                '..................',
                '.......oooo.......',
                '......oLsssoo.....',
                '......oSssseso....',
                '......oSswwwSo....',
                '....oooSSSSSooo...',
                '..ooLLoccccCoLLoo.',
                '.oLsssocrccCoLssSo',
                '.osssSoccccCosssSo',
                '.osSSSocccrCoSSSSo',
                '.osSSSoCcccCoSSSSo',
                '.oSSSSoCCCCCoSSSSo',
                '.oSsSoopppPPooSsSo',
                '..ooo.opppPPo.ooo.',
                '......oppoPPo.....',
                '.....oppo.oPPo....',
                '.....obbo.obbo....',
                '.....oooo.oooo....',
            ],
            [
                '..................',
                '.......oooo.......',
                '......oLsssoo.....',
                '......oSssseso....',
                '......oSswwwSo....',
                '....oooSSSSSooo...',
                '..ooLLoccccCoLLoo.',
                '.oLsssocrccCoLssSo',
                '.osssSoccccCosssSo',
                '.osSSSocccrCoSSSSo',
                '.osSSSoCcccCoSSSSo',
                '.oSSSSoCCCCCoSSSSo',
                '.oSsSoopppPPooSsSo',
                '..ooo.opppPPo.ooo.',
                '......opppPPo.....',
                '......oppPPPo.....',
                '......obbbbbo.....',
                '......ooooooo.....',
            ],
        ],
    },

    // Wapens, wijzend naar rechts. grip = [kolom, rij] waar de hand zit,
    // barrel = rij van de loop (daar komt de kogel uit). Ze worden gedraaid naar de mikrichting.
    // k/m/M = metaal (donker/normaal/licht), w/W = hout
    guns: {
        pistol: {
            grip: [2, 3],
            barrel: 1,
            grid: [
                '.ooooooo.',
                'oMMMMMMMo',
                'ommmmmmko',
                'okwkoooo.',
                'owwo.....',
                '.oo......',
            ],
        },
        shotgun: {
            grip: [6, 4],
            barrel: 1,
            grid: [
                'ooooooooooooooooo',
                'owwwwoMMMMMMMMMMo',
                'oWWWWommmmmmmmmko',
                '.ooWWokkkowwwwwo.',
                '.....okkooooooo..',
                '.....oooo........',
            ],
        },
        machinegun: {
            grip: [6, 5],
            barrel: 2,
            grid: [
                '.......ooo......',
                'oooooookmkoooooo',
                'owwwwoMMMMMMMMMo',
                'oWWWWommmmmmmmmo',
                '.ooWWokkokkoooo.',
                '.....okkokko....',
                '.....oooo.okko..',
                '..........oooo..',
            ],
        },
    },

    // Hoeden: zelfde breedte en anchor als de speler, bovenaan uitgelijnd
    hats: {
        PET: [
            '............',
            '............',
            '....oooo....',
            '...orrrrro..',
            '..orrrrrrRRo',
        ],
        BANDANA: [
            '............',
            '............',
            '............',
            '............',
            '..orrrrrrro.',
            '.r..........',
            'r...........',
        ],
        HELM: [
            '............',
            '....oooo....',
            '..oogggGoo..',
            '.oggggggggo.',
            '.oGGGGGGGGGo',
        ],
        KROON: [
            '....o.o.o...',
            '...oyoyoyo..',
            '...oyyyyyo..',
            '...oYYYYYo..',
        ],
    },
};

// Maakt de sprites één keer als klein canvas aan (cache), daarna is tekenen
// één drawImage in plaats van honderden losse pixels.
const Sprites = {
    cache: {},

    // key = unieke naam voor deze combinatie van sprite + palet + spiegeling
    get(key, grid, palette, flip) {
        const fullKey = key + (flip ? ':L' : ':R');
        if (this.cache[fullKey]) return this.cache[fullKey];

        const w = Math.max(...grid.map((row) => row.length));
        const h = grid.length;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const c = canvas.getContext('2d');

        for (let y = 0; y < h; y++) {
            for (let x = 0; x < grid[y].length; x++) {
                const color = palette[grid[y][x]];
                if (!color) continue; // '.' of onbekend = doorzichtig
                c.fillStyle = color;
                c.fillRect(flip ? w - 1 - x : x, y, 1, 1);
            }
        }

        this.cache[fullKey] = canvas;
        return canvas;
    },

    // Tekent een sprite met de voeten op (x, y + foot)
    draw(ctx, image, def, x, y, flip) {
        const left = flip ? x - (image.width - 1 - def.anchor) : x - def.anchor;
        const top = y + def.foot - image.height + 1;
        ctx.drawImage(image, Math.round(left), Math.round(top));
        return { left: Math.round(left), top: Math.round(top) };
    },
};

// Een kleur donkerder (factor < 1) of lichter (factor > 1) maken
function shadeColor(hex, factor) {
    const n = parseInt(hex.slice(1), 16);
    const r = clamp(Math.round(((n >> 16) & 255) * factor), 0, 255);
    const g = clamp(Math.round(((n >> 8) & 255) * factor), 0, 255);
    const b = clamp(Math.round((n & 255) * factor), 0, 255);
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

// Kleuren voor de wapens
const GUN_PALETTE = {
    o: '#141018', k: '#2a2a30', m: '#5a5a64', M: '#9a9aa8', w: '#7a4a24', W: '#4e2e16',
};

// Palet waarin alles wit is (voor de flits als een zombie geraakt wordt)
const FLASH_PALETTE = new Proxy({}, { get: (t, key) => (key === '.' ? null : '#ffffff') });
