// Instellingen van de speler (opties + uiterlijk), bewaard in localStorage.
const Settings = {
    KEY: 'zomboidSettings',
    data: null,

    defaults() {
        return {
            volume: 7,      // 0 t/m 10
            shake: true,    // screen shake aan/uit
            gore: 1,        // index in CONFIG.GORE
            fullscreen: false,
            look: {
                p1: { shirt: 0, skin: 0, hair: 0, hat: 0 },
                p2: { shirt: 1, skin: 1, hair: 1, hat: 1 },
            },
        };
    },

    load() {
        try {
            const saved = JSON.parse(localStorage.getItem(this.KEY));
            // Opgeslagen waarden over de standaardwaarden heen leggen
            this.data = Object.assign(this.defaults(), saved || {});
        } catch {
            this.data = this.defaults();
        }
    },

    save() {
        localStorage.setItem(this.KEY, JSON.stringify(this.data));
    },

    // Fullscreen aan/uit. Browsers staan dit alleen toe vlak na een toetsaanslag,
    // en dat is altijd zo, want je bedient het menu met de knoppen.
    setFullscreen(on) {
        this.data.fullscreen = on;
        this.save();
        if (on && !document.fullscreenElement) {
            const el = document.documentElement;
            if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
        } else if (!on && document.fullscreenElement) {
            document.exitFullscreen().catch(() => {});
        }
    },

    isFullscreen() {
        return !!document.fullscreenElement;
    },

    gore() {
        return CONFIG.GORE[this.data.gore];
    },
};
