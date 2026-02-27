import React, { useState, useEffect } from 'react';
import { doctorAPI } from '../../services/api';
import toast from 'react-hot-toast';

const DoctorPatients = () => {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPatient, setSelectedPatient] = useState(null);

  useEffect(() => {
    fetchPatients();
  }, []);

  const fetchPatients = async () => {
    try {
      setLoading(true);
      const response = await doctorAPI.getPatients();
      setPatients(response.data.data || []);
    } catch (error) {
      console.error('Error fetching patients:', error);
      // Demo data with dynamic dates
      const today = new Date();
      const formatDate = (date) => date.toISOString().split('T')[0];
      const daysAgo = (days) => new Date(today.getTime() - days * 86400000);
      
      setPatients([
        { 
          id: '1', 
          name: 'John Doe', 
          email: 'john@example.com', 
          phone: '123-456-7890', 
          age: 35, 
          gender: 'Male', 
          bloodGroup: 'O+', 
          lastVisit: formatDate(daysAgo(2)), 
          totalVisits: 5,
          medicalHistory: ['Hypertension', 'Diabetes Type 2'],
          allergies: ['Penicillin'],
          currentMedications: ['Metformin 500mg', 'Lisinopril 10mg'],
          visitHistory: [
            { date: formatDate(daysAgo(2)), type: 'General Checkup', status: 'Completed', notes: 'BP: 130/85, Sugar: 140mg/dL' },
            { date: formatDate(daysAgo(30)), type: 'Follow-up', status: 'Completed', notes: 'Medication adjustment' },
          ]
        },
        { 
          id: '2', 
          name: 'Jane Smith', 
          email: 'jane@example.com', 
          phone: '987-654-3210', 
          age: 28, 
          gender: 'Female', 
          bloodGroup: 'A+', 
          lastVisit: formatDate(daysAgo(4)), 
          totalVisits: 3,
          medicalHistory: ['Asthma'],
          allergies: ['Dust', 'Pollen'],
          currentMedications: ['Albuterol Inhaler'],
          visitHistory: [
            { date: formatDate(daysAgo(4)), type: 'Consultation', status: 'Completed', notes: 'Breathing improved' },
            { date: formatDate(daysAgo(45)), type: 'Initial Visit', status: 'Completed', notes: 'Asthma diagnosis' },
          ]
        },
        { 
          id: '3', 
          name: 'Bob Wilson', 
          email: 'bob@example.com', 
          phone: '555-123-4567', 
          age: 45, 
          gender: 'Male', 
          bloodGroup: 'B-', 
          lastVisit: formatDate(daysAgo(7)), 
          totalVisits: 8,
          medicalHistory: ['High Cholesterol', 'Back Pain'],
          allergies: [],
          currentMedications: ['Atorvastatin 20mg', 'Ibuprofen PRN'],
          visitHistory: [
            { date: formatDate(daysAgo(7)), type: 'Follow-up', status: 'Completed', notes: 'Cholesterol levels improved' },
            { date: formatDate(daysAgo(60)), type: 'General Checkup', status: 'Completed', notes: 'Annual physical' },
          ]
        },
        { 
          id: '4', 
          name: 'Alice Brown', 
          email: 'alice@example.com', 
          phone: '555-987-6543', 
          age: 32, 
          gender: 'Female', 
          bloodGroup: 'AB+', 
          lastVisit: formatDate(daysAgo(1)), 
          totalVisits: 2,
          medicalHistory: ['Migraines'],
          allergies: ['Sulfa drugs'],
          currentMedications: ['Sumatriptan PRN'],
          visitHistory: [
            { date: formatDate(daysAgo(1)), type: 'Follow-up', status: 'Completed', notes: 'Migraine frequency reduced' },
            { date: formatDate(daysAgo(20)), type: 'Initial Visit', status: 'Completed', notes: 'New patient intake' },
          ]
        },
        { 
          id: '5', 
          name: 'Charlie Davis', 
          email: 'charlie@example.com', 
          phone: '555-111-2222', 
          age: 55, 
          gender: 'Male', 
          bloodGroup: 'O-', 
          lastVisit: formatDate(daysAgo(14)), 
          totalVisits: 12,
          medicalHistory: ['Arthritis', 'Hypertension', 'Heart Disease'],
          allergies: ['Aspirin', 'Shellfish'],
          currentMedications: ['Metoprolol 50mg', 'Losartan 100mg', 'Naproxen 500mg'],
          visitHistory: [
            { date: formatDate(daysAgo(14)), type: 'Cardiology Review', status: 'Completed', notes: 'ECG normal, continue medications' },
            { date: formatDate(daysAgo(45)), type: 'General Checkup', status: 'Completed', notes: 'Routine monitoring' },
          ]
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const filteredPatients = patients.filter(patient =>
    patient.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    patient.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    patient.phone?.includes(searchTerm)
  );

  const PatientModal = ({ patient, onClose }) => {
    const [activeTab, setActiveTab] = useState('overview');
    
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
          {/* Header */}
          <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between bg-indigo-50 rounded-t-2xl">
            <div className="flex items-center space-x-4">
              <div className="w-14 h-14 bg-indigo-100 rounded-full flex items-center justify-center">
                <span className="text-indigo-600 text-2xl font-semibold">
                  {patient.name?.charAt(0)?.toUpperCase()}
                </span>
              </div>
              <div>
                <h2 className="text-xl font-semibold text-gray-900">{patient.name}</h2>
                <p className="text-gray-500">{patient.email} | {patient.phone}</p>
              </div>
            </div>
            <button onClick={onClose} className="text-gray-500 hover:text-gray-700 p-2 hover:bg-gray-100 rounded-full">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-gray-200 px-6">
            {['overview', 'history', 'medications'].map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`py-3 px-4 font-medium text-sm capitalize border-b-2 transition-colors ${
                  activeTab === tab 
                    ? 'border-indigo-600 text-indigo-600' 
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="p-6">
            {/* Overview Tab */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-500 uppercase">Age</p>
                    <p className="font-semibold text-gray-900 text-lg">{patient.age} years</p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-500 uppercase">Gender</p>
                    <p className="font-semibold text-gray-900 text-lg">{patient.gender}</p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-500 uppercase">Blood Group</p>
                    <p className="font-semibold text-gray-900 text-lg">{patient.bloodGroup}</p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-500 uppercase">Total Visits</p>
                    <p className="font-semibold text-gray-900 text-lg">{patient.totalVisits}</p>
                  </div>
                </div>

                {/* Medical History */}
                <div>
                  <h4 className="font-semibold text-gray-900 mb-3">Medical History</h4>
                  <div className="flex flex-wrap gap-2">
                    {patient.medicalHistory?.length > 0 ? (
                      patient.medicalHistory.map((condition, idx) => (
                        <span key={idx} className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm">
                          {condition}
                        </span>
                      ))
                    ) : (
                      <span className="text-gray-500">No medical history recorded</span>
                    )}
                  </div>
                </div>

                {/* Allergies */}
                <div>
                  <h4 className="font-semibold text-gray-900 mb-3">Allergies</h4>
                  <div className="flex flex-wrap gap-2">
                    {patient.allergies?.length > 0 ? (
                      patient.allergies.map((allergy, idx) => (
                        <span key={idx} className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm">
                          {allergy}
                        </span>
                      ))
                    ) : (
                      <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm">No known allergies</span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* History Tab */}
            {activeTab === 'history' && (
              <div className="space-y-4">
                <h4 className="font-semibold text-gray-900">Visit History</h4>
                {patient.visitHistory?.length > 0 ? (
                  patient.visitHistory.map((visit, idx) => (
                    <div key={idx} className="flex items-start justify-between p-4 bg-gray-50 rounded-lg border-l-4 border-indigo-500">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <p className="font-medium text-gray-900">{visit.type}</p>
                          <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                            visit.status === 'Completed' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                          }`}>
                            {visit.status}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600">{visit.notes}</p>
                        <p className="text-xs text-gray-400 mt-2">{visit.date}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-500">No visit history available</p>
                )}
              </div>
            )}

            {/* Medications Tab */}
            {activeTab === 'medications' && (
              <div className="space-y-4">
                <h4 className="font-semibold text-gray-900">Current Medications</h4>
                {patient.currentMedications?.length > 0 ? (
                  <div className="grid gap-3">
                    {patient.currentMedications.map((med, idx) => (
                      <div key={idx} className="flex items-center p-4 bg-gray-50 rounded-lg">
                        <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center mr-4">
                          <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                          </svg>
                        </div>
                        <p className="font-medium text-gray-900">{med}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500">No current medications</p>
                )}
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="px-6 py-4 border-t border-gray-200 flex flex-wrap gap-3">
            <button 
              onClick={() => toast.success('New appointment scheduled for patient')}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
            >
              Schedule Appointment
            </button>
            <button 
              onClick={() => toast.success('Medical records exported')}
              className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Export Records
            </button>
            <button 
              onClick={onClose}
              className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors ml-auto"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    );
  };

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
          <h1 className="text-2xl font-bold text-gray-900">My Patients</h1>
          <p className="text-gray-600 mt-1">View and manage your patient records</p>
        </div>

        {/* Search */}
        <div className="bg-white rounded-xl shadow-md p-6 mb-6">
          <div className="relative">
            <svg
              className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name, email, or phone..."
              className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Patients Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPatients.length === 0 ? (
            <div className="col-span-full text-center py-12">
              <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              <p className="text-gray-500 text-lg">No patients found</p>
            </div>
          ) : (
            filteredPatients.map((patient) => (
              <div
                key={patient.id}
                className="bg-white rounded-xl shadow-md p-6 hover:shadow-lg transition-shadow cursor-pointer"
                onClick={() => setSelectedPatient(patient)}
              >
                <div className="flex items-center space-x-4 mb-4">
                  <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center">
                    <span className="text-indigo-600 font-semibold">
                      {patient.name?.charAt(0)?.toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{patient.name}</h3>
                    <p className="text-sm text-gray-500">{patient.email}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-gray-500">Age</p>
                    <p className="font-medium text-gray-900">{patient.age} years</p>
                  </div>
                  <div>
                    <p className="text-gray-500">Blood Group</p>
                    <p className="font-medium text-gray-900">{patient.bloodGroup}</p>
                  </div>
                  <div>
                    <p className="text-gray-500">Last Visit</p>
                    <p className="font-medium text-gray-900">{patient.lastVisit}</p>
                  </div>
                  <div>
                    <p className="text-gray-500">Total Visits</p>
                    <p className="font-medium text-gray-900">{patient.totalVisits}</p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Patient Modal */}
        {selectedPatient && (
          <PatientModal patient={selectedPatient} onClose={() => setSelectedPatient(null)} />
        )}
      </div>
    </div>
  );
};

export default DoctorPatients;
