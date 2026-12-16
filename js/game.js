// De game zelf. Werkt met "states" (schermen):
//   loading   -> laadscherm (loading.js)
//   menu      -> hoofdmenu en submenu's (menu.js)
//   playing   -> aan het spelen
//   shop      -> upgrades kopen tussen de waves (shop.js)
//   gameover  -> game over scherm
//   entername -> initialen invoeren voor een highscore
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 ';

const Game = {
    state: 'loading',
    stateTime: 0, // hoe lang we al in deze state zitten
    time: 0,      // totale tijd (voor knipperende tekst)

    players: [],
    zombies: [],
    bullets: [],
    enemyBullets: [], // zuur van de boss
    pickups: [],
    boss: null,       // de boss van deze wave (of null)
    floaters: [], // zwevende tekstjes zoals "+10"

    score: 0,
    wave: 0,
    toSpawn: 0,      // zombies die deze wave nog moeten komen
    spawnTimer: 0,
    waveBreak: -1,   // pauze tussen waves (-1 = geen pauze)
    shakeAmount: 0,
    message: '',
    messageTime: 0,

    nameLetters: [0, 0, 0], // voor de highscore-invoer
    namePos: 0,

    setState(state) {
        this.state = state;
        this.stateTime = 0;
    },

    // ---------- Spel starten ----------

    start(twoPlayers) {
        Gore.reset();
        this.players = [new Player('p1', W / 2 - 20, H / 2)];
        if (twoPlayers) this.addPlayer2();
        this.zombies = [];
        this.bullets = [];
        this.enemyBullets = [];
        this.pickups = [];
        this.floaters = [];
        this.boss = null;
        this.score = 0;
        this.wave = CONFIG.START_WAVE - 1;
        this.waveBreak = -1;
        this.setState('playing');
        this.nextWave();
    },

    addPlayer2() {
        this.players.push(new Player('p2', W / 2 + 20, H / 2));
    },

    nextWave() {
        this.wave++;
        const sc = CONFIG.SCALING;
        // Elke wave meer zombies, tot een maximum
        this.toSpawn = Math.min(5 + this.wave * sc.countPerWave, sc.maxPerWave);
        this.spawnTimer = 1;

        // Beloning: levende spelers +1 hp, dode spelers komen terug
        for (const p of this.players) {
            if (p.alive) p.hp = Math.min(p.maxHp, p.hp + 1);
            else p.revive();
        }

        // Is dit een boss-wave?
        const bossType = Object.keys(CONFIG.BOSSES).find((t) => CONFIG.BOSSES[t].wave === this.wave);
        if (bossType) {
            this.boss = new Boss(bossType, W / 2, -25, this.wave, this.players.length);
            this.zombies.push(this.boss);
            this.toSpawn = Math.round(this.toSpawn / 2); // minder gewone zombies erbij
            const label = bossType === 'miniboss' ? 'MINI BOSS!' : 'BIG BOSS!';
            this.showMessage('WAVE ' + this.wave + ': ' + label, 3);
            Sound.roar();
            this.shake(6);
        } else {
            this.showMessage('WAVE ' + this.wave, 2);
            Sound.wave();
        }
    },

    spawnZombie() {
        // Kies een type: hoe hoger de wave, hoe meer runners en brutes
        let type = 'walker';
        const r = Math.random();
        const bruteChance = Math.min(0.05 + this.wave * 0.01, 0.3);
        const runnerChance = bruteChance + Math.min(0.2 + this.wave * 0.01, 0.4);
        if (this.wave >= CONFIG.ZOMBIES.brute.minWave && r < bruteChance) type = 'brute';
        else if (this.wave >= CONFIG.ZOMBIES.runner.minWave && r < runnerChance) type = 'runner';

        // Net buiten beeld aan een willekeurige kant
        let x, y;
        switch (randInt(0, 3)) {
            case 0: x = rand(0, W); y = -10; break;     // boven
            case 1: x = W + 10; y = rand(0, H); break;  // rechts
            case 2: x = rand(0, W); y = H + 10; break;  // onder
            default: x = -10; y = rand(0, H); break;    // links
        }
        this.zombies.push(new Zombie(type, x, y, this.wave));
    },

    // ---------- Hulpfuncties voor andere objecten ----------

    nearestPlayer(from) {
        let best = null;
        let bestDist = Infinity;
        for (const p of this.players) {
            if (!p.alive) continue;
            const d = dist(from, p);
            if (d < bestDist) {
                bestDist = d;
                best = p;
            }
        }
        return best;
    },

    addScore(points) {
        this.score += points;
    },

    // Geld voor de shop, met een zwevend "+$5" boven de speler
    addMoney(player, amount) {
        player.money += amount;
        this.floaters.push({ text: '+$' + amount, x: player.x, y: player.y - 12, life: 0.8, color: '#ffd020' });
    },

    shake(amount) {
        if (!Settings.data.shake) return; // uitgezet in OPTIONS
        this.shakeAmount = Math.max(this.shakeAmount, amount);
    },

    showMessage(text, seconds) {
        this.message = text;
        this.messageTime = seconds;
    },

    // ---------- Update (logica) ----------

    update(dt) {
        this.time += dt;
        this.stateTime += dt;

        switch (this.state) {
            case 'loading': Loading.update(dt); break;
            case 'menu': Menu.update(dt); break;
            case 'playing': this.updatePlaying(dt); break;
            case 'shop':
                this.updateEffects(dt);
                Shop.update(dt, this);
                break;
            case 'gameover': this.updateGameOver(dt); break;
            case 'entername': this.updateEnterName(); break;
        }
    },

    // Terug naar het menu (met een schone, bloedvrije grond)
    toMenu(screen) {
        Gore.reset();
        Menu.open(screen);
        this.setState('menu');
    },

    updatePlaying(dt) {
        // Speler 2 kan op elk moment meedoen (zoals bij een echte arcadekast)
        if (this.players.length === 1 && Input.pressed('p2', 'start')) {
            this.addPlayer2();
            Sound.select();
            this.showMessage('P2 DOET MEE!', 1.5);
        }

        for (const p of this.players) p.update(dt, this);

        // Zombies één voor één laten verschijnen (niet te veel tegelijk)
        if (this.toSpawn > 0) {
            this.spawnTimer -= dt;
            if (this.spawnTimer <= 0 && this.zombies.length < CONFIG.SCALING.maxAlive) {
                this.spawnZombie();
                this.toSpawn--;
                // Hogere wave = snellere spawns
                this.spawnTimer = Math.max(0.25, 1.4 - this.wave * 0.1) * rand(0.5, 1.2);
            }
        }

        for (const z of this.zombies) z.update(dt, this);
        this.separateZombies();

        for (const b of this.bullets) b.update(dt);
        this.checkBulletHits();

        // Zuur van de boss raakt spelers
        for (const b of this.enemyBullets) {
            b.update(dt);
            for (const p of this.players) {
                if (!b.dead && p.alive && circlesTouch(b, p)) {
                    p.hurt(b.damage, this);
                    b.dead = true;
                }
            }
        }
        this.enemyBullets = this.enemyBullets.filter((b) => !b.dead);
        if (this.boss && this.boss.dead) this.boss = null;

        for (const item of this.pickups) item.update(dt);
        this.checkPickups();

        this.updateEffects(dt);

        // Opruimen wat weg moet
        this.zombies = this.zombies.filter((z) => !z.dead);
        this.bullets = this.bullets.filter((b) => !b.dead);
        this.pickups = this.pickups.filter((p) => !p.dead);

        // Wave klaar? Even pauze, dan naar de shop
        if (this.toSpawn === 0 && this.zombies.length === 0) {
            if (this.waveBreak < 0) {
                this.waveBreak = 2;
                this.showMessage('WAVE CLEAR!', 2);
                Gore.clearBodies(); // lijken verdwijnen, het bloed blijft
            }
            this.waveBreak -= dt;
            if (this.waveBreak <= 0) {
                this.waveBreak = -1;
                this.enemyBullets = [];
                Shop.open();
                this.setState('shop');
                return;
            }
        }

        // Iedereen dood = game over
        if (this.players.every((p) => !p.alive)) {
            Sound.gameOver();
            this.setState('gameover');
        }
    },

    // Zombies duwen elkaar een beetje weg zodat ze niet op één hoop staan
    separateZombies() {
        const list = this.zombies;
        for (let i = 0; i < list.length; i++) {
            for (let j = i + 1; j < list.length; j++) {
                const a = list[i];
                const b = list[j];
                const dx = b.x - a.x;
                const dy = b.y - a.y;
                const d = Math.hypot(dx, dy);
                const min = a.radius + b.radius;
                if (d > 0 && d < min) {
                    // Grote zombies duwen kleine weg, niet andersom
                    const overlap = min - d;
                    const nx = dx / d;
                    const ny = dy / d;
                    const aShare = b.radius / min;
                    const bShare = a.radius / min;
                    a.x -= nx * overlap * aShare;
                    a.y -= ny * overlap * aShare;
                    b.x += nx * overlap * bShare;
                    b.y += ny * overlap * bShare;
                }
            }
        }
    },

    checkBulletHits() {
        for (const b of this.bullets) {
            for (const z of this.zombies) {
                if (!z.dead && circlesTouch(b, z)) {
                    z.hit(b, this);
                    b.dead = true;
                    break; // één kogel raakt maar één zombie
                }
            }
        }
    },

    checkPickups() {
        for (const item of this.pickups) {
            for (const p of this.players) {
                if (!item.dead && p.alive && circlesTouch(item, p)) {
                    const text = item.apply(p);
                    item.dead = true;
                    Sound.pickup();
                    this.floaters.push({ text, x: p.x, y: p.y - 10, life: 1.2, color: '#ffffff' });
                }
            }
        }
    },

    // Effecten die ook tijdens game over doorlopen
    updateEffects(dt) {
        Gore.update(dt);
        for (const f of this.floaters) {
            f.y -= 15 * dt;
            f.life -= dt;
        }
        this.floaters = this.floaters.filter((f) => f.life > 0);
        this.shakeAmount = Math.max(0, this.shakeAmount - 20 * dt);
        this.messageTime -= dt;
    },

    updateGameOver(dt) {
        this.updateEffects(dt);
        if (this.stateTime < 1.5) return; // niet per ongeluk wegklikken

        const pressed = Input.anyPressed('fire') || Input.anyPressed('start');
        if (pressed && Highscores.qualifies(this.score)) {
            this.nameLetters = [0, 0, 0];
            this.namePos = 0;
            this.setState('entername');
        } else if (pressed || this.stateTime > 15) {
            this.toMenu('main'); // na 15 sec vanzelf terug naar het menu
        }
    },

    // Initialen kiezen met de joystick, zoals in de arcade
    updateEnterName() {
        // Niemand meer bij de kast? Na 30 sec terug naar het startscherm
        if (this.stateTime > 30) {
            this.toMenu('main');
            return;
        }

        const n = ALPHABET.length;
        const i = this.namePos;

        if (Input.anyPressed('up')) {
            this.nameLetters[i] = (this.nameLetters[i] + 1) % n;
            Sound.select();
        }
        if (Input.anyPressed('down')) {
            this.nameLetters[i] = (this.nameLetters[i] - 1 + n) % n;
            Sound.select();
        }
        if (Input.anyPressed('left') && this.namePos > 0) {
            this.namePos--;
        }
        if (Input.anyPressed('fire') || Input.anyPressed('right')) {
            Sound.pickup();
            this.namePos++;
            if (this.namePos >= 3) {
                const name = this.nameLetters.map((l) => ALPHABET[l]).join('');
                // Naar het leaderboard, waar je nieuwe score oplicht
                Menu.highlight = Highscores.add(name, this.score, this.wave);
                this.toMenu('leaderboard');
            }
        }
    },

    // ---------- Tekenen ----------

    draw(ctx) {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, W, H);

        if (this.state === 'loading') {
            Loading.draw(ctx);
            return;
        }
        if (this.state === 'menu') {
            Menu.draw(ctx);
            return;
        }

        this.drawWorld(ctx);
        this.drawHud(ctx);
        if (this.state === 'shop') Shop.draw(ctx, this);
        if (this.state === 'gameover') this.drawGameOver(ctx);
        if (this.state === 'entername') this.drawEnterName(ctx);
    },

    drawWorld(ctx) {
        ctx.save();
        // Screen shake: alles een paar pixels verschuiven
        if (this.shakeAmount > 0) {
            const s = this.shakeAmount;
            ctx.translate(Math.round(rand(-s, s)), Math.round(rand(-s, s)));
        }

        Gore.drawGround(ctx);
        for (const item of this.pickups) item.draw(ctx);

        // Sorteren op y: wie lager staat wordt later (dus vóór) getekend
        const actors = [...this.players, ...this.zombies].sort((a, b) => a.y - b.y);
        for (const a of actors) a.draw(ctx);

        for (const b of this.bullets) b.draw(ctx);
        for (const b of this.enemyBullets) b.draw(ctx);
        Gore.draw(ctx);
        ctx.restore();
    },

    drawHud(ctx) {
        this.drawPlayerHud(ctx, this.players[0], 4, 'left');

        if (this.players[1]) {
            this.drawPlayerHud(ctx, this.players[1], W - 4, 'right');
        } else if (Math.floor(this.time * 2) % 2 === 0) {
            drawText(ctx, 'PRESS 2P START', W - 4, 4, '#e07b39', 1, 'right');
        }

        drawText(ctx, 'SCORE ' + this.score, W / 2, 4, '#ffffff', 1, 'center');
        drawText(ctx, 'WAVE ' + this.wave, W / 2, 12, '#c01010', 1, 'center');

        for (const f of this.floaters) {
            drawText(ctx, f.text, f.x, f.y, f.color, 1, 'center');
        }

        if (this.messageTime > 0) {
            drawText(ctx, this.message, W / 2, H / 2 - 30, '#ffffff', 2, 'center');
        }

        if (this.boss) this.drawBossBar(ctx, this.boss);
    },

    // Grote healthbar onderin beeld
    drawBossBar(ctx, boss) {
        const w = 200;
        const x = Math.round((W - w) / 2);
        const y = H - 12;
        const part = boss.hp / boss.maxHp;

        drawText(ctx, boss.name, W / 2, y - 8, '#ff4040', 1, 'center');
        ctx.fillStyle = '#000';
        ctx.fillRect(x - 1, y - 1, w + 2, 8);
        ctx.fillStyle = '#400000';
        ctx.fillRect(x, y, w, 6);
        // Knippert als de boss woedend is (onder de helft)
        const blink = boss.enraged && Math.floor(this.time * 6) % 2 === 0;
        ctx.fillStyle = blink ? '#ff6060' : '#c01010';
        ctx.fillRect(x, y, Math.ceil(w * part), 6);
        ctx.fillStyle = '#ff8080';
        ctx.fillRect(x, y, Math.ceil(w * part), 1);
    },

    drawPlayerHud(ctx, p, x, align) {
        drawText(ctx, p.id, x, 4, p.color, 1, align);

        // Hartjes (meer met de HEALTH upgrade)
        const max = p.maxHp;
        for (let i = 0; i < max; i++) {
            const hx = align === 'left' ? x + 10 + i * 6 : x - 10 - (max - i) * 6 + 1;
            drawHeart(ctx, hx, 4, i < p.hp);
        }

        // Geld
        drawText(ctx, '$' + p.money, x, 12, '#ffd020', 1, align);

        if (!p.alive) {
            drawText(ctx, 'DOOD', x, 20, '#c01010', 1, align);
        } else if (p.weapon !== 'pistol') {
            drawText(ctx, p.weapon + ' ' + Math.ceil(p.weaponTime), x, 20, '#ffe680', 1, align);
        }
    },

    drawGameOver(ctx) {
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(0, 0, W, H);
        drawText(ctx, 'GAME OVER', W / 2, 45, '#c01010', 3, 'center');
        drawText(ctx, 'SCORE ' + this.score, W / 2, 80, '#ffffff', 1, 'center');
        drawText(ctx, 'WAVE ' + this.wave, W / 2, 90, '#ffffff', 1, 'center');
        if (this.stateTime > 1.5 && Math.floor(this.time * 2) % 2 === 0) {
            drawText(ctx, 'DRUK OP FIRE', W / 2, 115, '#ffe680', 1, 'center');
        }
    },

    drawEnterName(ctx) {
        ctx.fillStyle = 'rgba(0,0,0,0.75)';
        ctx.fillRect(0, 0, W, H);
        drawText(ctx, 'NIEUWE HIGHSCORE!', W / 2, 40, '#ffe680', 2, 'center');
        drawText(ctx, 'SCORE ' + this.score, W / 2, 60, '#ffffff', 1, 'center');

        for (let i = 0; i < 3; i++) {
            const x = W / 2 - 24 + i * 18;
            const active = i === this.namePos;
            drawText(ctx, ALPHABET[this.nameLetters[i]], x, 80, active ? '#ffe680' : '#ffffff', 3);
            // Knipperend streepje onder de huidige letter
            if (active && Math.floor(this.time * 4) % 2 === 0) {
                ctx.fillStyle = '#ffe680';
                ctx.fillRect(x, 98, 9, 2);
            }
        }

        drawText(ctx, 'OMHOOG/OMLAAG: LETTER    FIRE: OK', W / 2, 125, '#888888', 1, 'center');
    },
};

// Pixel-hartje voor de levens
const HEART = ['01010', '11111', '01110', '00100'];
function drawHeart(ctx, x, y, full) {
    ctx.fillStyle = full ? '#e02020' : '#442222';
    for (let row = 0; row < HEART.length; row++) {
        for (let col = 0; col < 5; col++) {
            if (HEART[row][col] === '1') ctx.fillRect(x + col, y + row, 1, 1);
        }
    }
}
