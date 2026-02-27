/**
 * Admin Login JavaScript
 * 
 * This file handles the admin login process including:
 * - Firebase Authentication login
 * - Admin email verification
 * - Redirect to dashboard on successful login
 * - Error handling for invalid credentials
 */

// Wait for DOM to be fully loaded
document.addEventListener('DOMContentLoaded', function() {
    console.log('Admin Login page loaded');
    
    // Check if user is already logged in as admin
    checkExistingSession();
    
    // Initialize password toggle
    initPasswordToggle();
    
    // Initialize form submission
    initFormSubmission();
});

/**
 * Check if user is already logged in as admin
 * If yes, redirect to dashboard
 */
function checkExistingSession() {
    auth.onAuthStateChanged(function(user) {
        if (user) {
            // Check if user is admin
            if (user.email === ADMIN_EMAIL) {
                console.log('Admin already logged in, redirecting...');
                window.location.href = 'admin-dashboard.html';
            } else {
                // Non-admin user is logged in, sign them out
                auth.signOut();
                showToast('Access denied. Admin login required.', 'error');
            }
        }
    });
}

/**
 * Initialize password visibility toggle
 */
function initPasswordToggle() {
    const toggleBtn = document.getElementById('togglePassword');
    const passwordInput = document.getElementById('password');
    const eyeIcon = document.getElementById('eyeIcon');
    
    let isVisible = false;

    toggleBtn.addEventListener('click', function() {
        isVisible = !isVisible;
        
        if (isVisible) {
            passwordInput.type = 'text';
            eyeIcon.innerHTML = `
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"></path>
            `;
        } else {
            passwordInput.type = 'password';
            eyeIcon.innerHTML = `
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path>
            `;
        }
    });
}

/**
 * Initialize form submission handler
 */
function initFormSubmission() {
    const form = document.getElementById('adminLoginForm');
    const submitBtn = document.getElementById('submitBtn');

    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        // Get form values
        const email = document.getElementById('email').value.trim().toLowerCase();
        const password = document.getElementById('password').value;

        // Validate admin email
        if (email !== ADMIN_EMAIL) {
            showToast('Access denied. This is not an admin account.', 'error');
            return;
        }

        // Disable submit button
        submitBtn.disabled = true;
        submitBtn.innerHTML = `
            <svg class="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <span>Authenticating...</span>
        `;

        try {
            // Attempt Firebase Authentication login
            const userCredential = await auth.signInWithEmailAndPassword(email, password);
            console.log('Login successful:', userCredential.user.email);

            // Show success message
            showToast('Login successful! Redirecting...', 'success');

            // Small delay before redirect for better UX
            setTimeout(() => {
                window.location.href = 'admin-dashboard.html';
            }, 1000);

        } catch (error) {
            console.error('Login error:', error);
            handleLoginError(error);
            
            // Re-enable submit button
            submitBtn.disabled = false;
            submitBtn.innerHTML = `
                <span>Login to Dashboard</span>
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1"></path>
                </svg>
            `;
        }
    });
}

/**
 * Handle login errors with user-friendly messages
 * @param {Error} error - The Firebase error object
 */
function handleLoginError(error) {
    let errorMessage = 'Login failed. Please try again.';

    switch (error.code) {
        case 'auth/user-not-found':
            errorMessage = 'Admin account not found. Please contact system administrator.';
            break;
        case 'auth/wrong-password':
            errorMessage = 'Incorrect password. Please try again.';
            break;
        case 'auth/invalid-email':
            errorMessage = 'Please enter a valid email address.';
            break;
        case 'auth/too-many-requests':
            errorMessage = 'Too many failed attempts. Please try again later.';
            break;
        case 'auth/user-disabled':
            errorMessage = 'This account has been disabled. Contact support.';
            break;
        case 'auth/invalid-credential':
            errorMessage = 'Invalid credentials. Please check your email and password.';
            break;
        default:
            errorMessage = error.message || errorMessage;
    }

    showToast(errorMessage, 'error');
}

/**
 * Log access attempt (for security auditing)
 * In production, you would send this to a secure logging service
 * @param {string} email - Email used in attempt
 * @param {boolean} success - Whether login was successful
 */
function logAccessAttempt(email, success) {
    const logEntry = {
        email: email,
        success: success,
        timestamp: new Date().toISOString(),
        userAgent: navigator.userAgent,
        // Note: Getting IP requires a backend service
    };
    
    console.log('Access attempt logged:', logEntry);
    
    // In production, send to secure logging:
    // await db.collection('admin_access_logs').add(logEntry);
}
