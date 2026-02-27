import React from 'react';

const DoctorCard = ({ doctor }) => {
  const getInitials = (name) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const departmentColors = {
    Cardiology: 'bg-red-500',
    Pediatrics: 'bg-blue-500',
    Dermatology: 'bg-purple-500',
    Orthopedics: 'bg-green-500',
    Neurology: 'bg-yellow-500',
    default: 'bg-healthcare-primary',
  };

  const bgColor = departmentColors[doctor.Department] || departmentColors.default;

  return (
    <div className="card border border-gray-200 hover:border-healthcare-secondary transition-all duration-300 hover:transform hover:-translate-y-1">
      <div className="flex items-start space-x-4">
        <div
          className={`w-16 h-16 ${bgColor} rounded-full flex items-center justify-center flex-shrink-0`}
        >
          <span className="text-white text-xl font-bold">
            {getInitials(doctor.Name)}
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-semibold text-gray-900 truncate">
            Dr. {doctor.Name}
          </h3>
          <p className="text-healthcare-primary font-medium text-sm">
            {doctor.Specialization}
          </p>
          <span className="inline-block mt-1 px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
            {doctor.Department}
          </span>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-gray-100 space-y-2">
        <div className="flex items-center text-sm text-gray-600">
          <svg
            className="w-4 h-4 mr-2 text-gray-400"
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
          <span>{doctor.AvailableDays}</span>
        </div>
        <div className="flex items-center text-sm text-gray-600">
          <svg
            className="w-4 h-4 mr-2 text-gray-400"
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
          <span>{doctor.WorkingHours}</span>
        </div>
      </div>

      <div className="mt-4">
        <span
          className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
            doctor.Status === 'Active'
              ? 'bg-green-100 text-green-800'
              : 'bg-gray-100 text-gray-800'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
              doctor.Status === 'Active' ? 'bg-green-500' : 'bg-gray-500'
            }`}
          ></span>
          {doctor.Status}
        </span>
      </div>
    </div>
  );
};

export default DoctorCard;
