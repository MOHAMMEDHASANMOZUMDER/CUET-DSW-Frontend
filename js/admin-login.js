/**
 * admin-login.js
 * Administrative Login Handler
 */

function togglePassword() {
    const passwordInput = document.getElementById('password');
    const eyeIcon = document.getElementById('eyeIcon');
    
    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        eyeIcon.textContent = '🙈';
    } else {
        passwordInput.type = 'password';
        eyeIcon.textContent = '👁️';
    }
}

document.getElementById('adminLoginForm').addEventListener('submit', async function(e) {
    e.preventDefault();

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const errorMsg = document.getElementById('errorMsg');
    const submitBtn = document.querySelector('button[type="submit"]');

    // Clear previous error
    if (errorMsg) {
        errorMsg.textContent = '';
        errorMsg.style.display = 'none';
    }

    // Disable submit button
    submitBtn.disabled = true;
    submitBtn.textContent = 'Logging in...';

    try {
        const data = await login(email, password);
        
        // Verify user is an admin role
        const allowedRoles = ['DSW_STAFF', 'DIRECTOR', 'HALL_PROVOST', 'ADMIN'];
        if (!allowedRoles.includes(data.user.role)) {
            throw new Error('You do not have administrative privileges.');
        }
        
        // Redirect based on role
        const roleRedirects = {
            'DSW_STAFF': '/dsw-staff-dashboard.html',
            'DIRECTOR': '/director-dashboard.html',
            'HALL_PROVOST': '/hall-provost-dashboard.html',
            'ADMIN': '/dsw-staff-dashboard.html'
        };

        window.location.href = roleRedirects[data.user.role];
    } catch (error) {
        if (errorMsg) {
            errorMsg.textContent = error.message || 'Login failed. Please try again.';
            errorMsg.style.display = 'block';
        } else {
            alert(error.message || 'Login failed');
        }
        submitBtn.disabled = false;
        submitBtn.textContent = 'Sign In';
    }
});

// Attach event listener for CSP compliance
document.addEventListener('DOMContentLoaded', () => {
    const toggleBtn = document.getElementById('adminTogglePasswordBtn');
    if (toggleBtn) {
        toggleBtn.addEventListener('click', togglePassword);
    }
});
