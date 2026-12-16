// Een kogel vliegt in een rechte lijn tot hij iets raakt of te oud is.
class Bullet {
    // hostile = true -> kogel van een boss, die spelers raakt in plaats van zombies
    constructor(x, y, angle, speed, damage, hostile = false) {
        this.hostile = hostile;
        this.x = x;
        this.y = y;
        // Hoek omrekenen naar snelheid in x- en y-richting
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.damage = damage;
        this.radius = hostile ? 2 : 1;
        this.life = hostile ? 4 : 1.2; // seconden
        this.dead = false;
    }

    update(dt) {
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.life -= dt;

        const outside = this.x < -5 || this.x > CONFIG.WIDTH + 5 || this.y < -5 || this.y > CONFIG.HEIGHT + 5;
        if (this.life <= 0 || outside) this.dead = true;
    }

    draw(ctx) {
        if (this.hostile) {
            // Groen zuur-klodder
            ctx.fillStyle = '#2a5010';
            ctx.fillRect(Math.round(this.x) - 2, Math.round(this.y) - 2, 4, 4);
            ctx.fillStyle = '#a0e040';
            ctx.fillRect(Math.round(this.x) - 1, Math.round(this.y) - 1, 2, 2);
            return;
        }
        ctx.fillStyle = '#ffe680';
        ctx.fillRect(Math.round(this.x) - 1, Math.round(this.y) - 1, 2, 2);
    }
}
