import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { onAuthStateChanged, signOut, updatePassword, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { 
  collection, 
  getDocs, 
  doc, 
  setDoc, 
  deleteDoc, 
  serverTimestamp,
  orderBy,
  query
} from 'firebase/firestore';
import { firebaseAuth, firestore, ADMIN_EMAIL } from '../../config/firebase';
import toast from 'react-hot-toast';

const AdminDashboard = () => {
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [doctors, setDoctors] = useState([]);
  const [approvedDoctors, setApprovedDoctors] = useState([]);
  const [filteredDoctors, setFilteredDoctors] = useState([]);
  const [filteredApprovedDoctors, setFilteredApprovedDoctors] = useState([]);
  const [activeTab, setActiveTab] = useState('pending');
  const [stats, setStats] = useState({
    pending: 0,
    approvedToday: 0,
    totalApproved: 0,
    totalRejected: 0
  });
  
  const [searchTerm, setSearchTerm] = useState('');
  const [specializationFilter, setSpecializationFilter] = useState('');
  const [sortOrder, setSortOrder] = useState('newest');
  
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showRemoveModal, setShowRemoveModal] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);
  const [processingId, setProcessingId] = useState(null);
  const [showImageModal, setShowImageModal] = useState(false);
  
  // Password change state
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [changingPassword, setChangingPassword] = useState(false);

  const specializations = [
    'General Practitioner', 'Cardiologist', 'Dermatologist', 'Neurologist',
    'Orthopedic', 'Pediatrician', 'Psychiatrist', 'Gynecologist',
    'Ophthalmologist', 'ENT Specialist', 'Dentist', 'Surgeon',
    'Oncologist', 'Urologist', 'Radiologist', 'Other'
  ];

  // Check auth
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(firebaseAuth, (user) => {
      if (!user || user.email !== ADMIN_EMAIL) {
        navigate('/admin/login');
      } else {
        fetchData();
      }
    });

    return () => unsubscribe();
  }, [navigate]);

  // Fetch all data
  const fetchData = async () => {
    setLoading(true);
    try {
      await Promise.all([fetchPendingDoctors(), fetchApprovedDoctors(), fetchStats()]);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Error loading data');
    } finally {
      setLoading(false);
    }
  };

  // Fetch pending doctors
  const fetchPendingDoctors = async () => {
    try {
      const q = query(collection(firestore, 'pending_doctors'), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      const doctorsList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      console.log('📋 Pending doctors:', doctorsList);
      setDoctors(doctorsList);
      setFilteredDoctors(doctorsList);
    } catch (error) {
      console.error('❌ Error fetching pending doctors:', error);
      setDoctors([]);
      setFilteredDoctors([]);
    }
  };

  // Fetch approved doctors (from backend API for consistency)
  const fetchApprovedDoctors = async () => {
    try {
      const { doctorsAPI } = await import('../../services/api');
      const response = await doctorsAPI.getAll();
      console.log('✅ API Response:', response);
      
      // Handle response structure correctly
      let doctorsList = [];
      if (response && response.data) {
        doctorsList = Array.isArray(response.data) ? response.data : [];
      } else if (Array.isArray(response)) {
        doctorsList = response;
      }
      
      console.log('📋 Approved doctors list:', doctorsList);
      setApprovedDoctors(doctorsList);
      setFilteredApprovedDoctors(doctorsList);
    } catch (error) {
      console.error('❌ Error fetching approved doctors from API:', error);
      // Fallback to Firestore if backend fails
      try {
        const q = query(collection(firestore, 'approved_doctors'), orderBy('approvedAt', 'desc'));
        const snapshot = await getDocs(q);
        const doctorsList = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        console.log('📋 Approved doctors from Firestore fallback:', doctorsList);
        setApprovedDoctors(doctorsList);
        setFilteredApprovedDoctors(doctorsList);
      } catch (firestoreError) {
        console.error('❌ Firestore fallback also failed:', firestoreError);
        setApprovedDoctors([]);
        setFilteredApprovedDoctors([]);
      }
    }
  };

  // Fetch statistics
  const fetchStats = async () => {
    try {
      const [pendingSnap, approvedSnap, rejectedSnap] = await Promise.all([
        getDocs(collection(firestore, 'pending_doctors')),
        getDocs(collection(firestore, 'approved_doctors')),
        getDocs(collection(firestore, 'rejected_doctors'))
      ]);

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      let approvedToday = 0;
      approvedSnap.forEach(doc => {
        const data = doc.data();
        if (data.approvedAt?.toDate() >= today) {
          approvedToday++;
        }
      });

      setStats({
        pending: pendingSnap.size,
        approvedToday,
        totalApproved: approvedSnap.size,
        totalRejected: rejectedSnap.size
      });
    } catch (error) {
      console.error('❌ Error fetching statistics:', error);
      setStats({
        pending: 0,
        approvedToday: 0,
        totalApproved: 0,
        totalRejected: 0
      });
    }
  };

  // Filter doctors
  const filterDoctors = useCallback(() => {
    let filtered = [...doctors];

    // Search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(d =>
        d.name?.toLowerCase().includes(term) ||
        d.email?.toLowerCase().includes(term) ||
        d.hospital?.toLowerCase().includes(term)
      );
    }

    // Specialization filter
    if (specializationFilter) {
      filtered = filtered.filter(d => d.specialization === specializationFilter);
    }

    // Sort
    filtered.sort((a, b) => {
      switch (sortOrder) {
        case 'oldest':
          return (a.createdAt?.toMillis?.() || 0) - (b.createdAt?.toMillis?.() || 0);
        case 'name':
          return (a.name || '').localeCompare(b.name || '');
        default: // newest
          return (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0);
      }
    });

    setFilteredDoctors(filtered);
  }, [doctors, searchTerm, specializationFilter, sortOrder]);

  // Filter approved doctors
  const filterApprovedDoctors = useCallback(() => {
    let filtered = [...approvedDoctors];

    // Search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(d =>
        d.name?.toLowerCase().includes(term) ||
        d.email?.toLowerCase().includes(term) ||
        d.hospital?.toLowerCase().includes(term)
      );
    }

    // Specialization filter
    if (specializationFilter) {
      filtered = filtered.filter(d => d.specialization === specializationFilter);
    }

    // Sort
    filtered.sort((a, b) => {
      switch (sortOrder) {
        case 'oldest':
          return (a.approvedAt?.toMillis?.() || 0) - (b.approvedAt?.toMillis?.() || 0);
        case 'name':
          return (a.name || '').localeCompare(b.name || '');
        default: // newest
          return (b.approvedAt?.toMillis?.() || 0) - (a.approvedAt?.toMillis?.() || 0);
      }
    });

    setFilteredApprovedDoctors(filtered);
  }, [approvedDoctors, searchTerm, specializationFilter, sortOrder]);

  useEffect(() => {
    filterDoctors();
    filterApprovedDoctors();
  }, [filterDoctors, filterApprovedDoctors]);

  // Approve doctor
  const approveDoctor = async (doctorId) => {
    setProcessingId(doctorId);
    try {
      const doctor = doctors.find(d => d.id === doctorId);
      if (!doctor) throw new Error('Doctor not found');

      // Create approved doctor data
      const approvedData = {
        ...doctor,
        status: 'approved',
        approvedAt: serverTimestamp(),
        approvedBy: firebaseAuth.currentUser?.email,
        updatedAt: serverTimestamp()
      };
      delete approvedData.id;

      // Add to approved_doctors
      await setDoc(doc(firestore, 'approved_doctors', doctorId), approvedData);

      // Delete from pending_doctors
      await deleteDoc(doc(firestore, 'pending_doctors', doctorId));

      toast.success(`${doctor.name} has been approved!`);
      await fetchData();
    } catch (error) {
      console.error('Error approving doctor:', error);
      toast.error('Error approving doctor');
    } finally {
      setProcessingId(null);
      setShowConfirmModal(false);
    }
  };

  // Reject doctor
  const rejectDoctor = async (doctorId) => {
    setProcessingId(doctorId);
    try {
      const doctor = doctors.find(d => d.id === doctorId);
      if (!doctor) throw new Error('Doctor not found');

      // Log rejection
      await setDoc(doc(firestore, 'rejected_doctors', doctorId), {
        ...doctor,
        status: 'rejected',
        rejectedAt: serverTimestamp(),
        rejectedBy: firebaseAuth.currentUser?.email
      });

      // Delete from pending_doctors
      await deleteDoc(doc(firestore, 'pending_doctors', doctorId));

      toast.success(`${doctor.name}'s application has been rejected.`);
      await fetchData();
    } catch (error) {
      console.error('Error rejecting doctor:', error);
      toast.error('Error rejecting doctor');
    } finally {
      setProcessingId(null);
      setShowConfirmModal(false);
    }
  };

  // Remove approved doctor (via backend API)
  const removeDoctor = async (doctorId) => {
    setProcessingId(doctorId);
    try {
      const doctor = approvedDoctors.find(d => d.id === doctorId);
      if (!doctor) throw new Error('Doctor not found');

      // Call backend API to delete doctor
      const response = await import('../../services/api').then(({ doctorsAPI }) => doctorsAPI.delete(doctorId));
      console.log('Delete API Response:', response);

      // Optimistically update UI
      setApprovedDoctors(prev => prev.filter(d => d.id !== doctorId));
      setFilteredApprovedDoctors(prev => prev.filter(d => d.id !== doctorId));

      toast.success(`${doctor.name} has been removed from approved doctors.`);
      
      // Add delay to ensure Firestore is updated before fetching
      await new Promise(resolve => setTimeout(resolve, 1000));
      await fetchData();
    } catch (error) {
      console.error('Error removing doctor:', error);
      toast.error('Error removing doctor');
    } finally {
      setProcessingId(null);
      setShowRemoveModal(false);
      setSelectedDoctor(null);
    }
  };

  // Handle password change
  const handleChangePassword = async (e) => {
    e.preventDefault();
    
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    
    if (passwordData.newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    setChangingPassword(true);
    try {
      const user = firebaseAuth.currentUser;
      
      // Re-authenticate user
      const credential = EmailAuthProvider.credential(user.email, passwordData.currentPassword);
      await reauthenticateWithCredential(user, credential);
      
      // Update password
      await updatePassword(user, passwordData.newPassword);
      
      toast.success('Password changed successfully!');
      setShowPasswordModal(false);
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      console.error('Error changing password:', error);
      if (error.code === 'auth/wrong-password') {
        toast.error('Current password is incorrect');
      } else {
        toast.error('Failed to change password');
      }
    } finally {
      setChangingPassword(false);
    }
  };

  // Handle logout
  const handleLogout = async () => {
    try {
      await signOut(firebaseAuth);
      toast.success('Logged out successfully');
      navigate('/admin/login');
    } catch (error) {
      toast.error('Error logging out');
    }
  };

  // Format date
  const formatDate = (timestamp) => {
    if (!timestamp) return 'N/A';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Get initials
  const getInitials = (name) => {
    if (!name) return 'U';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  // Get color based on name
  const getAvatarColor = (name) => {
    const colors = [
      'bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-pink-500',
      'bg-indigo-500', 'bg-teal-500', 'bg-orange-500', 'bg-cyan-500'
    ];
    const index = (name?.charCodeAt(0) || 0) % colors.length;
    return colors[index];
  };

  // Open preview modal
  const openPreview = (doctor) => {
    setSelectedDoctor(doctor);
    setShowPreviewModal(true);
  };

  // Open confirm modal
  const openConfirm = (action, doctor) => {
    setSelectedDoctor(doctor);
    setConfirmAction(action);
    setShowConfirmModal(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-indigo-500 border-t-transparent mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-800">Doctor Verification Dashboard</h1>
              <p className="text-sm text-gray-500">Review and approve doctor registrations</p>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={fetchData}
                className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                <span className="hidden sm:inline">Refresh</span>
              </button>
              <button
                onClick={() => setShowPasswordModal(true)}
                className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                </svg>
                <span className="hidden sm:inline">Change Password</span>
              </button>
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-xl shadow-sm p-6 border-l-4 border-yellow-500">
            <p className="text-sm text-gray-500 mb-1">Pending Review</p>
            <p className="text-3xl font-bold text-gray-800">{stats.pending}</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-6 border-l-4 border-green-500">
            <p className="text-sm text-gray-500 mb-1">Approved Today</p>
            <p className="text-3xl font-bold text-gray-800">{stats.approvedToday}</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-6 border-l-4 border-blue-500">
            <p className="text-sm text-gray-500 mb-1">Total Approved</p>
            <p className="text-3xl font-bold text-gray-800">{stats.totalApproved}</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-6 border-l-4 border-red-500">
            <p className="text-sm text-gray-500 mb-1">Total Rejected</p>
            <p className="text-3xl font-bold text-gray-800">{stats.totalRejected}</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setActiveTab('pending')}
            className={`px-6 py-3 rounded-lg font-medium transition-colors ${
              activeTab === 'pending'
                ? 'bg-indigo-600 text-white'
                : 'bg-white text-gray-600 hover:bg-gray-50'
            }`}
          >
            Pending Applications
            {stats.pending > 0 && (
              <span className={`ml-2 px-2 py-0.5 rounded-full text-xs ${
                activeTab === 'pending' ? 'bg-white/20' : 'bg-yellow-100 text-yellow-800'
              }`}>
                {stats.pending}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('approved')}
            className={`px-6 py-3 rounded-lg font-medium transition-colors ${
              activeTab === 'approved'
                ? 'bg-indigo-600 text-white'
                : 'bg-white text-gray-600 hover:bg-gray-50'
            }`}
          >
            Approved Doctors
            <span className={`ml-2 px-2 py-0.5 rounded-full text-xs ${
              activeTab === 'approved' ? 'bg-white/20' : 'bg-green-100 text-green-800'
            }`}>
              {stats.totalApproved}
            </span>
          </button>
        </div>

        {/* Search and Filter */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <svg className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by name, email, or hospital..."
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
              />
            </div>
            <select
              value={specializationFilter}
              onChange={(e) => setSpecializationFilter(e.target.value)}
              className="px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none bg-white min-w-[200px]"
            >
              <option value="">All Specializations</option>
              {specializations.map(spec => (
                <option key={spec} value={spec}>{spec}</option>
              ))}
            </select>
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none bg-white min-w-[150px]"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="name">Name A-Z</option>
            </select>
          </div>
        </div>

        {/* Results Count */}
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-gray-800">
            {activeTab === 'pending' ? 'Pending Applications' : 'Approved Doctors'}
            <span className="text-sm font-normal text-gray-500 ml-2">
              ({activeTab === 'pending' ? filteredDoctors.length : filteredApprovedDoctors.length} results)
            </span>
          </h3>
        </div>

        {/* Pending Doctor Cards */}
        {activeTab === 'pending' && (
          <>
            {filteredDoctors.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-gray-800 mb-2">No Pending Applications</h3>
            <p className="text-gray-500">All doctor registrations have been reviewed.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredDoctors.map(doctor => (
              <div
                key={doctor.id}
                className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start gap-4">
                  <div className={`w-16 h-16 ${getAvatarColor(doctor.name)} rounded-full flex items-center justify-center flex-shrink-0`}>
                    <span className="text-white text-xl font-semibold">
                      {getInitials(doctor.name)}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h4 className="font-semibold text-gray-800 truncate">{doctor.name}</h4>
                      <span className="bg-yellow-100 text-yellow-700 text-xs px-2 py-1 rounded-full flex-shrink-0">
                        Pending
                      </span>
                    </div>
                    <div className="space-y-1 text-sm text-gray-600">
                      <p className="flex items-center gap-2">
                        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                        </svg>
                        <span className="truncate">{doctor.specialization || 'Not specified'}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                        <span>{doctor.experience || 0} years experience</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <span className="truncate">{doctor.hospital || 'Not specified'}</span>
                      </p>
                    </div>
                    <p className="text-xs text-gray-400 mt-2">
                      Applied: {formatDate(doctor.createdAt)}
                    </p>
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-4 pt-4 border-t border-gray-100 flex flex-wrap gap-3">
                  <button
                    onClick={() => openPreview(doctor)}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 border border-gray-200 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                    <span>View</span>
                  </button>
                  <button
                    onClick={() => openConfirm('approve', doctor)}
                    disabled={processingId === doctor.id}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg transition-colors disabled:opacity-50"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Approve</span>
                  </button>
                  <button
                    onClick={() => openConfirm('reject', doctor)}
                    disabled={processingId === doctor.id}
                    className="flex items-center justify-center gap-2 px-4 py-2 border border-red-500 text-red-500 hover:bg-red-500 hover:text-white rounded-lg transition-colors disabled:opacity-50"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
          </>
        )}

        {/* Approved Doctors Section */}
        {activeTab === 'approved' && (
          <>
            {filteredApprovedDoctors.length === 0 ? (
              <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-gray-800 mb-2">No Approved Doctors</h3>
                <p className="text-gray-500">Approved doctors will appear here.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredApprovedDoctors.map(doctor => (
                  <div
                    key={doctor.id}
                    className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start gap-4">
                      <div className={`w-14 h-14 ${getAvatarColor(doctor.name)} rounded-full flex items-center justify-center flex-shrink-0`}>
                        <span className="text-white font-bold text-lg">{getInitials(doctor.name)}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-gray-800 truncate">Dr. {doctor.name}</h4>
                        <p className="text-sm text-indigo-600">{doctor.specialization}</p>
                        <p className="text-xs text-gray-500 truncate">{doctor.email}</p>
                      </div>
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        <span className="w-1.5 h-1.5 bg-green-500 rounded-full mr-1"></span>
                        Active
                      </span>
                    </div>

                    <div className="mt-4 pt-4 border-t border-gray-100 space-y-2 text-sm">
                      <p className="text-gray-600"><span className="text-gray-500">Hospital:</span> {doctor.hospital || 'N/A'}</p>
                      <p className="text-gray-600"><span className="text-gray-500">Experience:</span> {doctor.experience} years</p>
                      <p className="text-gray-600"><span className="text-gray-500">Approved:</span> {formatDate(doctor.approvedAt)}</p>
                    </div>

                    <div className="mt-4 pt-4 border-t border-gray-100 flex gap-2">
                      <button
                        onClick={() => {
                          setSelectedDoctor(doctor);
                          setShowPreviewModal(true);
                        }}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors text-sm"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        View
                      </button>
                      <button
                        onClick={() => {
                          setSelectedDoctor(doctor);
                          setShowRemoveModal(true);
                        }}
                        disabled={processingId === doctor.id}
                        className="flex items-center justify-center gap-2 px-4 py-2 bg-red-100 hover:bg-red-200 text-red-600 rounded-lg transition-colors text-sm disabled:opacity-50"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </main>

      {/* Preview Modal */}
      {showPreviewModal && selectedDoctor && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-800">Doctor Details</h3>
              <button
                onClick={() => setShowPreviewModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
              <div className="text-center mb-6">
                <div className={`w-24 h-24 ${getAvatarColor(selectedDoctor.name)} rounded-full flex items-center justify-center mx-auto mb-4`}>
                  <span className="text-white text-3xl font-semibold">
                    {getInitials(selectedDoctor.name)}
                  </span>
                </div>
                <h2 className="text-xl font-bold text-gray-800">{selectedDoctor.name}</h2>
                <p className="text-gray-500">{selectedDoctor.specialization}</p>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-sm text-gray-500 mb-1">Email</p>
                    <p className="font-medium text-gray-800">{selectedDoctor.email}</p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-sm text-gray-500 mb-1">Phone</p>
                    <p className="font-medium text-gray-800">{selectedDoctor.phone || 'N/A'}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-sm text-gray-500 mb-1">Experience</p>
                    <p className="font-medium text-gray-800">{selectedDoctor.experience} years</p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-sm text-gray-500 mb-1">Hospital/Clinic</p>
                    <p className="font-medium text-gray-800">{selectedDoctor.hospital || 'N/A'}</p>
                  </div>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-500 mb-1">Applied On</p>
                  <p className="font-medium text-gray-800">{formatDate(selectedDoctor.createdAt)}</p>
                </div>

                {/* Degree Certificate Section */}
                {(selectedDoctor.degreeUrl || selectedDoctor.degreeFile) && (
                  <div className="border-2 border-indigo-200 rounded-xl overflow-hidden">
                    <div className="bg-gradient-to-r from-indigo-500 to-purple-600 px-4 py-3">
                      <p className="text-white font-semibold flex items-center gap-2">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        Medical Degree Certificate
                      </p>
                    </div>
                    <div className="p-4 bg-gray-50">
                      {selectedDoctor.degreeUrl ? (
                        <div className="space-y-3">
                          {/* Image Preview */}
                          {selectedDoctor.degreeFile?.fileType?.startsWith('image/') || 
                           selectedDoctor.degreeUrl?.match(/\.(jpg|jpeg|png|gif|webp)/i) ||
                           selectedDoctor.degreeUrl?.startsWith('data:image/') ? (
                            <div className="relative bg-white rounded-lg p-3 border border-gray-200 shadow-sm">
                              <img
                                src={selectedDoctor.degreeUrl}
                                alt="Medical Degree Certificate"
                                className="w-full max-h-96 object-contain rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
                                onClick={() => setShowImageModal(true)}
                              />
                              <p className="text-xs text-gray-500 text-center mt-2">Click image to view full size</p>
                            </div>
                          ) : (
                            /* PDF or other file type */
                            <div className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
                              <div className="flex items-center gap-4">
                                <div className="w-16 h-16 bg-red-100 rounded-lg flex items-center justify-center">
                                  <svg className="w-10 h-10 text-red-500" fill="currentColor" viewBox="0 0 24 24">
                                    <path d="M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M18,20H6V4H13V9H18V20M10.92,12.31C10.68,11.54 10.15,9.08 11.55,9.04C12.95,9 12.03,12.16 12.03,12.16C12.42,13.65 14.05,14.72 14.05,14.72C14.55,14.57 17.4,14.24 17,15.72C16.57,17.2 13.5,15.81 13.5,15.81C11.55,15.95 10.09,16.47 10.09,16.47C8.96,18.58 7.64,19.5 7.1,18.61C6.43,17.5 9.23,16.07 9.23,16.07C10.68,13.72 10.9,12.35 10.92,12.31Z" />
                                  </svg>
                                </div>
                                <div className="flex-1">
                                  <p className="font-semibold text-gray-800">{selectedDoctor.degreeFile?.fileName || 'Certificate File'}</p>
                                  <p className="text-sm text-gray-500">{selectedDoctor.degreeFile?.fileType || 'PDF Document'}</p>
                                </div>
                              </div>
                            </div>
                          )}
                          <button
                            onClick={() => setShowImageModal(true)}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm font-medium"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
                            </svg>
                            <span>View Full Size</span>
                          </button>
                        </div>
                      ) : selectedDoctor.degreeFile ? (
                        <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-dashed border-amber-300 rounded-lg p-5">
                          <div className="flex items-start gap-4">
                            <div className="w-14 h-14 bg-amber-100 rounded-full flex items-center justify-center flex-shrink-0">
                              <svg className="w-7 h-7 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                              </svg>
                            </div>
                            <div className="flex-1">
                              <h4 className="font-semibold text-amber-800 mb-1">Certificate Not Viewable</h4>
                              <p className="text-sm text-amber-700 mb-3">
                                This doctor registered before certificate uploads were enabled. The file information was saved but the actual document was not uploaded to storage.
                              </p>
                              <div className="bg-white rounded-lg p-3 border border-amber-200">
                                <div className="flex items-center gap-3">
                                  <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                                  </svg>
                                  <div>
                                    <p className="font-medium text-gray-800 text-sm">{selectedDoctor.degreeFile.fileName}</p>
                                    <p className="text-xs text-gray-500">
                                      {(selectedDoctor.degreeFile.fileSize / 1024).toFixed(1)} KB • {selectedDoctor.degreeFile.fileType || 'Unknown type'}
                                    </p>
                                  </div>
                                </div>
                              </div>
                              <p className="text-xs text-amber-600 mt-3 italic">
                                Note: New registrations will have viewable certificates. You may approve based on other verification or contact the doctor directly.
                              </p>
                            </div>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowPreviewModal(false);
                  openConfirm('reject', selectedDoctor);
                }}
                className="px-6 py-2 border border-red-500 text-red-500 hover:bg-red-500 hover:text-white rounded-lg transition-colors"
              >
                Reject
              </button>
              <button
                onClick={() => {
                  setShowPreviewModal(false);
                  openConfirm('approve', selectedDoctor);
                }}
                className="px-6 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg transition-colors"
              >
                Approve
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Modal */}
      {showConfirmModal && selectedDoctor && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
            <div className="text-center">
              <div className={`w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center ${
                confirmAction === 'approve' ? 'bg-green-100' : 'bg-red-100'
              }`}>
                {confirmAction === 'approve' ? (
                  <svg className="w-8 h-8 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                )}
              </div>
              <h3 className="text-xl font-semibold text-gray-800 mb-2">
                {confirmAction === 'approve' ? 'Approve Doctor?' : 'Reject Application?'}
              </h3>
              <p className="text-gray-600 mb-6">
                {confirmAction === 'approve'
                  ? `Are you sure you want to approve ${selectedDoctor.name}? They will be able to log in and access the doctor portal.`
                  : `Are you sure you want to reject ${selectedDoctor.name}'s application? This action cannot be undone.`}
              </p>
              <div className="flex gap-3 justify-center">
                <button
                  onClick={() => setShowConfirmModal(false)}
                  className="px-6 py-2 border border-gray-300 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (confirmAction === 'approve') {
                      approveDoctor(selectedDoctor.id);
                    } else {
                      rejectDoctor(selectedDoctor.id);
                    }
                  }}
                  disabled={processingId === selectedDoctor.id}
                  className={`px-6 py-2 rounded-lg transition-colors disabled:opacity-50 ${
                    confirmAction === 'approve'
                      ? 'bg-green-500 hover:bg-green-600 text-white'
                      : 'bg-red-500 hover:bg-red-600 text-white'
                  }`}
                >
                  {processingId === selectedDoctor.id ? 'Processing...' : 'Confirm'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Image Modal */}
      {showImageModal && selectedDoctor?.degreeUrl && (
        <div 
          className="fixed inset-0 bg-black/95 z-[60] flex items-center justify-center p-4"
          onClick={() => setShowImageModal(false)}
        >
          <button
            onClick={() => setShowImageModal(false)}
            className="absolute top-4 right-4 p-3 bg-white/10 hover:bg-white/20 rounded-full transition-colors"
          >
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          <div className="max-w-5xl max-h-[90vh] overflow-auto">
            <img
              src={selectedDoctor.degreeUrl}
              alt="Medical Degree Certificate - Full Size"
              className="max-w-full max-h-[90vh] object-contain rounded-lg"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}

      {/* Password Change Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between bg-gradient-to-r from-indigo-500 to-purple-600">
              <h3 className="text-lg font-semibold text-white">Change Password</h3>
              <button
                onClick={() => {
                  setShowPasswordModal(false);
                  setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
                }}
                className="text-white/80 hover:text-white transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleChangePassword} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Current Password</label>
                <input
                  type="password"
                  value={passwordData.currentPassword}
                  onChange={(e) => setPasswordData(prev => ({ ...prev, currentPassword: e.target.value }))}
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
                <input
                  type="password"
                  value={passwordData.newPassword}
                  onChange={(e) => setPasswordData(prev => ({ ...prev, newPassword: e.target.value }))}
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                  required
                  minLength={6}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Confirm New Password</label>
                <input
                  type="password"
                  value={passwordData.confirmPassword}
                  onChange={(e) => setPasswordData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                  required
                  minLength={6}
                />
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowPasswordModal(false);
                    setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
                  }}
                  className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={changingPassword}
                  className="flex-1 px-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors disabled:opacity-50"
                >
                  {changingPassword ? 'Changing...' : 'Change Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Remove Doctor Confirmation Modal */}
      {showRemoveModal && selectedDoctor && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-gray-800 mb-2">Remove Doctor</h3>
              <p className="text-gray-600">
                Are you sure you want to remove <span className="font-semibold">Dr. {selectedDoctor.name}</span> from the approved doctors list?
              </p>
              <p className="text-sm text-red-500 mt-2">This action cannot be undone.</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowRemoveModal(false);
                  setSelectedDoctor(null);
                }}
                className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => removeDoctor(selectedDoctor.id)}
                disabled={processingId === selectedDoctor.id}
                className="flex-1 px-4 py-3 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors disabled:opacity-50"
              >
                {processingId === selectedDoctor.id ? 'Removing...' : 'Remove Doctor'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
