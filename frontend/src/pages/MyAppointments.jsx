import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import AppointmentCard from '../components/appointments/AppointmentCard';
import { useAuth } from '../context/AuthContext';
import { firestore } from '../config/firebase';
import { collection, getDocs } from 'firebase/firestore';

const MyAppointments = () => {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (user) fetchAppointments();
  }, [user]);

  // ✅ FIXED FUNCTION (NO FIREBASE ERRORS)
  const fetchAppointments = async () => {
    try {
      const snapshot = await getDocs(collection(firestore, 'appointments'));

      // Client-side filter (safe)
      const myAppointments = snapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() }))
        .filter(doc => doc.patientId === user.uid)
        .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));

      // Format for UI
      const formatted = myAppointments.map(doc => ({
        id: doc.id,
        AppointmentID: doc.id,
        ...doc,
        DoctorName: doc.doctorName,
        DoctorSpecialization: doc.doctorSpecialization,
        Date: doc.date,
        Time: doc.timeSlot,
        Status:
          doc.status?.charAt(0).toUpperCase() + doc.status?.slice(1) ||
          'Scheduled',
        Notes: doc.notes,
      }));

      setAppointments(formatted);
    } catch (error) {
      console.error('Error fetching appointments:', error);
      toast.error('Failed to load appointments');
    } finally {
      setLoading(false);
    }
  };

  const filteredAppointments = appointments.filter((apt) => {
    if (filter === 'all') return true;
    return apt.Status?.toLowerCase() === filter.toLowerCase();
  });

  const stats = {
    total: appointments.length,
    scheduled: appointments.filter((a) => a.Status?.toLowerCase() === 'scheduled').length,
    rescheduled: appointments.filter((a) => a.Status?.toLowerCase() === 'rescheduled').length,
    completed: appointments.filter((a) => a.Status?.toLowerCase() === 'completed').length,
    cancelled: appointments.filter((a) => a.Status?.toLowerCase() === 'cancelled').length,
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-healthcare-primary mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading your appointments...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">My Appointments</h1>
            <p className="text-gray-600 mt-1">
              Manage and track all your healthcare appointments
            </p>
          </div>
          <Link to="/book-appointment" className="btn-primary text-sm py-2 px-4">
            + New Appointment
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          {Object.entries(stats).map(([key, val]) => (
            <div key={key} className="bg-white p-4 rounded-lg shadow">
              <p className="text-sm text-gray-500 capitalize">{key}</p>
              <p className="text-2xl font-bold text-gray-900">{val}</p>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="flex space-x-2 mb-6 overflow-x-auto pb-2">
          {['all', 'scheduled', 'rescheduled', 'completed', 'cancelled'].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2 rounded-lg font-medium capitalize ${
                filter === status
                  ? 'bg-healthcare-primary text-white'
                  : 'bg-white text-gray-600 shadow'
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        {/* List */}
        {filteredAppointments.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-lg shadow">
            <h3 className="text-xl font-semibold mb-2">No appointments found</h3>
            <Link to="/book-appointment" className="btn-primary">
              Book Your First Appointment
            </Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {filteredAppointments.map((appointment) => (
              <AppointmentCard
                key={appointment.AppointmentID}
                appointment={appointment}
                onUpdate={fetchAppointments}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyAppointments;