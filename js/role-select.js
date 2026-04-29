document.addEventListener('DOMContentLoaded', () => {
    const studentCard = document.getElementById('studentCard');
    const studentBtn = document.getElementById('studentBtn');
    const adminCard = document.getElementById('adminCard');
    const adminBtn = document.getElementById('adminBtn');

    if (studentCard) {
        studentCard.addEventListener('click', () => {
            window.location.href = 'login.html';
        });
    }

    if (studentBtn) {
        studentBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            window.location.href = 'login.html';
        });
    }

    if (adminCard) {
        adminCard.addEventListener('click', () => {
            window.location.href = 'admin-role-select.html';
        });
    }

    if (adminBtn) {
        adminBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            window.location.href = 'admin-role-select.html';
        });
    }
});
