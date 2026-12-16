// De shop tussen de waves. Elke speler heeft een eigen paneel, eigen geld en een
// eigen cursor, zodat je met z'n tweeën tegelijk kunt shoppen.
// De volgende wave start als iedereen op KLAAR heeft gedrukt (of als de tijd op is).
const Shop = {
    cursor: { p1: 0, p2: 0 },     // welk item elke speler geselecteerd heeft
    ready: { p1: false, p2: false },
    timer: 0,
    openTime: 0,

    open() {
        this.cursor = { p1: 0, p2: 0 };
        this.ready = { p1: false, p2: false };
        this.timer = CONFIG.SHOP_TIME;
        this.openTime = 0;
        Sound.wave();
    },

    // Alles wat een speler kan kiezen. cost = null betekent: niet te koop
    items(p) {
        const list = CONFIG.UPGRADES.map((u) => {
            const level = p.upgrades[u.key];
            return {
                name: u.name,
                info: u.info,
                level,
                max: u.max,
                cost: level >= u.max ? null : u.baseCost * (level + 1),
                soldOut: 'MAX',
                buy: () => p.upgrade(u.key),
            };
        });

        list.push({
            name: 'HERSTEL HP',
            info: 'HP WEER HELEMAAL VOL',
            cost: p.hp >= p.maxHp ? null : CONFIG.HEAL_COST,
            soldOut: 'VOL',
            buy: () => { p.hp = p.maxHp; },
        });

        list.push({ name: 'KLAAR', info: 'NAAR DE VOLGENDE WAVE', isReady: true });
        return list;
    },

    update(dt, game) {
        this.timer -= dt;
        this.openTime += dt;

        // Even geen input, zodat je niet per ongeluk iets koopt
        // als je nog op fire aan het rammen was
        if (this.openTime < 0.6) return;

        // Speler 2 kan ook in de shop nog meedoen
        if (game.players.length === 1 && Input.pressed('p2', 'start')) {
            game.addPlayer2();
            Sound.select();
            return;
        }

        for (const p of game.players) {
            this.updatePlayer(p);
        }

        const allReady = game.players.every((p) => this.ready[p.id]);
        if (allReady || this.timer <= 0) {
            game.setState('playing');
            game.nextWave();
        }
    },

    updatePlayer(p) {
        const id = p.id;

        // Al klaar? Met fire of back kun je weer terug de shop in
        if (this.ready[id]) {
            if (Input.pressed(id, 'fire') || Input.pressed(id, 'back')) {
                this.ready[id] = false;
                Sound.select();
            }
            return;
        }

        const items = this.items(p);
        if (Input.pressed(id, 'up')) {
            this.cursor[id] = cycle(this.cursor[id], -1, items.length);
            Sound.select();
        }
        if (Input.pressed(id, 'down')) {
            this.cursor[id] = cycle(this.cursor[id], 1, items.length);
            Sound.select();
        }

        if (Input.pressed(id, 'fire') || Input.pressed(id, 'start')) {
            const item = items[this.cursor[id]];
            if (item.isReady) {
                this.ready[id] = true;
                Sound.pickup();
            } else if (item.cost !== null && p.money >= item.cost) {
                p.money -= item.cost; // betalen
                item.buy();
                Sound.buy();
            } else {
                Sound.deny(); // te duur of al vol/max
            }
        }
    },

    // ---------- Tekenen ----------

    draw(ctx, game) {
        ctx.fillStyle = 'rgba(0,0,0,0.75)';
        ctx.fillRect(0, 0, W, H);

        drawText(ctx, 'SHOP', W / 2, 6, '#ffe680', 2, 'center');
        const time = Math.max(0, Math.ceil(this.timer));
        drawText(ctx, 'TIJD ' + time, W - 6, 6, time <= 10 ? '#ff4040' : '#888888', 1, 'right');
        drawText(ctx, 'WAVE ' + (game.wave + 1) + ' KOMT ERAAN', 6, 6, '#888888');

        const players = game.players;
        if (players.length === 1) {
            this.drawPanel(ctx, players[0], 87);
            if (Math.floor(game.time * 2) % 2 === 0) {
                drawText(ctx, 'P2: DRUK OP START OM MEE TE DOEN', W / 2, H - 8, '#e07b39', 1, 'center');
            }
        } else {
            this.drawPanel(ctx, players[0], 8);
            this.drawPanel(ctx, players[1], 166);
        }
    },

    drawPanel(ctx, p, px) {
        const pw = 146;
        const top = 22;
        const height = 146;

        // Kader
        ctx.fillStyle = '#402020';
        ctx.fillRect(px - 1, top - 1, pw + 2, height + 2);
        ctx.fillStyle = '#1a1010';
        ctx.fillRect(px, top, pw, height);

        drawText(ctx, p.id, px + 6, top + 4, p.color);
        drawText(ctx, '$' + p.money, px + pw - 6, top + 4, '#ffd020', 1, 'right');

        const items = this.items(p);
        items.forEach((item, i) => {
            const y = top + 20 + i * 16;
            const selected = i === this.cursor[p.id];
            const color = selected ? '#ffe680' : '#cccccc';

            if (selected) drawText(ctx, '>', px + 4, y, color);
            drawText(ctx, item.name, px + 10, y, color);

            // Bolletjes voor het level
            if (item.max) {
                for (let k = 0; k < item.max; k++) {
                    ctx.fillStyle = k < item.level ? '#30c030' : '#333333';
                    ctx.fillRect(px + 66 + k * 5, y, 4, 5);
                }
            }

            // Prijs: geel = kun je betalen, rood = te duur, grijs = niet te koop
            if (!item.isReady) {
                let text = '$' + item.cost;
                let costColor = p.money >= item.cost ? '#ffd020' : '#a03030';
                if (item.cost === null) {
                    text = item.soldOut;
                    costColor = '#666666';
                }
                drawText(ctx, text, px + pw - 6, y, costColor, 1, 'right');
            }
        });

        // Uitleg van het geselecteerde item en je HP
        const current = items[this.cursor[p.id]];
        drawText(ctx, current.info, px + pw / 2, top + 120, '#888888', 1, 'center');
        drawText(ctx, 'HP ' + p.hp + '/' + p.maxHp, px + pw / 2, top + 132, '#e02020', 1, 'center');

        if (this.ready[p.id]) {
            ctx.fillStyle = 'rgba(0,0,0,0.65)';
            ctx.fillRect(px, top, pw, height);
            drawText(ctx, 'KLAAR!', px + pw / 2, top + 55, '#30c030', 2, 'center');
            drawText(ctx, 'WACHTEN OP DE ANDER...', px + pw / 2, top + 75, '#888888', 1, 'center');
        }
    },
};
