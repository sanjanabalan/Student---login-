
// ==========================================
// 1. BACKEND URL AND GLOBAL VARIABLES
// ==========================================

const API_URL = "http://127.0.0.1:8000";

let allStudents = [];
let attendanceStudents = [];
let editingStudentId = null;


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


function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}


async function apiRequest(endpoint, options = {}) {

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: {
            ...getHeaders(),
            ...(options.headers || {})
        }
    });

    const text = await response.text();

    let data = {};

    try {
        data = text ? JSON.parse(text) : {};
    } catch {
        data = { detail: text };
    }

    if (response.status === 401) {
        alert("Your session has expired. Please login again.");
        logout();
        throw new Error("Unauthorized");
    }

    if (!response.ok) {
        throw new Error(
            data.detail || `Request failed: ${response.status}`
        );
    }

    return data;
}


function showMessage(elementId, message, type = "success") {

    const element = document.getElementById(elementId);

    if (!element) return;

    element.innerHTML = `
        <p class="${type === "success" ? "success-message" : "error-message"}">
            ${escapeHTML(message)}
        </p>
    `;
}


function clearMessage(elementId) {

    const element = document.getElementById(elementId);

    if (element) {
        element.innerHTML = "";
    }
}


// ==========================================
// 3. SECTION NAVIGATION
// ==========================================

function showSection(sectionId, clickedElement = null) {

    document.querySelectorAll(".content-section").forEach(section => {
        section.classList.remove("active");
    });

    const selectedSection = document.getElementById(sectionId);

    if (selectedSection) {
        selectedSection.classList.add("active");
    }

    document.querySelectorAll(".nav-link").forEach(link => {
        link.classList.remove("active");
    });

    if (clickedElement) {
        clickedElement.classList.add("active");
    } else {

        const matchingLink = document.querySelector(
            `.nav-link[onclick*="'${sectionId}'"]`
        );

        if (matchingLink) {
            matchingLink.classList.add("active");
        }
    }

    const sidebar = document.getElementById("sidebar");

    if (sidebar) {
        sidebar.classList.remove("open");
    }

    if (sectionId === "student-records" ||
        sectionId === "dashboard") {

        loadStudents();
    }
}


// ==========================================
// 4. SIDEBAR MENU
// ==========================================

document.addEventListener("DOMContentLoaded", function () {

    const menuToggle = document.getElementById("menuToggle");
    const sidebar = document.getElementById("sidebar");
    const overlay = document.getElementById("sidebarOverlay");

    if (menuToggle && sidebar) {

        menuToggle.addEventListener("click", function () {

            sidebar.classList.toggle("open");

            if (overlay) {
                overlay.classList.toggle("active");
            }
        });
    }

    if (overlay) {

        overlay.addEventListener("click", function () {

            sidebar.classList.remove("open");
            overlay.classList.remove("active");

        });
    }

});


// ==========================================
// 5. AUTHENTICATION AND ADMIN DETAILS
// ==========================================

function checkAdminLogin() {

    const token = getToken();

    const role = (
        localStorage.getItem("role") || ""
    ).trim().toLowerCase();

    if (!token) {

        window.location.href = "login.html";

        return false;
    }

    if (role !== "admin") {

        alert("Access denied. Admin login required.");

        window.location.href = "login.html";

        return false;
    }

    return true;
}


function displayAdminName() {

    const adminUsername = document.getElementById("adminUsername");

    if (!adminUsername) return;

    const savedUsername = localStorage.getItem("username");

    if (savedUsername) {
        adminUsername.textContent = savedUsername;
    }
}


function logout() {

    localStorage.removeItem("access_token");
    localStorage.removeItem("token_type");
    localStorage.removeItem("username");
    localStorage.removeItem("role");

    window.location.href = "login.html";
}


// ==========================================
// 6. LOAD STUDENTS
// ==========================================

