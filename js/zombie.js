// Een zombie loopt altijd naar de dichtstbijzijnde levende speler.
// Het type (walker, runner, brute) bepaalt snelheid, levens en grootte (zie config.js).
class Zombie {
    constructor(type, x, y, wave) {
        const t = CONFIG.ZOMBIES[type];
        const sc = CONFIG.SCALING;
        this.type = type;
        this.x = x;
        this.y = y;
        this.radius = t.radius;

        // Elke wave sneller (tot een maximum), en elke zombie een beetje anders
        const speedBonus = 1 + Math.min(wave, sc.maxSpeedWave) * sc.speedPerWave;
        this.speed = t.speed * speedBonus * rand(0.85, 1.15);

        // Elke 10 waves meer levens
        const hpBonus = 1 + Math.floor(wave / 10) * sc.hpPer10Waves;
        this.hp = Math.round(t.hp * hpBonus);
        this.maxHp = this.hp;
        // Sterkere zombie = meer geld
        this.money = Math.round(t.money * hpBonus);
        this.knockback = 1; // hoe ver kogels hem terugduwen (bosses bijna niet)
        this.damage = t.damage;
        this.score = t.score;
        this.color = t.color;
        this.dead = false;
        this.walkTime = rand(0, 10);
        this.hitFlash = 0;
        this.kx = 0; // terugduw-snelheid na een kogel
        this.ky = 0;
        this.faceX = 1;
    }

    update(dt, game) {
        const target = game.nearestPlayer(this);
        if (target) {
            const dx = target.x - this.x;
            const dy = target.y - this.y;
            const d = Math.hypot(dx, dy) || 1;
            this.x += (dx / d) * this.speed * dt;
            this.y += (dy / d) * this.speed * dt;
            this.faceX = dx < 0 ? -1 : 1;

            if (circlesTouch(this, target)) target.hurt(this.damage, game);
        }

        // Terugduwen, neemt snel af
        this.x += this.kx * dt;
        this.y += this.ky * dt;
        const slow = Math.exp(-10 * dt);
        this.kx *= slow;
        this.ky *= slow;

        this.walkTime += dt;
        this.hitFlash = Math.max(0, this.hitFlash - dt);
    }

    hit(bullet, game) {
        this.hp -= bullet.damage;
        this.hitFlash = 0.08;

        // Grote zombies worden minder ver teruggeduwd
        const angle = Math.atan2(bullet.vy, bullet.vx);
        const push = (300 / this.radius) * this.knockback;
        this.kx += Math.cos(angle) * push;
        this.ky += Math.sin(angle) * push;

        Gore.spray(this.x, this.y, angle, 5, 0.6);
        Sound.hit();

        if (this.hp <= 0) this.die(game, bullet.owner);
    }

    // killer = de speler die het laatste schot gaf
    die(game, killer) {
        this.dead = true;
        const big = this.type === 'brute';

        // Geld: bij een boss krijgt iedereen het, anders alleen de killer
        const earners = this.isBoss || !killer ? game.players : [killer];
        for (const p of earners) game.addMoney(p, this.money);

        Gore.pool(this.x, this.y, this.radius + 2);
        // Lijk blijft op de grond liggen (bosses hebben geen sprite)
        if (SPRITES[this.type]) {
            const flip = this.faceX < 0;
            Gore.corpse(this.sprite(0, flip, zombieCorpsePalette(this.type), '-corpse'), this.x, this.y, flip);
        }
        Gore.spray(this.x, this.y, 0, big ? 40 : 20, Math.PI);
        Gore.gibs(this.x, this.y, this.color, big ? 10 : 4);
        Sound.splat();
        game.shake(big ? 5 : 2);
        game.addScore(this.score, this.x, this.y);

        if (Math.random() < CONFIG.DROP_CHANCE) {
            game.pickups.push(new Pickup(this.x, this.y));
        }
    }

    // Haalt een sprite-frame uit de cache (met een eigen palet, bijv. wit voor de flits)
    sprite(frame, flip, palette = zombiePalette(this.type), suffix = '') {
        return Sprites.get(this.type + suffix + '-' + frame, SPRITES[this.type].frames[frame], palette, flip);
    }

    draw(ctx) {
        const def = SPRITES[this.type];
        const x = Math.round(this.x);
        const y = Math.round(this.y);
        const flip = this.faceX < 0;
        // Runners rennen, brutes sjokken
        const animSpeed = { walker: 5, runner: 10, brute: 3 }[this.type];
        const frame = Math.floor(this.walkTime * animSpeed) % 2;

        // Schaduw
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(x - this.radius, y + def.foot - 1, this.radius * 2, 2);

        // Witte flits als hij geraakt wordt
        const image = this.hitFlash > 0
            ? this.sprite(frame, flip, FLASH_PALETTE, '-flash')
            : this.sprite(frame, flip);
        Sprites.draw(ctx, image, def, x, y, flip);
    }
}

// Kleding per zombietype
const ZOMBIE_CLOTHES = { walker: '#5a5048', runner: '#6a3030', brute: '#3a3a50' };
const zombiePalettes = {};

// Kleurenpalet per zombietype (1x berekend en daarna onthouden)
function zombiePalette(type) {
    if (!zombiePalettes[type]) {
        const skin = CONFIG.ZOMBIES[type].color;
        const cloth = ZOMBIE_CLOTHES[type];
        zombiePalettes[type] = {
            o: '#141018',
            s: skin, S: shadeColor(skin, 0.75), L: shadeColor(skin, 1.2),
            c: cloth, C: shadeColor(cloth, 0.75),
            p: '#3a3a3a', P: '#262626', b: '#2a1e14',
            r: '#8b0000', R: '#5a0000',
            e: '#ff3030', w: '#d8d0b0',
        };
    }
    return zombiePalettes[type];
}

// Zelfde palet maar donkerder, voor lijken op de grond
function zombieCorpsePalette(type) {
    const dark = {};
    const normal = zombiePalette(type);
    for (const key in normal) dark[key] = shadeColor(normal[key], 0.55);
    dark.e = '#3a0000'; // ogen zijn uit
    return dark;
}
