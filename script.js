
// ==========================================
// 1. BACKEND URL
// ==========================================

const API_URL = "http://127.0.0.1:8000";

let allStudents = [];


// ==========================================
// 2. COMMON FUNCTIONS
// ==========================================

function getToken() {
    return localStorage.getItem("access_token");
}

function getHeaders() {
    return {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${getToken()}`
    };
}

async function getResponseData(response) {
    return await response.json();
}


// ==========================================
// 3. LOGIN
// ==========================================

const loginForm = document.getElementById("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const username = document.getElementById("username").value;
        const password = document.getElementById("password").value;
        const message = document.getElementById("loginMessage");

        message.textContent = "Checking login details...";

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

            const data = await getResponseData(response);

            if (!response.ok) {

                message.textContent = data.detail || "Login failed";

                return;

            }

            localStorage.setItem("access_token", data.access_token);
            localStorage.setItem("role", data.role);
            localStorage.setItem("username", data.username);

            if (data.role === "admin") {

                window.location.href = "admin.html";

            }
            else if (data.role === "student") {

                window.location.href = "student.html";

            }
            else {

                message.textContent = "Invalid user role";

            }

        }
        catch (error) {

            message.textContent = "Cannot connect to backend";

            console.error(error);

        }

    });

}


// ==========================================
// 4. LOGOUT
// ==========================================

function logout() {

    localStorage.removeItem("access_token");
    localStorage.removeItem("role");
    localStorage.removeItem("username");

    window.location.href = "login.html";

}


// ==========================================
// 5. ADMIN PAGE AUTHENTICATION
// ==========================================

const studentForm = document.getElementById("studentForm");

if (studentForm) {

    if (!getToken() || localStorage.getItem("role") !== "admin") {

        window.location.href = "login.html";

    }
    else {

        loadStudents();

    }

}


// ==========================================
// 6. ADD NEW STUDENT
// ==========================================

if (studentForm) {

    studentForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const message = document.getElementById("studentMessage");

        const studentData = {

            username: document.getElementById("newUsername").value,
            password: document.getElementById("newPassword").value,
            email: document.getElementById("newEmail").value,
            roll_number: document.getElementById("rollNumber").value,
            student_name: document.getElementById("studentName").value,
            department: document.getElementById("department").value,
            year: Number(document.getElementById("year").value),
            phone: document.getElementById("phone").value || null,
            address: document.getElementById("address").value || null

        };

        try {

            const response = await fetch(`${API_URL}/students`, {

                method: "POST",

                headers: getHeaders(),

                body: JSON.stringify(studentData)

            });

            const data = await getResponseData(response);

            if (!response.ok) {

                message.textContent = data.detail || "Unable to add student";

                return;

            }

            showSuccessModal("Student added successfully!");

            studentForm.reset();

            message.textContent = "";

            await loadStudents();

        }
        catch (error) {

            message.textContent = "Unable to connect to backend";

            console.error(error);

        }

    });

}


// ==========================================
// 7. LOAD STUDENT RECORDS
// ==========================================

async function loadStudents() {

    const tableBody = document.getElementById("studentTableBody");

    if (!tableBody) return;

    tableBody.innerHTML =
        "<tr><td colspan='7'>Loading records...</td></tr>";

    try {

        const response = await fetch(`${API_URL}/students`, {

            method: "GET",

            headers: getHeaders()

        });

        const data = await getResponseData(response);

        if (!response.ok) {

            tableBody.innerHTML =
                `<tr><td colspan="7">${data.detail || "Unable to load records"}</td></tr>`;

            return;

        }

        allStudents = Array.isArray(data) ? data : [];

        displayStudents(allStudents);

        updateDashboardStats(allStudents);

    }
    catch (error) {

        tableBody.innerHTML =
            "<tr><td colspan='7'>Cannot connect to backend</td></tr>";

        console.error(error);

    }

}


// ==========================================
// 8. ADMIN DASHBOARD STATISTICS
// ==========================================

function updateDashboardStats(students) {

    const totalStudents = document.getElementById("totalStudents");

    const totalDepartments = document.getElementById("totalDepartments");

    const totalYears = document.getElementById("totalYears");

    if (!totalStudents) return;

    totalStudents.textContent = students.length;

    const departments = new Set(

        students
            .map(student => student.department)
            .filter(department => department)
            .map(department => String(department).trim().toLowerCase())

    );

    if (totalDepartments) {

        totalDepartments.textContent = departments.size;

    }

    const years = new Set(

        students
            .map(student => student.year)
            .filter(year => year !== null && year !== undefined && year !== "")

    );

    if (totalYears) {

        totalYears.textContent = years.size;

    }

}


// ==========================================
// 9. DISPLAY STUDENT RECORDS
// ==========================================

function displayStudents(students) {

    const tableBody = document.getElementById("studentTableBody");

    if (!tableBody) return;

    tableBody.innerHTML = "";

    if (students.length === 0) {

        tableBody.innerHTML =
            "<tr><td colspan='7'>No student records found</td></tr>";

        return;

    }

    students.forEach(function(student) {

        const row = document.createElement("tr");

        const values = [

            student.student_id,
            student.roll_number,
            student.student_name,
            student.email,
            student.department,
            student.year

        ];

        values.forEach(function(value) {

            const cell = document.createElement("td");

            cell.textContent = value ?? "-";

            row.appendChild(cell);

        });

        const actionCell = document.createElement("td");

        const editButton = document.createElement("button");

        editButton.textContent = "Edit";

        editButton.type = "button";

        editButton.addEventListener("click", function() {

            updateStudent(student.student_id);

        });

        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";

        deleteButton.type = "button";

        deleteButton.style.background = "#d93636";

        deleteButton.addEventListener("click", function() {

            deleteStudent(student.student_id);

        });

        actionCell.appendChild(editButton);

        actionCell.appendChild(deleteButton);

        row.appendChild(actionCell);

        tableBody.appendChild(row);

    });

}


// ==========================================
// 10. SEARCH STUDENTS
// ==========================================

const searchInput = document.getElementById("searchStudent");

if (searchInput) {

    searchInput.addEventListener("input", function() {

        const searchValue = searchInput.value.toLowerCase().trim();

        const filteredStudents = allStudents.filter(function(student) {

            const name = String(student.student_name || "").toLowerCase();

            const rollNumber = String(student.roll_number || "").toLowerCase();

            return (
                name.includes(searchValue) ||
                rollNumber.includes(searchValue)
            );

        });

        displayStudents(filteredStudents);

    });

}


// ==========================================
// 11. UPDATE STUDENT
// ==========================================

async function updateStudent(studentId) {

    const student = allStudents.find(

        item => item.student_id === studentId

    );

    if (!student) return;

    const newName = prompt(
        "Enter student name:",
        student.student_name
    );

    if (newName === null) return;

    const newDepartment = prompt(
        "Enter department:",
        student.department
    );

    if (newDepartment === null) return;

    const newYear = prompt(
        "Enter year:",
        student.year
    );

    if (newYear === null) return;

    if (
        !newName.trim() ||
        !newDepartment.trim() ||
        !Number.isInteger(Number(newYear)) ||
        Number(newYear) < 1 ||
        Number(newYear) > 10
    ) {

        alert("Please enter valid student details.");

        return;

    }

    const updateData = {

        student_name: newName.trim(),

        department: newDepartment.trim(),

        year: Number(newYear)

    };

    try {

        const response = await fetch(
            `${API_URL}/students/${studentId}`,
            {

                method: "PUT",

                headers: getHeaders(),

                body: JSON.stringify(updateData)

            }
        );

        const data = await getResponseData(response);

        if (!response.ok) {

            alert(data.detail || "Unable to update student");

            return;

        }

        alert("Student updated successfully!");

        await loadStudents();

    }
    catch (error) {

        alert("Cannot connect to backend");

        console.error(error);

    }

}


// ==========================================
// 12. DELETE STUDENT
// ==========================================

async function deleteStudent(studentId) {

    const confirmation = confirm(
        "Are you sure you want to delete this student?"
    );

    if (!confirmation) return;

    try {

        const response = await fetch(
            `${API_URL}/students/${studentId}`,
            {

                method: "DELETE",

                headers: getHeaders()

            }
        );

        const data = await getResponseData(response);

        if (!response.ok) {

            alert(data.detail || "Unable to delete student");

            return;

        }

        alert("Student deleted successfully!");

        await loadStudents();

    }
    catch (error) {

        alert("Cannot connect to backend");

        console.error(error);

    }

}


// ==========================================
// 13. STUDENT - VIEW OWN PROFILE
// ==========================================

async function loadMyProfile() {

    const profile = document.getElementById("profileDetails");

    if (!profile) return;

    const token = getToken();

    const role = localStorage.getItem("role");

    if (!token || role !== "student") {

        window.location.href = "login.html";

        return;

    }

    try {

        const response = await fetch(`${API_URL}/students/me`, {

            method: "GET",

            headers: getHeaders()

        });

        const data = await getResponseData(response);

        if (!response.ok) {

            profile.textContent =
                data.detail || "Unable to load profile";

            return;

        }


        // ==================================
        // UPDATE STUDENT WELCOME MESSAGE
        // ==================================

        const welcomeName = document.getElementById("welcomeName");

        if (welcomeName) {

            welcomeName.textContent = data.student_name || "Student";

        }


        // ==================================
        // UPDATE ACADEMIC OVERVIEW CARDS
        // ==================================

        const summaryStudentId =
            document.getElementById("summaryStudentId");

        const summaryDepartment =
            document.getElementById("summaryDepartment");

        const summaryYear =
            document.getElementById("summaryYear");


        if (summaryStudentId) {

            summaryStudentId.textContent = data.student_id ?? "-";

        }

        if (summaryDepartment) {

            summaryDepartment.textContent = data.department || "-";

        }

        if (summaryYear) {

            summaryYear.textContent = data.year ?? "-";

        }


        // ==================================
        // DISPLAY STUDENT PROFILE
        // ==================================

        profile.innerHTML = "";

        const fields = [

            ["Student ID", data.student_id],
            ["Roll Number", data.roll_number],
            ["Name", data.student_name],
            ["Email", data.email],
            ["Department", data.department],
            ["Year", data.year],
            ["Phone", data.phone || "-"],
            ["Address", data.address || "-"]

        ];

        fields.forEach(function(field) {

            const item = document.createElement("div");

            item.className = "profile-item";

            const label = document.createElement("strong");

            label.textContent = field[0];

            const value = document.createElement("span");

            value.textContent = field[1] ?? "-";

            item.appendChild(label);

            item.appendChild(value);

            profile.appendChild(item);

        });

    }
    catch (error) {

        profile.textContent = "Cannot connect to backend";

        console.error(error);

    }

}


// ==========================================
// 14. LOAD STUDENT PROFILE WHEN REQUIRED
// ==========================================

loadMyProfile();
