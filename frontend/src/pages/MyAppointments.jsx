import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import AppointmentCard from '../components/appointments/AppointmentCard';
import { appointmentsAPI } from '../services/api';
import { useSocket } from '../hooks/useSocket';

const MyAppointments = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const { lastMessage, isConnected } = useSocket();

  useEffect(() => {
    fetchAppointments();
  }, []);

  // Listen for real-time updates
  useEffect(() => {
    if (lastMessage) {
      toast.info(lastMessage.message);
      fetchAppointments();
    }
  }, [lastMessage]);

  const fetchAppointments = async () => {
    try {
      const response = await appointmentsAPI.getMyAppointments();
      setAppointments(response.data.data);
    } catch (error) {
      toast.error('Failed to load appointments');
    } finally {
      setLoading(false);
    }
  };

  const filteredAppointments = appointments.filter((apt) => {
    if (filter === 'all') return true;
    return apt.Status.toLowerCase() === filter.toLowerCase();
  });

  const stats = {
    total: appointments.length,
    scheduled: appointments.filter((a) => a.Status === 'Scheduled').length,
    rescheduled: appointments.filter((a) => a.Status === 'Rescheduled').length,
    completed: appointments.filter((a) => a.Status === 'Completed').length,
    cancelled: appointments.filter((a) => a.Status === 'Cancelled').length,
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
          <div className="mt-4 md:mt-0 flex items-center space-x-4">
            {/* Real-time indicator */}
            <div className="flex items-center space-x-2 text-sm">
              <span
                className={`w-2 h-2 rounded-full ${
                  isConnected ? 'bg-green-500' : 'bg-red-500'
                }`}
              ></span>
              <span className="text-gray-600">
                {isConnected ? 'Real-time updates on' : 'Reconnecting...'}
              </span>
            </div>
            <Link to="/book-appointment" className="btn-primary text-sm py-2 px-4">
              + New Appointment
            </Link>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          <div className="bg-white p-4 rounded-lg shadow">
            <p className="text-sm text-gray-500">Total</p>
            <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <p className="text-sm text-gray-500">Scheduled</p>
            <p className="text-2xl font-bold text-green-600">{stats.scheduled}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <p className="text-sm text-gray-500">Rescheduled</p>
            <p className="text-2xl font-bold text-yellow-600">{stats.rescheduled}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <p className="text-sm text-gray-500">Completed</p>
            <p className="text-2xl font-bold text-blue-600">{stats.completed}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <p className="text-sm text-gray-500">Cancelled</p>
            <p className="text-2xl font-bold text-red-600">{stats.cancelled}</p>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex space-x-2 mb-6 overflow-x-auto pb-2">
          {['all', 'scheduled', 'rescheduled', 'completed', 'cancelled'].map(
            (status) => (
              <button
                key={status}
                onClick={() => setFilter(status)}
                className={`px-4 py-2 rounded-lg font-medium capitalize whitespace-nowrap transition-colors ${
                  filter === status
                    ? 'bg-healthcare-primary text-white'
                    : 'bg-white text-gray-600 hover:bg-gray-100 shadow'
                }`}
              >
                {status}
                {status !== 'all' && (
                  <span className="ml-2 text-xs">
                    ({stats[status] || 0})
                  </span>
                )}
              </button>
            )
          )}
        </div>

        {/* Appointments List */}
        {filteredAppointments.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-lg shadow">
            <svg
              className="w-20 h-20 text-gray-300 mx-auto mb-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              No appointments found
            </h3>
            <p className="text-gray-500 mb-6">
              {filter === 'all'
                ? "You haven't booked any appointments yet."
                : `No ${filter} appointments at the moment.`}
            </p>
            {filter === 'all' && (
              <Link to="/book-appointment" className="btn-primary inline-block">
                Book Your First Appointment
              </Link>
            )}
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
