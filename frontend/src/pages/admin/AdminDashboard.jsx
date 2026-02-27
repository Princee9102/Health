import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { onAuthStateChanged, signOut } from 'firebase/auth';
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
  const [filteredDoctors, setFilteredDoctors] = useState([]);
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
  const [confirmAction, setConfirmAction] = useState(null);
  const [processingId, setProcessingId] = useState(null);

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
      await Promise.all([fetchPendingDoctors(), fetchStats()]);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Error loading data');
    } finally {
      setLoading(false);
    }
  };

  // Fetch pending doctors
  const fetchPendingDoctors = async () => {
    const q = query(collection(firestore, 'pending_doctors'), orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    const doctorsList = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    setDoctors(doctorsList);
    setFilteredDoctors(doctorsList);
  };

  // Fetch statistics
  const fetchStats = async () => {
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

  useEffect(() => {
    filterDoctors();
  }, [filterDoctors]);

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
            Pending Applications
            <span className="text-sm font-normal text-gray-500 ml-2">
              ({filteredDoctors.length} results)
            </span>
          </h3>
        </div>

        {/* Doctor Cards */}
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

                {selectedDoctor.degreeUrl && (
                  <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
                    <p className="text-sm text-blue-800 font-medium mb-2">Medical Degree Certificate</p>
                    <a
                      href={selectedDoctor.degreeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-800"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <span>View/Download Certificate</span>
                    </a>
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
    </div>
  );
};

export default AdminDashboard;
