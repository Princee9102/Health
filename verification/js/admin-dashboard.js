/**
 * Admin Dashboard JavaScript
 * 
 * This file handles all admin dashboard functionality including:
 * - Authentication state management
 * - Fetching pending doctors from Firestore
 * - Approving doctors (moving from pending_doctors to approved_doctors)
 * - Rejecting doctors (deleting from pending_doctors)
 * - Search and filter functionality
 * - Real-time statistics
 */

// Global state
let allDoctors = [];           // All pending doctors
let filteredDoctors = [];      // Filtered list for display
let currentDoctorId = null;    // Currently selected doctor for modal actions

// Wait for DOM to be fully loaded
document.addEventListener('DOMContentLoaded', function() {
    console.log('Admin Dashboard loaded');
    
    // Initialize authentication check
    initAuthCheck();
    
    // Set current date
    setCurrentDate();
});

/**
 * Check if user is authenticated as admin
 * Redirect to login if not authenticated
 */
function initAuthCheck() {
    auth.onAuthStateChanged(async function(user) {
        const loadingScreen = document.getElementById('loadingScreen');
        const mainContent = document.getElementById('mainContent');

        if (user) {
            // Verify admin email
            if (user.email === ADMIN_EMAIL) {
                console.log('Admin verified:', user.email);
                
                // Update admin email in UI
                document.getElementById('adminEmail').textContent = user.email;
                
                // Initialize dashboard
                await initDashboard();
                
                // Hide loading, show content
                loadingScreen.style.display = 'none';
                mainContent.style.display = 'flex';
            } else {
                // Not an admin, sign out and redirect
                console.log('Non-admin user, redirecting...');
                await auth.signOut();
                showToast('Access denied. Admin privileges required.', 'error');
                setTimeout(() => {
                    window.location.href = 'admin-login.html';
                }, 1500);
            }
        } else {
            // Not logged in, redirect to login
            console.log('No user logged in, redirecting to login...');
            window.location.href = 'admin-login.html';
        }
    });
}

/**
 * Initialize dashboard components
 */
async function initDashboard() {
    // Fetch initial data
    await fetchPendingDoctors();
    await updateStatistics();
    
    // Initialize event listeners
    initEventListeners();
    
    // Initialize modals
    initModals();
}

/**
 * Set up all event listeners
 */
function initEventListeners() {
    // Logout button
    document.getElementById('logoutBtn').addEventListener('click', handleLogout);
    
    // Refresh button
    document.getElementById('refreshBtn').addEventListener('click', async function() {
        this.classList.add('animate-spin');
        await fetchPendingDoctors();
        await updateStatistics();
        this.classList.remove('animate-spin');
        showToast('Data refreshed', 'success');
    });
    
    // Search input with debounce
    const searchInput = document.getElementById('searchInput');
    let searchTimeout;
    searchInput.addEventListener('input', function() {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            filterDoctors();
        }, 300);
    });
    
    // Specialization filter
    document.getElementById('specializationFilter').addEventListener('change', filterDoctors);
    
    // Sort order
    document.getElementById('sortOrder').addEventListener('change', filterDoctors);
}

/**
 * Initialize modal functionality
 */
function initModals() {
    // Preview modal close
    document.getElementById('closePreviewModal').addEventListener('click', closePreviewModal);
    document.getElementById('previewModal').addEventListener('click', function(e) {
        if (e.target === this) closePreviewModal();
    });
    
    // Modal approve/reject buttons
    document.getElementById('modalApproveBtn').addEventListener('click', function() {
        closePreviewModal();
        showConfirmation('approve', currentDoctorId);
    });
    
    document.getElementById('modalRejectBtn').addEventListener('click', function() {
        closePreviewModal();
        showConfirmation('reject', currentDoctorId);
    });
    
    // Confirmation modal
    document.getElementById('confirmCancel').addEventListener('click', closeConfirmModal);
    document.getElementById('confirmModal').addEventListener('click', function(e) {
        if (e.target === this) closeConfirmModal();
    });
}

/**
 * Handle admin logout
 */
