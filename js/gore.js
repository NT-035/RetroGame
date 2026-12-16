// Bloed en de ondergrond.
// Truc: de grond is een apart (onzichtbaar) canvas. Bloed dat landt wordt daar
// permanent op getekend, dus hoe langer je overleeft, hoe roder het veld wordt.
const BLOOD_COLORS = ['#8b0000', '#a00000', '#6b0000', '#c01010'];

const Gore = {
    ground: null,   // het grond-canvas
    gctx: null,     // tekencontext van de grond
    particles: [],  // bloeddruppels die nog door de lucht vliegen

    // Lijken liggen op een EIGEN laag, zodat we ze na elke wave kunnen weghalen
    // terwijl het bloed op de grond blijft liggen.
    bodies: null,
    bctx: null,
    bodiesAlpha: 1,
    bodiesFading: false,

    init() {
        this.ground = document.createElement('canvas');
        this.ground.width = CONFIG.WIDTH;
        this.ground.height = CONFIG.HEIGHT;
        this.gctx = this.ground.getContext('2d');

        this.bodies = document.createElement('canvas');
        this.bodies.width = CONFIG.WIDTH;
        this.bodies.height = CONFIG.HEIGHT;
        this.bctx = this.bodies.getContext('2d');
        this.bctx.imageSmoothingEnabled = false; // lijken blijven scherpe pixels

        this.reset();
    },

    // Lijken laten vervagen (wordt aangeroepen als een wave klaar is)
    clearBodies() {
        this.bodiesFading = true;
    },

    // Tekent een schone begraafplaats
    reset() {
        const g = this.gctx;
        const W = CONFIG.WIDTH;
        const H = CONFIG.HEIGHT;
        this.particles = [];
        this.bctx.clearRect(0, 0, W, H);
        this.bodiesAlpha = 1;
        this.bodiesFading = false;

        g.fillStyle = '#2b3322';
        g.fillRect(0, 0, W, H);

        // Ruis voor een aarde/gras-textuur
        const shades = ['#323b27', '#252d1d', '#3a4430', '#2e2a20'];
        for (let i = 0; i < 2500; i++) {
            g.fillStyle = pick(shades);
            g.fillRect(randInt(0, W), randInt(0, H), 1, 1);
        }

        // Grassprietjes
        g.fillStyle = '#46552f';
        for (let i = 0; i < 120; i++) {
            const x = randInt(0, W);
            const y = randInt(0, H);
            g.fillRect(x, y, 1, 2);
            g.fillRect(x + 1, y + 1, 1, 1);
        }

        // Steentjes
        for (let i = 0; i < 25; i++) {
            const x = randInt(0, W);
            const y = randInt(0, H);
            g.fillStyle = '#4a4a44';
            g.fillRect(x, y, 2, 1);
            g.fillStyle = '#5c5c55';
            g.fillRect(x, y, 1, 1);
        }

        // Grafstenen (alleen decoratie)
        for (let i = 0; i < 7; i++) {
            this.drawGrave(randInt(10, W - 10), randInt(25, H - 15));
        }
    },

    drawGrave(x, y) {
        const g = this.gctx;
        g.fillStyle = 'rgba(0,0,0,0.4)';
        g.fillRect(x - 3, y + 6, 8, 2);
        g.fillStyle = '#6e6e6a';
        g.fillRect(x - 3, y - 2, 7, 9);
        g.fillRect(x - 2, y - 3, 5, 1);
        g.fillStyle = '#55554f';
        g.fillRect(x - 3, y + 5, 7, 2);
        g.fillStyle = '#44443f';
        g.fillRect(x, y - 1, 1, 5);
        g.fillRect(x - 1, y, 3, 1);
    },

    // Bloed spuit in een richting (angle) met een bepaalde spreiding
    spray(x, y, angle, amount, spread) {
        amount = Math.round(amount * Settings.gore().amount); // gore-niveau uit OPTIONS
        for (let i = 0; i < amount; i++) {
            const a = angle + rand(-spread, spread);
            const speed = rand(20, 90);
            this.addParticle(x, y, Math.cos(a) * speed, Math.sin(a) * speed, rand(40, 110), 1, pick(BLOOD_COLORS));
        }
    },

    // Stukjes zombie die wegvliegen
    gibs(x, y, color, amount) {
        amount = Math.round(amount * Settings.gore().amount);
        for (let i = 0; i < amount; i++) {
            const a = rand(0, Math.PI * 2);
            const speed = rand(30, 80);
            const c = Math.random() < 0.5 ? color : '#5e0000';
            this.addParticle(x, y, Math.cos(a) * speed, Math.sin(a) * speed, rand(80, 150), 2, c);
        }
    },

    addParticle(x, y, vx, vy, vz, size, color) {
        if (this.particles.length > 600) return; // limiet voor de snelheid
        // z = hoogte boven de grond, zo lijkt het alsof bloed door de lucht vliegt
        this.particles.push({ x, y, z: 4, vx, vy, vz, size, color });
    },

    // Lijk: de sprite een kwartslag gedraaid (achterover gevallen) op de grond tekenen
    corpse(image, x, y, flip) {
        if (Settings.gore().amount < 1) return; // niet bij gore LAAG
        const g = this.bctx;
        g.save();
        g.translate(Math.round(x), Math.round(y));
        g.rotate(flip ? Math.PI / 2 : -Math.PI / 2);
        g.drawImage(image, -Math.floor(image.width / 2), -Math.floor(image.height / 2));
        g.restore();
    },

    // Bloedplas: veel losse pixels in een cirkel
    pool(x, y, radius) {
        const g = this.gctx;
        radius *= Settings.gore().pool;
        for (let i = 0; i < radius * radius * 3; i++) {
            const a = rand(0, Math.PI * 2);
            const r = Math.sqrt(Math.random()) * radius;
            g.fillStyle = Math.random() < 0.6 ? '#4a0000' : '#6b0000';
            g.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.7), 1, 1);
        }
    },

    update(dt) {
        // Lijken langzaam laten verdwijnen
        if (this.bodiesFading) {
            this.bodiesAlpha -= dt / 1.5;
            if (this.bodiesAlpha <= 0) {
                this.bctx.clearRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);
                this.bodiesAlpha = 1;
                this.bodiesFading = false;
            }
        }

        for (const p of this.particles) {
            p.vz -= 300 * dt; // zwaartekracht
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.z += p.vz * dt;
            if (p.z <= 0) {
                // Geland: permanent op de grond tekenen
                this.gctx.fillStyle = p.color;
                this.gctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
                p.dead = true;
            }
        }
        this.particles = this.particles.filter((p) => !p.dead);
    },

    // Grond + lijken tekenen
    drawGround(ctx) {
        ctx.drawImage(this.ground, 0, 0);
        ctx.globalAlpha = Math.max(0, this.bodiesAlpha);
        ctx.drawImage(this.bodies, 0, 0);
        ctx.globalAlpha = 1;
    },

    // Druppels die nog in de lucht zijn
    draw(ctx) {
        for (const p of this.particles) {
            ctx.fillStyle = p.color;
            ctx.fillRect(Math.round(p.x), Math.round(p.y - p.z), p.size, p.size);
        }
    },
};
