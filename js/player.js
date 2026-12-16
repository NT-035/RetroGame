// De speler: lopen met de joystick, schieten met fire.
// Schieten gaat in de kijkrichting. Zolang je fire inhoudt, blijft die richting vast,
// zodat je achteruit kunt lopen terwijl je blijft schieten.
class Player {
    constructor(id, x, y) {
        this.id = id; // 'p1' of 'p2', gebruikt voor de besturing
        this.x = x;
        this.y = y;

        // Uiterlijk uit het CUSTOMIZATION menu
        const look = Settings.data.look[id];
        this.color = CONFIG.LOOKS.shirt[look.shirt];
        this.skin = CONFIG.LOOKS.skin[look.skin];
        this.hair = CONFIG.LOOKS.hair[look.hair];
        this.hat = CONFIG.LOOKS.hat[look.hat];

        // Kleurenpalet voor de sprite (zie sprites.js): elke letter = een kleur
        this.palette = {
            o: '#141018', e: '#141018',
            h: this.hair, H: shadeColor(this.hair, 0.7),
            s: this.skin, S: shadeColor(this.skin, 0.8),
            c: this.color, C: shadeColor(this.color, 0.7), l: shadeColor(this.color, 1.25),
            p: '#34445e', P: '#232e40', b: '#3a2a1a',
            r: '#c02020', R: '#801010', y: '#ffd020', Y: '#b08010', g: '#4a5a3a', G: '#343f28',
        };
        this.spriteKey = 'player-' + look.shirt + '-' + look.skin + '-' + look.hair;

        this.radius = CONFIG.PLAYER.radius;
        this.dirX = 1; // kijkrichting
        this.dirY = 0;
        this.facing = 1;    // 1 = rechts, -1 = links (voor het spiegelen van de sprite)
        this.moving = false;
        this.maxHp = CONFIG.PLAYER.maxHp;
        this.hp = this.maxHp;
        this.alive = true;

        // Shop: geld en upgrade-levels (gelden voor één potje)
        this.money = 0;
        this.upgrades = { health: 0, damage: 0, speed: 0, firerate: 0 };
        this.invuln = 0;   // tijd dat je onkwetsbaar bent
        this.cooldown = 0; // tijd tot je weer mag schieten
        this.weapon = 'pistol';
        this.weaponTime = 0;
        this.walkTime = 0; // voor de loop-animatie
        this.flash = 0;    // vuurflits
    }

    // Vermenigvuldiger voor een upgrade, bijv. damage level 2 -> 1 + 2 x 0.3 = 1.6
    stat(key) {
        const upgrade = CONFIG.UPGRADES.find((u) => u.key === key);
        return 1 + upgrade.perLevel * this.upgrades[key];
    }

    // Wordt aangeroepen als je een upgrade koopt in de shop
    upgrade(key) {
        this.upgrades[key]++;
        if (key === 'health') {
            this.maxHp++;
            this.hp++;
        }
    }

    update(dt, game) {
        if (!this.alive) return;

        this.invuln = Math.max(0, this.invuln - dt);
        this.flash = Math.max(0, this.flash - dt);
        this.cooldown -= dt;

        // Tijdelijk wapen loopt af
        if (this.weaponTime > 0) {
            this.weaponTime -= dt;
            if (this.weaponTime <= 0) this.weapon = 'pistol';
        }

        // Richting bepalen uit de joystick
        let mx = 0;
        let my = 0;
        if (Input.down(this.id, 'left')) mx -= 1;
        if (Input.down(this.id, 'right')) mx += 1;
        if (Input.down(this.id, 'up')) my -= 1;
        if (Input.down(this.id, 'down')) my += 1;

        const firing = Input.down(this.id, 'fire');
        this.moving = mx !== 0 || my !== 0;

        if (this.moving) {
            // Normaliseren, anders loop je schuin sneller
            const len = Math.hypot(mx, my);
            mx /= len;
            my /= len;
            const speed = CONFIG.PLAYER.speed * this.stat('speed');
            this.x += mx * speed * dt;
            this.y += my * speed * dt;
            this.walkTime += dt;

            if (!firing) {
                this.dirX = mx;
                this.dirY = my;
                if (mx !== 0) this.facing = Math.sign(mx);
            }
        }

        // Binnen het scherm blijven (boven is ruimte voor de HUD)
        this.x = clamp(this.x, this.radius + 2, CONFIG.WIDTH - this.radius - 2);
        this.y = clamp(this.y, 30, CONFIG.HEIGHT - this.radius);

        if (firing && this.cooldown <= 0) this.shoot(game);
    }