async function loadStudents() {

    try {

        const data = await apiRequest("/students");

        allStudents = Array.isArray(data)
            ? data
            : (data.students || data.items || []);

        displayStudents(allStudents);

        updateDashboardStatistics();

    } catch (error) {

        console.error("Error loading students:", error);

        const tbody = document.getElementById("studentTableBody");

        if (tbody) {

            tbody.innerHTML = `
                <tr>
                    <td colspan="9">
                        ${escapeHTML(error.message)}
                    </td>
                </tr>
            `;
        }
    }
}


// ==========================================
// 7. DISPLAY STUDENTS IN TABLE
// ==========================================

function displayStudents(students) {

    const tbody = document.getElementById("studentTableBody");

    if (!tbody) return;

    if (!students || students.length === 0) {

        tbody.innerHTML = `
            <tr>
                <td colspan="9">No students found.</td>
            </tr>
        `;

        return;
    }

    tbody.innerHTML = students.map((student, index) => {

        const id = student.student_id ?? student.id;

        return `
            <tr>

                <td>${index + 1}</td>

                <td>${escapeHTML(student.roll_number)}</td>

                <td>${escapeHTML(student.student_name)}</td>

                <td>${escapeHTML(student.email)}</td>

                <td>${escapeHTML(student.department)}</td>

                <td>${escapeHTML(student.year)}</td>

                <td>${escapeHTML(student.phone)}</td>

                <td>${escapeHTML(student.address)}</td>

                <td>

                    <button
                        class="edit-btn"
                        onclick="editStudent(${Number(id)})">

                        <i class="fas fa-edit"></i>

                    </button>

                    <button
                        class="delete-btn"
                        onclick="deleteStudent(${Number(id)})">

                        <i class="fas fa-trash"></i>

                    </button>

                </td>

            </tr>
        `;

    }).join("");
}


// ==========================================
// 8. DASHBOARD STATISTICS
// ==========================================

function updateDashboardStatistics() {

    const totalStudents = document.getElementById("totalStudents");

    const totalDepartments = document.getElementById("totalDepartments");

    const totalYears = document.getElementById("totalYears");

    const departments = new Set(
        allStudents.map(student => student.department).filter(Boolean)
    );

    const years = new Set(
        allStudents.map(student => student.year).filter(
            value => value !== null &&
                     value !== undefined &&
                     value !== ""
        )
    );

    if (totalStudents) {
        totalStudents.textContent = allStudents.length;
    }

    if (totalDepartments) {
        totalDepartments.textContent = departments.size;
    }

    if (totalYears) {
        totalYears.textContent = years.size;
    }
}


// ==========================================
// 9. ADD STUDENT
// ==========================================

document.addEventListener("DOMContentLoaded", function () {

    const studentForm = document.getElementById("studentForm");

    if (!studentForm) return;

    studentForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        clearMessage("studentMessage");

        const studentData = {

            username: document.getElementById("newUsername").value.trim(),

            password: document.getElementById("newPassword").value,

            email: document.getElementById("newEmail").value.trim(),

            roll_number: document.getElementById("rollNumber").value.trim(),

            student_name: document.getElementById("studentName").value.trim(),

            department: document.getElementById("department").value,

            year: Number(document.getElementById("year").value),

            phone: document.getElementById("phone").value.trim(),

            address: document.getElementById("address").value.trim()

        };

        try {

            await apiRequest("/students", {
                method: "POST",
                body: JSON.stringify(studentData)
            });

            showMessage(
                "studentMessage",
                "Student registered successfully!",
                "success"
            );

            studentForm.reset();

            await loadStudents();

        } catch (error) {

            console.error("Add student error:", error);

            showMessage(
                "studentMessage",
                error.message,
                "error"
            );
        }
    });
});


// ==========================================
// 10. SEARCH STUDENTS
// ==========================================

