// Eigen pixel-font van 3x5 pixels per letter (geen los font-bestand nodig).
// Elke letter is 15 tekens: 5 rijen van 3 pixels, '1' = pixel aan.
const FONT_GLYPHS = {
    A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110',
    E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101',
    I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
    M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100',
    Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
    U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101',
    Y: '101101010010010', Z: '111001010100111',
    0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110',
    4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010',
    8: '111101111101111', 9: '111101111001110',
    ' ': '000000000000000', '-': '000000111000000', '+': '000010111010000', '!': '010010010000010',
    '.': '000000000000010', ':': '000010000010000', '?': '110001010000010', '/': '001001010100100',
    '>': '100010001010100', '<': '001010100010001',
    '$': '011110010011110', '%': '101001010100101',
};

// Breedte van een tekst in pixels (elke letter 3 breed + 1 ruimte)
function textWidth(text, scale = 1) {
    return String(text).length * 4 * scale - scale;
}

// Tekent tekst met een zwarte schaduw zodat het altijd leesbaar is
function drawText(ctx, text, x, y, color = '#fff', scale = 1, align = 'left') {
    text = String(text).toUpperCase();
    const w = textWidth(text, scale);
    if (align === 'center') x -= Math.floor(w / 2);
    if (align === 'right') x -= w;
    x = Math.round(x);
    y = Math.round(y);

    drawGlyphs(ctx, text, x + scale, y + scale, '#000', scale); // schaduw
    drawGlyphs(ctx, text, x, y, color, scale);
}

function drawGlyphs(ctx, text, x, y, color, scale) {
    ctx.fillStyle = color;
    for (const char of text) {
        const glyph = FONT_GLYPHS[char];
        if (glyph) {
            for (let i = 0; i < 15; i++) {
                if (glyph[i] === '1') {
                    ctx.fillRect(x + (i % 3) * scale, y + Math.floor(i / 3) * scale, scale, scale);
                }
            }
        }
        x += 4 * scale;
    }
}
