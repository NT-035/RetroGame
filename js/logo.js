// Het ZOMBOID logo.
// De letters zijn zelf getekend (# = pixel). De kleuren worden automatisch berekend:
//  - een verloop van lichtrood (boven) naar donkerrood (onder)
//  - een lichte rand waar de bovenkant van een letter is, een donkere rand onderaan
//  - een zwarte outline eromheen
// De eerste O is een schedel met gloeiende ogen. Alles wordt 1x op een klein canvas
// getekend en daarna 2x zo groot op het scherm gezet. Bloeddruppels bewegen los.
const LOGO_LETTERS = {
    Z: [
        '##.#######',
        '##########',
        '.......###',
        '......###.',
        '......###.',
        '.....###..',
        '....###...',
        '....###...',
        '...###....',
        '..###.....',
        '..###.....',
        '.###......',
        '##########',
        '##########',
    ],
    SKULL: [
        '..######..',
        '.########.',
        '##########',
        '##########',
        '#eee##eee#',
        '#ere##ere#',
        '#eee##eee#',
        '####nn####',
        '.###nn###.',
        '.########.',
        '..######..',
        '..#t#t#t#.',
        '..#######.',
        '...#####..',
    ],
    O: [
        '..######..',
        '.########.',
        '###....###',
        '###....###',
        '###....###',
        '###....###',
        '###....###',
        '###....###',
        '###....###',
        '###....###',
        '###....###',
        '###....###',
        '.########.',
        '..##.###..',
    ],
    M: [
        '###....###',
        '####..####',
        '##########',
        '###.##.###',
        '###.##.###',
        '###....###',
        '###....###',
        '###....###',
        '###....###',
        '###....###',
        '###....###',
        '###....###',
        '###....###',
        '###....##.',
    ],
    B: [
        '########..',
        '#########.',
        '###....###',
        '###....###',
        '###...###.',
        '########..',
        '########..',
        '###...###.',
        '###....###',
        '###....###',
        '###....###',
        '###...####',
        '#########.',
        '########..',
    ],
    I: [
        '######',
        '######',
        '.####.',
        '.####.',
        '.####.',
        '.####.',
        '.####.',
        '.####.',
        '.####.',
        '.####.',
        '.####.',
        '.####.',
        '######',
        '######',
    ],
    D: [
        '#######...',
        '########..',
        '###...###.',
        '###....###',
        '###....###',
        '###....###',
        '###....###',
        '###....###',
        '###....###',
        '###....###',
        '###....###',
        '###...###.',
        '########..',
        '#######...',
    ],
};

const LOGO_WORD = ['Z', 'SKULL', 'M', 'B', 'O', 'I', 'D'];
const LOGO_PIXEL = 2; // elke logo-pixel wordt 2x2 op het scherm
const LOGO_GAP = 2;   // ruimte tussen letters
const LOGO_PAD = 2;   // ruimte rondom voor outline en schaduw

// Kleurverloop per rij (boven -> onder)
const LOGO_RED = ['#ff6a4a', '#f85038', '#ee3a28', '#e02a1c', '#d01e14', '#c01410', '#b00e0c',
    '#a00a0a', '#900808', '#800606', '#700404', '#620303', '#560202', '#4a0101'];
const LOGO_BONE = ['#f8f0dc', '#f0e8d0', '#e8dec4', '#e0d6ba', '#d8ccb0', '#d0c4a6', '#c8bc9c',
    '#c0b494', '#b8ac8c', '#b0a484', '#a89c7c', '#a09474', '#988c6c', '#908464'];

let logoData = null; // wordt 1x gemaakt

