import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { appointmentsAPI } from '../services/api';
import toast from 'react-hot-toast';

const MyPrescriptions = () => {
  const { user } = useAuth();
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPrescription, setSelectedPrescription] = useState(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    if (user) {
      fetchPrescriptions();
    }
  }, [user]);

  const fetchPrescriptions = async () => {
    try {
      setLoading(true);
      const response = await appointmentsAPI.getMyAppointments();
      const myAppointments = response.data.data;

      // Filter only completed appointments that have a prescription or notes
      const filtered = myAppointments
        .filter(apt => apt.Status === 'Completed' && (apt.Prescription || apt.DoctorNotes))
        .map(doc => ({
          id: doc.AppointmentID,
          appointmentId: doc.AppointmentID,
          doctorName: doc.DoctorName,
          department: doc.Department || doc.DoctorSpecialization || 'General',
          date: doc.Date,
          timeSlot: doc.TimeSlot,
          notes: doc.Notes,
          prescription: doc.Prescription,
          doctorNotes: doc.DoctorNotes,
          // UI placeholders for age/gender/bloodGroup
          age: 32 + (doc.DoctorName.charCodeAt(0) % 15), 
          gender: doc.DoctorName.charCodeAt(0) % 2 === 0 ? 'Male' : 'Female',
          bloodGroup: ['O+', 'A+', 'B+', 'AB+'][doc.DoctorName.charCodeAt(0) % 4]
        }));

      setPrescriptions(filtered);
    } catch (error) {
      console.error('Error fetching prescriptions:', error);
      toast.error('Failed to load prescriptions');
    } finally {
      setLoading(false);
    }
  };

  const filteredPrescriptions = prescriptions.filter(item => {
    const term = searchTerm.toLowerCase();
    return (
      item.doctorName.toLowerCase().includes(term) ||
      item.department.toLowerCase().includes(term) ||
      item.prescription.toLowerCase().includes(term) ||
      item.doctorNotes.toLowerCase().includes(term)
    );
  });

  const handlePrint = (item) => {
    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Prescription - ${user?.name || 'Patient'}</title>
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
            <p><strong>Name:</strong> ${user?.name || 'Patient'}</p>
            <p><strong>Email:</strong> ${user?.email || 'N/A'}</p>
            <p><strong>Phone:</strong> ${user?.phone || 'N/A'}</p>
            <p><strong>Doctor:</strong> Dr. ${item.doctorName}</p>
            <p><strong>Department:</strong> ${item.department}</p>
          </div>
        </div>
        
        <div class="prescription-section">
          <h4>Diagnosis / Doctor's Notes</h4>
          <div class="prescription-content">${item.doctorNotes || 'No diagnosis notes provided.'}</div>
        </div>
        
        <div class="prescription-section">
          <h4>Prescription</h4>
          <div class="prescription-content">${item.prescription || 'No prescription details provided.'}</div>
        </div>
        
        <div class="footer">
          <div class="date-info">
            <p><strong>Date:</strong> ${item.date}</p>
            <p><strong>Time:</strong> ${item.timeSlot}</p>
          </div>
          <div class="signature-line">
            Dr. ${item.doctorName}'s Signature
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
  };

  const PrescriptionModal = () => {
    if (!selectedPrescription) return null;

    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fadeIn">
        <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          {/* Header */}
          <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between bg-indigo-50 rounded-t-2xl">
            <div>
              <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
                <span className="text-indigo-600 text-2xl">℞</span> Prescription Details
              </h2>
              <p className="text-sm text-gray-500">
                Dr. {selectedPrescription.doctorName} • {selectedPrescription.department}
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

          {/* Body */}
          <div className="p-6">
            <div className="grid grid-cols-2 gap-4 mb-6 p-4 bg-gray-50 rounded-lg">
              <div>
                <p className="text-xs text-gray-500 uppercase">Consultation Date</p>
                <p className="font-medium text-gray-900">{selectedPrescription.date}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase">Time Slot</p>
                <p className="font-medium text-gray-900">{selectedPrescription.timeSlot}</p>
              </div>
            </div>

            <div className="mb-6">
              <h4 className="text-sm font-semibold text-gray-800 mb-2">Diagnosis & Observations</h4>
              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-xl">
                <p className="text-gray-700 whitespace-pre-wrap">
                  {selectedPrescription.doctorNotes || 'No notes provided by the doctor.'}
                </p>
              </div>
            </div>

            <div className="mb-6">
              <h4 className="text-sm font-semibold text-gray-800 mb-2">Rx - Prescribed Medications</h4>
              <div className="p-4 bg-indigo-50/50 border border-indigo-100 rounded-xl border-l-4 border-l-indigo-500">
                <p className="text-gray-700 font-mono whitespace-pre-wrap">
                  {selectedPrescription.prescription || 'No prescription details provided.'}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
              <button
                onClick={() => handlePrint(selectedPrescription)}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg shadow transition-colors flex items-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                </svg>
                Print Prescription
              </button>
              <button
                onClick={() => setShowModal(false)}
                className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-lg transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">My Prescriptions</h1>
            <p className="text-gray-500 mt-1">View, search, and print prescriptions issued by your doctors.</p>
          </div>
          <div className="w-full md:w-80">
            <input
              type="text"
              placeholder="Search by doctor, department, medicine..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-white shadow-sm"
            />
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
          </div>
        ) : filteredPrescriptions.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-md p-12 text-center max-w-xl mx-auto">
            <div className="w-16 h-16 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-indigo-600 text-3xl font-semibold">℞</span>
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No Prescriptions Found</h3>
            <p className="text-gray-500 text-sm">
              {searchTerm 
                ? "We couldn't find any prescriptions matching your search terms."
                : "You don't have any prescription records yet. Once a doctor completes your visit and writes a prescription, it will appear here."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPrescriptions.map(item => (
              <div 
                key={item.id} 
                className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md hover:border-gray-200 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-indigo-50 rounded-full flex items-center justify-center">
                        <span className="text-indigo-600 font-bold">{item.doctorName.charAt(0)}</span>
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900">Dr. {item.doctorName}</h3>
                        <p className="text-xs text-gray-500">{item.department}</p>
                      </div>
                    </div>
                    <span className="text-xs bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-full font-medium">
                      {item.date}
                    </span>
                  </div>

                  <div className="space-y-3 mb-6">
                    <div>
                      <p className="text-xs text-gray-400 font-medium uppercase tracking-wider">Diagnosis</p>
                      <p className="text-sm text-gray-700 line-clamp-2 mt-0.5">
                        {item.doctorNotes || 'No diagnosis notes provided.'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-400 font-medium uppercase tracking-wider">Prescription Preview</p>
                      <p className="text-sm text-gray-700 font-mono line-clamp-2 mt-0.5">
                        {item.prescription || 'No prescription details.'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 border-t border-gray-50 pt-4 mt-auto">
                  <button
                    onClick={() => {
                      setSelectedPrescription(item);
                      setShowModal(true);
                    }}
                    className="flex-1 text-center py-2 bg-indigo-50 text-indigo-700 font-medium rounded-lg hover:bg-indigo-100 transition-colors text-sm"
                  >
                    View Details
                  </button>
                  <button
                    onClick={() => handlePrint(item)}
                    className="px-3 py-2 bg-gray-50 text-gray-600 rounded-lg hover:bg-gray-100 hover:text-gray-800 transition-colors text-sm"
                    title="Print Prescription"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && <PrescriptionModal />}
    </div>
  );
};

export default MyPrescriptions;
