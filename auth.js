
document.addEventListener("DOMContentLoaded", () => {
    const regForm = document.getElementById("registerForm");
    const loginForm = document.getElementById("loginForm");

    // Password Rule
    const passwordRegex = /^(?=.*[A-Z])(?=.*[!@#$%^&*]).{8,}$/;

    /* =====================
       REGISTRATION
    ====================== */
    if (regForm) {
        regForm.addEventListener("submit", (e) => {
            e.preventDefault();

            const name = regForm.regName.value.trim();
            const email = regForm.regEmail.value.trim();
            const password = regForm.regPassword.value;

            if (!passwordRegex.test(password)) {
                alert(
                    "Password must have:\n• Min 8 characters\n• 1 Capital letter\n• 1 Special character"
                );
                return;
            }

            const user = { name, email, password };
            localStorage.setItem("user", JSON.stringify(user));

            alert("Registration successful!");
            window.location.href = "index.html";
        });
    }

    /* =====================
       LOGIN
    ====================== */
    if (loginForm) {
        loginForm.addEventListener("submit", (e) => {
            e.preventDefault();

            const savedUser = JSON.parse(localStorage.getItem("user"));
            const email = loginForm.loginEmail.value.trim();
            const password = loginForm.loginPassword.value;

            if (savedUser && savedUser.email === email && savedUser.password === password) {
                alert("Login successful!");
                window.location.href = "home.html";
            } else {
                alert("Invalid email or password!");
            }
        });
    }
});

