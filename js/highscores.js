// Top 10 highscores, bewaard in localStorage (blijft staan na herladen).
const Highscores = {
    KEY: 'zomboidScores',
    MAX: 10,

    load() {
        try {
            return JSON.parse(localStorage.getItem(this.KEY)) || [];
        } catch {
            return [];
        }
    },

    save(list) {
        localStorage.setItem(this.KEY, JSON.stringify(list));
    },

    // Komt deze score in de top 10?
    qualifies(score) {
        const list = this.load();
        return score > 0 && (list.length < this.MAX || score > list[list.length - 1].score);
    },

    // Voegt een score toe en geeft terug op welke plek hij staat (0 = eerste)
    add(name, score, wave) {
        const entry = { name, score, wave };
        const list = this.load();
        list.push(entry);
        list.sort((a, b) => b.score - a.score); // hoogste eerst
        this.save(list.slice(0, this.MAX));
        return list.indexOf(entry);
    },

    clear() {
        localStorage.removeItem(this.KEY);
    },
};