async function handleLogout() {
    try {
        await auth.signOut();
        showToast('Logged out successfully', 'success');
        setTimeout(() => {
            window.location.href = 'admin-login.html';
        }, 1000);
    } catch (error) {
        console.error('Logout error:', error);
        showToast('Error logging out', 'error');
    }
}

/**
 * Fetch all pending doctors from Firestore
 */
async function fetchPendingDoctors() {
    try {
        // Show loading skeletons
        showLoadingSkeletons();
        
        // Query pending_doctors collection
        const snapshot = await db.collection('pending_doctors')
            .orderBy('createdAt', 'desc')
            .get();
        
        // Convert to array
        allDoctors = [];
        snapshot.forEach(doc => {
            allDoctors.push({
                id: doc.id,
                ...doc.data()
            });
        });
        
        console.log('Fetched pending doctors:', allDoctors.length);
        
        // Apply filters and display
        filterDoctors();
        
    } catch (error) {
        console.error('Error fetching doctors:', error);
        showToast('Error loading doctors. Please refresh.', 'error');
        hideLoadingSkeletons();
    }
}

/**
 * Filter and sort doctors based on search and filters
 */
function filterDoctors() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const specialization = document.getElementById('specializationFilter').value;
    const sortOrder = document.getElementById('sortOrder').value;
    
    // Apply filters
    filteredDoctors = allDoctors.filter(doctor => {
        // Search filter
        const matchesSearch = !searchTerm || 
            doctor.name?.toLowerCase().includes(searchTerm) ||
            doctor.email?.toLowerCase().includes(searchTerm) ||
            doctor.hospital?.toLowerCase().includes(searchTerm);
        
        // Specialization filter
        const matchesSpecialization = !specialization || doctor.specialization === specialization;
        
        return matchesSearch && matchesSpecialization;
    });
    
    // Apply sorting
    filteredDoctors.sort((a, b) => {
        switch (sortOrder) {
            case 'oldest':
                return (a.createdAt?.toMillis() || 0) - (b.createdAt?.toMillis() || 0);
            case 'name':
                return (a.name || '').localeCompare(b.name || '');
            case 'newest':
            default:
                return (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0);
        }
    });
    
    // Update results count
    document.getElementById('resultsCount').textContent = `(${filteredDoctors.length} results)`;
    
    // Render cards
    renderDoctorCards();
}

/**
 * Render doctor cards to the DOM
 */
function renderDoctorCards() {
    const container = document.getElementById('doctorCardsContainer');
    const emptyState = document.getElementById('emptyState');
    
    // Hide loading skeletons
    hideLoadingSkeletons();
    
    // Show empty state if no doctors
    if (filteredDoctors.length === 0) {
        container.innerHTML = '';
        emptyState.classList.remove('hidden');
        return;
    }
    
    emptyState.classList.add('hidden');
    
    // Generate HTML for each doctor card
    const cardsHTML = filteredDoctors.map(doctor => createDoctorCardHTML(doctor)).join('');
    container.innerHTML = cardsHTML;
    
    // Attach event listeners to buttons
    attachCardEventListeners();
}

/**
 * Create HTML for a single doctor card
 * @param {Object} doctor - Doctor data object
 * @returns {string} HTML string
 */
