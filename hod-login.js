document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('hod-login-form');
    const togglePassword = document.getElementById('toggle-password');
    const passwordInput = document.getElementById('hod-password');
    const rememberMe = document.getElementById('remember-hod');
    const loginStatus = document.getElementById('login-status');
  
    // Toggle password visibility
    togglePassword.addEventListener('click', function() {
      const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
      passwordInput.setAttribute('type', type);
      this.innerHTML = type === 'password' ? '<i class="fas fa-eye"></i>' : '<i class="fas fa-eye-slash"></i>';
    });
  
    // Handle form submission
    loginForm.addEventListener('submit', function(e) {
      e.preventDefault();
      
      const email = document.getElementById('hod-email').value.trim();
      const password = passwordInput.value.trim();
      
      // Simple validation
      if (!email || !password) {
        showStatus('Please fill in all fields. Both email and password are required.', 'error');
        return;
      }

      if (!email.includes('@')) {
        showStatus('Please enter a valid email address', 'error');
        return;
      }
      
      // Show loading state
      showStatus('Logging in... Please wait', 'info');
      loginForm.querySelector('button[type="submit"]').disabled = true;
      
      // Make API request to backend
      fetch('https://department-mangement-system-97wj.onrender.com/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Origin': 'http://127.0.0.1:5500'
        },
        mode: 'cors',
        body: JSON.stringify({
          email: email,
          password: password
        })
      })
      .then(response => {
        if (!response.ok) {
          if (response.status === 403) {
            throw new Error('CORS error: Not allowed from this origin');
          }
          throw new Error('Network response was not ok');
        }
        return response.json();
      })
      .then(data => {
        if (data.message === 'Login successful' && data.token && data.user.role === 'HoD') {
          // Store the token for future authenticated requests
          localStorage.setItem('authToken', data.token);
          
          // Remember email if checked
          if (rememberMe.checked) {
            localStorage.setItem('rememberedHodEmail', email);
          } else {
            localStorage.removeItem('rememberedHodEmail');
          }
          
          // Set authentication flag and store user data
          console.log('Login Response:', data); // Debug log
          
          localStorage.setItem('isHodLoggedIn', 'true');
          localStorage.setItem('userId', data.user.id);
          localStorage.setItem('departmentId', data.user.department._id);
          localStorage.setItem('authToken', data.token);
          
          console.log('Stored Data:', {
            isLoggedIn: localStorage.getItem('isHodLoggedIn'),
            userId: localStorage.getItem('userId'),
            departmentId: localStorage.getItem('departmentId'),
            authToken: localStorage.getItem('authToken')
          });
          
          localStorage.setItem('hodData', JSON.stringify({
            id: data.user.id,
            email: data.user.email,
            name: data.user.name,
            department: data.user.department,
            lastLogin: data.user.lastLogin
          }));
          
          // Redirect to dashboard
          window.location.href = 'dashboard.html';
        } else {
          if (data.user && data.user.role !== 'HoD') {
            showStatus('Access denied. Only Head of Department can login here.', 'error');
          } else {
            showStatus(data.message || 'Invalid email or password', 'error');
          }
          loginForm.querySelector('button[type="submit"]').disabled = false;
        }
      })
      .catch(error => {
        console.error('Login error:', error);
        if (error.message.includes('CORS')) {
          showStatus('Cross-Origin Request Blocked. Please ensure you are accessing from the correct domain.', 'error');
        } else {
          showStatus('An error occurred during login. Please try again.', 'error');
        }
        loginForm.querySelector('button[type="submit"]').disabled = false;
      });
    });
  
    // Check for remembered email
    const rememberedEmail = localStorage.getItem('rememberedHodEmail');
    if (rememberedEmail) {
      document.getElementById('hod-email').value = rememberedEmail;
      rememberMe.checked = true;
    }
  
    function showStatus(message, type) {
      loginStatus.textContent = message;
      loginStatus.className = `login-status ${type}`;
      loginStatus.style.display = 'block';
    }
  });
  
  // Check auth status on page load
  checkHodAuth();