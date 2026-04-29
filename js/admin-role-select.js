document.addEventListener('DOMContentLoaded', () => {
    const bindCard = (cardId, btnId, url) => {
        const card = document.getElementById(cardId);
        const btn = document.getElementById(btnId);

        if (card) {
            card.addEventListener('click', () => window.location.href = url);
        }
        if (btn) {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                window.location.href = url;
            });
        }
    };

    bindCard('dswCard', 'dswBtn', 'dsw-login.html');
    bindCard('provostCard', 'provostBtn', 'provost-login.html');
    bindCard('directorCard', 'directorBtn', 'director-login.html');
});