document.addEventListener("DOMContentLoaded", function () {

    const searchInput = document.getElementById("searchStudent");

    if (!searchInput) return;

    searchInput.addEventListener("input", function () {

        const searchValue = this.value.toLowerCase().trim();

        const filteredStudents = allStudents.filter(student => {

            return (

                String(student.student_name || "")
                    .toLowerCase().includes(searchValue)

                ||

                String(student.roll_number || "")
                    .toLowerCase().includes(searchValue)

                ||

                String(student.email || "")
                    .toLowerCase().includes(searchValue)

                ||

                String(student.department || "")
                    .toLowerCase().includes(searchValue)

            );
        });

        displayStudents(filteredStudents);
    });
});


// ==========================================
// 11. EDIT STUDENT
// ==========================================

function editStudent(studentId) {

    const student = allStudents.find(item =>
        Number(item.student_id ?? item.id) === Number(studentId)
    );

    if (!student) {
        alert("Student not found.");
        return;
    }

    editingStudentId = studentId;

    document.getElementById("dashboardModalTitle").textContent =
        "Edit Student";

    document.getElementById("dashboardModalSubtitle").textContent =
        "Update student information.";

    document.getElementById("dashboardModalSummary").innerHTML = "";

    document.getElementById("dashboardModalSearch").style.display = "none";

    document.getElementById("dashboardModalContent").innerHTML = `

        <form id="editStudentForm">

            <div class="form-group">
                <label>Student Name</label>
                <input type="text" id="editStudentName"
                    value="${escapeHTML(student.student_name)}" required>
            </div>

            <div class="form-group">
                <label>Email</label>
                <input type="email" id="editEmail"
                    value="${escapeHTML(student.email)}" required>
            </div>

            <div class="form-group">
                <label>Roll Number</label>
                <input type="text" id="editRollNumber"
                    value="${escapeHTML(student.roll_number)}" required>
            </div>

            <div class="form-group">
                <label>Department</label>
                <input type="text" id="editDepartment"
                    value="${escapeHTML(student.department)}" required>
            </div>

            <div class="form-group">
                <label>Year</label>
                <select id="editYear" required>
                    <option value="1" ${Number(student.year) === 1 ? "selected" : ""}>1st Year</option>
                    <option value="2" ${Number(student.year) === 2 ? "selected" : ""}>2nd Year</option>
                    <option value="3" ${Number(student.year) === 3 ? "selected" : ""}>3rd Year</option>
                    <option value="4" ${Number(student.year) === 4 ? "selected" : ""}>4th Year</option>
                </select>
            </div>

            <div class="form-group">
                <label>Phone</label>
                <input type="text" id="editPhone"
                    value="${escapeHTML(student.phone)}">
            </div>

            <div class="form-group">
                <label>Address</label>
                <textarea id="editAddress" rows="3">${escapeHTML(student.address)}</textarea>
            </div>

            <div id="editStudentMessage"></div>

            <button type="submit" class="primary-btn">
                Update Student
            </button>

        </form>
    `;

    document.getElementById("dashboardModal").style.display = "flex";

    document.getElementById("editStudentForm").addEventListener(
        "submit",
        updateStudent
    );
}


// ==========================================
// 12. UPDATE STUDENT
// ==========================================

async function updateStudent(event) {

    event.preventDefault();

    const updatedData = {

        student_name: document.getElementById("editStudentName").value.trim(),

        email: document.getElementById("editEmail").value.trim(),

        roll_number: document.getElementById("editRollNumber").value.trim(),

        department: document.getElementById("editDepartment").value.trim(),

        year: Number(document.getElementById("editYear").value),

        phone: document.getElementById("editPhone").value.trim(),

        address: document.getElementById("editAddress").value.trim()

    };

    try {

        await apiRequest(`/students/${editingStudentId}`, {
            method: "PUT",
            body: JSON.stringify(updatedData)
        });

        closeDashboardModal();

        alert("Student updated successfully!");

        await loadStudents();

    } catch (error) {

        console.error("Update error:", error);

        showMessage(
            "editStudentMessage",
            error.message,
            "error"
        );
    }
}


// ==========================================
// 13. DELETE STUDENT
// ==========================================

