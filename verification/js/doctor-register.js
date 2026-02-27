/**
 * Doctor Registration JavaScript
 * 
 * This file handles the doctor registration process including:
 * - Form validation
 * - Firebase Authentication (email/password signup)
 * - File upload to Firebase Storage
 * - Saving doctor data to Firestore pending_doctors collection
 */

// Wait for DOM to be fully loaded
document.addEventListener('DOMContentLoaded', function() {
    console.log('Doctor Registration page loaded');
    
    // Initialize file upload handlers
    initFileUpload();
    
    // Initialize form submission
    initFormSubmission();
});

/**
 * Initialize file upload drag-and-drop and change handlers
 */
function initFileUpload() {
    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('degreeFile');
    const uploadPlaceholder = document.getElementById('uploadPlaceholder');
    const fileSelected = document.getElementById('fileSelected');
    const fileName = document.getElementById('fileName');

    // Handle file selection change
    fileInput.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            handleFileSelection(file);
        }
    });

    // Drag and drop handlers
    dropZone.addEventListener('dragover', function(e) {
        e.preventDefault();
        dropZone.classList.add('border-primary', 'bg-blue-50');
    });

    dropZone.addEventListener('dragleave', function(e) {
        e.preventDefault();
        dropZone.classList.remove('border-primary', 'bg-blue-50');
    });

    dropZone.addEventListener('drop', function(e) {
        e.preventDefault();
        dropZone.classList.remove('border-primary', 'bg-blue-50');
        
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            fileInput.files = files;
            handleFileSelection(files[0]);
        }
    });

    /**
     * Handle file selection and validation
     * @param {File} file - The selected file
     */
    function handleFileSelection(file) {
        // Validate file type
        const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
        if (!allowedTypes.includes(file.type)) {
            showToast('Please upload a PDF, JPG, or PNG file', 'error');
            fileInput.value = '';
            return;
        }

        // Validate file size (max 5MB)
        const maxSize = 5 * 1024 * 1024; // 5MB in bytes
        if (file.size > maxSize) {
            showToast('File size must be less than 5MB', 'error');
            fileInput.value = '';
            return;
        }

        // Show file selected state
        uploadPlaceholder.classList.add('hidden');
        fileSelected.classList.remove('hidden');
        fileSelected.classList.add('flex');
        fileName.textContent = file.name;
        
        showToast('File selected: ' + file.name, 'success');
    }
}

/**
 * Initialize form submission handler
 */
function initFormSubmission() {
    const form = document.getElementById('doctorRegistrationForm');
    const submitBtn = document.getElementById('submitBtn');

    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        // Disable submit button to prevent double submission
        submitBtn.disabled = true;
        submitBtn.innerHTML = `
            <svg class="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <span>Creating Account...</span>
        `;

        try {
            // Step 1: Gather form data
            const formData = gatherFormData();
            console.log('Form data gathered:', formData);

            // Step 2: Create user account with Firebase Auth
            const userCredential = await createUserAccount(formData.email, formData.password);
            console.log('User account created:', userCredential.user.uid);

            // Step 3: Upload degree file to Firebase Storage
            submitBtn.innerHTML = `
                <svg class="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>Uploading Documents...</span>
            `;
            
            const degreeUrl = await uploadDegreeFile(formData.degreeFile, userCredential.user.uid);
            console.log('Degree file uploaded:', degreeUrl);

            // Step 4: Save doctor data to Firestore
            submitBtn.innerHTML = `
                <svg class="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>Saving Information...</span>
            `;
            
            await saveDoctorData(userCredential.user.uid, formData, degreeUrl);
            console.log('Doctor data saved to Firestore');

            // Step 5: Show success message
            showRegistrationSuccess();
            showToast('Registration successful! Pending admin approval.', 'success');

        } catch (error) {
            console.error('Registration error:', error);
            handleRegistrationError(error);
            
            // Re-enable submit button
            submitBtn.disabled = false;
            submitBtn.innerHTML = `
                <span>Register as Doctor</span>
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7l5 5m0 0l-5 5m5-5H6"></path>
                </svg>
            `;
        }
    });
}

/**
 * Gather all form data
 * @returns {Object} Form data object
 */
function gatherFormData() {
    return {
        fullName: document.getElementById('fullName').value.trim(),
        email: document.getElementById('email').value.trim().toLowerCase(),
        password: document.getElementById('password').value,
        phone: document.getElementById('phone').value.trim(),
        specialization: document.getElementById('specialization').value,
        experience: parseInt(document.getElementById('experience').value),
        hospital: document.getElementById('hospital').value.trim(),
        degreeFile: document.getElementById('degreeFile').files[0]
    };
}

