// Bosses. Een Boss is een Zombie (extends), dus lopen, geraakt worden en doodgaan
// erft hij gewoon. Alleen de aanvallen en het uiterlijk zijn anders.
//
//   DE SLAGER (wave 20)     -> maakt zich boos en stormt dan op je af
//   MOEDER ZOMBIE (wave 50) -> spuugt zuur in een kring en roept runners op
class Boss extends Zombie {
    constructor(type, x, y, wave, playerCount) {
        super('walker', x, y, wave); // eerst een gewone zombie maken...
        const b = CONFIG.BOSSES[type]; // ...en dan de boss-waarden eroverheen
        this.type = type;
        this.isBoss = true;
        this.name = b.name;
        this.radius = b.radius;
        this.speed = b.speed;
        this.damage = b.damage;
        this.score = b.score;
        this.money = b.money;
        this.color = b.color;
        // Met 2 spelers heeft de boss meer levens
        this.hp = Math.round(b.hp * (playerCount > 1 ? 1.5 : 1));
        this.maxHp = this.hp;
        this.knockback = 0.1;

        this.mode = 'walk';     // walk, windup of charge (alleen de slager)
        this.modeTime = 0;
        this.attackTimer = 3;   // tijd tot de volgende aanval
        this.summonTimer = 5;   // tijd tot hij runners oproept (alleen moeder)
        this.chargeX = 0;
        this.chargeY = 0;

        // Vaste puisten op het lijf van moeder zombie
        this.spots = [];
        for (let i = 0; i < 8; i++) {
            const a = rand(0, Math.PI * 2);
            const r = rand(4, this.radius - 4);
            this.spots.push({ dx: Math.round(Math.cos(a) * r), dy: Math.round(Math.sin(a) * r), size: randInt(2, 3) });
        }
    }

    // Onder de helft van zijn levens wordt hij woedend: sneller aanvallen
    get enraged() {
        return this.hp < this.maxHp / 2;
    }

    update(dt, game) {
        if (this.type === 'miniboss') this.updateButcher(dt, game);
        else this.updateMother(dt, game);
    }

    // ---------- DE SLAGER ----------
    updateButcher(dt, game) {
        if (this.mode === 'walk') {
            super.update(dt, game); // gewoon lopen zoals een zombie
            this.attackTimer -= dt;
            const target = game.nearestPlayer(this);
            if (this.attackTimer <= 0 && target) {
                // Richting vastzetten en even "opladen" zodat spelers kunnen ontwijken
                const d = dist(this, target) || 1;
                this.chargeX = (target.x - this.x) / d;
                this.chargeY = (target.y - this.y) / d;
                this.mode = 'windup';
                this.modeTime = 0.8;
                Sound.warn();
            }
        } else if (this.mode === 'windup') {
            this.walkTime += dt;
            this.hitFlash = Math.max(0, this.hitFlash - dt);
            this.modeTime -= dt;
            if (this.modeTime <= 0) {
                this.mode = 'charge';
                this.modeTime = 0.7;
                Sound.charge();
            }
        } else if (this.mode === 'charge') {
            this.x += this.chargeX * 140 * dt;
            this.y += this.chargeY * 140 * dt;
            this.x = clamp(this.x, this.radius, W - this.radius);
            this.y = clamp(this.y, 22, H - this.radius);
            this.walkTime += dt * 3;
            this.hitFlash = Math.max(0, this.hitFlash - dt);

            for (const p of game.players) {
                if (p.alive && circlesTouch(this, p)) p.hurt(this.damage, game);
            }
            // Bloedspoor tijdens het stormen
            if (Math.random() < 0.5) Gore.spray(this.x, this.y + 6, 0, 1, Math.PI);

            this.modeTime -= dt;
            if (this.modeTime <= 0) {
                this.mode = 'walk';
                this.attackTimer = this.enraged ? rand(1.5, 2.5) : rand(3, 4.5);
                game.shake(4);
            }
        }
    }

    // ---------- MOEDER ZOMBIE ----------
    updateMother(dt, game) {
        super.update(dt, game);

        // Zuur spugen in een kring
        this.attackTimer -= dt;
        if (this.attackTimer <= 0) {
            const count = this.enraged ? 14 : 10;
            const offset = rand(0, Math.PI * 2);
            for (let i = 0; i < count; i++) {
                const angle = offset + (i / count) * Math.PI * 2;
                game.enemyBullets.push(new Bullet(this.x, this.y, angle, 60, 1, true));
            }
            Sound.spit();
            this.attackTimer = this.enraged ? 2 : 3;
        }

        // Runners oproepen
        this.summonTimer -= dt;
        if (this.summonTimer <= 0) {
            for (let i = 0; i < 3; i++) {
                if (game.zombies.length >= CONFIG.SCALING.maxAlive) break;
                const z = new Zombie('runner', this.x + rand(-15, 15), this.y + rand(-15, 15), game.wave);
                game.zombies.push(z);
                Gore.spray(z.x, z.y, 0, 6, Math.PI);
            }
            Sound.roar();
            this.summonTimer = this.enraged ? 5 : 7;
        }
    }

    die(game, killer) {
        super.die(game, killer); // score, geld, bloed, geluid van een gewone zombie
        Gore.pool(this.x, this.y, this.radius + 8);
        Gore.spray(this.x, this.y, 0, 80, Math.PI);
        Gore.gibs(this.x, this.y, this.color, 25);
        Sound.roar();
        game.shake(10);
        game.showMessage('BOSS VERSLAGEN!', 3);
        // Beloning: power-ups
        for (let i = 0; i < 3; i++) {
            game.pickups.push(new Pickup(this.x + rand(-15, 15), this.y + rand(-10, 10)));
        }
    }