function createDoctorCardHTML(doctor) {
    const initials = getInitials(doctor.name || 'Unknown');
    const createdDate = formatDate(doctor.createdAt);
    const bgColor = getRandomColor(doctor.name || 'U');
    
    return `
        <div class="doctor-card bg-white rounded-xl shadow-sm p-6" data-id="${doctor.id}">
            <div class="flex items-start gap-4">
                <!-- Avatar -->
                <div class="w-16 h-16 ${bgColor} rounded-full flex items-center justify-center flex-shrink-0">
                    <span class="text-white text-xl font-semibold">${initials}</span>
                </div>
                
                <!-- Info -->
                <div class="flex-1 min-w-0">
                    <div class="flex items-start justify-between gap-2 mb-2">
                        <h4 class="font-semibold text-gray-800 truncate">${doctor.name || 'Unknown'}</h4>
                        <span class="bg-warning/10 text-warning text-xs px-2 py-1 rounded-full flex-shrink-0">
                            Pending
                        </span>
                    </div>
                    
                    <div class="space-y-1 text-sm text-gray-600">
                        <p class="flex items-center gap-2">
                            <svg class="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path>
                            </svg>
                            <span class="truncate">${doctor.specialization || 'Not specified'}</span>
                        </p>
                        <p class="flex items-center gap-2">
                            <svg class="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path>
                            </svg>
                            <span>${doctor.experience || 0} years experience</span>
                        </p>
                        <p class="flex items-center gap-2">
                            <svg class="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path>
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path>
                            </svg>
                            <span class="truncate">${doctor.hospital || 'Not specified'}</span>
                        </p>
                    </div>
                    
                    <p class="text-xs text-gray-400 mt-2">
                        Applied: ${createdDate}
                    </p>
                </div>
            </div>
            
            <!-- Action Buttons -->
            <div class="mt-4 pt-4 border-t border-gray-100 flex flex-wrap gap-3">
                <button 
                    class="view-btn flex-1 flex items-center justify-center gap-2 px-4 py-2 border border-gray-200 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                    data-id="${doctor.id}"
                >
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path>
                    </svg>
                    <span>View</span>
                </button>
                <button 
                    class="approve-btn flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-secondary hover:bg-green-600 text-white rounded-lg transition-colors"
                    data-id="${doctor.id}"
                >
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                    </svg>
                    <span>Approve</span>
                </button>
                <button 
                    class="reject-btn flex items-center justify-center gap-2 px-4 py-2 border border-danger text-danger hover:bg-danger hover:text-white rounded-lg transition-colors"
                    data-id="${doctor.id}"
                >
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                    </svg>
                </button>
            </div>
        </div>
    `;
}

/**
 * Attach event listeners to card buttons
 */
function attachCardEventListeners() {
    // View buttons
    document.querySelectorAll('.view-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const doctorId = this.dataset.id;
            openPreviewModal(doctorId);
        });
    });
    
    // Approve buttons
    document.querySelectorAll('.approve-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const doctorId = this.dataset.id;
            showConfirmation('approve', doctorId);
        });
    });
    
    // Reject buttons
    document.querySelectorAll('.reject-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const doctorId = this.dataset.id;
            showConfirmation('reject', doctorId);
        });
    });
}

/**
 * Open preview modal with doctor details
 * @param {string} doctorId - Doctor document ID
 */
function openPreviewModal(doctorId) {
    const doctor = allDoctors.find(d => d.id === doctorId);
    if (!doctor) return;
    
    currentDoctorId = doctorId;
    
    const initials = getInitials(doctor.name || 'Unknown');
    const bgColor = getRandomColor(doctor.name || 'U');
    const createdDate = formatDate(doctor.createdAt);
    
    const content = `
        <div class="text-center mb-6">
            <div class="w-24 h-24 ${bgColor} rounded-full flex items-center justify-center mx-auto mb-4">
                <span class="text-white text-3xl font-semibold">${initials}</span>
            </div>
            <h2 class="text-xl font-bold text-gray-800">${doctor.name || 'Unknown'}</h2>
            <p class="text-gray-500">${doctor.specialization || 'Not specified'}</p>
        </div>
        
        <div class="space-y-4">
            <div class="grid grid-cols-2 gap-4">
                <div class="bg-gray-50 p-4 rounded-lg">
                    <p class="text-sm text-gray-500 mb-1">Email</p>
                    <p class="font-medium text-gray-800">${doctor.email || 'N/A'}</p>
                </div>
                <div class="bg-gray-50 p-4 rounded-lg">
                    <p class="text-sm text-gray-500 mb-1">Phone</p>
                    <p class="font-medium text-gray-800">${doctor.phone || 'N/A'}</p>
                </div>
            </div>
            
            <div class="grid grid-cols-2 gap-4">
                <div class="bg-gray-50 p-4 rounded-lg">
                    <p class="text-sm text-gray-500 mb-1">Experience</p>
                    <p class="font-medium text-gray-800">${doctor.experience || 0} years</p>
                </div>
                <div class="bg-gray-50 p-4 rounded-lg">
                    <p class="text-sm text-gray-500 mb-1">Hospital/Clinic</p>
                    <p class="font-medium text-gray-800">${doctor.hospital || 'N/A'}</p>
                </div>
            </div>
            
            <div class="bg-gray-50 p-4 rounded-lg">
                <p class="text-sm text-gray-500 mb-1">Applied On</p>
                <p class="font-medium text-gray-800">${createdDate}</p>
            </div>
            
            <!-- Degree Certificate -->
            <div class="bg-blue-50 border border-blue-200 p-4 rounded-lg">
                <p class="text-sm text-blue-800 font-medium mb-2">Medical Degree Certificate</p>
                ${doctor.degreeUrl ? `
                    <a 
                        href="${doctor.degreeUrl}" 
                        target="_blank" 
                        class="inline-flex items-center gap-2 text-blue-600 hover:text-blue-800"
                    >
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                        </svg>
                        <span>View/Download Certificate</span>
                    </a>
                ` : '<p class="text-gray-500">No certificate uploaded</p>'}
            </div>
        </div>
    `;
    
    document.getElementById('previewModalContent').innerHTML = content;
    document.getElementById('previewModal').classList.remove('hidden');
}

