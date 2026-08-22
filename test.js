const game = {
    life: 20
};

const lifeDisplay = document.getElementById("lifePoints");
const minusButton = document.getElementById("minusLife");

// Schreibe eine Funktion reduceLife(amount)
// Ziehe amount von game.life ab
// Aktualisiere danach lifeDisplay
// Verbinde minusButton per addEventListener
// Beim Klick sollen 2 Leben abgezogen werden

const reduceLife = (amount) => {
    game.life = game.life - amount;
    lifeDisplay.textContent = game.life;
    return game.life;
};

minusButton.addEventListener("click", () => {
    reduceLife(2);
});