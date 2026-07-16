import React, { useState, useEffect } from 'react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { format, addDays, isWeekend } from 'date-fns';
import toast from 'react-hot-toast';
import { firestore } from '../../config/firebase';
import { collection, getDocs, addDoc, query, where, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../../context/AuthContext';

const BookingForm = ({ onSuccess }) => {
  const { user } = useAuth();
  const [allDoctors, setAllDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [loading, setLoading] = useState(false);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [departmentsLoading, setDepartmentsLoading] = useState(true);

  const [formData, setFormData] = useState({
    department: '',
    doctorId: '',
    date: null,
    timeSlot: '',
    notes: '',
  });

  // Fetch departments on mount
  useEffect(() => {
    fetchDoctorsFromFirestore();
  }, []);

  // Filter doctors when department changes
  useEffect(() => {
    if (formData.department) {
      const filtered = allDoctors.filter(d => d.Department === formData.department);
      setDoctors(filtered);
    } else {
      setDoctors([]);
    }
  }, [formData.department, allDoctors]);

  // Fetch available slots when doctor and date change
  useEffect(() => {
    if (formData.doctorId && formData.date) {
      fetchAvailableSlots();
    } else {
      setAvailableSlots([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.doctorId, formData.date]);

  const fetchDoctorsFromFirestore = async () => {
    try {
      setDepartmentsLoading(true);
      const approvedDoctorsRef = collection(firestore, 'approved_doctors');
      const snapshot = await getDocs(approvedDoctorsRef);
      
      const doctorsList = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          DoctorID: doc.id,
          Name: data.name || 'Unknown',
          Specialization: data.specialization || 'General Practice',
          Department: data.specialization || 'General Medicine',
          Email: data.email,
          Phone: data.phone,
        };
      });
      
      setAllDoctors(doctorsList);
      
      // Extract unique departments
      const uniqueDepts = [...new Set(doctorsList.map(d => d.Department))];
      setDepartments(uniqueDepts);
    } catch (error) {
      toast.error('Failed to load doctors');
      console.error(error);
    } finally {
      setDepartmentsLoading(false);
    }
  };

  const fetchAvailableSlots = async () => {
    setSlotsLoading(true);
    try {
      const dateStr = format(formData.date, 'yyyy-MM-dd');
      
      // Generate all possible time slots (9:00 AM to 5:00 PM, 30-minute intervals)
      const allSlots = [
        '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
        '12:00', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00'
      ];
      
      // Check existing appointments for this doctor on this date
      const appointmentsRef = collection(firestore, 'appointments');
      const q = query(
        appointmentsRef, 
        where('doctorId', '==', formData.doctorId),
        where('date', '==', dateStr)
      );
      const snapshot = await getDocs(q);
      
      const bookedSlots = snapshot.docs.map(doc => doc.data().timeSlot);
      const available = allSlots.filter(slot => !bookedSlots.includes(slot));
      
      setAvailableSlots(available);
    } catch (error) {
      // If query fails, show all slots
      setAvailableSlots([
        '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
        '12:00', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00'
      ]);
      console.error(error);
    } finally {
      setSlotsLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
      // Reset dependent fields
      ...(name === 'department' && { doctorId: '', date: null, timeSlot: '' }),
      ...(name === 'doctorId' && { date: null, timeSlot: '' }),
    }));
  };

  const handleDateChange = (date) => {
    setFormData((prev) => ({
      ...prev,
      date,
      timeSlot: '',
    }));
  };

  const handleSlotSelect = (slot) => {
    setFormData((prev) => ({
      ...prev,
      timeSlot: slot,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.doctorId || !formData.date || !formData.timeSlot) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (!user) {
      toast.error('Please login to book an appointment');
      return;
    }

    setLoading(true);
    try {
      const selectedDoc = doctors.find(d => d.DoctorID === formData.doctorId);
      
      const appointmentData = {
        doctorId: formData.doctorId,
        doctorName: selectedDoc?.Name || 'Unknown Doctor',
        doctorSpecialization: selectedDoc?.Specialization || '',
        date: format(formData.date, 'yyyy-MM-dd'),
        timeSlot: formData.timeSlot,
        notes: formData.notes || '',
        patientId: user.uid,
        patientName: user.name || user.displayName || 'Patient',
        patientEmail: user.email,
        status: 'scheduled',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      await addDoc(collection(firestore, 'appointments'), appointmentData);
      toast.success('Appointment booked successfully!');

      // Reset form
      setFormData({
        department: '',
        doctorId: '',
        date: null,
        timeSlot: '',
        notes: '',
      });

      if (onSuccess) onSuccess();
    } catch (error) {
      toast.error('Failed to book appointment. Please try again.');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  // Filter weekends for date picker
  const filterDate = (date) => {
    return !isWeekend(date) && date >= new Date();
  };

  const selectedDoctor = doctors.find((d) => d.DoctorID === formData.doctorId);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Department Selection */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Select Department <span className="text-red-500">*</span>
        </label>
        {departmentsLoading ? (
          <div className="input-field bg-gray-50 animate-pulse">Loading departments...</div>
        ) : (
          <select
            name="department"
            value={formData.department}
            onChange={handleInputChange}
            className="input-field"
            required
          >
            <option value="">Choose a department</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Doctor Selection */}
      {formData.department && (
        <div className="animate-fadeIn">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Select Doctor <span className="text-red-500">*</span>
          </label>
          {doctors.length === 0 ? (
            <p className="text-gray-500 text-sm">No doctors available in this department</p>
          ) : (
            <select
              name="doctorId"
              value={formData.doctorId}
              onChange={handleInputChange}
              className="input-field"
              required
            >
              <option value="">Choose a doctor</option>
              {doctors.map((doctor) => (
                <option key={doctor.DoctorID} value={doctor.DoctorID}>
                  Dr. {doctor.Name} - {doctor.Specialization}
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {/* Doctor Info Card */}
      {selectedDoctor && (
        <div className="bg-healthcare-light p-4 rounded-lg animate-fadeIn">
          <div className="flex items-start space-x-4">
            <div className="w-12 h-12 bg-healthcare-primary rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-white text-lg font-semibold">
                {selectedDoctor.Name.charAt(0)}
              </span>
            </div>
            <div>
              <h4 className="font-semibold text-healthcare-dark">
                Dr. {selectedDoctor.Name}
              </h4>
              <p className="text-sm text-gray-600">
                {selectedDoctor.Specialization}
              </p>
              <p className="text-sm text-gray-600">
                <span className="font-medium">Available:</span> {selectedDoctor.AvailableDays}
              </p>
              <p className="text-sm text-gray-600">
                <span className="font-medium">Hours:</span> {selectedDoctor.WorkingHours}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Date Selection */}
      {formData.doctorId && (
        <div className="animate-fadeIn">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Select Date <span className="text-red-500">*</span>
          </label>
          <DatePicker
            selected={formData.date}
            onChange={handleDateChange}
            filterDate={filterDate}
            minDate={new Date()}
            maxDate={addDays(new Date(), 30)}
            placeholderText="Click to select a date"
            className="input-field"
            dateFormat="MMMM d, yyyy"
            required
          />
          <p className="text-xs text-gray-500 mt-1">
            You can book appointments up to 30 days in advance (weekdays only)
          </p>
        </div>
      )}

      {/* Time Slot Selection */}
      {formData.date && (
        <div className="animate-fadeIn">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Select Time Slot <span className="text-red-500">*</span>
          </label>
          {slotsLoading ? (
            <div className="text-center py-4">
              <div className="spinner mx-auto"></div>
              <p className="text-gray-500 mt-2 text-sm">Loading available slots...</p>
            </div>
          ) : availableSlots.length > 0 ? (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
              {availableSlots.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => handleSlotSelect(slot)}
                  className={`py-2 px-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                    formData.timeSlot === slot
                      ? 'bg-healthcare-primary text-white shadow-md transform scale-105'
                      : 'bg-gray-100 text-gray-700 hover:bg-healthcare-light hover:text-healthcare-dark'
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>
          ) : (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
              <svg className="w-8 h-8 text-red-400 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-red-600 text-sm font-medium">
                No available slots for this date
              </p>
              <p className="text-red-500 text-xs mt-1">
                Please select another date
              </p>
            </div>
          )}
        </div>
      )}

      {/* Notes */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Additional Notes <span className="text-gray-400">(Optional)</span>
        </label>
        <textarea
          name="notes"
          value={formData.notes}
          onChange={handleInputChange}
          rows={3}
          className="input-field resize-none"
          placeholder="Any symptoms or concerns you'd like to mention..."
          maxLength={1000}
        />
        <p className="text-xs text-gray-500 mt-1 text-right">
          {formData.notes.length}/1000 characters
        </p>
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={loading || !formData.timeSlot}
        className={`w-full btn-primary flex items-center justify-center space-x-2 ${
          loading || !formData.timeSlot ? 'opacity-50 cursor-not-allowed' : ''
        }`}
      >
        {loading ? (
          <>
            <div className="spinner border-white border-t-transparent"></div>
            <span>Booking...</span>
          </>
        ) : (
          <>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <span>Book Appointment</span>
          </>
        )}
      </button>
    </form>
  );
};

export default BookingForm;
