let outputCislo = "";
let cislo1;
let operator;
let cislo2; 

function addValue(cislo = '') {
    if (!isOperator(cislo)) {
        if (cislo === '=') {
            if (!operator) return;   // nothing to calculate yet
            cislo2 = Number(outputCislo);
            outputCislo = String(calculate(cislo1, operator, cislo2));
            operator = '';           // so pressing = again doesn't reuse the old one
        }

        else if (cislo === "negative") {
            outputCislo = '-' + outputCislo;
        }

        else {
            outputCislo += cislo;
        }
    }

    else if (isOperator(cislo)) {
        cislo1 = Number(outputCislo);
        operator = cislo;
        outputCislo = "";
    }

    console.log(outputCislo);
    console.log(cislo1, operator, cislo2);
    document.getElementById("display").textContent = outputCislo;
}

function isOperator(cislo = '') {
    let operatory = ['+', '-', '*', '/']

    for (let i = 0; i < operatory.length; i++) {
        if (cislo === operatory[i]) {
            return true;
        }
    }

    return false;
}

function calculate(c1, op, c2) {
    console.log(eval(c1 + op + c2));
    return eval(c1 + " " + op + " " + c2);
}

function clearAll() {
    outputCislo = "";
    cislo1 = 0;
    cislo2 = 0;
    operator = '';
    updateDisplay();
}

function updateDisplay() {
    document.getElementById("display").textContent = outputCislo || "0";
}

function percent() {
    cislo2 = (cislo1 / 100) * Number(outputCislo);
    outputCislo = String(calculate(cislo1, operator, cislo2));
    updateDisplay();
}

function removeLast() {
    outputCislo = outputCislo.slice(0, -1);
    updateDisplay();
}

function oneOverX() {
    outputCislo = String(1 / Number(outputCislo));
    updateDisplay();
}

function square() {
    outputCislo = String(Number(outputCislo)**2);
    updateDisplay();
}

function root() {
    outputCislo = String(Math.sqrt(Number(outputCislo)));
    updateDisplay();
}

function shuffle() {
    const items = [...document.querySelector('.input').children];
    const orders = items.map((_, i) => i);

    for (let i = orders.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [orders[i], orders[j]] = [orders[j], orders[i]];
    }

    items.forEach((el, i) => el.style.order = orders[i]);
}

document.addEventListener('click', (e) => {
    if (e.target.tagName === 'BUTTON') shuffle();
});