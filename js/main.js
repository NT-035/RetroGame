// Startpunt: canvas klaarzetten en de game-loop draaien.
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

// Canvas zo groot mogelijk maken, maar alleen met hele getallen (2x, 3x, 4x...)
// zodat elke pixel even groot blijft.
function resize() {
    const scale = Math.max(1, Math.floor(Math.min(window.innerWidth / CONFIG.WIDTH, window.innerHeight / CONFIG.HEIGHT)));
    canvas.style.width = CONFIG.WIDTH * scale + 'px';
    canvas.style.height = CONFIG.HEIGHT * scale + 'px';
}
window.addEventListener('resize', resize);
resize();

Settings.load(); // eerst, want de rest gebruikt de instellingen
Input.init();
Gore.init();
Menu.init();
Loading.init();

// De game-loop: elke frame eerst input lezen, dan logica updaten, dan tekenen.
// dt = tijd sinds de vorige frame in seconden, zodat de game op elke
// schermsnelheid (60Hz, 144Hz) even snel loopt.
let lastTime = performance.now();

function loop(now) {
    const dt = Math.min((now - lastTime) / 1000, 1 / 20); // max, voor als het tabblad even weg was
    lastTime = now;

    Input.update();
    Game.update(dt);
    Game.draw(ctx);

    requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
