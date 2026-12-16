// Kleine hulpfuncties die overal in de game gebruikt worden.

// Willekeurig kommagetal tussen min en max
const rand = (min, max) => Math.random() * (max - min) + min;

// Willekeurig heel getal tussen min en max (allebei inclusief)
const randInt = (min, max) => Math.floor(rand(min, max + 1));

// Willekeurig element uit een array
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// Houdt een waarde tussen min en max
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

// Door een lijst bladeren: na de laatste kom je weer bij de eerste
const cycle = (index, step, length) => (index + step + length) % length;

// Afstand tussen twee objecten met x en y (stelling van Pythagoras)
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Botsing tussen twee cirkels: raken ze elkaar?
const circlesTouch = (a, b) => dist(a, b) < a.radius + b.radius;