/**
 * Close preview modal
 */
function closePreviewModal() {
    document.getElementById('previewModal').classList.add('hidden');
    currentDoctorId = null;
}

/**
 * Show confirmation modal
 * @param {string} action - 'approve' or 'reject'
 * @param {string} doctorId - Doctor document ID
 */
function showConfirmation(action, doctorId) {
    const doctor = allDoctors.find(d => d.id === doctorId);
    if (!doctor) return;
    
    currentDoctorId = doctorId;
    
    const confirmIcon = document.getElementById('confirmIcon');
    const confirmTitle = document.getElementById('confirmTitle');
    const confirmMessage = document.getElementById('confirmMessage');
    const confirmAction = document.getElementById('confirmAction');
    
    if (action === 'approve') {
        confirmIcon.className = 'w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center bg-secondary/10';
        confirmIcon.innerHTML = '<svg class="w-8 h-8 text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>';
        confirmTitle.textContent = 'Approve Doctor?';
        confirmMessage.textContent = `Are you sure you want to approve ${doctor.name}? They will be able to log in and access the doctor portal.`;
        confirmAction.className = 'px-6 py-2 bg-secondary hover:bg-green-600 text-white rounded-lg transition-colors';
        confirmAction.textContent = 'Approve';
        confirmAction.onclick = () => approveDoctor(doctorId);
    } else {
        confirmIcon.className = 'w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center bg-danger/10';
        confirmIcon.innerHTML = '<svg class="w-8 h-8 text-danger" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>';
        confirmTitle.textContent = 'Reject Application?';
        confirmMessage.textContent = `Are you sure you want to reject ${doctor.name}'s application? This action cannot be undone.`;
        confirmAction.className = 'px-6 py-2 bg-danger hover:bg-red-600 text-white rounded-lg transition-colors';
        confirmAction.textContent = 'Reject';
        confirmAction.onclick = () => rejectDoctor(doctorId);
    }
    
    document.getElementById('confirmModal').classList.remove('hidden');
}

/**
 * Close confirmation modal
 */
function closeConfirmModal() {
    document.getElementById('confirmModal').classList.add('hidden');
}

/**
 * Approve a doctor
 * Move from pending_doctors to approved_doctors
 * @param {string} doctorId - Doctor document ID
 */
async function approveDoctor(doctorId) {
    closeConfirmModal();
    showLoading(true);
    
    try {
        const doctor = allDoctors.find(d => d.id === doctorId);
        if (!doctor) throw new Error('Doctor not found');
        
        // Prepare approved doctor data
        const approvedData = {
            ...doctor,
            status: 'approved',
            approvedAt: firebase.firestore.FieldValue.serverTimestamp(),
            approvedBy: auth.currentUser.email,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        };
        
        // Remove internal id field
        delete approvedData.id;
        
        // Use a batch to ensure atomicity
        const batch = db.batch();
        
        // Add to approved_doctors
        const approvedRef = db.collection('approved_doctors').doc(doctorId);
        batch.set(approvedRef, approvedData);
        
        // Delete from pending_doctors
        const pendingRef = db.collection('pending_doctors').doc(doctorId);
        batch.delete(pendingRef);
        
        // Commit the batch
        await batch.commit();
        
        console.log('Doctor approved:', doctorId);
        showToast(`${doctor.name} has been approved!`, 'success');
        
        // Refresh data
        await fetchPendingDoctors();
        await updateStatistics();
        
    } catch (error) {
        console.error('Error approving doctor:', error);
        showToast('Error approving doctor. Please try again.', 'error');
    } finally {
        showLoading(false);
    }
}

