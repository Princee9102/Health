import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { ADMIN_EMAIL } from '../config/firebase';

const LoginPortal = () => {
  const [activeRole, setActiveRole] = useState(null); // 'patient' | 'doctor' | 'admin'
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { login, doctorLogin } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const resetForm = () => {
    setFormData({ email: '', password: '' });
    setShowPassword(false);
    setLoading(false);
  };

  const handleSelectRole = (role) => {
    resetForm();
    setActiveRole(role);
  };

  const handleBack = () => {
    resetForm();
    setActiveRole(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (activeRole === 'patient') {
        const result = await login(formData.email, formData.password);
        if (result.success) {
          toast.success('Welcome back!');
          navigate('/my-appointments');
        } else {
          toast.error(result.error);
        }
      } else if (activeRole === 'doctor') {
        const result = await doctorLogin(formData.email, formData.password);
        if (result.success) {
          toast.success('Welcome back, Doctor!');
          navigate('/doctor/dashboard');
        } else {
          toast.error(result.error);
        }
      } else if (activeRole === 'admin') {
        if (formData.email.toLowerCase() !== ADMIN_EMAIL) {
          toast.error('Access denied. This is not an admin account.');
          setLoading(false);
          return;
        }
        const result = await login(formData.email, formData.password);
        if (result.success) {
          toast.success('Login successful! Redirecting...');
          setTimeout(() => navigate('/admin/dashboard'), 800);
        } else {
          toast.error(result.error || 'Login failed. Please check your credentials.');
        }
      }
    } catch (error) {
      toast.error('Login failed. Please try again.');
    }

    setLoading(false);
  };

  const roles = [
    {
      id: 'patient',
      title: 'Patient',
      subtitle: 'Book appointments & manage health',
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
        </svg>
      ),
      gradient: 'from-sky-500 to-blue-600',
      glow: 'shadow-blue-500/25',
      border: 'border-blue-200 hover:border-blue-400',
      bgHover: 'hover:bg-blue-50',
      registerLink: '/register',
      registerText: 'New patient? Register here',
      placeholder: 'you@example.com',
    },
    {
      id: 'doctor',
      title: 'Doctor',
      subtitle: 'Manage patients & schedules',
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      gradient: 'from-indigo-500 to-purple-600',
      glow: 'shadow-indigo-500/25',
      border: 'border-indigo-200 hover:border-indigo-400',
      bgHover: 'hover:bg-indigo-50',
      registerLink: '/doctor/register',
      registerText: 'New doctor? Register here',
      placeholder: 'doctor@healthcare.com',
    },
    {
      id: 'admin',
      title: 'Admin',
      subtitle: 'System management & verification',
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
        </svg>
      ),
      gradient: 'from-slate-600 to-slate-800',
      glow: 'shadow-slate-500/25',
      border: 'border-slate-200 hover:border-slate-400',
      bgHover: 'hover:bg-slate-50',
      registerLink: null,
      registerText: null,
      placeholder: 'admin@healthclinic.com',
    },
  ];

  const activeRoleConfig = roles.find((r) => r.id === activeRole);

  // ── Role selection cards ──
  if (!activeRole) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center py-12 px-4">
        <div className="max-w-3xl w-full">
          {/* Header */}
          <div className="text-center mb-10">
            <div className="flex justify-center mb-5">
              <div className="w-16 h-16 bg-gradient-to-br from-sky-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/30">
                <svg className="w-9 h-9 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" />
                </svg>
              </div>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">Welcome to HealthCare</h1>
            <p className="text-gray-500 text-lg">Choose your role to sign in</p>
          </div>

          {/* Role Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {roles.map((role) => (
              <button
                key={role.id}
                onClick={() => handleSelectRole(role.id)}
                className={`group relative bg-white rounded-2xl border-2 ${role.border} p-7 text-left transition-all duration-300 ${role.bgHover} hover:shadow-xl hover:-translate-y-1`}
              >
                {/* Icon */}
                <div className={`w-14 h-14 bg-gradient-to-br ${role.gradient} rounded-xl flex items-center justify-center text-white mb-5 shadow-lg ${role.glow} group-hover:scale-110 transition-transform duration-300`}>
                  {role.icon}
                </div>
                {/* Text */}
                <h3 className="text-xl font-bold text-gray-900 mb-1">{role.title}</h3>
                <p className="text-sm text-gray-500">{role.subtitle}</p>
                {/* Arrow */}
                <div className="absolute top-7 right-6 text-gray-300 group-hover:text-gray-500 group-hover:translate-x-1 transition-all duration-300">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ── Login form for selected role ──
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full">
        {/* Back button */}
        <button
          onClick={handleBack}
          className="flex items-center gap-2 text-gray-500 hover:text-gray-800 mb-6 transition-colors group"
        >
          <svg className="w-5 h-5 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          <span className="font-medium">Back to role selection</span>
        </button>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-xl shadow-gray-200/60 overflow-hidden">
          {/* Header strip */}
          <div className={`bg-gradient-to-r ${activeRoleConfig.gradient} px-8 py-6`}>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center text-white">
                {activeRoleConfig.icon}
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">{activeRoleConfig.title} Login</h2>
                <p className="text-white/70 text-sm">{activeRoleConfig.subtitle}</p>
              </div>
            </div>
          </div>

          {/* Form */}
          <div className="p-8">
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Email */}
              <div>
                <label htmlFor="login-email" className="block text-sm font-semibold text-gray-700 mb-2">
                  Email Address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
                    </svg>
                  </div>
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    className="w-full pl-11 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none text-gray-800"
                    placeholder={activeRoleConfig.placeholder}
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label htmlFor="login-password" className="block text-sm font-semibold text-gray-700 mb-2">
                  Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                  </div>
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={formData.password}
                    onChange={handleChange}
                    className="w-full pl-11 pr-12 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none text-gray-800"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className={`w-full bg-gradient-to-r ${activeRoleConfig.gradient} text-white py-3.5 px-4 rounded-xl font-semibold hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg ${activeRoleConfig.glow}`}
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Signing in...
                  </span>
                ) : (
                  'Sign In'
                )}
              </button>
            </form>

            {/* Register link for patient & doctor */}
            {activeRoleConfig.registerLink && (
              <div className="mt-6 pt-5 border-t border-gray-100 text-center">
                <Link
                  to={activeRoleConfig.registerLink}
                  className={`inline-flex items-center gap-2 font-semibold text-transparent bg-clip-text bg-gradient-to-r ${activeRoleConfig.gradient} hover:opacity-80 transition-opacity`}
                >
                  <svg className="w-4 h-4 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                  </svg>
                  {activeRoleConfig.registerText}
                </Link>
              </div>
            )}

            {/* Admin demo credentials */}
            {activeRole === 'admin' && (
              <div className="mt-6 pt-5 border-t border-gray-100">
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                  <div className="flex items-start gap-3">
                    <svg className="w-5 h-5 text-amber-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <div>
                      <p className="text-sm font-semibold text-amber-800">Demo Credentials</p>
                      <p className="text-xs text-amber-700 mt-1 font-mono">admin@healthclinic.com / admin123</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPortal;
