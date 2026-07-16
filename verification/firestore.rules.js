/**
 * Firestore Security Rules for Doctor Verification System
 * 
 * Deploy these rules to your Firebase project:
 * 1. Go to Firebase Console > Firestore Database > Rules
 * 2. Copy and paste the rules below
 * 3. Click "Publish"
 * 
 * IMPORTANT: In production, use Firebase Custom Claims for admin verification
 * instead of hardcoding the admin email. See:
 * https://firebase.google.com/docs/auth/admin/custom-claims
 */

/*
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Helper function to check if user is authenticated
    function isAuthenticated() {
      return request.auth != null;
    }
    
    // Helper function to check if user is admin
    // In production, use custom claims: request.auth.token.admin == true
    function isAdmin() {
      return isAuthenticated() && request.auth.token.email == 'admin@healthclinic.com';
    }
    
    // Helper function to check if user owns this document
    function isOwner(userId) {
      return isAuthenticated() && request.auth.uid == userId;
    }
    
    // pending_doctors collection rules
    // - Doctors can create their own entries
    // - Only admin can read all, update, or delete
    match /pending_doctors/{doctorId} {
      // Allow create if authenticated user is creating their own entry
      allow create: if isAuthenticated() 
                    && request.auth.uid == doctorId
                    && request.resource.data.status == 'pending'
                    && request.resource.data.email == request.auth.token.email;
      
      // Only admin can read pending doctors
      allow read: if isAdmin();
      
      // Only admin can update or delete
      allow update, delete: if isAdmin();
    }
    
    // approved_doctors collection rules
    // - Only admin can write
    // - Authenticated users can read (for public doctor listing)
    match /approved_doctors/{doctorId} {
      // Anyone authenticated can read approved doctors
      allow read: if isAuthenticated();
      
      // Only admin can create, update, or delete
      // Also allow doctors to update their own profile
      allow create, delete: if isAdmin();
      allow update: if isAdmin() || isOwner(doctorId);
    }
    
    // appointments collection rules
    // - Patients can create appointments
    // - Patients can read/cancel their own appointments
    // - Doctors can read/update appointments assigned to them
    match /appointments/{appointmentId} {
      // Allow authenticated users to create appointments
      allow create: if isAuthenticated() 
                    && request.resource.data.patientId == request.auth.uid;
      
      // Allow read if user is the patient or the doctor
      allow read: if isAuthenticated() 
                  && (resource.data.patientId == request.auth.uid 
                      || resource.data.doctorId == request.auth.uid);
      
      // Allow update if user is the patient (cancel) or doctor (status/notes)
      allow update: if isAuthenticated() 
                    && (resource.data.patientId == request.auth.uid 
                        || resource.data.doctorId == request.auth.uid);
      
      // Only admin can delete
      allow delete: if isAdmin();
    }
    
    // rejected_doctors collection rules (for audit trail)
    // - Only admin can read/write
    match /rejected_doctors/{doctorId} {
      allow read, write: if isAdmin();
    }
    
    // admin_access_logs collection (for security auditing)
    match /admin_access_logs/{logId} {
      // Only admin can read logs
      allow read: if isAdmin();
      
      // Anyone can write (for logging failed attempts)
      // In production, use Cloud Functions for better security
      allow create: if true;
    }
    
    // Deny all other access by default
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
*/

// ============================================
// Firebase Storage Security Rules
// ============================================
/*
Deploy these rules to Firebase Console > Storage > Rules:

rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    
    // Degree certificates storage rules
    match /degrees/{fileName} {
      // Allow authenticated users to upload their own files
      // File name must start with their UID
      allow write: if request.auth != null
                   && fileName.matches('^' + request.auth.uid + '_.*')
                   && request.resource.size < 5 * 1024 * 1024  // Max 5MB
                   && (request.resource.contentType.matches('application/pdf')
                       || request.resource.contentType.matches('image/jpeg')
                       || request.resource.contentType.matches('image/png'));
      
      // Only admin can read/delete degree certificates
      allow read: if request.auth != null 
                  && request.auth.token.email == 'admin@healthclinic.com';
      
      allow delete: if request.auth != null 
                    && request.auth.token.email == 'admin@healthclinic.com';
    }
    
    // Deny all other access
    match /{allPaths=**} {
      allow read, write: if false;
    }
  }
}
*/

// ============================================
// Production Recommendations
// ============================================
/*
1. Use Custom Claims for Admin Verification:
   - Set up Firebase Admin SDK on your backend
   - Use admin.auth().setCustomUserClaims(uid, { admin: true })
   - In rules, check: request.auth.token.admin == true

2. Rate Limiting:
   - Implement rate limiting in Cloud Functions
   - Or use third-party services like reCAPTCHA

3. Email Verification:
   - Require email verification before allowing doctor registration
   - request.auth.token.email_verified == true

4. Data Validation:
   - Add more specific validation for each field
   - Use schemas or validation libraries

5. Backup Strategy:
   - Set up automated Firestore backups
   - Use Firebase Extensions or Cloud Functions

6. Monitoring:
   - Set up Firebase AlertS for security rules denials
   - Monitor Firestore usage and quotas

Example with Custom Claims:
   
   function isAdmin() {
     return request.auth != null && request.auth.token.admin == true;
   }
*/

console.log('Security rules reference file loaded.');
console.log('Copy the rules above to your Firebase Console.');
