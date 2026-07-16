import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import DoctorCard from '../components/doctors/DoctorCard';
import { firestore } from '../config/firebase';
import { collection, getDocs } from 'firebase/firestore';

const Doctors = () => {
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDepartment, setSelectedDepartment] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      // Fetch approved doctors from Firestore
      const approvedDoctorsRef = collection(firestore, 'approved_doctors');
      const snapshot = await getDocs(approvedDoctorsRef);
      
      const doctorsList = snapshot.docs.map(doc => {
        const data = doc.data();
        // Map Firestore fields to expected format
        return {
          DoctorID: doc.id,
          Name: data.name || 'Unknown',
          Specialization: data.specialization || 'General Practice',
          Department: data.specialization || 'General Medicine',
          AvailableDays: 'Mon-Fri',
          WorkingHours: '9:00-17:00',
          Status: 'Active',
          Email: data.email,
          Phone: data.phone,
          Experience: data.experience,
          Hospital: data.hospital,
        };
      });
      
      setDoctors(doctorsList);
      
      // Extract unique departments
      const uniqueDepts = [...new Set(doctorsList.map(d => d.Department))];
      setDepartments(uniqueDepts);
    } catch (error) {
      console.error('Error fetching doctors:', error);
      toast.error('Failed to load doctors');
    } finally {
      setLoading(false);
    }
  };

  const filteredDoctors = doctors.filter((doctor) => {
    const matchesDepartment =
      selectedDepartment === 'all' || doctor.Department === selectedDepartment;
    const matchesSearch =
      doctor.Name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doctor.Specialization.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesDepartment && matchesSearch;
  });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-healthcare-primary mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading doctors...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Our Doctors</h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Meet our team of experienced healthcare professionals dedicated to
            providing you with the best care
          </p>
        </div>

        {/* Search and Filter */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
          <div className="grid md:grid-cols-2 gap-4">
            {/* Search */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Search Doctors
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg
                    className="h-5 w-5 text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="input-field pl-10"
                  placeholder="Search by name or specialization..."
                />
              </div>
            </div>

            {/* Department Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Filter by Department
              </label>
              <select
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
                className="input-field"
              >
                <option value="all">All Departments</option>
                {departments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Results Count */}
        <div className="mb-6">
          <p className="text-gray-600">
            Showing{' '}
            <span className="font-semibold text-gray-900">
              {filteredDoctors.length}
            </span>{' '}
            {filteredDoctors.length === 1 ? 'doctor' : 'doctors'}
            {selectedDepartment !== 'all' && (
              <span> in {selectedDepartment}</span>
            )}
          </p>
        </div>

        {/* Doctors Grid */}
        {filteredDoctors.length === 0 ? (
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
                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
              />
            </svg>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              No doctors found
            </h3>
            <p className="text-gray-500">
              Try adjusting your search or filter criteria
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredDoctors.map((doctor) => (
              <DoctorCard key={doctor.DoctorID} doctor={doctor} />
            ))}
          </div>
        )}

        {/* Department Quick Links */}
        <div className="mt-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">
            Browse by Department
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {departments.map((dept) => (
              <button
                key={dept}
                onClick={() => setSelectedDepartment(dept)}
                className={`p-4 rounded-lg text-center transition-all ${
                  selectedDepartment === dept
                    ? 'bg-healthcare-primary text-white'
                    : 'bg-white hover:bg-healthcare-light text-gray-700 shadow'
                }`}
              >
                <span className="font-medium">{dept}</span>
                <span className="block text-sm mt-1 opacity-75">
                  {doctors.filter((d) => d.Department === dept).length} doctors
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Doctors;
