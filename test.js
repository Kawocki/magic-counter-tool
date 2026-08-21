const player = {
    name: "Jace",
    life: 20,
    poison: 0
};

console.log(player.life);

player.life = player.life - 3;

console.log(player.life);

player.poison = player.poison + 2;


const takeDMG = (player, damage) => {
    player.life = player.life - damage;
    return player.life;
};

const result = takeDMG(player, 5);
console.log(result);

const healPlayer = (player, amount) => {
    player.life = player.life + amount;
    return player.life;
};
const healing = healPlayer(player, 4);

const addPoison = (player, amount) => {
    player.poison = player.poison + amount;
    if (player.poison >= 10) {
        return "Du bist TOT!" }
        else {
            return player.poison;
        };
};

const addPoison = addPoison(player, 20);