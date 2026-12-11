
const API_URL = "http://127.0.0.1:8000";

document.addEventListener("DOMContentLoaded", function () {
    const loginForm = document.getElementById("loginForm");
    const loginMessage = document.getElementById("loginMessage");

    if (!loginForm) return;

    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const username = document.getElementById("username").value.trim();
        const password = document.getElementById("password").value;

        loginMessage.textContent = "Logging in...";

        try {
            const response = await fetch(`${API_URL}/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    username: username,
                    password: password
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    typeof data.detail === "string"
                        ? data.detail
                        : "Invalid username or password."
                );
            }

            localStorage.setItem("access_token", data.access_token);
            localStorage.setItem("token_type", data.token_type);
            localStorage.setItem("username", data.username);
            localStorage.setItem("role", data.role);

            const role = data.role.toLowerCase();

            if (role === "admin") {
                window.location.href = "admin.html";
            } else if (role === "student") {
                // We will set the correct student dashboard filename.
                window.location.href = "student.html";
            } else {
                localStorage.removeItem("access_token");
                localStorage.removeItem("token_type");
                localStorage.removeItem("username");
                localStorage.removeItem("role");

                throw new Error("Invalid user role.");
            }

        } catch (error) {
            console.error("Login error:", error);
            loginMessage.textContent = error.message;
        }
    });
});