/**
 * Create user account with Firebase Authentication
 * @param {string} email - User email
 * @param {string} password - User password
 * @returns {Promise<UserCredential>} Firebase user credential
 */
async function createUserAccount(email, password) {
    try {
        const userCredential = await auth.createUserWithEmailAndPassword(email, password);
        return userCredential;
    } catch (error) {
        throw error;
    }
}

/**
 * Upload degree file to Firebase Storage
 * @param {File} file - The file to upload
 * @param {string} userId - The user ID for naming the file
 * @returns {Promise<string>} Download URL of the uploaded file
 */
async function uploadDegreeFile(file, userId) {
    // Show progress bar
    const progressContainer = document.getElementById('uploadProgress');
    const progressBar = document.getElementById('progressBar');
    const progressPercent = document.getElementById('progressPercent');
    progressContainer.classList.remove('hidden');

    // Create file reference with unique name
    const fileExtension = file.name.split('.').pop();
    const fileName = `degrees/${userId}_${Date.now()}.${fileExtension}`;
    const storageRef = storage.ref(fileName);

    // Create upload task
    const uploadTask = storageRef.put(file);

    // Monitor upload progress
    return new Promise((resolve, reject) => {
        uploadTask.on('state_changed',
            // Progress handler
            (snapshot) => {
                const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                progressBar.style.width = progress + '%';
                progressPercent.textContent = Math.round(progress) + '%';
            },
            // Error handler
            (error) => {
                progressContainer.classList.add('hidden');
                reject(error);
            },
            // Success handler
            async () => {
                const downloadURL = await uploadTask.snapshot.ref.getDownloadURL();
                progressContainer.classList.add('hidden');
                resolve(downloadURL);
            }
        );
    });
}

/**
 * Save doctor data to Firestore pending_doctors collection
 * @param {string} userId - The user ID
 * @param {Object} formData - The form data
 * @param {string} degreeUrl - The degree file download URL
 */
async function saveDoctorData(userId, formData, degreeUrl) {
    const doctorData = {
        uid: userId,
        name: formData.fullName,
        email: formData.email,
        phone: formData.phone,
        specialization: formData.specialization,
        experience: formData.experience,
        hospital: formData.hospital,
        degreeUrl: degreeUrl,
        status: 'pending',
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };

    // Save to pending_doctors collection
    await db.collection('pending_doctors').doc(userId).set(doctorData);
}

/**
 * Handle registration errors
 * @param {Error} error - The error object
 */
function handleRegistrationError(error) {
    let errorMessage = 'Registration failed. Please try again.';

    // Handle specific Firebase Auth errors
    switch (error.code) {
        case 'auth/email-already-in-use':
            errorMessage = 'This email is already registered. Please login or use a different email.';
            break;
        case 'auth/invalid-email':
            errorMessage = 'Please enter a valid email address.';
            break;
        case 'auth/weak-password':
            errorMessage = 'Password should be at least 6 characters long.';
            break;
        case 'auth/operation-not-allowed':
            errorMessage = 'Email/password accounts are not enabled. Please contact support.';
            break;
        case 'storage/unauthorized':
            errorMessage = 'Unauthorized to upload files. Please try again.';
            break;
        case 'storage/canceled':
            errorMessage = 'File upload was canceled.';
            break;
        default:
            errorMessage = error.message || errorMessage;
    }

    showToast(errorMessage, 'error');
}

/**
 * Show registration success state
 */
function showRegistrationSuccess() {
    // Hide the form
    const form = document.getElementById('doctorRegistrationForm');
    form.classList.add('hidden');

    // Show success card
    const statusCard = document.getElementById('statusCard');
    statusCard.classList.remove('hidden');

    // Scroll to status card
    statusCard.scrollIntoView({ behavior: 'smooth', block: 'center' });

    // Sign out the user (they shouldn't be logged in until approved)
    auth.signOut();
}

/**
 * Validate email format
 * @param {string} email - Email to validate
 * @returns {boolean} True if valid
 */
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

/**
 * Validate phone number format
 * @param {string} phone - Phone number to validate
 * @returns {boolean} True if valid
 */
function isValidPhone(phone) {
    // Basic phone validation - allows various formats
    const phoneRegex = /^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}$/;
    return phoneRegex.test(phone.replace(/\s/g, ''));
}