    shoot(game) {
        const weapon = CONFIG.WEAPONS[this.weapon];
        this.cooldown = weapon.cooldown / this.stat('firerate'); // upgrade = korter wachten
        this.flash = 0.05;

        const damage = weapon.damage * this.stat('damage');
        const angle = Math.atan2(this.dirY, this.dirX);
        const muzzle = this.muzzle(); // kogels komen uit de loop van het wapen
        for (let i = 0; i < weapon.bullets; i++) {
            const a = angle + rand(-weapon.spread, weapon.spread);
            const bullet = new Bullet(muzzle.x, muzzle.y, a, weapon.speed, damage);
            bullet.owner = this; // zodat we weten wie het geld krijgt
            game.bullets.push(bullet);
        }

        // Lege huls springt opzij uit het wapen en blijft op de grond liggen
        const hand = this.hand();
        const shellColor = this.weapon === 'shotgun' ? '#b02020' : '#c8a040';
        Gore.addParticle(hand.x, hand.y, -this.dirX * rand(15, 35) + rand(-10, 10),
            -this.dirY * rand(15, 35) + rand(-10, 10), rand(60, 90), 1, shellColor);

        if (this.weapon === 'shotgun') {
            Sound.shotgun();
            game.shake(2);
        } else {
            Sound.shoot();
        }
    }

    hurt(amount, game) {
        if (this.invuln > 0 || !this.alive) return;

        this.hp -= amount;
        this.invuln = CONFIG.PLAYER.invulnTime;
        Sound.hurt();
        game.shake(4);
        Gore.spray(this.x, this.y, 0, 8, Math.PI);

        if (this.hp <= 0) {
            this.hp = 0;
            this.alive = false;
            Gore.pool(this.x, this.y, 6);
            Gore.corpse(this.sprite(0, this.facing < 0), this.x, this.y, this.facing < 0);
            Gore.spray(this.x, this.y, 0, 30, Math.PI);
            Gore.gibs(this.x, this.y, this.color, 6);
            game.showMessage(this.id.toUpperCase() + ' IS DOOD!', 2);
        }
    }

    // Wordt aan het begin van een nieuwe wave aangeroepen
    revive() {
        this.alive = true;
        this.hp = 2;
        this.invuln = 2;
    }

    // Haalt de juiste sprite (frame 0 of 1) uit de cache
    sprite(frame, flip) {
        return Sprites.get(this.spriteKey + '-' + frame, SPRITES.player.frames[frame], this.palette, flip);
    }

    draw(ctx) {
        if (!this.alive) return;
        // Knipperen als je net geraakt bent
        if (this.invuln > 0 && Math.floor(this.invuln * 20) % 2 === 0) return;

        const x = Math.round(this.x);
        const y = Math.round(this.y);
        const flip = this.facing < 0;
        const frame = this.moving ? Math.floor(this.walkTime * 8) % 2 : 0;

        // Schaduw
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(x - 4, y + 3, 9, 2);

        // Als je omhoog mikt zit het geweer achter je lijf
        if (this.dirY < 0) this.drawGun(ctx);

        const pos = Sprites.draw(ctx, this.sprite(frame, flip), SPRITES.player, x, y, flip);

        // Hoed eroverheen (zelfde breedte als de speler-sprite)
        if (this.hat !== 'GEEN') {
            ctx.drawImage(Sprites.get('hat-' + this.hat, SPRITES.hats[this.hat], this.palette, flip), pos.left, pos.top);
        }

        if (this.dirY >= 0) this.drawGun(ctx);
    }

    // Waar de hand zit (daar wordt het wapen vastgehouden)
    hand() {
        return { x: this.x + this.facing * 2, y: this.y - 3 };
    }

    // Punt aan het eind van de loop. We rekenen een punt op het (gedraaide)
    // wapen om naar een punt in de wereld met sinus en cosinus.
    muzzle() {
        const gun = SPRITES.guns[this.weapon];
        const hand = this.hand();
        const angle = Math.atan2(this.dirY, this.dirX);
        const flipY = this.dirX < 0 ? -1 : 1;
        const lx = gun.grid[0].length - gun.grip[0];   // lengte van hand tot loop
        const ly = (gun.barrel - gun.grip[1]) * flipY; // hoogte van de loop t.o.v. de hand
        return {
            x: hand.x + lx * Math.cos(angle) - ly * Math.sin(angle),
            y: hand.y + lx * Math.sin(angle) + ly * Math.cos(angle),
        };
    }

    // Het wapen wordt gedraaid naar de mikrichting. Mik je naar links, dan
    // spiegelen we hem verticaal, anders zou hij ondersteboven hangen.
    drawGun(ctx) {
        const gun = SPRITES.guns[this.weapon];
        const image = Sprites.get('gun-' + this.weapon, gun.grid, GUN_PALETTE, false);
        const hand = this.hand();
        const angle = Math.atan2(this.dirY, this.dirX);
        const recoil = this.flash > 0 ? 2 : 0; // terugslag bij schieten

        ctx.save();
        ctx.translate(Math.round(hand.x - this.dirX * recoil), Math.round(hand.y - this.dirY * recoil));
        ctx.rotate(angle);
        if (this.dirX < 0) ctx.scale(1, -1);
        ctx.drawImage(image, -gun.grip[0], -gun.grip[1]);
        ctx.restore();

        // Vuurflits bij de loop
        if (this.flash > 0) {
            const m = this.muzzle();
            const fx = Math.round(m.x + this.dirX * 2);
            const fy = Math.round(m.y + this.dirY * 2);
            ctx.fillStyle = '#ff9020';
            ctx.fillRect(fx - 2, fy - 2, 5, 5);
            ctx.fillStyle = '#fff6a0';
            ctx.fillRect(fx - 1, fy - 1, 3, 3);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(fx, fy, 1, 1);
        }
    }
}