async function deleteStudent(studentId) {

    const confirmed = confirm(
        "Are you sure you want to delete this student?"
    );

    if (!confirmed) return;

    try {

        await apiRequest(`/students/${studentId}`, {
            method: "DELETE"
        });

        alert("Student deleted successfully!");

        await loadStudents();

    } catch (error) {

        console.error("Delete error:", error);

        alert("Unable to delete student: " + error.message);
    }
}


// ==========================================
// 14. DASHBOARD MODAL
// ==========================================

function openDashboardModal(
    title,
    subtitle = "",
    content = "",
    summary = ""
) {

    document.getElementById("dashboardModalTitle").textContent = title;

    document.getElementById("dashboardModalSubtitle").textContent = subtitle;

    document.getElementById("dashboardModalContent").innerHTML = content;

    document.getElementById("dashboardModalSummary").innerHTML = summary;

    document.getElementById("dashboardModalSearch").style.display = "block";

    document.getElementById("dashboardModal").style.display = "flex";
}


function closeDashboardModal() {

    const modal = document.getElementById("dashboardModal");

    if (modal) {
        modal.style.display = "none";
    }

    editingStudentId = null;
}


function closeSuccessModal() {

    const modal = document.getElementById("successModal");

    if (modal) {
        modal.style.display = "none";
    }
}


function showSuccessModal(message) {

    const modal = document.getElementById("successModal");

    const messageElement = document.getElementById("successMessage");

    if (messageElement) {
        messageElement.textContent = message;
    }

    if (modal) {
        modal.style.display = "flex";
    }
}


// ==========================================
// 15. LOAD STUDENTS FOR ATTENDANCE
// ==========================================

async function loadStudentsForAttendance() {

    const tbody = document.getElementById(
        "attendanceStudentTableBody"
    );

    if (!tbody) return;

    const subject = document.getElementById(
        "attendanceSubject"
    ).value.trim();

    const attendanceDate = document.getElementById(
        "attendanceDate"
    ).value;

    clearMessage("attendanceMessage");

    if (!subject) {

        showMessage(
            "attendanceMessage",
            "Please enter the subject name.",
            "error"
        );

        return;
    }

    if (!attendanceDate) {

        showMessage(
            "attendanceMessage",
            "Please select the attendance date.",
            "error"
        );

        return;
    }

    tbody.innerHTML = `
        <tr>
            <td colspan="6">Loading students...</td>
        </tr>
    `;

    try {

        const data = await apiRequest("/attendance/students");

        attendanceStudents = Array.isArray(data)
            ? data
            : (data.students || data.items || []);

        displayAttendanceStudents();

    } catch (error) {

        console.error("Attendance student loading error:", error);

        tbody.innerHTML = `
            <tr>
                <td colspan="6">
                    ${escapeHTML(error.message)}
                </td>
            </tr>
        `;
    }
}


// ==========================================
// 16. DISPLAY ATTENDANCE STUDENTS
// ==========================================

function displayAttendanceStudents() {

    const tbody = document.getElementById(
        "attendanceStudentTableBody"
    );

    if (!tbody) return;

    const summary = document.getElementById("attendanceSummary");

    if (summary) {

        summary.textContent =
            `Total Students: ${attendanceStudents.length}`;
    }

    if (attendanceStudents.length === 0) {

        tbody.innerHTML = `
            <tr>
                <td colspan="6">No students registered.</td>
            </tr>
        `;

        return;
    }

    tbody.innerHTML = attendanceStudents.map((student, index) => {

        return `

            <tr>

                <td>${index + 1}</td>

                <td>${escapeHTML(student.roll_number)}</td>

                <td>${escapeHTML(student.student_name)}</td>

                <td>${escapeHTML(student.department)}</td>

                <td>${escapeHTML(student.year)}</td>

                <td>

                    <select
                        class="attendance-status"
                        data-student-id="${Number(student.student_id)}">

                        <option value="Present">Present</option>

                        <option value="Absent">Absent</option>

                        <option value="Leave">Leave</option>

                    </select>

                </td>

            </tr>

        `;

    }).join("");
}


