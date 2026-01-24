const display = document.getElementById("display");
const operators = ["+", "-", "*", "/"];

function appendToDisplay(input) {
    if (display.value === "Error") {
        if (!isNaN(input) || input === ".") {
            display.value = input;
            return;
        } else return;
    }
    const lastChar = display.value.slice(-1);
    if (operators.includes(lastChar) && operators.includes(input)) return;
    display.value += input;
}

function clearDisplay() {
    display.value = "";
}

function calculate() {
    try {
        display.value = eval(display.value);
    } catch {
        display.value = "Error";
    }
}

function backspace() {
    if (display.value === "Error") display.value = "";
    else display.value = display.value.slice(0, -1);
}

// Keyboard support (physical keyboards only)
document.addEventListener("keydown", (e) => {
    const allowedKeys = "0123456789+-*/.";
    if (allowedKeys.includes(e.key)) appendToDisplay(e.key);
    if (e.key === "Enter") calculate();
    if (e.key === "Backspace") backspace();
});
