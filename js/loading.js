// Laadscherm: een begraafplaats bij nacht. Terwijl de balk volloopt komt er een
// zombiehand uit het graf. Daarna wacht hij op een knop (dat zet ook het geluid aan).
//
// Alles wat stilstaat (lucht, maan, bomen, graven) wordt 1x getekend op een
// apart canvas. Elke frame tekenen we alleen de bewegende dingen eroverheen.
const Loading = {
    progress: 0,
    done: false,
    time: 0,
    background: null,
    stars: [],
    bats: [],
    fog: [],
    lightning: 0,      // > 0 = er flitst bliksem
    nextLightning: 2,
    bolt: [],          // punten van de bliksemschicht
    TIPS: [
        'GRAVEN OPENEN',
        'ZOMBIES WAKKER MAKEN',
        'BLOED OPWARMEN',
        'WAPENS LADEN',
        'HERSENEN ZOEKEN',
    ],

    init() {
        this.background = this.makeBackground();

        for (let i = 0; i < 25; i++) {
            this.stars.push({ x: randInt(0, W), y: randInt(0, 90), phase: rand(0, 10) });
        }
        for (let i = 0; i < 4; i++) {
            this.bats.push({ x: rand(0, W), y: rand(55, 95), speed: rand(20, 40), wave: rand(0, 10) });
        }
        for (let i = 0; i < 6; i++) {
            this.fog.push({ x: rand(0, W), y: randInt(118, 140), w: randInt(40, 90), speed: rand(4, 10) });
        }
    },

    update(dt) {
        this.time += dt;

        if (!this.done) {
            // Af en toe een sprong vooruit, zoals een oude computer
            if (Math.random() < dt * 6) this.progress += rand(0.02, 0.1);
            if (this.progress >= 1) {
                this.progress = 1;
                this.done = true;
                this.strike(); // knal bij het klaar zijn
            }
        } else if (Input.anyPressed('fire') || Input.anyPressed('start')) {
            Sound.select();
            // Stond fullscreen aan? Dan nu meteen weer fullscreen
            if (Settings.data.fullscreen) Settings.setFullscreen(true);
            Menu.open('main');
            Game.setState('menu');
        }

        // Vleermuizen en mist bewegen
        for (const b of this.bats) {
            b.x += b.speed * dt;
            if (b.x > W + 10) {
                b.x = -10;
                b.y = rand(55, 95);
            }
        }
        for (const f of this.fog) {
            f.x += f.speed * dt;
            if (f.x > W) f.x = -f.w;
        }

        // Bliksem
        this.lightning = Math.max(0, this.lightning - dt);
        this.nextLightning -= dt;
        if (this.nextLightning <= 0) {
            this.strike();
            this.nextLightning = rand(3, 7);
        }
    },

    strike() {
        this.lightning = 0.25;
        // Zigzag van boven naar de heuvels
        let x = rand(40, W - 40);
        this.bolt = [];
        for (let y = 0; y < 110; y += randInt(6, 12)) {
            this.bolt.push({ x, y });
            x += randInt(-8, 8);
        }
        Sound.noise(0.6, 0.15); // donder (alleen hoorbaar na de eerste toets)
    },

    // ---------- Tekenen ----------

    draw(ctx) {
        ctx.drawImage(this.background, 0, 0);

        // Twinkelende sterren
        for (const s of this.stars) {
            if (Math.sin(this.time * 3 + s.phase) > 0.3) {
                ctx.fillStyle = '#c8c0e0';
                ctx.fillRect(s.x, s.y, 1, 1);
            }
        }

        // Bliksemschicht
        if (this.lightning > 0.1) {
            ctx.fillStyle = '#e8e0ff';
            for (let i = 0; i < this.bolt.length - 1; i++) {
                drawLine(ctx, this.bolt[i].x, this.bolt[i].y, this.bolt[i + 1].x, this.bolt[i + 1].y);
            }
        }

        // Vleermuizen (2 frames: vleugels omhoog/omlaag)
        ctx.fillStyle = '#0a0610';
        for (const b of this.bats) {
            const x = Math.round(b.x);
            const y = Math.round(b.y + Math.sin(this.time * 4 + b.wave) * 4);
            const up = Math.floor(this.time * 10 + b.wave) % 2 === 0;
            ctx.fillRect(x, y, 1, 2); // lijfje
            if (up) {
                ctx.fillRect(x - 3, y - 2, 1, 1); ctx.fillRect(x - 2, y - 1, 2, 1);
                ctx.fillRect(x + 3, y - 2, 1, 1); ctx.fillRect(x + 1, y - 1, 2, 1);
            } else {
                ctx.fillRect(x - 3, y + 1, 3, 1);
                ctx.fillRect(x + 1, y + 1, 3, 1);
            }
        }

        drawLogo(ctx, 16, this.time);

        this.drawHand(ctx, W / 2, 140);

        // Mist die langzaam voorbij drijft
        for (const f of this.fog) {
            ctx.fillStyle = 'rgba(150,130,170,0.10)';
            ctx.fillRect(Math.round(f.x), f.y, f.w, 4);
            ctx.fillRect(Math.round(f.x) + 6, f.y - 2, f.w - 12, 2);
        }

        this.drawBar(ctx);

        // Bliksemflits over het hele scherm
        if (this.lightning > 0) {
            ctx.fillStyle = `rgba(220,210,255,${this.lightning * 1.2})`;
            ctx.fillRect(0, 0, W, H);
        }
    },

    drawBar(ctx) {
        const barX = W / 2 - 70;
        const barY = 152;
        const fill = Math.floor(138 * this.progress);

        // Botten-kader
        ctx.fillStyle = '#141018';
        ctx.fillRect(barX - 2, barY - 2, 144, 11);
        ctx.fillStyle = '#d8d0b0';
        ctx.fillRect(barX - 1, barY - 1, 142, 9);
        ctx.fillStyle = '#a8a088';
        ctx.fillRect(barX - 1, barY + 7, 142, 1);
        // Bot-knobbels aan de uiteinden
        ctx.fillStyle = '#d8d0b0';
        ctx.fillRect(barX - 5, barY - 2, 4, 4);
        ctx.fillRect(barX - 5, barY + 4, 4, 4);
        ctx.fillRect(barX + 141, barY - 2, 4, 4);
        ctx.fillRect(barX + 141, barY + 4, 4, 4);

        // Binnenkant + bloed
        ctx.fillStyle = '#1a0a0a';
        ctx.fillRect(barX, barY, 140, 7);
        ctx.fillStyle = '#8b0000';
        ctx.fillRect(barX + 1, barY + 1, fill, 5);
        ctx.fillStyle = '#d02020';
        ctx.fillRect(barX + 1, barY + 1, fill, 2);
        // Druppels onder het bloed
        for (let i = 8; i < fill; i += 23) {
            const len = 1 + Math.floor(((this.time * 2 + i) % 3));
            ctx.fillStyle = '#8b0000';
            ctx.fillRect(barX + i, barY + 8, 1, len);
        }

        if (!this.done) {
            const tip = this.TIPS[Math.min(this.TIPS.length - 1, Math.floor(this.progress * this.TIPS.length))];
            const dots = '.'.repeat(Math.floor(this.time * 3) % 4);
            drawText(ctx, tip + dots, barX, barY + 14, '#9a90b0');
            drawText(ctx, Math.floor(this.progress * 100) + '%', barX + 140, barY + 14, '#d02020', 1, 'right');
        } else if (Math.floor(this.time * 2) % 2 === 0) {
            drawText(ctx, 'DRUK OP START', W / 2, barY + 14, '#ffe680', 1, 'center');
        }
    },

    // Een zombiehand die omhoog komt naarmate het laden vordert, uit een vers graf
    drawHand(ctx, cx, groundY) {
        const rise = Math.floor(this.progress * 22);
        const top = groundY - rise;
        // Trillen tijdens het omhoog klauwen, zwaaien als hij klaar is
        const x = this.done ? cx + Math.round(Math.sin(this.time * 4) * 1.5) : cx + (Math.random() < 0.15 ? randInt(-1, 1) : 0);

        // Grafsteen achter de hand
        ctx.fillStyle = '#141018';
        ctx.fillRect(cx - 12, groundY - 28, 24, 28);
        ctx.fillRect(cx - 10, groundY - 30, 20, 2);
        ctx.fillStyle = '#5a5660';
        ctx.fillRect(cx - 11, groundY - 27, 22, 27);
        ctx.fillRect(cx - 9, groundY - 29, 18, 2);
        ctx.fillStyle = '#6e6a76';
        ctx.fillRect(cx - 11, groundY - 27, 2, 27);
        drawText(ctx, 'RIP', cx, groundY - 23, '#2e2a34', 1, 'center');
        ctx.fillStyle = '#3e5a2a'; // mos
        ctx.fillRect(cx + 5, groundY - 6, 6, 6);
        ctx.fillRect(cx - 11, groundY - 4, 4, 4);

        // De hand (outline eerst, dan de kleur)
        const parts = [
            [-3, 4, 7, 4],  // handpalm
            [-2, 8, 5, 20], // arm
            [-3, 0, 1, 4],  // vingers
            [-1, -1, 1, 5],
            [1, 0, 1, 4],
            [3, 1, 1, 3],
            [4, 5, 1, 2],   // duim
        ];
        ctx.fillStyle = '#141018';
        for (const [px, py, w, h] of parts) ctx.fillRect(x + px - 1, top + py - 1, w + 2, h + 2);
        ctx.fillStyle = '#5a8a3c';
        for (const [px, py, w, h] of parts) ctx.fillRect(x + px, top + py, w, h);
        ctx.fillStyle = '#44682d';
        ctx.fillRect(x + 1, top + 8, 2, 20); // schaduw op de arm
        ctx.fillStyle = '#8b0000';
        ctx.fillRect(x - 1, top + 10, 2, 2); // wond

        // Grond voor de hand langs, zodat de rest van de arm onder de grond zit
        ctx.fillStyle = '#0e0a0c';
        ctx.fillRect(0, groundY, W, H - groundY);
        // Hoopje omgewoelde aarde
        ctx.fillStyle = '#3a2a1a';
        ctx.fillRect(cx - 16, groundY - 1, 32, 3);
        ctx.fillRect(cx - 11, groundY - 3, 22, 2);
        ctx.fillStyle = '#4a3622';
        ctx.fillRect(cx - 8, groundY - 3, 6, 1);
        ctx.fillRect(cx + 4, groundY - 2, 5, 1);
    },

    // ---------- Stilstaande achtergrond (1x) ----------

    makeBackground() {
        const canvas = document.createElement('canvas');
        canvas.width = W;
        canvas.height = H;
        const g = canvas.getContext('2d');

        // Lucht in banden, van donker naar paars (retro, geen vloeiend verloop)
        const sky = ['#07040c', '#0b0614', '#10081c', '#160b24', '#1d0f2c', '#251334', '#2e183c'];
        sky.forEach((color, i) => {
            g.fillStyle = color;
            g.fillRect(0, i * 18, W, 18);
        });

        // Maan met gloed en kraters
        const mx = 268;
        const my = 46;
        g.fillStyle = 'rgba(220,210,170,0.06)';
        fillCircle(g, mx, my, 24, 'rgba(220,210,170,0.06)');
        fillCircle(g, mx, my, 19, 'rgba(220,210,170,0.08)');
        fillCircle(g, mx, my, 15, '#e8e0c0');
        fillCircle(g, mx + 3, my + 2, 13, '#d8d0b0');
        fillCircle(g, mx - 5, my - 4, 3, '#c4bc9c');
        fillCircle(g, mx + 6, my + 5, 2, '#c4bc9c');
        fillCircle(g, mx + 2, my - 8, 2, '#c4bc9c');
        // Wolk voor de maan langs
        g.fillStyle = '#1d0f2c';
        g.fillRect(mx - 30, my + 6, 46, 3);
        g.fillRect(mx - 22, my + 3, 26, 3);

        // Heuvels in de verte (twee lagen)
        for (let x = 0; x < W; x++) {
            const far = 112 + Math.round(Math.sin(x * 0.02) * 6 + Math.sin(x * 0.05) * 3);
            g.fillStyle = '#1a0f22';
            g.fillRect(x, far, 1, H - far);
            const near = 124 + Math.round(Math.sin(x * 0.03 + 2) * 5 + Math.sin(x * 0.09) * 2);
            g.fillStyle = '#110a16';
            g.fillRect(x, near, 1, H - near);
        }

        // Grafstenen en kruizen als silhouet
        g.fillStyle = '#0a0610';
        for (const [x, type] of [[60, 0], [84, 1], [112, 0], [205, 1], [228, 0], [250, 0], [292, 1]]) {
            const base = 126 + Math.round(Math.sin(x * 0.03 + 2) * 5);
            if (type === 0) {
                g.fillRect(x - 3, base - 9, 7, 10);
                g.fillRect(x - 2, base - 10, 5, 1);
            } else {
                g.fillRect(x, base - 11, 2, 12);
                g.fillRect(x - 3, base - 8, 8, 2);
            }
        }

        // Dode bomen
        g.fillStyle = '#0a0610';
        this.drawTree(g, 26, 132, 34);
        this.drawTree(g, 300, 130, 28);
        this.drawTree(g, 160 - 70, 124, 16);

        return canvas;
    },

    // Een boom: een stam die zich steeds in twee kleinere takken splitst
    drawTree(g, x, y, length) {
        const branch = (bx, by, angle, len, depth) => {
            const ex = bx + Math.cos(angle) * len;
            const ey = by + Math.sin(angle) * len;
            drawLine(g, bx, by, ex, ey, depth > 3 ? 3 : depth > 1 ? 2 : 1);
            if (depth > 0) {
                branch(ex, ey, angle - rand(0.3, 0.7), len * rand(0.55, 0.75), depth - 1);
                branch(ex, ey, angle + rand(0.3, 0.7), len * rand(0.55, 0.75), depth - 1);
            }
        };
        branch(x, y, -Math.PI / 2 + rand(-0.1, 0.1), length * 0.45, 4);
    },
};

// Lijn van pixels tussen twee punten (dikte in pixels)
function drawLine(ctx, x1, y1, x2, y2, size = 1) {
    const steps = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1)));
    for (let i = 0; i <= steps; i++) {
        const x = Math.round(x1 + ((x2 - x1) * i) / steps);
        const y = Math.round(y1 + ((y2 - y1) * i) / steps);
        ctx.fillRect(x - Math.floor(size / 2), y, size, size);
    }
}
