// Het menu met al zijn schermen: main, play, options, leaderboard en customize.
// Elk scherm is een lijst "items". Een item kan hebben:
//   label   -> de tekst
//   action  -> functie die uitgevoerd wordt bij FIRE
//   change  -> functie voor LINKS/RECHTS (bijv. volume), krijgt -1 of +1
//   value   -> functie die de huidige waarde als tekst geeft
//   bar     -> waarde tonen als balkje (volume)
//   swatch  -> functie die een kleur geeft (kleurvakje)
const Menu = {
    screen: 'main',
    index: 0,          // welk item geselecteerd is
    time: 0,
    highlight: -1,     // nieuwe highscore die oplicht in het leaderboard
    confirmClear: false,
    editPlayer: 'p1',  // wie je aanpast in customization
    zombies: [],       // zombies die op de achtergrond rondlopen

    init() {
        for (let i = 0; i < 5; i++) {
            const z = new Zombie(pick(['walker', 'walker', 'runner', 'brute']), rand(0, W), rand(140, 165), 1);
            z.faceX = Math.random() < 0.5 ? -1 : 1;
            this.zombies.push(z);
        }
    },

    open(screen) {
        this.screen = screen;
        this.index = 0;
        this.confirmClear = false;
    },

    items() {
        const s = Settings.data;
        const L = CONFIG.LOOKS;

        switch (this.screen) {
            case 'main':
                return [
                    { label: 'PLAY', action: () => this.open('play') },
                    { label: 'OPTIONS', action: () => this.open('options') },
                    { label: 'LEADERBOARD', action: () => { this.highlight = -1; this.open('leaderboard'); } },
                    { label: 'CUSTOMIZATION', action: () => this.open('customize') },
                ];

            case 'play':
                return [
                    { label: '1 SPELER', action: () => Game.start(false) },
                    { label: '2 SPELERS', action: () => Game.start(true) },
                    { label: 'TERUG', action: () => this.open('main') },
                ];

            case 'options':
                return [
                    { label: 'VOLUME', bar: true, value: () => s.volume,
                      change: (d) => { s.volume = clamp(s.volume + d, 0, 10); } },
                    { label: 'FULLSCREEN', value: () => (Settings.isFullscreen() ? 'AAN' : 'UIT'),
                      change: () => Settings.setFullscreen(!Settings.isFullscreen()) },
                    { label: 'SCREEN SHAKE', value: () => (s.shake ? 'AAN' : 'UIT'),
                      change: () => { s.shake = !s.shake; } },
                    { label: 'GORE', value: () => Settings.gore().name,
                      change: (d) => { s.gore = cycle(s.gore, d, CONFIG.GORE.length); } },
                    { label: this.confirmClear ? 'ZEKER? DRUK NOG EEN KEER' : 'WIS LEADERBOARD',
                      action: () => {
                          if (this.confirmClear) {
                              Highscores.clear();
                              this.confirmClear = false;
                          } else {
                              this.confirmClear = true;
                          }
                      } },
                    { label: 'TERUG', action: () => this.open('main') },
                ];

            case 'leaderboard':
                return [{ label: 'TERUG', action: () => this.open('main') }];

            case 'customize': {
                const look = s.look[this.editPlayer];
                return [
                    { label: 'SPELER', value: () => this.editPlayer,
                      change: () => { this.editPlayer = this.editPlayer === 'p1' ? 'p2' : 'p1'; } },
                    { label: 'SHIRT', swatch: () => L.shirt[look.shirt],
                      change: (d) => { look.shirt = cycle(look.shirt, d, L.shirt.length); } },
                    { label: 'HUID', swatch: () => L.skin[look.skin],
                      change: (d) => { look.skin = cycle(look.skin, d, L.skin.length); } },
                    { label: 'HAAR', swatch: () => L.hair[look.hair],
                      change: (d) => { look.hair = cycle(look.hair, d, L.hair.length); } },
                    { label: 'HOED', value: () => L.hat[look.hat],
                      change: (d) => { look.hat = cycle(look.hat, d, L.hat.length); } },
                    { label: 'TERUG', action: () => this.open('main') },
                ];
            }
        }
        return [];
    },

    update(dt) {
        this.time += dt;
        this.updateZombies(dt);

        const items = this.items();

        // Omhoog/omlaag door de lijst
        if (Input.anyPressed('up')) {
            this.index = cycle(this.index, -1, items.length);
            this.confirmClear = false;
            Sound.select();
        }
        if (Input.anyPressed('down')) {
            this.index = cycle(this.index, 1, items.length);
            this.confirmClear = false;
            Sound.select();
        }

        const item = items[this.index];

        // Links/rechts om een waarde te veranderen
        if (item.change) {
            const step = Input.anyPressed('left') ? -1 : Input.anyPressed('right') ? 1 : 0;
            if (step !== 0) {
                item.change(step);
                Settings.save();
                Sound.select();
            }
        }

        // FIRE: uitvoeren (of waarde 1 verder zetten)
        if (Input.anyPressed('fire') || Input.anyPressed('start')) {
            Sound.pickup();
            if (item.action) {
                item.action();
            } else if (item.change) {
                item.change(1);
                Settings.save();
            }
        }

        // BACK: terug naar het hoofdmenu
        if (Input.anyPressed('back') && this.screen !== 'main') {
            Sound.select();
            this.open('main');
        }
    },

    // Achtergrond-zombies lopen heen en weer
    updateZombies(dt) {
        for (const z of this.zombies) {
            z.x += z.faceX * z.speed * dt;
            z.walkTime += dt;
            if (z.x < -15) z.x = W + 15;
            if (z.x > W + 15) z.x = -15;
        }
    },

    // ---------- Tekenen ----------

    draw(ctx) {
        ctx.drawImage(Gore.ground, 0, 0);
        const sorted = [...this.zombies].sort((a, b) => a.y - b.y);
        for (const z of sorted) z.draw(ctx);
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(0, 0, W, H);

        const items = this.items();
        switch (this.screen) {
            case 'main':
                drawLogo(ctx, 14, this.time);
                this.drawList(ctx, items, 72, 16);
                break;
            case 'play':
                this.drawHeader(ctx, 'PLAY');
                this.drawList(ctx, items, 60, 18);
                break;
            case 'options':
                this.drawHeader(ctx, 'OPTIONS');
                this.drawRows(ctx, items, 40, 60, 260);
                break;
            case 'leaderboard':
                this.drawLeaderboard(ctx);
                this.drawList(ctx, items, 142, 16);
                break;
            case 'customize':
                this.drawHeader(ctx, 'CUSTOMIZATION');
                this.drawRows(ctx, items, 40, 20, 140);
                this.drawPreviews(ctx);
                break;
        }

        drawText(ctx, 'JOYSTICK: KIES    FIRE: OK    BACK: TERUG', W / 2, H - 8, '#666666', 1, 'center');
    },

    drawHeader(ctx, text) {
        drawText(ctx, text, W / 2, 14, '#c01010', 2, 'center');
    },

    // Grote knoppen onder elkaar in het midden (main, play)
    drawList(ctx, items, y, spacing) {
        items.forEach((item, i) => {
            const selected = i === this.index;
            const iy = y + i * spacing;
            if (selected) {
                const wobble = Math.round(Math.sin(this.time * 8));
                const half = textWidth(item.label, 2) / 2;
                drawText(ctx, '>', W / 2 - half - 12 + wobble, iy, '#ffe680', 2);
                drawText(ctx, '<', W / 2 + half + 6 - wobble, iy, '#ffe680', 2);
            }
            drawText(ctx, item.label, W / 2, iy, selected ? '#ffe680' : '#cccccc', 2, 'center');
        });
    },

    // Rijen met een label links en een waarde rechts (options, customize)
    drawRows(ctx, items, y, labelX, valueX) {
        items.forEach((item, i) => {
            const selected = i === this.index;
            const iy = y + i * 16;
            const color = selected ? '#ffe680' : '#cccccc';

            if (selected) drawText(ctx, '>', labelX - 8, iy, color);
            drawText(ctx, item.label, labelX, iy, color);

            // De waarde tekenen
            let width = 0;
            if (item.bar) {
                width = 49;
                const v = item.value();
                for (let k = 0; k < 10; k++) {
                    ctx.fillStyle = k < v ? (selected ? '#ffe680' : '#c01010') : '#333333';
                    ctx.fillRect(valueX - width + k * 5, iy, 4, 5);
                }
            } else if (item.swatch) {
                width = 11;
                ctx.fillStyle = '#000';
                ctx.fillRect(valueX - 11, iy - 1, 11, 7);
                ctx.fillStyle = item.swatch();
                ctx.fillRect(valueX - 10, iy, 9, 5);
            } else if (item.value) {
                const text = String(item.value());
                width = textWidth(text);
                drawText(ctx, text, valueX, iy, color, 1, 'right');
            }

            // Pijltjes als je deze waarde kunt veranderen
            if (selected && item.change) {
                drawText(ctx, '<', valueX - width - 7, iy, color);
                drawText(ctx, '>', valueX + 4, iy, color);
            }
        });
    },

    drawLeaderboard(ctx) {
        this.drawHeader(ctx, 'LEADERBOARD');
        const list = Highscores.load();

        if (list.length === 0) {
            drawText(ctx, 'NOG GEEN SCORES - GA SPELEN!', W / 2, 70, '#888888', 1, 'center');
            return;
        }

        drawText(ctx, '#', 70, 32, '#666666');
        drawText(ctx, 'NAAM', 90, 32, '#666666');
        drawText(ctx, 'SCORE', 200, 32, '#666666', 1, 'right');
        drawText(ctx, 'WAVE', 250, 32, '#666666', 1, 'right');

        list.forEach((s, i) => {
            const y = 42 + i * 9;
            const isNew = i === this.highlight;
            if (isNew && Math.floor(this.time * 4) % 2 === 0) return; // nieuwe score knippert
            // Top 3 in goud, zilver, brons
            const colors = ['#ffd020', '#c0c0c0', '#c08040'];
            const color = isNew ? '#ffe680' : colors[i] || '#ffffff';
            drawText(ctx, String(i + 1), 70, y, color);
            drawText(ctx, s.name, 90, y, color);
            drawText(ctx, String(s.score), 200, y, color, 1, 'right');
            drawText(ctx, String(s.wave), 250, y, color, 1, 'right');
        });
    },

    // Grote voorbeeldpoppetjes van P1 en P2
    drawPreviews(ctx) {
        ['p1', 'p2'].forEach((id, i) => {
            const px = 210 + i * 65;
            const py = 100;
            const editing = id === this.editPlayer;

            // Glow onder de speler die je aanpast
            if (editing) {
                ctx.fillStyle = 'rgba(255,230,128,0.25)';
                ctx.fillRect(px - 18, py + 10, 36, 6);
            }

            const p = new Player(id, 0, 0);
            p.walkTime = this.time;
            p.moving = true; // loop-animatie laten zien
            ctx.save();
            ctx.translate(px, py);
            ctx.scale(4, 4); // 4x zo groot tekenen
            p.draw(ctx);
            ctx.restore();

            drawText(ctx, id, px, py + 22, editing ? '#ffe680' : '#666666', 1, 'center');
        });
    },
};
