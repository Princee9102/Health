import React from 'react';
import DoctorNavbar from './DoctorNavbar';

const DoctorLayout = ({ children }) => {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <DoctorNavbar />
      <main className="flex-grow">
        {children}
      </main>
      <footer className="bg-indigo-900 text-white py-4">
        <div className="max-w-7xl mx-auto px-4 text-center text-sm text-indigo-200">
          <p>&copy; {new Date().getFullYear()} HealthCare Doctor Portal. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default DoctorLayout;