    draw(ctx) {
        let x = Math.round(this.x);
        const y = Math.round(this.y);
        if (this.mode === 'windup') x += randInt(-1, 1); // trillen van woede
        if (this.type === 'miniboss') this.drawButcher(ctx, x, y);
        else this.drawMother(ctx, x, y);
    }

    drawButcher(ctx, x, y) {
        const s = this.radius;
        const step = Math.floor(this.walkTime * 5) % 2;
        const flash = this.hitFlash > 0;
        const angry = this.mode !== 'walk' || this.enraged;
        const f = this.faceX;

        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(x - s, y + s - 2, s * 2, 4);
        // Benen
        ctx.fillStyle = '#2e2620';
        ctx.fillRect(x - 7, y + 4, 5, 6 + step);
        ctx.fillRect(x + 2, y + 4, 5, 7 - step);
        // Lijf + slagersschort
        ctx.fillStyle = flash ? '#fff' : '#5a4a40';
        ctx.fillRect(x - 10, y - 8, 20, 14);
        ctx.fillStyle = flash ? '#fff' : '#d8d0c0';
        ctx.fillRect(x - 7, y - 6, 14, 13);
        ctx.fillStyle = '#8b0000';
        ctx.fillRect(x - 4, y - 2, 4, 3);
        ctx.fillRect(x + 2, y + 2, 3, 4);
        ctx.fillRect(x - 6, y + 4, 2, 2);
        // Hoofd (wordt rood als hij boos is)
        ctx.fillStyle = flash ? '#fff' : angry ? '#b05040' : this.color;
        ctx.fillRect(x - 5, y - 16, 10, 9);
        ctx.fillStyle = '#ff2020';
        ctx.fillRect(x - 3, y - 13, 2, 2);
        ctx.fillRect(x + 1, y - 13, 2, 2);
        ctx.fillStyle = '#300000';
        ctx.fillRect(x - 3, y - 10, 6, 1);
        // Arm met hakmes
        ctx.fillStyle = flash ? '#fff' : this.color;
        ctx.fillRect(f > 0 ? x + 10 : x - 14, y - 6, 4, 3);
        ctx.fillStyle = '#4a3020';
        ctx.fillRect(f > 0 ? x + 13 : x - 15, y - 10, 2, 5);
        ctx.fillStyle = '#c0c0c0';
        ctx.fillRect(f > 0 ? x + 12 : x - 18, y - 16, 6, 6);
        ctx.fillStyle = '#8b0000';
        ctx.fillRect(f > 0 ? x + 12 : x - 18, y - 11, 6, 1);
    }

    drawMother(ctx, x, y) {
        const pulse = Math.round(Math.sin(this.walkTime * 3) * 1.5); // ademen
        const r = this.radius + pulse;
        const flash = this.hitFlash > 0;

        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(x - r, y + r - 4, r * 2, 5);
        // Stompe pootjes
        ctx.fillStyle = '#2e4a28';
        for (const lx of [-14, -6, 4, 12]) ctx.fillRect(x + lx, y + r - 6, 4, 6);
        // Opgezwollen lijf
        fillCircle(ctx, x, y, r, flash ? '#fff' : this.enraged ? '#6a6a2a' : this.color);
        fillCircle(ctx, x, y + 4, r - 6, flash ? '#fff' : '#5e9048');
        // Puisten
        for (const p of this.spots) {
            ctx.fillStyle = '#c8d040';
            ctx.fillRect(x + p.dx, y + p.dy, p.size, p.size);
            ctx.fillStyle = '#6a7020';
            ctx.fillRect(x + p.dx, y + p.dy, 1, 1);
        }
        // Drie rode ogen
        ctx.fillStyle = '#ff2020';
        ctx.fillRect(x - 8, y - 10, 3, 3);
        ctx.fillRect(x - 1, y - 13, 3, 3);
        ctx.fillRect(x + 6, y - 10, 3, 3);
        ctx.fillStyle = '#000';
        ctx.fillRect(x - 7, y - 9, 1, 1);
        ctx.fillRect(x, y - 12, 1, 1);
        ctx.fillRect(x + 7, y - 9, 1, 1);
        // Bek met tanden (gaat open vlak voor ze spuugt)
        const open = this.attackTimer < 0.5 ? 3 : 0;
        ctx.fillStyle = '#3a0000';
        ctx.fillRect(x - 8, y - 2, 16, 5 + open);
        ctx.fillStyle = '#e8e8d0';
        for (let i = 0; i < 5; i++) {
            ctx.fillRect(x - 7 + i * 3, y - 2, 1, 2);
            ctx.fillRect(x - 6 + i * 3, y + 2 + open, 1, 1);
        }
        ctx.fillStyle = '#8b0000';
        ctx.fillRect(x - 3, y + 3 + open, 1, 3);
    }
}

// Gevulde pixel-cirkel, rij voor rij
function fillCircle(ctx, cx, cy, r, color) {
    ctx.fillStyle = color;
    for (let dy = -r; dy <= r; dy++) {
        const w = Math.floor(Math.sqrt(r * r - dy * dy));
        ctx.fillRect(cx - w, cy + dy, w * 2 + 1, 1);
    }
}