function buildLogo() {
    // 1. Alle letters naast elkaar in één raster zetten
    const rows = 14;
    const grid = [];
    for (let y = 0; y < rows; y++) grid.push([]);
    LOGO_WORD.forEach((name, i) => {
        const letter = LOGO_LETTERS[name];
        for (let y = 0; y < rows; y++) {
            for (const ch of letter[y]) {
                // Hoofdletters/symbolen van de schedel krijgen een 's' ervoor (skull)
                grid[y].push(ch === '.' ? null : (name === 'SKULL' ? 's' + ch : ch));
            }
            if (i < LOGO_WORD.length - 1) {
                for (let g = 0; g < LOGO_GAP; g++) grid[y].push(null);
            }
        }
    });

    const gw = grid[0].length;
    const w = gw + LOGO_PAD * 2;
    const h = rows + LOGO_PAD * 2;
    const filled = (x, y) => y >= 0 && y < rows && x >= 0 && x < gw && grid[y][x] !== null;

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const c = canvas.getContext('2d');
    const p = LOGO_PAD;

    // 2. Schaduw (1 pixel naar rechtsonder) en outline (alle buren van een letterpixel)
    for (let y = -1; y <= rows; y++) {
        for (let x = -1; x <= gw; x++) {
            if (filled(x, y)) continue;
            let edge = false;
            for (let dy = -1; dy <= 1; dy++) {
                for (let dx = -1; dx <= 1; dx++) {
                    if (filled(x + dx, y + dy)) edge = true;
                }
            }
            if (filled(x - 1, y - 1)) {
                c.fillStyle = '#000000';
                c.fillRect(x + p + 1, y + p + 1, 1, 1);
            }
            if (edge) {
                c.fillStyle = '#0a0408';
                c.fillRect(x + p, y + p, 1, 1);
            }
        }
    }

    // 3. De letters zelf, met verloop en randen
    const eyes = [];
    const dripSpots = [];
    for (let y = 0; y < rows; y++) {
        for (let x = 0; x < gw; x++) {
            const cell = grid[y][x];
            if (cell === null) continue;
            const skull = cell[0] === 's';
            const kind = skull ? cell[1] : '#';
            const top = !filled(x, y - 1);
            const bottom = !filled(x, y + 1);

            let color;
            if (kind === 'r') {
                color = '#1a0a0a';
                eyes.push({ x: x + p, y: y + p });
            } else if (kind === 'e' || kind === 'n' || kind === 't') {
                color = '#1a0a0a'; // oogkassen, neus, gaten tussen de tanden
            } else if (skull) {
                color = top ? '#fffaf0' : bottom ? '#6a6050' : LOGO_BONE[y];
            } else {
                color = top ? '#ffa890' : bottom ? '#300000' : LOGO_RED[y];
                if (bottom) dripSpots.push({ x: x + p, y: y + p + 1 });
            }
            c.fillStyle = color;
            c.fillRect(x + p, y + p, 1, 1);
        }
    }

    // 4. Een paar barsten in de letters
    c.fillStyle = '#3a0000';
    for (const [x, y] of [[3, 6], [4, 7], [26, 9], [27, 10], [38, 3], [38, 4], [39, 5], [61, 8], [72, 5], [73, 6]]) {
        if (filled(x, y) && !grid[y][x].startsWith('s')) c.fillRect(x + p, y + p, 1, 1);
    }

    // 5. Bloeddruppels: willekeurige plekken onderaan de letters
    const drips = [];
    for (let i = 0; i < 10; i++) {
        const spot = pick(dripSpots);
        drips.push({ x: spot.x, y: spot.y, speed: rand(0.15, 0.45), phase: Math.random(), max: randInt(5, 12) });
    }

    return { canvas, eyes, drips, width: w * LOGO_PIXEL, height: h * LOGO_PIXEL };
}

// Tekent het logo gecentreerd met de bovenkant op y
function drawLogo(ctx, y, time) {
    if (!logoData) logoData = buildLogo();
    const L = logoData;
    const S = LOGO_PIXEL;
    const x = Math.round(W / 2 - L.width / 2);

    // Zachte rode gloed achter het logo
    ctx.fillStyle = 'rgba(160,0,0,0.10)';
    ctx.fillRect(x - 6, y + 2, L.width + 12, L.height - 4);
    ctx.fillRect(x - 2, y - 2, L.width + 4, L.height + 4);

    // Druppels (achter de letters, zodat ze eruit lijken te komen)
    for (const d of L.drips) {
        const progress = (time * d.speed + d.phase) % 1;
        const len = Math.floor(progress * d.max);
        const dx = x + d.x * S;
        const dy = y + d.y * S - 2;
        ctx.fillStyle = '#5a0202';
        ctx.fillRect(dx, dy, S, len * S / 2 + 2);
        ctx.fillStyle = '#8b0000';
        ctx.fillRect(dx, dy + len * S / 2, S, 3); // dikke druppel onderaan
        ctx.fillStyle = '#d02020';
        ctx.fillRect(dx, dy + len * S / 2, 1, 1); // glimlichtje
    }

    ctx.drawImage(L.canvas, x, y, L.width, L.height);

    // Gloeiende ogen in de schedel (pulseren)
    const glow = (Math.sin(time * 4) + 1) / 2;
    for (const e of L.eyes) {
        const ex = x + e.x * S;
        const ey = y + e.y * S;
        ctx.fillStyle = `rgba(255,40,20,${0.25 + glow * 0.25})`;
        ctx.fillRect(ex - 2, ey - 2, S + 4, S + 4);
        ctx.fillStyle = glow > 0.5 ? '#ff8060' : '#ff2020';
        ctx.fillRect(ex, ey, S, S);
    }

    // Ondertitel
    drawText(ctx, 'OVERLEEF DE NACHT', W / 2, y + L.height + 4, '#8a80a0', 1, 'center');
}
