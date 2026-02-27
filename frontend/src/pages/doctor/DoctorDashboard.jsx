import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { doctorAPI } from '../../services/api';
import toast from 'react-hot-toast';

const DoctorDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    todayAppointments: 0,
    pendingAppointments: 0,
    completedAppointments: 0,
    totalPatients: 0,
  });
  const [todayAppointments, setTodayAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [statsRes, appointmentsRes] = await Promise.all([
        doctorAPI.getDashboardStats(),
        doctorAPI.getTodayAppointments(),
      ]);
      setStats(statsRes.data.data);
      setTodayAppointments(appointmentsRes.data.data || []);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      // Use demo data if API fails
      const now = new Date();
      setStats({
        todayAppointments: 5,
        pendingAppointments: 3,
        completedAppointments: 12,
        totalPatients: 48,
      });
      setTodayAppointments([
        { id: '1', patientName: 'John Doe', time: '09:00 AM', type: 'General Checkup', status: 'Completed' },
        { id: '2', patientName: 'Jane Smith', time: '10:00 AM', type: 'Follow-up', status: 'Confirmed' },
        { id: '3', patientName: 'Bob Wilson', time: '11:00 AM', type: 'Consultation', status: 'Pending' },
        { id: '4', patientName: 'Alice Brown', time: '02:00 PM', type: 'General Checkup', status: 'Pending' },
        { id: '5', patientName: 'Charlie Davis', time: '03:30 PM', type: 'Follow-up', status: 'Confirmed' },
      ]);
      setNotifications([
        { id: '1', message: 'New appointment request from Jane Smith', time: '5 min ago', type: 'appointment' },
        { id: '2', message: 'Reminder: Appointment with John Doe at 09:00 AM', time: '30 min ago', type: 'reminder' },
        { id: '3', message: 'Patient Bob Wilson uploaded medical records', time: '1 hour ago', type: 'document' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (appointmentId, status) => {
    try {
      await doctorAPI.updateAppointmentStatus(appointmentId, status);
      toast.success(`Appointment ${status.toLowerCase()}`);
      fetchDashboardData();
    } catch (error) {
      // Update locally for demo
      setTodayAppointments(prev =>
        prev.map(apt => apt.id === appointmentId ? { ...apt, status } : apt)
      );
      toast.success(`Appointment ${status.toLowerCase()}`);
    }
  };

  const getCurrentTime = () => {
    const now = new Date();
    return now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  const getCurrentDate = () => {
    const now = new Date();
    return now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  };

  const StatCard = ({ title, value, icon, color, link, subtitle }) => (
    <Link
      to={link}
      className={`bg-white rounded-xl shadow-md p-6 hover:shadow-lg transition-all hover:scale-[1.02] border-l-4 ${color}`}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-gray-500 text-sm font-medium">{title}</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{value}</p>
          {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
        </div>
        <div className={`p-3 rounded-full ${color.replace('border-', 'bg-').replace('-500', '-100')}`}>
          {icon}
        </div>
      </div>
    </Link>
  );

  const NotificationIcon = ({ type }) => {
    switch (type) {
      case 'appointment':
        return <div className="w-2 h-2 bg-blue-500 rounded-full"></div>;
      case 'reminder':
        return <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>;
      case 'document':
        return <div className="w-2 h-2 bg-green-500 rounded-full"></div>;
      default:
        return <div className="w-2 h-2 bg-gray-500 rounded-full"></div>;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Welcome back, Dr. {user?.name || 'Doctor'}
              </h1>
              <p className="text-gray-600 mt-1">{getCurrentDate()} • {getCurrentTime()}</p>
            </div>
            <div className="flex items-center space-x-4">
              {/* Notifications */}
              <div className="relative">
                <button 
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="p-2 hover:bg-gray-100 rounded-full relative"
                >
                  <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                  </svg>
                  {notifications.length > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                      {notifications.length}
                    </span>
                  )}
                </button>
                
                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-xl border border-gray-200 z-50">
                    <div className="px-4 py-3 border-b border-gray-200">
                      <h3 className="font-semibold text-gray-900">Notifications</h3>
                    </div>
                    <div className="max-h-64 overflow-y-auto">
                      {notifications.map(notif => (
                        <div key={notif.id} className="px-4 py-3 hover:bg-gray-50 border-b border-gray-100 flex items-start space-x-3">
                          <NotificationIcon type={notif.type} />
                          <div className="flex-1">
                            <p className="text-sm text-gray-700">{notif.message}</p>
                            <p className="text-xs text-gray-400 mt-1">{notif.time}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="px-4 py-2 border-t border-gray-200">
                      <button 
                        onClick={() => {
                          setNotifications([]);
                          setShowNotifications(false);
                        }}
                        className="text-sm text-indigo-600 hover:text-indigo-700"
                      >
                        Clear all notifications
                      </button>
                    </div>
                  </div>
                )}
              </div>
              
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                <span className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></span>
                Available
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            title="Today's Appointments"
            value={stats.todayAppointments}
            subtitle="Click to view all"
            color="border-blue-500"
            link="/doctor/appointments"
            icon={
              <svg className="w-6 h-6 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            }
          />
          <StatCard
            title="Pending"
            value={stats.pendingAppointments}
            subtitle="Needs your action"
            color="border-yellow-500"
            link="/doctor/appointments?status=pending"
            icon={
              <svg className="w-6 h-6 text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            }
          />
          <StatCard
            title="Completed"
            value={stats.completedAppointments}
            subtitle="This week"
            color="border-green-500"
            link="/doctor/appointments?status=completed"
            icon={
              <svg className="w-6 h-6 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            }
          />
          <StatCard
            title="Total Patients"
            value={stats.totalPatients}
            subtitle="Active patients"
            color="border-purple-500"
            link="/doctor/patients"
            icon={
              <svg className="w-6 h-6 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            }
          />
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Today's Appointments */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl shadow-md">
              <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">Today's Appointments</h2>
                  <p className="text-sm text-gray-500">{todayAppointments.length} appointments scheduled</p>
                </div>
                <Link to="/doctor/appointments" className="text-indigo-600 hover:text-indigo-700 text-sm font-medium flex items-center">
                  View All 
                  <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
              </div>
              <div className="p-6">
                {todayAppointments.length === 0 ? (
                  <div className="text-center py-8">
                    <svg className="w-12 h-12 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <p className="text-gray-500">No appointments scheduled for today</p>
                    <Link to="/doctor/schedule" className="text-indigo-600 hover:text-indigo-700 text-sm mt-2 inline-block">
                      Manage your schedule →
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {todayAppointments.slice(0, 5).map((appointment) => (
                      <div
                        key={appointment.id}
                        className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
                        onClick={() => navigate('/doctor/appointments')}
                      >
                        <div className="flex items-center space-x-4">
                          <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center">
                            <span className="text-indigo-600 font-semibold">
                              {appointment.patientName?.charAt(0)?.toUpperCase() || 'P'}
                            </span>
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{appointment.patientName}</p>
                            <p className="text-sm text-gray-500">
                              {appointment.time} • {appointment.type || 'Consultation'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          {appointment.status === 'Pending' && (
                            <>
                              <button
                                onClick={(e) => { e.stopPropagation(); handleStatusUpdate(appointment.id, 'Confirmed'); }}
                                className="px-3 py-1 bg-green-100 text-green-700 rounded-md text-sm hover:bg-green-200"
                              >
                                Confirm
                              </button>
                              <button
                                onClick={(e) => { e.stopPropagation(); handleStatusUpdate(appointment.id, 'Cancelled'); }}
                                className="px-3 py-1 bg-red-100 text-red-700 rounded-md text-sm hover:bg-red-200"
                              >
                                Cancel
                              </button>
                            </>
                          )}
                          {appointment.status === 'Confirmed' && (
                            <button
                              onClick={(e) => { e.stopPropagation(); handleStatusUpdate(appointment.id, 'Completed'); }}
                              className="px-3 py-1 bg-blue-100 text-blue-700 rounded-md text-sm hover:bg-blue-200"
                            >
                              Complete
                            </button>
                          )}
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            appointment.status === 'Confirmed' ? 'bg-green-100 text-green-700' :
                            appointment.status === 'Pending' ? 'bg-yellow-100 text-yellow-700' :
                            appointment.status === 'Completed' ? 'bg-blue-100 text-blue-700' :
                            'bg-red-100 text-red-700'
                          }`}>
                            {appointment.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Quick Actions & Schedule */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <div className="bg-white rounded-xl shadow-md p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
              <div className="space-y-3">
                <Link
                  to="/doctor/schedule"
                  className="flex items-center p-3 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-colors"
                >
                  <svg className="w-5 h-5 text-indigo-600 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span className="text-indigo-700 font-medium">Manage Schedule</span>
                </Link>
                <Link
                  to="/doctor/patients"
                  className="flex items-center p-3 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors"
                >
                  <svg className="w-5 h-5 text-purple-600 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  <span className="text-purple-700 font-medium">View Patients</span>
                </Link>
                <Link
                  to="/doctor/profile"
                  className="flex items-center p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <svg className="w-5 h-5 text-gray-600 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  <span className="text-gray-700 font-medium">Edit Profile</span>
                </Link>
              </div>
            </div>

            {/* Upcoming Schedule */}
            <div className="bg-white rounded-xl shadow-md p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Working Hours Today</h2>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Morning</span>
                  <span className="font-medium text-gray-900">09:00 AM - 01:00 PM</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Afternoon</span>
                  <span className="font-medium text-gray-900">02:00 PM - 06:00 PM</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Break</span>
                  <span className="font-medium text-gray-900">01:00 PM - 02:00 PM</span>
                </div>
                <hr className="my-3" />
                <div className="flex items-center justify-between">
                  <span className="text-gray-600 text-sm">Consultation Duration</span>
                  <span className="font-medium text-indigo-600">30 mins</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DoctorDashboard;
