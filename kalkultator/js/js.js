let outputCislo = "";
let cislo1;
let operator;
let cislo2; 

function addValue(cislo = '') {
    if (!isOperator(cislo)) {
        if (cislo === '=') {
            cislo2 = Number(outputCislo);
            outputCislo = "";
            outputCislo = calculate(cislo1, operator, cislo2);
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
    return eval(c1 + op + c2);
}