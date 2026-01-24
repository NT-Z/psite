const display = document.getElementById("display");
const operators = ["+", "-", "*", "/"];

// Append input to display
function appendToDisplay(input) {
    if (display.value === "Error") {
        if (!isNaN(input) || input === ".") {
            display.value = input;
        } else return;
    } else {
        const lastChar = display.value.slice(-1);
        if (operators.includes(lastChar) && operators.includes(input)) return;
        display.value += input;
    }

    // Scroll to the right whenever input changes
    display.scrollLeft = display.scrollWidth;
}

// Clear display
function clearDisplay() {
    display.value = "";
}

// Calculate
function calculate() {
    try {
        display.value = eval(display.value);
    } catch {
        display.value = "Error";
    }
    display.scrollLeft = display.scrollWidth;
}

// Backspace
function backspace() {
    if (display.value === "Error") display.value = "";
    else display.value = display.value.slice(0, -1);

    display.scrollLeft = display.scrollWidth;
}

// Function to trigger button "active" effect
function pressButtonEffect(key) {
    let button;

    // Map keys to buttons
    if (key === "Enter") button = document.querySelector("#keys button:nth-child(15)"); // "=" button
    else if (key === "Backspace") button = document.querySelector(".operator-btn-C"); // "C" button
    else button = Array.from(document.querySelectorAll("#keys button")).find(
        btn => btn.textContent === key
    );

    if (!button) return;

    button.classList.add("active"); // Add temporary active class
    setTimeout(() => {
        button.classList.remove("active");
    }, 150);
}

// Keyboard support
document.addEventListener("keydown", (e) => {
    const allowedKeys = "0123456789+-*/.";
    if (allowedKeys.includes(e.key)) {
        appendToDisplay(e.key);
        pressButtonEffect(e.key);
    }
    if (e.key === "Enter") {
        calculate();
        pressButtonEffect("Enter");
    }
    if (e.key === "Backspace") {
        backspace();
        pressButtonEffect("Backspace");
    }
});

