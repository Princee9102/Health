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

  const departmentStyles = {
    Cardiology: { bg: 'from-red-500 to-rose-600', badge: 'bg-red-50 text-red-700 border-red-200' },
    Pediatrics: { bg: 'from-blue-500 to-indigo-600', badge: 'bg-blue-50 text-blue-700 border-blue-200' },
    Dermatology: { bg: 'from-purple-500 to-violet-600', badge: 'bg-purple-50 text-purple-700 border-purple-200' },
    Orthopedics: { bg: 'from-emerald-500 to-green-600', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    Neurology: { bg: 'from-amber-500 to-orange-500', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
    default: { bg: 'from-healthcare-primary to-healthcare-secondary', badge: 'bg-sky-50 text-sky-700 border-sky-200' },
  };

  const style = departmentStyles[doctor.Department] || departmentStyles.default;

  return (
    <div className="group bg-white rounded-2xl border border-gray-100 hover:border-gray-200 shadow-card hover:shadow-card-hover transition-all duration-300 hover:-translate-y-1 overflow-hidden">
      {/* Top gradient strip */}
      <div className={`h-1.5 bg-gradient-to-r ${style.bg}`} />

      <div className="p-6">
        <div className="flex items-start gap-4">
          {/* Avatar */}
          <div className={`w-14 h-14 bg-gradient-to-br ${style.bg} rounded-2xl flex items-center justify-center flex-shrink-0 shadow-lg shadow-gray-200/50 group-hover:scale-105 transition-transform duration-300`}>
            <span className="text-white text-lg font-bold">{getInitials(doctor.Name)}</span>
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-bold text-gray-900 truncate">
              Dr. {doctor.Name}
            </h3>
            <p className="text-sm font-medium text-healthcare-primary mt-0.5">
              {doctor.Specialization}
            </p>
            <span className={`inline-block mt-2 px-2.5 py-0.5 text-xs font-medium rounded-lg border ${style.badge}`}>
              {doctor.Department}
            </span>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-gray-50 space-y-2.5">
          <div className="flex items-center text-sm text-gray-500">
            <svg className="w-4 h-4 mr-2.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <span>{doctor.AvailableDays}</span>
          </div>
          <div className="flex items-center text-sm text-gray-500">
            <svg className="w-4 h-4 mr-2.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{doctor.WorkingHours}</span>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
              doctor.Status === 'Active'
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-gray-100 text-gray-600'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${
              doctor.Status === 'Active' ? 'bg-emerald-500 animate-pulse' : 'bg-gray-400'
            }`} />
            {doctor.Status}
          </span>
        </div>
      </div>
    </div>
  );
};

export default DoctorCard;
