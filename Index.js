// Get the display element
const display = document.getElementById("display");

// List of operators
const operators = ["+", "-", "*", "/"];

// Append input to display
function appendToDisplay(input) {
    // If display shows "Error" and user presses a number or decimal, reset
    if (display.value === "Error") {
        if (!isNaN(input) || input === ".") {
            display.value = input;
            return;
        } else {
            return; // ignore operators after error
        }
    }

    // Prevent double operators
    const lastChar = display.value.slice(-1);
    if (operators.includes(lastChar) && operators.includes(input)) {
        return;
    }

    display.value += input;
}

// Clear display
function clearDisplay() {
    display.value = "";
}

// Calculate the expression
function calculate() {
    try {
        // Evaluate the expression
        display.value = eval(display.value);
    } catch {
        display.value = "Error";
    }
}

// Backspace function
function backspace() {
    if (display.value === "Error") {
        display.value = "";
    } else {
        display.value = display.value.slice(0, -1);
    }
}

// ------------------- Keyboard support -------------------
// Works only with physical keyboards, no virtual keyboard on mobile
document.addEventListener("keydown", (e) => {
    const allowedKeys = "0123456789+-*/.";

    if (allowedKeys.includes(e.key)) {
        appendToDisplay(e.key);
    }

    if (e.key === "Enter") {
        calculate();
    }

    if (e.key === "Backspace") {
        backspace();
    }
});
