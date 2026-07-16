import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const Navbar = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const isDoctor = user?.role === 'doctor';

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
    setIsMenuOpen(false);
  };

  const isActive = (path) => location.pathname === path;

  const navLinkClass = (path) =>
    `relative py-1 text-sm font-medium transition-all duration-200 ${
      isActive(path)
        ? 'text-healthcare-primary'
        : 'text-gray-600 hover:text-healthcare-primary'
    }`;

  const activeDot = (path) =>
    isActive(path) ? (
      <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-healthcare-primary rounded-full" />
    ) : null;

  return (
    <nav
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-white/80 backdrop-blur-xl shadow-sm border-b border-gray-100'
          : 'bg-white border-b border-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo */}
          <div className="flex items-center">
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 bg-gradient-to-br from-healthcare-primary to-healthcare-secondary rounded-xl flex items-center justify-center shadow-md shadow-healthcare-primary/20 group-hover:shadow-lg group-hover:shadow-healthcare-primary/30 transition-shadow">
                <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" />
                </svg>
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-healthcare-dark to-healthcare-primary bg-clip-text text-transparent">
                HealthCare
              </span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-8">
            <div className="relative">
              <Link to="/" className={navLinkClass('/')}>Home</Link>
              {activeDot('/')}
            </div>
            <div className="relative">
              <Link to="/doctors" className={navLinkClass('/doctors')}>Our Doctors</Link>
              {activeDot('/doctors')}
            </div>
            {isAuthenticated && !isDoctor && (
              <>
                <div className="relative">
                  <Link to="/book-appointment" className={navLinkClass('/book-appointment')}>Book Appointment</Link>
                  {activeDot('/book-appointment')}
                </div>
                <div className="relative">
                  <Link to="/my-appointments" className={navLinkClass('/my-appointments')}>My Appointments</Link>
                  {activeDot('/my-appointments')}
                </div>
                <div className="relative">
                  <Link to="/my-prescriptions" className={navLinkClass('/my-prescriptions')}>Prescriptions</Link>
                  {activeDot('/my-prescriptions')}
                </div>
              </>
            )}
          </div>

          {/* Auth */}
          <div className="hidden md:flex items-center gap-3">
            {isAuthenticated ? (
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 bg-gray-50 rounded-full pl-1 pr-4 py-1">
                  <div className="w-8 h-8 bg-gradient-to-br from-healthcare-primary to-healthcare-secondary rounded-full flex items-center justify-center shadow-sm">
                    <span className="text-white text-xs font-bold">
                      {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                    </span>
                  </div>
                  <span className="text-sm font-semibold text-gray-700">{user?.name}</span>
                </div>
                <button
                  onClick={handleLogout}
                  className="text-sm text-gray-500 hover:text-red-500 font-medium transition-colors px-3 py-2 rounded-lg hover:bg-red-50"
                >
                  Logout
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="bg-gradient-to-r from-healthcare-primary to-healthcare-secondary text-white text-sm font-semibold py-2.5 px-6 rounded-xl hover:shadow-lg hover:shadow-healthcare-primary/25 transition-all hover:-translate-y-0.5"
              >
                Login
              </Link>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="text-gray-600 hover:text-healthcare-primary p-2 rounded-xl hover:bg-gray-50 transition-colors"
              aria-label="Toggle menu"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {isMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMenuOpen && (
        <div className="md:hidden bg-white/95 backdrop-blur-xl border-t border-gray-100 animate-fadeIn">
          <div className="px-4 py-4 space-y-1">
            {[
              { to: '/', label: 'Home' },
              { to: '/doctors', label: 'Our Doctors' },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`block py-2.5 px-4 rounded-xl text-sm font-medium transition-colors ${
                  isActive(item.to) ? 'bg-healthcare-light/70 text-healthcare-primary' : 'text-gray-600 hover:bg-gray-50'
                }`}
                onClick={() => setIsMenuOpen(false)}
              >
                {item.label}
              </Link>
            ))}
            {isAuthenticated && !isDoctor && (
              <>
                {[
                  { to: '/book-appointment', label: 'Book Appointment' },
                  { to: '/my-appointments', label: 'My Appointments' },
                  { to: '/my-prescriptions', label: 'Prescriptions' },
                ].map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`block py-2.5 px-4 rounded-xl text-sm font-medium transition-colors ${
                      isActive(item.to) ? 'bg-healthcare-light/70 text-healthcare-primary' : 'text-gray-600 hover:bg-gray-50'
                    }`}
                    onClick={() => setIsMenuOpen(false)}
                  >
                    {item.label}
                  </Link>
                ))}
              </>
            )}
            <div className="pt-3 mt-2 border-t border-gray-100">
              {isAuthenticated ? (
                <>
                  <div className="flex items-center gap-3 px-4 py-2">
                    <div className="w-9 h-9 bg-gradient-to-br from-healthcare-primary to-healthcare-secondary rounded-full flex items-center justify-center">
                      <span className="text-white text-sm font-bold">{user?.name?.charAt(0)?.toUpperCase() || 'U'}</span>
                    </div>
                    <span className="text-sm font-semibold text-gray-700">{user?.name}</span>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="w-full text-left py-2.5 px-4 text-red-500 text-sm font-medium rounded-xl hover:bg-red-50 transition-colors"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <Link
                  to="/login"
                  className="block w-full text-center bg-gradient-to-r from-healthcare-primary to-healthcare-secondary text-white text-sm font-semibold py-3 rounded-xl"
                  onClick={() => setIsMenuOpen(false)}
                >
                  Login
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
