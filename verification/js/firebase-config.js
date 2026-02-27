/**
 * Firebase Configuration File
 * 
 * This file initializes Firebase services for the Doctor Verification System.
 * Replace the firebaseConfig object with your own Firebase project credentials.
 * 
 * Services used:
 * - Firebase Authentication: For user signup/login
 * - Cloud Firestore: For storing doctor data
 * - Firebase Storage: For uploading degree certificates
 */

// Import Firebase modules from CDN (using compat version for easier setup)
// These are loaded via script tags in HTML files

// Your Firebase configuration object
// Get this from Firebase Console > Project Settings > General > Your apps
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_PROJECT_ID.appspot.com",
    messagingSenderId: "YOUR_SENDER_ID",
    appId: "YOUR_APP_ID"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Initialize Firebase services and export them for use in other files
const auth = firebase.auth();           // Authentication service
const db = firebase.firestore();        // Firestore database
const storage = firebase.storage();     // Storage for file uploads

// Admin email - In production, use Firebase Custom Claims for role-based auth
// This is a simple approach for demonstration
const ADMIN_EMAIL = "admin@healthclinic.com";

/**
 * Helper function to check if current user is admin
 * In production, use Firebase Custom Claims instead
 * @returns {boolean} - True if current user is admin
 */
function isAdmin() {
    const user = auth.currentUser;
    return user && user.email === ADMIN_EMAIL;
}

/**
 * Format timestamp to readable date string
 * @param {firebase.firestore.Timestamp} timestamp - Firestore timestamp
 * @returns {string} - Formatted date string
 */
function formatDate(timestamp) {
    if (!timestamp) return 'N/A';
    const date = timestamp.toDate();
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

/**
 * Show toast notification
 * @param {string} message - Message to display
 * @param {string} type - 'success', 'error', or 'info'
 */
function showToast(message, type = 'info') {
    // Remove existing toast if any
    const existingToast = document.getElementById('toast');
    if (existingToast) {
        existingToast.remove();
    }

    // Create toast element
    const toast = document.createElement('div');
    toast.id = 'toast';
    
    // Set color based on type
    let bgColor, icon;
    switch (type) {
        case 'success':
            bgColor = 'bg-green-500';
            icon = '✓';
            break;
        case 'error':
            bgColor = 'bg-red-500';
            icon = '✕';
            break;
        default:
            bgColor = 'bg-blue-500';
            icon = 'ℹ';
    }

    toast.className = `fixed top-4 right-4 ${bgColor} text-white px-6 py-4 rounded-lg shadow-lg flex items-center gap-3 z-50 animate-slide-in`;
    toast.innerHTML = `
        <span class="text-xl">${icon}</span>
        <span>${message}</span>
    `;

    document.body.appendChild(toast);

    // Remove toast after 4 seconds
    setTimeout(() => {
        toast.classList.add('animate-slide-out');
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

/**
 * Show loading spinner
 * @param {boolean} show - Whether to show or hide the spinner
 */
function showLoading(show) {
    let loader = document.getElementById('global-loader');
    
    if (show) {
        if (!loader) {
            loader = document.createElement('div');
            loader.id = 'global-loader';
            loader.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
            loader.innerHTML = `
                <div class="bg-white p-6 rounded-lg shadow-xl flex flex-col items-center gap-4">
                    <div class="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent"></div>
                    <p class="text-gray-700">Processing...</p>
                </div>
            `;
            document.body.appendChild(loader);
        }
    } else {
        if (loader) {
            loader.remove();
        }
    }
}

// Export for use in other modules (if using ES modules)
// For script tags, these are already global
console.log('Firebase initialized successfully!');
