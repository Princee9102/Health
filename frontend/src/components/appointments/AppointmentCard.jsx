import React, { useState } from 'react';
import { format, parseISO, isPast } from 'date-fns';
import toast from 'react-hot-toast';
import { appointmentsAPI } from '../../services/api';

const AppointmentCard = ({ appointment, onUpdate }) => {
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [showCancelModal, setShowCancelModal] = useState(false);

  const appointmentDate = parseISO(appointment.Date);
  const isPastAppointment = isPast(appointmentDate);

  const statusConfig = {
    Scheduled: {
      bg: 'bg-green-100',
      text: 'text-green-800',
      icon: (
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
        </svg>
      ),
    },
    Rescheduled: {
      bg: 'bg-yellow-100',
      text: 'text-yellow-800',
      icon: (
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
        </svg>
      ),
    },
    Cancelled: {
      bg: 'bg-red-100',
      text: 'text-red-800',
      icon: (
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
        </svg>
      ),
    },
    Completed: {
      bg: 'bg-blue-100',
      text: 'text-blue-800',
      icon: (
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
        </svg>
      ),
    },
  };

  const status = statusConfig[appointment.Status] || statusConfig.Scheduled;

  const handleCancel = async () => {
    setIsCancelling(true);
    try {
      await appointmentsAPI.cancel(appointment.AppointmentID, cancelReason);
      toast.success('Appointment cancelled successfully');
      setShowCancelModal(false);
      if (onUpdate) onUpdate();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to cancel appointment');
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <>
      <div className="card border border-gray-200 hover:border-healthcare-secondary transition-colors">
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-start space-x-3">
            <div className="w-12 h-12 bg-healthcare-primary rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-white text-lg font-semibold">
                {appointment.DoctorName?.charAt(0) || 'D'}
              </span>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                Dr. {appointment.DoctorName}
              </h3>
              <p className="text-sm text-gray-500">{appointment.Department}</p>
            </div>
          </div>
          <span
            className={`inline-flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-medium ${status.bg} ${status.text}`}
          >
            {status.icon}
            <span>{appointment.Status}</span>
          </span>
        </div>

        <div className="space-y-2 mb-4">
          <div className="flex items-center text-gray-600">
            <svg
              className="w-5 h-5 mr-3 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            <span className="font-medium">
              {format(appointmentDate, 'EEEE, MMMM d, yyyy')}
            </span>
          </div>
          <div className="flex items-center text-gray-600">
            <svg
              className="w-5 h-5 mr-3 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <span className="font-medium">{appointment.TimeSlot}</span>
          </div>
        </div>

        {appointment.Notes && (
          <div className="bg-gray-50 p-3 rounded-lg mb-4">
            <p className="text-sm text-gray-600">
              <span className="font-medium text-gray-700">Notes:</span> {appointment.Notes}
            </p>
          </div>
        )}

        {/* Action Buttons */}
        {appointment.Status !== 'Cancelled' &&
          appointment.Status !== 'Completed' &&
          !isPastAppointment && (
            <div className="flex space-x-3 pt-4 border-t">
              <button
                onClick={() => setShowCancelModal(true)}
                className="flex-1 bg-red-50 text-red-600 px-4 py-2 rounded-lg font-medium hover:bg-red-100 transition-colors text-sm flex items-center justify-center space-x-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
                <span>Cancel</span>
              </button>
            </div>
          )}

        {isPastAppointment && appointment.Status === 'Scheduled' && (
          <div className="pt-4 border-t">
            <p className="text-sm text-gray-500 italic flex items-center">
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              This appointment has passed
            </p>
          </div>
        )}
      </div>

      {/* Cancel Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-md w-full animate-fadeIn">
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900">
                Cancel Appointment
              </h3>
            </div>
            <p className="text-gray-600 mb-4">
              Are you sure you want to cancel your appointment with{' '}
              <span className="font-medium">Dr. {appointment.DoctorName}</span> on{' '}
              <span className="font-medium">{format(appointmentDate, 'MMMM d, yyyy')}</span> at{' '}
              <span className="font-medium">{appointment.TimeSlot}</span>?
            </p>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Reason for cancellation (optional)
              </label>
              <textarea
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                rows={3}
                className="input-field resize-none"
                placeholder="Please provide a reason..."
              />
            </div>
            <div className="flex space-x-3">
              <button
                onClick={() => setShowCancelModal(false)}
                className="flex-1 btn-secondary py-2"
                disabled={isCancelling}
              >
                Keep Appointment
              </button>
              <button
                onClick={handleCancel}
                disabled={isCancelling}
                className="flex-1 btn-danger py-2 flex items-center justify-center"
              >
                {isCancelling ? (
                  <>
                    <div className="spinner border-white border-t-transparent mr-2"></div>
                    Cancelling...
                  </>
                ) : (
                  'Yes, Cancel'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default AppointmentCard;
