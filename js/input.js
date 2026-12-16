// Leest toetsenbord én gamepads uit en vertaalt dat naar acties per speler
// (up, down, left, right, fire, start). De rest van de game vraagt alleen naar acties.
const Input = {
    keys: new Set(),           // welke toetsen nu ingedrukt zijn
    state: { p1: {}, p2: {} }, // acties deze frame
    prev: { p1: {}, p2: {} },  // acties vorige frame

    init() {
        window.addEventListener('keydown', (e) => {
            this.keys.add(e.code);
            // Voorkom dat pijltjes en spatie de pagina laten scrollen
            if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
            Sound.unlock();
        });
        window.addEventListener('keyup', (e) => this.keys.delete(e.code));
        // Als het venster de focus kwijtraakt, alles loslaten
        window.addEventListener('blur', () => this.keys.clear());
    },

    // Wordt elke frame aangeroepen, vóór de game update
    update() {
        const pads = navigator.getGamepads ? navigator.getGamepads() : [];

        ['p1', 'p2'].forEach((player, index) => {
            this.prev[player] = this.state[player];
            const map = CONFIG.CONTROLS[player];
            const s = {};

            // Toetsenbord: een actie is actief als één van de toetsen ingedrukt is
            for (const action in map) {
                s[action] = map[action].some((code) => this.keys.has(code));
            }

            // Gamepad (sommige arcadekasten werken als controller)
            const pad = pads[index];
            if (pad) {
                const ax = pad.axes[0] || 0;
                const ay = pad.axes[1] || 0;
                const dead = 0.4; // kleine bewegingen negeren
                const btn = (n) => pad.buttons[n] && pad.buttons[n].pressed;
                s.left = s.left || ax < -dead || btn(14);
                s.right = s.right || ax > dead || btn(15);
                s.up = s.up || ay < -dead || btn(12);
                s.down = s.down || ay > dead || btn(13);
                s.fire = s.fire || btn(0);
                s.back = s.back || btn(1) || btn(8);
                s.start = s.start || btn(9);
            }

            this.state[player] = s;
        });
    },

    // Wordt de knop ingehouden?
    down(player, action) {
        return !!this.state[player][action];
    },

    // Is de knop NET ingedrukt (alleen de eerste frame)?
    pressed(player, action) {
        return !!this.state[player][action] && !this.prev[player][action];
    },

    anyPressed(action) {
        return this.pressed('p1', action) || this.pressed('p2', action);
    },
};
