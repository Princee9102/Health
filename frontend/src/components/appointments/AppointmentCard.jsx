import React, { useState } from 'react';
import { format, parseISO, isPast } from 'date-fns';
import toast from 'react-hot-toast';
import { firestore } from '../../config/firebase';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';

const AppointmentCard = ({ appointment, onUpdate }) => {
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [showCancelModal, setShowCancelModal] = useState(false);

  const appointmentDate = parseISO(appointment.Date);
  const isPastAppointment = isPast(appointmentDate);
  const appointmentTime = appointment.Time || appointment.timeSlot || appointment.TimeSlot || '';

  const handleCancel = async () => {
    setIsCancelling(true);
    try {
      const appointmentRef = doc(
        firestore,
        'appointments',
        appointment.id || appointment.AppointmentID
      );

      await updateDoc(appointmentRef, {
        status: 'cancelled',
        cancelReason,
        cancelledAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      toast.success('Appointment cancelled');
      setShowCancelModal(false);
      onUpdate?.();
    } catch (err) {
      console.error(err);
      toast.error('Cancel failed');
    } finally {
      setIsCancelling(false);
    }
  };

  const statusColors = {
    Scheduled: 'bg-green-100 text-green-700',
    Cancelled: 'bg-red-100 text-red-700',
    Completed: 'bg-blue-100 text-blue-700',
  };

  const statusClass = statusColors[appointment.Status] || statusColors.Scheduled;

  return (
    <>
      <div className="bg-white rounded-xl shadow p-6 mb-6">
        {/* Header */}
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
              <span className="text-blue-600 font-bold">
                {appointment.DoctorName?.charAt(0) || 'D'}
              </span>
            </div>
            <div>
              <h3 className="font-semibold text-lg">
                Dr. {appointment.DoctorName}
              </h3>
              <p className="text-sm text-gray-500">
                {appointment.DoctorSpecialization}
              </p>
            </div>
          </div>

          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${statusClass}`}>
            {appointment.Status}
          </span>
        </div>

        {/* Date */}
        <p className="text-sm text-gray-600 mb-1">
          📅 {format(appointmentDate, 'EEEE, MMMM d, yyyy')}
        </p>

        {/* Time */}
        {appointmentTime && (
          <p className="text-sm text-gray-600 mb-3">
            ⏰ {appointmentTime}
          </p>
        )}

        {/* Cancel Button */}
        {appointment.Status === 'Scheduled' && !isPastAppointment && (
          <button
            onClick={() => setShowCancelModal(true)}
            className="w-full bg-red-50 text-red-600 py-2 rounded-lg hover:bg-red-100"
          >
            Cancel Appointment
          </button>
        )}
      </div>

      {/* Cancel Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center">
          <div className="bg-white rounded-xl p-6 w-96">
            <h3 className="font-semibold mb-3">Cancel Appointment</h3>

            <textarea
              className="w-full border rounded p-2 mb-4"
              placeholder="Reason (optional)"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
            />

            <div className="flex gap-3">
              <button
                className="flex-1 border py-2 rounded"
                onClick={() => setShowCancelModal(false)}
              >
                Keep
              </button>

              <button
                className="flex-1 bg-red-500 text-white py-2 rounded"
                onClick={handleCancel}
                disabled={isCancelling}
              >
                {isCancelling ? 'Cancelling...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default AppointmentCard;