import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import DoctorCard from '../components/doctors/DoctorCard';
import { doctorsAPI } from '../services/api';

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
      const response = await doctorsAPI.getAll();
      const doctorsList = response.data.data;
      setDoctors(doctorsList);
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
    const matchesDepartment = selectedDepartment === 'all' || doctor.Department === selectedDepartment;
    const matchesSearch =
      doctor.Name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doctor.Specialization.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesDepartment && matchesSearch;
  });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-12 h-12 border-3 border-healthcare-primary/20 border-t-healthcare-primary rounded-full animate-spin mx-auto" />
          <p className="mt-4 text-gray-500 text-sm font-medium">Loading doctors...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-br from-healthcare-deeper via-healthcare-dark to-healthcare-primary py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-3xl md:text-4xl font-extrabold text-white mb-3">Our Doctors</h1>
          <p className="text-blue-100/80 max-w-xl mx-auto text-base">
            Meet our team of experienced healthcare professionals dedicated to providing you with the best care
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8">
        {/* Search & Filter Bar */}
        <div className="bg-white rounded-2xl shadow-xl shadow-gray-200/50 p-5 mb-8 border border-gray-100">
          <div className="grid md:grid-cols-2 gap-4">
            {/* Search */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                Search Doctors
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="input-field pl-11"
                  placeholder="Search by name or specialization..."
                />
              </div>
            </div>

            {/* Department Filter */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                Department
              </label>
              <select
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
                className="input-field appearance-none"
              >
                <option value="all">All Departments</option>
                {departments.map((dept) => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Results Count */}
        <div className="mb-6 flex items-center justify-between">
          <p className="text-sm text-gray-500">
            Showing{' '}
            <span className="font-bold text-gray-900">{filteredDoctors.length}</span>{' '}
            {filteredDoctors.length === 1 ? 'doctor' : 'doctors'}
            {selectedDepartment !== 'all' && (
              <span> in <span className="font-semibold text-healthcare-primary">{selectedDepartment}</span></span>
            )}
          </p>
          {selectedDepartment !== 'all' && (
            <button
              onClick={() => setSelectedDepartment('all')}
              className="text-xs font-medium text-healthcare-primary hover:text-healthcare-dark transition-colors flex items-center gap-1"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
              Clear filter
            </button>
          )}
        </div>

        {/* Doctors Grid */}
        {filteredDoctors.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-gray-100">
            <div className="w-20 h-20 bg-gray-100 rounded-3xl flex items-center justify-center mx-auto mb-5">
              <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">No doctors found</h3>
            <p className="text-gray-500 text-sm">Try adjusting your search or filter criteria</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 stagger-children">
            {filteredDoctors.map((doctor) => (
              <DoctorCard key={doctor.DoctorID} doctor={doctor} />
            ))}
          </div>
        )}

        {/* Department Quick Links */}
        {departments.length > 0 && (
          <div className="mt-16 mb-12">
            <h2 className="text-xl font-bold text-gray-900 mb-6 text-center">Browse by Department</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              {departments.map((dept) => (
                <button
                  key={dept}
                  onClick={() => setSelectedDepartment(dept)}
                  className={`p-4 rounded-2xl text-center transition-all duration-300 border ${
                    selectedDepartment === dept
                      ? 'bg-gradient-to-br from-healthcare-primary to-healthcare-secondary text-white border-transparent shadow-lg shadow-healthcare-primary/20'
                      : 'bg-white hover:bg-gray-50 text-gray-700 border-gray-100 hover:border-gray-200 shadow-sm'
                  }`}
                >
                  <span className="font-semibold text-sm block">{dept}</span>
                  <span className={`block text-xs mt-1 ${selectedDepartment === dept ? 'text-blue-100' : 'text-gray-400'}`}>
                    {doctors.filter((d) => d.Department === dept).length} doctors
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Doctors;
