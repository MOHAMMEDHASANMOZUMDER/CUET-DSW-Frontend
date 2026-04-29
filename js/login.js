/**
 * Student Login - Authentication
 * Handles password visibility toggle and login form submission
 */

/**
 * Toggles password visibility
 * Shows/hides password characters with eye icon indicator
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

/**
 * Handle login form submission
 * Calls backend API for authentication
 */
document.getElementById('loginForm').addEventListener('submit', async function(e) {
    e.preventDefault();

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const errorMsg = document.getElementById('errorMsg');
    const submitBtn = document.querySelector('button[type="submit"]');

    // Clear previous error
    errorMsg.textContent = '';
    errorMsg.style.display = 'none';

    // Disable submit button
    submitBtn.disabled = true;
    submitBtn.textContent = 'Logging in...';

    try {
        const data = await login(email, password);
        
        // Redirect based on role
        const roleRedirects = {
            'STUDENT': '/dashboard.html',
            'DSW_STAFF': '/dsw-staff-dashboard.html',
            'DIRECTOR': '/director-dashboard.html',
            'HALL_PROVOST': '/hall-provost-dashboard.html',
            'ADMIN': '/role-select.html'
        };

        const redirectUrl = roleRedirects[data.user.role] || '/index.html';
        window.location.href = redirectUrl;
    } catch (error) {
        errorMsg.textContent = error.message || 'Login failed. Please try again.';
        errorMsg.style.display = 'block';
        submitBtn.disabled = false;
        submitBtn.textContent = 'Login';
    }
});

// Attach event listener for CSP compliance
document.addEventListener('DOMContentLoaded', () => {
    const toggleBtn = document.getElementById('studentTogglePasswordBtn');
    if (toggleBtn) {
        toggleBtn.addEventListener('click', togglePassword);
    }
});
