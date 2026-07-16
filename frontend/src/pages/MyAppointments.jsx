import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { format, parseISO } from 'date-fns';
import AppointmentCard from '../components/appointments/AppointmentCard';
import { useAuth } from '../context/AuthContext';
import { appointmentsAPI, messagesAPI } from '../services/api';

const MyAppointments = () => {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [messages, setMessages] = useState([]);
  const [replyText, setReplyText] = useState('');
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (user) {
      fetchAppointments();
      fetchMessages();
    }
  }, [user]);

  const fetchAppointments = async () => {
    try {
      const response = await appointmentsAPI.getMyAppointments();
      const myAppointments = response.data.data;

      const formatted = myAppointments.map(doc => ({
        id: doc.AppointmentID,
        AppointmentID: doc.AppointmentID,
        DoctorID: doc.DoctorID,
        DoctorName: doc.DoctorName,
        DoctorSpecialization: doc.DoctorSpecialization || doc.Department,
        Department: doc.Department,
        Date: doc.Date,
        Time: doc.TimeSlot,
        TimeSlot: doc.TimeSlot,
        Status: doc.Status,
        Notes: doc.Notes,
        Prescription: doc.Prescription,
        DoctorNotes: doc.DoctorNotes,
      }));

      setAppointments(formatted);
    } catch (error) {
      console.error('Error fetching appointments:', error);
      toast.error('Failed to load appointments');
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async () => {
    try {
      const response = await messagesAPI.get();
      setMessages(response.data.data);
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const handleSendPatientMessage = async (e) => {
    e.preventDefault();
    if (!selectedDoctorId || !replyText.trim()) return;
    try {
      await messagesAPI.send(selectedDoctorId, replyText.trim());
      toast.success('Message sent');
      setReplyText('');
      fetchMessages();
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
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

  const uniqueDoctors = Array.from(
    new Map(
      appointments
        .filter(apt => apt.DoctorID && apt.DoctorName)
        .map(apt => [apt.DoctorID, { id: apt.DoctorID, name: apt.DoctorName }])
    ).values()
  );

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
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

        {/* Main Content Layout Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Column (2 Cols) - Appointments list */}
          <div className="lg:col-span-2">
            {/* Filters */}
            <div className="flex space-x-2 mb-6 overflow-x-auto pb-2">
              {['all', 'scheduled', 'rescheduled', 'completed', 'cancelled'].map((status) => (
                <button
                  key={status}
                  onClick={() => setFilter(status)}
                  className={`px-4 py-2 rounded-lg font-medium capitalize transition-all ${
                    filter === status
                      ? 'bg-healthcare-primary text-white shadow-md'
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
                <h3 className="text-xl font-semibold mb-2 text-gray-700">No appointments found</h3>
                <Link to="/book-appointment" className="btn-primary inline-block">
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

          {/* Right Column (1 Col) - Messages Section */}
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
              <h2 className="text-lg font-semibold text-gray-950 mb-4 flex items-center gap-2">
                💬 Messages & Notifications
              </h2>
              
              {/* Send message form */}
              <form onSubmit={handleSendPatientMessage} className="mb-6 border-b border-gray-100 pb-6">
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                  Send Message to Doctor
                </label>
                <select
                  value={selectedDoctorId}
                  onChange={(e) => setSelectedDoctorId(e.target.value)}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-healthcare-primary focus:border-transparent mb-3"
                >
                  <option value="">Select a Doctor...</option>
                  {uniqueDoctors.map(doc => (
                    <option key={doc.id} value={doc.id}>Dr. {doc.name}</option>
                  ))}
                </select>
                <textarea
                  placeholder="Type your message here..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  required
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-healthcare-primary focus:border-transparent mb-3 bg-white"
                />
                <button
                  type="submit"
                  className="w-full bg-healthcare-primary hover:bg-healthcare-dark text-white text-sm font-semibold py-2.5 rounded-lg transition-colors shadow-sm"
                >
                  Send Message
                </button>
              </form>
              
              {/* Messages list */}
              <div className="space-y-4 max-h-[450px] overflow-y-auto pr-1">
                {messages.length === 0 ? (
                  <div className="text-center py-8 text-gray-400 text-sm">
                    No messages yet. Select a doctor above to write a message, or wait for them to contact you.
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isDoctorSender = msg.sender === 'doctor';
                    return (
                      <div 
                        key={msg.id} 
                        className={`p-3 rounded-xl max-w-[90%] text-sm ${
                          isDoctorSender 
                            ? 'bg-gray-100 text-gray-800 mr-auto border-l-4 border-indigo-500' 
                            : 'bg-indigo-50 text-indigo-900 ml-auto border-r-4 border-indigo-400'
                        }`}
                      >
                        <div className="flex justify-between items-center gap-2 mb-1">
                          <span className="font-semibold text-xs text-gray-600">
                            {isDoctorSender ? `Dr. ${msg.doctorName}` : 'You'}
                          </span>
                          <span className="text-[10px] text-gray-400">
                            {msg.createdAt ? format(parseISO(msg.createdAt), 'MMM d, h:mm a') : ''}
                          </span>
                        </div>
                        <p className="whitespace-pre-wrap leading-relaxed text-xs">{msg.message}</p>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
          
        </div>
      </div>
    </div>
  );
};

export default MyAppointments;