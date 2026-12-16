// Power-ups die zombies soms laten vallen.
const PICKUP_TYPES = ['medkit', 'shotgun', 'machinegun'];

class Pickup {
    constructor(x, y, type = pick(PICKUP_TYPES)) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.radius = 4;
        this.life = 10; // verdwijnt na 10 seconden
        this.time = 0;
        this.dead = false;
    }

    update(dt) {
        this.time += dt;
        this.life -= dt;
        if (this.life <= 0) this.dead = true;
    }

    // Wat gebeurt er als een speler hem oppakt?
    apply(player) {
        if (this.type === 'medkit') {
            player.hp = Math.min(player.maxHp, player.hp + 2);
            return 'HP +2';
        }
        player.weapon = this.type;
        player.weaponTime = CONFIG.WEAPONS[this.type].duration;
        return this.type;
    }

    draw(ctx) {
        // Knipperen als hij bijna verdwijnt
        if (this.life < 3 && Math.floor(this.life * 8) % 2 === 0) return;

        const x = Math.round(this.x);
        const y = Math.round(this.y + Math.sin(this.time * 4) * 1.5); // zweven

        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(x - 3, y + 4, 7, 2);

        if (this.type === 'medkit') {
            ctx.fillStyle = '#eeeeee';
            ctx.fillRect(x - 3, y - 3, 7, 6);
            ctx.fillStyle = '#d01010';
            ctx.fillRect(x - 1, y - 2, 3, 4);
            ctx.fillRect(x - 2, y - 1, 5, 2);
        } else {
            ctx.fillStyle = '#3a2a18';
            ctx.fillRect(x - 4, y - 4, 9, 9);
            ctx.fillStyle = '#6b4a2a';
            ctx.fillRect(x - 3, y - 3, 7, 7);
            drawText(ctx, this.type === 'shotgun' ? 'S' : 'M', x - 1, y - 2, '#ffe680');
        }
    }
}