// ==========================================
// 17. POST BULK ATTENDANCE
// ==========================================

async function postAttendance() {

    clearMessage("attendanceMessage");

    const subject = document.getElementById(
        "attendanceSubject"
    ).value.trim();

    const attendanceDate = document.getElementById(
        "attendanceDate"
    ).value;

    if (!subject) {

        showMessage(
            "attendanceMessage",
            "Please enter the subject.",
            "error"
        );

        return;
    }

    if (!attendanceDate) {

        showMessage(
            "attendanceMessage",
            "Please select the attendance date.",
            "error"
        );

        return;
    }

    if (attendanceStudents.length === 0) {

        showMessage(
            "attendanceMessage",
            "Please load students before posting attendance.",
            "error"
        );

        return;
    }

    const statusElements = document.querySelectorAll(
        ".attendance-status"
    );

    const records = Array.from(statusElements).map(element => ({

        student_id: Number(element.dataset.studentId),

        status: element.value

    }));

    if (records.length !== attendanceStudents.length) {

        showMessage(
            "attendanceMessage",
            "Attendance information is incomplete. Please load students again.",
            "error"
        );

        return;
    }

    const payload = {

        subject: subject,

        attendance_date: attendanceDate,

        records: records

    };

    const button = document.getElementById("postAttendanceBtn");

    if (button) {

        button.disabled = true;

        button.textContent = "Posting Attendance...";
    }

    try {

        const result = await apiRequest("/attendance/post", {

            method: "POST",

            body: JSON.stringify(payload)

        });

        showMessage(
            "attendanceMessage",
            result.message || "Attendance posted successfully!",
            "success"
        );

        showSuccessModal(
            `Attendance successfully posted for ${records.length} students.`
        );

        attendanceStudents = [];

        document.getElementById(
            "attendanceStudentTableBody"
        ).innerHTML = `
            <tr>
                <td colspan="6">
                    Attendance submitted successfully. Load students for another session.
                </td>
            </tr>
        `;

        document.getElementById("attendanceSummary").textContent =
            "Total Students: 0";

    } catch (error) {

        console.error("Attendance posting error:", error);

        showMessage(
            "attendanceMessage",
            error.message,
            "error"
        );

    } finally {

        if (button) {

            button.disabled = false;

            button.innerHTML = `
                <i class="fas fa-check-circle"></i>
                Post Attendance
            `;
        }
    }
}


// ==========================================
// 18. ATTENDANCE BUTTON EVENTS
// ==========================================

document.addEventListener("DOMContentLoaded", function () {

    const loadButton = document.getElementById(
        "loadAttendanceStudents"
    );

    const postButton = document.getElementById(
        "postAttendanceBtn"
    );

    if (loadButton) {

        loadButton.addEventListener(
            "click",
            loadStudentsForAttendance
        );
    }

    if (postButton) {

        postButton.addEventListener(
            "click",
            postAttendance
        );
    }
});


// ==========================================
// 19. MODAL SEARCH
// ==========================================

document.addEventListener("DOMContentLoaded", function () {

    const search = document.getElementById(
        "dashboardModalSearch"
    );

    if (!search) return;

    search.addEventListener("input", function () {

        const value = this.value.toLowerCase();

        const rows = document.querySelectorAll(
            "#dashboardModalContent tbody tr"
        );

        rows.forEach(row => {

            row.style.display = row.textContent
                .toLowerCase()
                .includes(value) ? "" : "none";

        });
    });
});


// ==========================================
// 20. INITIALIZE ADMIN DASHBOARD
// ==========================================

document.addEventListener("DOMContentLoaded", function () {

    // Check Admin authentication and role
    if (!checkAdminLogin()) return;

    // Display Admin username
    displayAdminName();

    // Load students only on the Admin Dashboard
    if (document.getElementById("studentTableBody")) {

        loadStudents();
    }

});
