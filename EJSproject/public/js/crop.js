document.addEventListener("DOMContentLoaded", () => {

    const form = document.querySelector("form");
    const button = document.querySelector(".btn");

    const inputs = document.querySelectorAll(
        "input[type='number']"
    );


    // ===============================
    // Form Validation
    // ===============================

    form.addEventListener("submit", (e) => {

        let valid = true;


        inputs.forEach(input => {

            if(input.value.trim() === ""){
                valid = false;
                input.style.border = "2px solid red";
            }
            else{
                input.style.border = "";
            }

        });


        if(!valid){

            e.preventDefault();

            alert(
                "Please fill all crop details"
            );

            return;
        }


        // Show Loading State

        button.innerHTML = `
            <i class="fa-solid fa-spinner fa-spin"></i>
            Analyzing...
        `;


        button.disabled = true;

    });



    // ===============================
    // Remove red border while typing
    // ===============================

    inputs.forEach(input=>{

        input.addEventListener("input",()=>{

            input.style.border="";

        });

    });



    // ===============================
    // Scroll to Prediction Result
    // ===============================


    const predictionBox =
        document.getElementById(
            "predictionResult"
        );


    if(predictionBox){

        const resultText =
        predictionBox.innerText.trim();


        if(
            resultText &&
            !resultText.includes(
            "Your AI prediction result"
            )
        ){

            setTimeout(()=>{

                predictionBox.scrollIntoView({
                    behavior:"smooth",
                    block:"center"
                });


            },500);

        }

    }


});