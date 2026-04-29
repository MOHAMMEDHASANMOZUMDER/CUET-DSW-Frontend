/**
 * provost-login.js
 * Hall Provost Authentication & Login
 */

/**
 * Toggle password visibility
 */
function toggleProviostPassword() {
    const passwordInput = document.getElementById('provostPassword');
    const eyeIcon = document.getElementById('provostEyeIcon');
    
    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        eyeIcon.textContent = '🙈';
    } else {
        passwordInput.type = 'password';
        eyeIcon.textContent = '👁️';
    }
}

// Form submission handler
document.getElementById('provostLoginForm').addEventListener('submit', async function(e) {
    e.preventDefault();

    const email = document.getElementById('provostEmail').value.trim();
    const password = document.getElementById('provostPassword').value;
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
        
        // Verify user is a hall provost
        if (data.user.role !== 'HALL_PROVOST') {
            throw new Error('Only hall provosts can access this portal. Please use the main login page.');
        }
        
        // Redirect to provost dashboard
        window.location.href = '/hall-provost-dashboard.html';
    } catch (error) {
        if (errorMsg) {
            errorMsg.textContent = error.message || 'Login failed. Please try again.';
            errorMsg.style.display = 'block';
        } else {
            alert(error.message || 'Login failed');
        }
        submitBtn.disabled = false;
        submitBtn.textContent = 'Login';
    }
});

// Hall Selection Functions
function selectHall(hallId, element) {
    const hallName = element.querySelector('.hall-card-name').textContent;
    document.getElementById('hallLoginTitle').textContent = hallName + ' Login';
    
    // Switch views
    document.getElementById('hallSelectionSection').classList.remove('active');
    document.getElementById('loginFormSection').classList.add('active');
    
    // Optional: prefill email based on hall
    const provostEmails = {
        'shaheed-mohammad': 'provost@cuet.ac.bd', // Using demo for testing
        // You can map specific halls to specific emails here
    };
    
    const emailInput = document.getElementById('provostEmail');
    if (provostEmails[hallId]) {
        emailInput.value = provostEmails[hallId];
    } else {
        emailInput.value = 'provost@cuet.ac.bd'; // Demo default
    }
}

function goBackToHallSelection() {
    document.getElementById('loginFormSection').classList.remove('active');
    document.getElementById('hallSelectionSection').classList.add('active');
}

// Attach event listeners for CSP compliance
document.addEventListener('DOMContentLoaded', () => {
    // Hall cards
    const hallCards = document.querySelectorAll('.hall-login-card');
    hallCards.forEach(card => {
        card.addEventListener('click', function() {
            const hallId = this.getAttribute('data-hall');
            selectHall(hallId, this);
        });
    });

    // Toggle password
    const toggleBtn = document.getElementById('provostTogglePasswordBtn');
    if (toggleBtn) {
        toggleBtn.addEventListener('click', toggleProviostPassword);
    }

    // Back button
    const backBtn = document.getElementById('provostBackBtn');
    if (backBtn) {
        backBtn.addEventListener('click', goBackToHallSelection);
    }
});
