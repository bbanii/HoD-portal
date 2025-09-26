// Function to check if user is authenticated
function checkHodAuth() {
    const isLoggedIn = localStorage.getItem('isHodLoggedIn');
    const authToken = localStorage.getItem('authToken');
    
    // If on login page and already logged in, redirect to dashboard
    if (window.location.pathname.includes('login.html') && isLoggedIn && authToken) {
        window.location.href = 'dashboard.html';
        return;
    }
    
    // If on any other page and not logged in, redirect to login
    if (!window.location.pathname.includes('login.html') && (!isLoggedIn || !authToken)) {
        window.location.href = 'login.html';
        return;
    }
}
