import React, { useState, useEffect } from 'react';
import { firestore } from '../../config/firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const DoctorSchedule = () => {
  const { user } = useAuth();
  const [schedule, setSchedule] = useState({
    monday: { enabled: true, start: '09:00', end: '17:00', breakStart: '13:00', breakEnd: '14:00' },
    tuesday: { enabled: true, start: '09:00', end: '17:00', breakStart: '13:00', breakEnd: '14:00' },
    wednesday: { enabled: true, start: '09:00', end: '17:00', breakStart: '13:00', breakEnd: '14:00' },
    thursday: { enabled: true, start: '09:00', end: '17:00', breakStart: '13:00', breakEnd: '14:00' },
    friday: { enabled: true, start: '09:00', end: '17:00', breakStart: '13:00', breakEnd: '14:00' },
    saturday: { enabled: false, start: '10:00', end: '14:00', breakStart: '', breakEnd: '' },
    sunday: { enabled: false, start: '', end: '', breakStart: '', breakEnd: '' },
  });
  const [consultationDuration, setConsultationDuration] = useState(30);
  const [bufferTime, setBufferTime] = useState(5);
  const [loading, setLoading] = useState(false);
  const [blockedDates, setBlockedDates] = useState([]);
  const [newBlockedDate, setNewBlockedDate] = useState('');
  const [blockReason, setBlockReason] = useState('');

  useEffect(() => {
    if (user?.uid) {
      fetchSchedule();
    }
  }, [user?.uid]);

  const fetchSchedule = async () => {
    try {
      const docRef = doc(firestore, 'approved_doctors', user.uid);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.scheduleData) {
          setSchedule(data.scheduleData.schedule || schedule);
          setConsultationDuration(data.scheduleData.consultationDuration || 30);
          setBufferTime(data.scheduleData.bufferTime || 5);
          setBlockedDates(data.scheduleData.blockedDates || []);
        }
      }
    } catch (error) {
      console.error('Error fetching schedule:', error);
    }
  };

  const handleDayToggle = (day) => {
    setSchedule(prev => ({
      ...prev,
      [day]: { ...prev[day], enabled: !prev[day].enabled }
    }));
  };

  const handleTimeChange = (day, field, value) => {
    setSchedule(prev => ({
      ...prev,
      [day]: { ...prev[day], [field]: value }
    }));
  };

  const handleSaveSchedule = async () => {
    try {
      setLoading(true);
      const docRef = doc(firestore, 'approved_doctors', user.uid);
      await updateDoc(docRef, {
        scheduleData: {
          schedule,
          consultationDuration,
          bufferTime,
          blockedDates,
        }
      });
      toast.success('Schedule updated successfully');
    } catch (error) {
      console.error('Error saving schedule:', error);
      toast.error('Failed to update schedule');
    } finally {
      setLoading(false);
    }
  };

  const handleAddBlockedDate = () => {
    if (!newBlockedDate) {
      toast.error('Please select a date');
      return;
    }
    setBlockedDates(prev => [...prev, { date: newBlockedDate, reason: blockReason }]);
    setNewBlockedDate('');
    setBlockReason('');
    toast.success('Date blocked successfully');
  };

  const handleRemoveBlockedDate = (index) => {
    setBlockedDates(prev => prev.filter((_, i) => i !== index));
    toast.success('Blocked date removed');
  };

  const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Schedule Management</h1>
          <p className="text-gray-600 mt-1">Set your availability and working hours</p>
        </div>

        {/* Consultation Settings */}
        <div className="bg-white rounded-xl shadow-md p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Consultation Settings</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Consultation Duration (minutes)
              </label>
              <select
                value={consultationDuration}
                onChange={(e) => setConsultationDuration(Number(e.target.value))}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              >
                <option value={15}>15 minutes</option>
                <option value={20}>20 minutes</option>
                <option value={30}>30 minutes</option>
                <option value={45}>45 minutes</option>
                <option value={60}>60 minutes</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Buffer Time Between Appointments (minutes)
              </label>
              <select
                value={bufferTime}
                onChange={(e) => setBufferTime(Number(e.target.value))}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              >
                <option value={0}>No buffer</option>
                <option value={5}>5 minutes</option>
                <option value={10}>10 minutes</option>
                <option value={15}>15 minutes</option>
              </select>
            </div>
          </div>
        </div>

        {/* Weekly Schedule */}
        <div className="bg-white rounded-xl shadow-md p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Weekly Schedule</h2>
          <div className="space-y-4">
            {days.map((day) => (
              <div
                key={day}
                className={`p-4 rounded-lg border ${schedule[day].enabled ? 'border-indigo-200 bg-indigo-50' : 'border-gray-200 bg-gray-50'}`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <button
                      onClick={() => handleDayToggle(day)}
                      className={`w-12 h-6 rounded-full transition-colors ${schedule[day].enabled ? 'bg-indigo-600' : 'bg-gray-300'}`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full bg-white shadow transform transition-transform ${schedule[day].enabled ? 'translate-x-6' : 'translate-x-1'}`}
                      />
                    </button>
                    <span className="font-medium text-gray-900 capitalize">{day}</span>
                  </div>
                  {schedule[day].enabled && (
                    <span className="text-sm text-indigo-600">Available</span>
                  )}
                </div>

                {schedule[day].enabled && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">Start Time</label>
                      <input
                        type="time"
                        value={schedule[day].start}
                        onChange={(e) => handleTimeChange(day, 'start', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">End Time</label>
                      <input
                        type="time"
                        value={schedule[day].end}
                        onChange={(e) => handleTimeChange(day, 'end', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">Break Start</label>
                      <input
                        type="time"
                        value={schedule[day].breakStart}
                        onChange={(e) => handleTimeChange(day, 'breakStart', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">Break End</label>
                      <input
                        type="time"
                        value={schedule[day].breakEnd}
                        onChange={(e) => handleTimeChange(day, 'breakEnd', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Block Dates */}
        <div className="bg-white rounded-xl shadow-md p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Block Dates</h2>
          <p className="text-sm text-gray-600 mb-4">Mark dates when you're unavailable for appointments</p>
          
          <div className="flex flex-col sm:flex-row gap-4 mb-4">
            <input
              type="date"
              value={newBlockedDate}
              onChange={(e) => setNewBlockedDate(e.target.value)}
              min="2020-01-01"
              max="2030-12-31"
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
            <input
              type="text"
              value={blockReason}
              onChange={(e) => setBlockReason(e.target.value)}
              placeholder="Reason (optional)"
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
            <button
              onClick={handleAddBlockedDate}
              className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              Block Date
            </button>
          </div>

          {blockedDates.length > 0 && (
            <div className="space-y-2">
              {blockedDates.map((blocked, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                  <div>
                    <span className="font-medium text-red-800">{blocked.date}</span>
                    {blocked.reason && <span className="text-red-600 ml-2">- {blocked.reason}</span>}
                  </div>
                  <button
                    onClick={() => handleRemoveBlockedDate(index)}
                    className="text-red-600 hover:text-red-800"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Save Button */}
        <div className="flex justify-end">
          <button
            onClick={handleSaveSchedule}
            disabled={loading}
            className="px-8 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 transition-colors disabled:opacity-50"
          >
            {loading ? 'Saving...' : 'Save Schedule'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default DoctorSchedule;
