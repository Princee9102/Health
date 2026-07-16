import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { doctorAPI, messagesAPI } from '../../services/api';
import toast from 'react-hot-toast';

const DoctorAppointments = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState(searchParams.get('status') || 'all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [prescription, setPrescription] = useState('');
  const [doctorNotes, setDoctorNotes] = useState('');
  const [patientMessage, setPatientMessage] = useState('');

  const fetchAppointments = useCallback(async () => {
    try {
      setLoading(true);
      const response = await doctorAPI.getAppointments();
      setAppointments(response.data.data);
    } catch (error) {
      console.error('Error fetching appointments:', error);
      setAppointments([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  const handleStatusUpdate = async (appointmentId, newStatus) => {
    try {
      await doctorAPI.updateAppointmentStatus(appointmentId, newStatus);
      toast.success(`Appointment ${newStatus.toLowerCase()}`);
      fetchAppointments();
    } catch (error) {
      console.error('Error updating status:', error);
      toast.error('Failed to update appointment status');
    }
    setShowModal(false);
  };

  const handleViewDetails = (appointment) => {
    setSelectedAppointment(appointment);
    setPrescription(appointment.prescription || '');
    setDoctorNotes(appointment.doctorNotes || '');
    setShowModal(true);
  };

  const handleSaveNotes = async () => {
    try {
      await doctorAPI.updateAppointmentNotes(selectedAppointment.id, prescription, doctorNotes);
      setAppointments(prev =>
        prev.map(apt =>
          apt.id === selectedAppointment.id 
            ? { ...apt, prescription, doctorNotes } 
            : apt
        )
      );
      toast.success('Notes saved successfully');
    } catch (error) {
      console.error('Error saving notes:', error);
      toast.error('Failed to save notes');
    }
  };

  const handleSendMessage = async () => {
    if (!selectedAppointment || !patientMessage.trim()) return;
    try {
      await messagesAPI.send(selectedAppointment.patientId, patientMessage.trim());
      toast.success('Message sent to patient dashboard');
      setPatientMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
    }
  };

  const handleEmailToPatient = async () => {
    if (!selectedAppointment) return;
    try {
      const emailContent = `Hello ${selectedAppointment.patientName},\n\nYour prescription has been updated by Dr. ${user?.name || 'your doctor'}:\n\nDiagnosis/Notes: ${doctorNotes || 'N/A'}\n\nPrescription:\n${prescription || 'N/A'}\n\nThank you for choosing HealthCare!`;
      await messagesAPI.send(selectedAppointment.patientId, emailContent);
      toast.success('Prescription copy sent to patient dashboard');
    } catch (error) {
      console.error('Error sending prescription details:', error);
      toast.error('Failed to send prescription copy');
    }
  };

  const filteredAppointments = appointments.filter(apt => {
    const matchesSearch = !searchTerm || 
                          apt.patientName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          apt.patientEmail?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filter === 'all' || apt.status?.toLowerCase() === filter.toLowerCase();
    const matchesDate = !selectedDate || apt.date === selectedDate;
    return matchesSearch && matchesFilter && matchesDate;
  });

  const getStatusColor = (status) => {
    switch (status) {
      case 'Confirmed': return 'bg-green-100 text-green-800';
      case 'Pending': return 'bg-yellow-100 text-yellow-800';
      case 'Completed': return 'bg-blue-100 text-blue-800';
      case 'Cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // Print Prescription function
  const handlePrintPrescription = () => {
    if (!selectedAppointment) return;
    
    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Prescription - ${selectedAppointment.patientName}</title>
        <style>
          body {
            font-family: 'Arial', sans-serif;
            padding: 40px;
            max-width: 800px;
            margin: 0 auto;
          }
          .header {
            text-align: center;
            border-bottom: 2px solid #4F46E5;
            padding-bottom: 20px;
            margin-bottom: 30px;
          }
          .clinic-name {
            font-size: 28px;
            font-weight: bold;
            color: #4F46E5;
            margin-bottom: 5px;
          }
          .clinic-tagline {
            color: #666;
            font-size: 14px;
          }
          .rx-symbol {
            font-size: 36px;
            color: #4F46E5;
            margin: 20px 0;
          }
          .patient-info {
            background: #f3f4f6;
            padding: 20px;
            border-radius: 8px;
            margin-bottom: 30px;
          }
          .patient-info h3 {
            margin: 0 0 15px 0;
            color: #374151;
          }
          .patient-grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 10px;
          }
          .patient-grid p {
            margin: 5px 0;
            font-size: 14px;
          }
          .patient-grid strong {
            color: #4b5563;
          }
          .prescription-section {
            margin-bottom: 30px;
          }
          .prescription-section h4 {
            color: #4F46E5;
            border-bottom: 1px solid #e5e7eb;
            padding-bottom: 10px;
            margin-bottom: 15px;
          }
          .prescription-content {
            white-space: pre-wrap;
            background: #fafafa;
            padding: 20px;
            border-radius: 8px;
            border-left: 4px solid #4F46E5;
            min-height: 100px;
          }
          .footer {
            margin-top: 50px;
            display: flex;
            justify-content: space-between;
            align-items: flex-end;
          }
          .signature-line {
            border-top: 1px solid #374151;
            width: 200px;
            padding-top: 5px;
            text-align: center;
            color: #666;
          }
          .date-info {
            color: #666;
            font-size: 14px;
          }
          @media print {
            body { padding: 20px; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="clinic-name">HealthCare Medical Center</div>
          <div class="clinic-tagline">Your Health, Our Priority</div>
          <div class="rx-symbol">℞</div>
        </div>
        
        <div class="patient-info">
          <h3>Patient Information</h3>
          <div class="patient-grid">
            <p><strong>Name:</strong> ${selectedAppointment.patientName}</p>
            <p><strong>Age:</strong> ${selectedAppointment.age || 'N/A'} years</p>
            <p><strong>Gender:</strong> ${selectedAppointment.gender || 'N/A'}</p>
            <p><strong>Blood Group:</strong> ${selectedAppointment.bloodGroup || 'N/A'}</p>
            <p><strong>Email:</strong> ${selectedAppointment.patientEmail}</p>
            <p><strong>Phone:</strong> ${selectedAppointment.patientPhone}</p>
          </div>
        </div>
        
        <div class="prescription-section">
          <h4>Diagnosis / Notes</h4>
          <div class="prescription-content">${doctorNotes || 'No diagnosis notes provided.'}</div>
        </div>
        
        <div class="prescription-section">
          <h4>Prescription</h4>
          <div class="prescription-content">${prescription || 'No prescription provided.'}</div>
        </div>
        
        <div class="footer">
          <div class="date-info">
            <p><strong>Date:</strong> ${selectedAppointment.date}</p>
            <p><strong>Time:</strong> ${selectedAppointment.time}</p>
          </div>
          <div class="signature-line">
            Doctor's Signature
          </div>
        </div>
      </body>
      </html>
    `;
    
    const printWindow = window.open('', '_blank');
    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    printWindow.close();
    
    toast.success('Prescription printed');
  };

  // Appointment Modal has been inlined to prevent state re-render typing lag

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Appointments</h1>
          <p className="text-gray-600 mt-1">Manage and track all your patient appointments</p>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-md p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Search Patient</label>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Name or email..."
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                min="2020-01-01"
                max="2030-12-31"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>
            <div className="flex items-end">
              <button
                onClick={() => { setSearchTerm(''); setFilter('all'); setSelectedDate(''); }}
                className="w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Clear Filters
              </button>
            </div>
          </div>
        </div>

        {/* Appointments Table */}
        <div className="bg-white rounded-xl shadow-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Patient
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date & Time
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredAppointments.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-16 text-center">
                      <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg className="w-8 h-8 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No appointments yet</h3>
                      <p className="text-gray-500 text-sm">
                        When patients book appointments with you, they'll appear here.
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredAppointments.map((appointment) => (
                    <tr key={appointment.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center">
                            <span className="text-indigo-600 font-semibold">
                              {appointment.patientName?.charAt(0)?.toUpperCase()}
                            </span>
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">{appointment.patientName}</div>
                            <div className="text-sm text-gray-500">{appointment.patientEmail}</div>
                            <div className="text-sm text-gray-500">{appointment.patientPhone}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{appointment.date}</div>
                        <div className="text-sm text-gray-500">{appointment.time}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{appointment.type}</div>
                        {appointment.notes && (
                          <div className="text-sm text-gray-500 truncate max-w-xs">{appointment.notes}</div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(appointment.status)}`}>
                          {appointment.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          {appointment.status === 'Pending' && (
                            <>
                              <button
                                onClick={() => handleStatusUpdate(appointment.id, 'Confirmed')}
                                className="text-green-600 hover:text-green-900"
                              >
                                Confirm
                              </button>
                              <button
                                onClick={() => handleStatusUpdate(appointment.id, 'Cancelled')}
                                className="text-red-600 hover:text-red-900"
                              >
                                Cancel
                              </button>
                            </>
                          )}
                          {appointment.status === 'Confirmed' && (
                            <button
                              onClick={() => handleStatusUpdate(appointment.id, 'Completed')}
                              className="text-blue-600 hover:text-blue-900"
                            >
                              Complete
                            </button>
                          )}
                          <button 
                            onClick={() => handleViewDetails(appointment)}
                            className="text-indigo-600 hover:text-indigo-900"
                          >
                            View Details
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Appointment Detail Modal */}
      {showModal && selectedAppointment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between bg-indigo-50 rounded-t-2xl">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">Appointment Details</h2>
                <p className="text-sm text-gray-500">
                  {selectedAppointment.date} at {selectedAppointment.time}
                </p>
              </div>
              <button 
                onClick={() => setShowModal(false)} 
                className="text-gray-500 hover:text-gray-700 p-2 hover:bg-gray-100 rounded-full"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-6">
              {/* Patient Info */}
              <div className="flex items-start space-x-4 mb-6">
                <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-indigo-600 text-2xl font-semibold">
                    {selectedAppointment.patientName?.charAt(0)?.toUpperCase()}
                  </span>
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900">{selectedAppointment.patientName}</h3>
                  <p className="text-gray-500">{selectedAppointment.patientEmail}</p>
                  <p className="text-gray-500">{selectedAppointment.patientPhone}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(selectedAppointment.status)}`}>
                  {selectedAppointment.status}
                </span>
              </div>

              {/* Patient Details Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 p-4 bg-gray-50 rounded-lg">
                <div>
                  <p className="text-xs text-gray-500 uppercase">Age</p>
                  <p className="font-medium text-gray-900">{selectedAppointment.age || 'N/A'} years</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase">Gender</p>
                  <p className="font-medium text-gray-900">{selectedAppointment.gender || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase">Blood Group</p>
                  <p className="font-medium text-gray-900">{selectedAppointment.bloodGroup || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase">Appointment Type</p>
                  <p className="font-medium text-gray-900">{selectedAppointment.type}</p>
                </div>
              </div>

              {/* Patient Notes */}
              <div className="mb-6">
                <h4 className="text-sm font-medium text-gray-700 mb-2">Patient's Concern</h4>
                <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <p className="text-gray-700">{selectedAppointment.notes || 'No specific concerns mentioned'}</p>
                </div>
              </div>

              {/* Doctor's Notes */}
              <div className="mb-6">
                <h4 className="text-sm font-medium text-gray-700 mb-2">Doctor's Notes</h4>
                <textarea
                  value={doctorNotes}
                  onChange={(e) => setDoctorNotes(e.target.value)}
                  rows={3}
                  placeholder="Add your observations and notes..."
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-white shadow-sm"
                />
              </div>

              {/* Prescription */}
              <div className="mb-6">
                <h4 className="text-sm font-medium text-gray-700 mb-2">Prescription</h4>
                <textarea
                  value={prescription}
                  onChange={(e) => setPrescription(e.target.value)}
                  rows={4}
                  placeholder="Enter prescription details, medications, dosage..."
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-white shadow-sm"
                />
              </div>

              {/* Send Message Section */}
              <div className="mb-6 border-t border-gray-100 pt-6">
                <h4 className="text-sm font-semibold text-gray-800 mb-2 flex items-center gap-2">
                  ✉️ Send Message to Patient
                </h4>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={patientMessage}
                    onChange={(e) => setPatientMessage(e.target.value)}
                    placeholder="Type a message or notification for the patient..."
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm bg-white"
                  />
                  <button
                    onClick={handleSendMessage}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-colors"
                  >
                    Send
                  </button>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-3 pt-4 border-t border-gray-200">
                <button
                  onClick={handleSaveNotes}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                >
                  Save Notes
                </button>
                
                {selectedAppointment.status === 'Pending' && (
                  <>
                    <button
                      onClick={() => handleStatusUpdate(selectedAppointment.id, 'Confirmed')}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                    >
                      Confirm Appointment
                    </button>
                    <button
                      onClick={() => handleStatusUpdate(selectedAppointment.id, 'Cancelled')}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                    >
                      Cancel Appointment
                    </button>
                  </>
                )}
                
                {selectedAppointment.status === 'Confirmed' && (
                  <button
                    onClick={() => handleStatusUpdate(selectedAppointment.id, 'Completed')}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Mark as Completed
                  </button>
                )}

                <button
                  onClick={handlePrintPrescription}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center space-x-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                  </svg>
                  <span>Print Prescription</span>
                </button>

                <button
                  onClick={handleEmailToPatient}
                  className="px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors flex items-center space-x-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  <span>Email copy to Patient</span>
                </button>
                
                <button
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors ml-auto"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorAppointments;
