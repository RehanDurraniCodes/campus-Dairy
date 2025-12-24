/**
 * APP STATE
 */
let currentUser = null;
let token = localStorage.getItem('token') || null;

/**
 * INITIALIZATION
 */
document.addEventListener('DOMContentLoaded', () => {
    showPage('home');
    setupFormListeners();
    if(token) {
        currentUser = { email: '', role: '' }; // role will be set after first fetch
        updateUIPermissions();
    }
});

/**
 * NAVIGATION LOGIC
 */
function showPage(pageId) {
    document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
    document.getElementById(pageId).classList.add('active');

    if(pageId === 'status') fetchUserComplaints();
    if(pageId === 'admin') fetchAdminComplaints();
}

/**
 * UI HELPERS
 */
function toggleAuth(type) {
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const btnL = document.getElementById('toggle-login');
    const btnR = document.getElementById('toggle-register');

    if (type === 'login') {
        loginForm.style.display = 'block';
        registerForm.style.display = 'none';
        btnL.classList.add('active');
        btnR.classList.remove('active');
    } else {
        loginForm.style.display = 'none';
        registerForm.style.display = 'block';
        btnR.classList.add('active');
        btnL.classList.remove('active');
    }
}

/**
 * FORM VALIDATION & SUBMISSION
 */
function setupFormListeners() {
    // LOGIN
    document.getElementById('login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value;

        if(!email || !password){ alert('Please enter email and password'); return; }

        try {
            const res = await fetch("http://localhost:5000/api/auth/login", {
                method: 'POST',
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password })
            });
            const data = await res.json();
            if(data.token){
                token = data.token;
                localStorage.setItem('token', token);
                currentUser = { email, role: email.includes('admin') ? 'admin':'student' };
                updateUIPermissions();
                alert(`Welcome back, ${currentUser.role}!`);
                showPage('home');
            } else {
                alert(data.message || 'Login failed');
            }
        } catch(err){
            alert("Error connecting to server");
        }
    });

    // REGISTER
    document.getElementById('register-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('reg-name').value.trim();
        const email = document.getElementById('reg-email').value.trim();
        const password = document.getElementById('reg-password').value;
        const studentId = document.getElementById('reg-studentid').value.trim();

        if(!name || !email || !password || !studentId){ alert('Please fill all fields'); return; }

        try {
            const res = await fetch("http://localhost:5000/api/auth/register", {
                method: 'POST',
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, email, password, studentId })
            });
            const data = await res.json();
            if(data.message){
                alert(data.message);
                toggleAuth('login');
            } else alert('Registration failed');
        } catch(err){
            alert("Error connecting to server");
        }
    });

    // COMPLAINT SUBMISSION
    document.getElementById('complaint-submission-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        if(!token){ alert('Please login to submit a complaint'); return; }

        const category = document.getElementById('comp-category').value;
        const subject = document.getElementById('comp-subject').value;
        const description = document.getElementById('comp-desc').value;

        if(!category || !subject || !description){ alert('Please fill all fields'); return; }
        if(subject.length < 5){ alert('Subject too short'); return; }

        try {
            const res = await fetch("http://localhost:5000/api/complaints", {
                method: 'POST',
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": "Bearer " + token
                },
                body: JSON.stringify({ category, title: subject, description })
            });
            const data = await res.json();
            if(data._id){
                alert('Complaint submitted successfully!');
                e.target.reset();
                showPage('status');
            } else alert(data.message || 'Failed to submit complaint');
        } catch(err){
            alert("Error connecting to server");
        }
    });
}

/**
 * FETCH USER COMPLAINTS
 */
async function fetchUserComplaints() {
    const tableBody = document.getElementById('status-body');
    tableBody.innerHTML = '<tr><td colspan="5">Loading...</td></tr>';

    if(!token){ tableBody.innerHTML = '<tr><td colspan="5">Please login first.</td></tr>'; return; }

    try {
        const res = await fetch("http://localhost:5000/api/complaints", {
            headers: { "Authorization": "Bearer " + token }
        });
        let complaints = await res.json();
        if(!Array.isArray(complaints)) complaints = [];

        complaints = complaints.filter(c => c.user.email === currentUser.email);

        if(complaints.length === 0){
            tableBody.innerHTML = '<tr><td colspan="5">No complaints found.</td></tr>';
            return;
        }

        tableBody.innerHTML = '';
        complaints.forEach(item => {
            tableBody.innerHTML += `
                <tr>
                    <td>#${item._id}</td>
                    <td>${item.title}</td>
                    <td>${item.category}</td>
                    <td><span class="status-badge status-${item.status.toLowerCase()}">${item.status}</span></td>
                    <td>${new Date(item.createdAt).toLocaleDateString()}</td>
                </tr>
            `;
        });
    } catch(err){
        tableBody.innerHTML = '<tr><td colspan="5">Error loading complaints</td></tr>';
    }
}

/**
 * FETCH ADMIN COMPLAINTS
 */
async function fetchAdminComplaints() {
    const tableBody = document.getElementById('admin-body');
    tableBody.innerHTML = '<tr><td colspan="5">Loading...</td></tr>';

    if(!token){ tableBody.innerHTML = '<tr><td colspan="5">Please login first.</td></tr>'; return; }

    try {
        const res = await fetch("http://localhost:5000/api/complaints", {
            headers: { "Authorization": "Bearer " + token }
        });
        let complaints = await res.json();
        if(!Array.isArray(complaints)) complaints = [];

        tableBody.innerHTML = '';
        let pending = 0, resolved = 0;
        complaints.forEach(item => {
            if(item.status === 'Pending') pending++;
            if(item.status === 'Resolved') resolved++;
            tableBody.innerHTML += `
                <tr>
                    <td>${item.user.email}</td>
                    <td>${item.title}</td>
                    <td><span class="status-badge status-${item.status.toLowerCase()}">${item.status}</span></td>
                    <td>
                        <button class="btn-primary" onclick="resolveComplaint('${item._id}')">Resolve</button>
                    </td>
                </tr>
            `;
        });
        document.getElementById('admin-total').innerText = complaints.length;
        document.getElementById('admin-pending').innerText = pending;
        document.getElementById('admin-resolved').innerText = resolved;

    } catch(err){
        tableBody.innerHTML = '<tr><td colspan="5">Error loading complaints</td></tr>';
    }
}

/**
 * RESOLVE COMPLAINT
 */
async function resolveComplaint(id) {
    if(!token){ alert('Please login first'); return; }
    try {
        await fetch(`http://localhost:5000/api/complaints/${id}`, {
            method: 'PUT',
            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + token
            },
            body: JSON.stringify({ status: 'Resolved' })
        });
        fetchAdminComplaints();
        fetchUserComplaints();
    } catch(err){
        alert("Failed to update complaint");
    }
}

/**
 * UPDATE UI BASED ON ROLE
 */
function updateUIPermissions() {
    document.querySelectorAll('.student-only').forEach(el => el.style.display = (currentUser?.role === 'student') ? 'block' : 'none');
    document.querySelectorAll('.admin-only').forEach(el => el.style.display = (currentUser?.role === 'admin') ? 'block' : 'none');
    const logoutBtn = document.getElementById('logout-btn');
    logoutBtn.style.display = 'block';
}

/**
 * LOGOUT
 */
function handleLogout() {
    token = null;
    localStorage.removeItem('token');
    currentUser = null;
    location.reload();
}
