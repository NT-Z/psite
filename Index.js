// calculator code

const display = document.getElementById("display");

function appendToDisplay(input){
    display.value += input

}
// carefull for capitalisation 
function cleardisplay(){
    display.value = "";
}

function calculate(){
    try{

    
    display.value = eval(display.value);
    }
    catch(error){
        display.value = "ERROR"
    }
}