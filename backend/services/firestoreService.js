// backend/services/firestoreService.js
const { initializeApp, applicationDefault, cert } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const admin = require('firebase-admin');
const path = require('path');

// Load service account key from backend/firebaseServiceAccountKey.json
const serviceAccountPath = path.join(__dirname, '../firebaseServiceAccountKey.json');

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(require(serviceAccountPath)),
  });
}

const db = getFirestore();

const APPROVED_DOCTORS_COLLECTION = 'approved_doctors';

module.exports = {
  // Get all doctors
  async getAllDoctors() {
    const snapshot = await db.collection(APPROVED_DOCTORS_COLLECTION).get();
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },

  // Get doctor by ID
  async getDoctorById(doctorId) {
    const doc = await db.collection(APPROVED_DOCTORS_COLLECTION).doc(doctorId).get();
    if (!doc.exists) return null;
    return { id: doc.id, ...doc.data() };
  },

  // Add a new doctor
  async addDoctor(doctorData) {
    const ref = await db.collection(APPROVED_DOCTORS_COLLECTION).add(doctorData);
    return ref.id;
  },

  // Update doctor
  async updateDoctor(doctorId, updateData) {
    await db.collection(APPROVED_DOCTORS_COLLECTION).doc(doctorId).update(updateData);
  },

  // Delete doctor (from approved_doctors collection used by admin dashboard)
  async deleteDoctor(doctorId) {
    try {
      if (!doctorId || doctorId.trim() === '') {
        throw new Error('Invalid doctor ID provided');
      }
      
      console.log('📝 Attempting to delete doctor from Firestore:', doctorId);
      const docRef = db.collection('approved_doctors').doc(doctorId);
      const docSnapshot = await docRef.get();
      
      if (!docSnapshot.exists) {
        console.warn('⚠️ Doctor not found in Firestore:', doctorId);
        console.warn('Available documents:', (await db.collection('approved_doctors').get()).docs.map(d => d.id));
        throw new Error(`Doctor with ID ${doctorId} not found in database`);
      }

      console.log('🔍 Found doctor, proceeding with deletion...');
      await docRef.delete();
      console.log('✅ Doctor successfully deleted from Firestore:', doctorId);
      
      // Verify deletion
      const verifySnap = await docRef.get();
      if (verifySnap.exists) {
        console.error('❌ ERROR: Doctor still exists after deletion attempt!');
        throw new Error('Delete verification failed - doctor still exists');
      }
      
      console.log('✔️ Deletion verified successfully');
      return { success: true };
    } catch (error) {
      console.error('❌ Error deleting doctor from Firestore:', error.message);
      throw error;
    }
  },
};