/**
 * Reject a doctor
 * Delete from pending_doctors and optionally from storage
 * @param {string} doctorId - Doctor document ID
 */
async function rejectDoctor(doctorId) {
    closeConfirmModal();
    showLoading(true);
    
    try {
        const doctor = allDoctors.find(d => d.id === doctorId);
        if (!doctor) throw new Error('Doctor not found');
        
        // Delete degree file from storage (optional - uncomment if needed)
        // if (doctor.degreeUrl) {
        //     try {
        //         const storageRef = storage.refFromURL(doctor.degreeUrl);
        //         await storageRef.delete();
        //     } catch (storageError) {
        //         console.warn('Could not delete degree file:', storageError);
        //     }
        // }
        
        // Log rejection for audit (optional)
        await db.collection('rejected_doctors').doc(doctorId).set({
            ...doctor,
            status: 'rejected',
            rejectedAt: firebase.firestore.FieldValue.serverTimestamp(),
            rejectedBy: auth.currentUser.email
        });
        
        // Delete from pending_doctors
        await db.collection('pending_doctors').doc(doctorId).delete();
        
        console.log('Doctor rejected:', doctorId);
        showToast(`${doctor.name}'s application has been rejected.`, 'info');
        
        // Refresh data
        await fetchPendingDoctors();
        await updateStatistics();
        
    } catch (error) {
        console.error('Error rejecting doctor:', error);
        showToast('Error rejecting doctor. Please try again.', 'error');
    } finally {
        showLoading(false);
    }
}

/**
 * Update dashboard statistics
 */
async function updateStatistics() {
    try {
        // Pending count (from local data)
        document.getElementById('pendingCount').textContent = allDoctors.length;
        
        // Total approved doctors
        const approvedSnapshot = await db.collection('approved_doctors').get();
        const totalApproved = approvedSnapshot.size;
        document.getElementById('totalApproved').textContent = totalApproved;
        document.getElementById('approvedCountNav').textContent = totalApproved;
        
        // Approved today
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        let approvedToday = 0;
        
        approvedSnapshot.forEach(doc => {
            const data = doc.data();
            if (data.approvedAt) {
                const approvedDate = data.approvedAt.toDate();
                if (approvedDate >= today) {
                    approvedToday++;
                }
            }
        });
        document.getElementById('approvedToday').textContent = approvedToday;
        
        // Total rejected
        const rejectedSnapshot = await db.collection('rejected_doctors').get();
        document.getElementById('totalRejected').textContent = rejectedSnapshot.size;
        
    } catch (error) {
        console.error('Error updating statistics:', error);
    }
}

/**
 * Show loading skeletons
 */
function showLoadingSkeletons() {
    document.querySelectorAll('.skeleton-card').forEach(el => {
        el.style.display = 'block';
    });
}

/**
 * Hide loading skeletons
 */
function hideLoadingSkeletons() {
    document.querySelectorAll('.skeleton-card').forEach(el => {
        el.style.display = 'none';
    });
}

/**
 * Set current date in header
 */
function setCurrentDate() {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    document.getElementById('currentDate').textContent = new Date().toLocaleDateString('en-US', options);
}

/**
 * Get initials from a name
 * @param {string} name - Full name
 * @returns {string} Up to 2 initials
 */
function getInitials(name) {
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
}

/**
 * Get a consistent color based on name
 * @param {string} name - Name to hash
 * @returns {string} Tailwind background color class
 */
function getRandomColor(name) {
    const colors = [
        'bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-pink-500',
        'bg-indigo-500', 'bg-teal-500', 'bg-orange-500', 'bg-cyan-500'
    ];
    const index = name.charCodeAt(0) % colors.length;
    return colors[index];
}
