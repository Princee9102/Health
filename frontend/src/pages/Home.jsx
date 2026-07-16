import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Home = () => {
  const { isAuthenticated } = useAuth();

  const features = [
    {
      icon: (
        <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      ),
      title: 'Easy Scheduling',
      description: 'Book appointments with just a few clicks. Choose your preferred doctor, date, and time slot.',
      color: 'from-blue-500 to-cyan-500',
      shadow: 'shadow-blue-500/20',
    },
    {
      icon: (
        <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
      title: 'Expert Doctors',
      description: 'Access a network of qualified healthcare professionals across various specializations.',
      color: 'from-violet-500 to-purple-600',
      shadow: 'shadow-violet-500/20',
    },
    {
      icon: (
        <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
      ),
      title: 'Real-time Updates',
      description: 'Get instant notifications about your appointments. Modify or cancel anytime.',
      color: 'from-amber-500 to-orange-500',
      shadow: 'shadow-amber-500/20',
    },
    {
      icon: (
        <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
        </svg>
      ),
      title: 'Secure & Private',
      description: 'Your health data is protected with enterprise-grade security measures.',
      color: 'from-emerald-500 to-teal-500',
      shadow: 'shadow-emerald-500/20',
    },
  ];

  const departments = [
    { name: 'Cardiology', icon: '❤️', description: 'Heart & cardiovascular care', color: 'bg-red-50 border-red-100 hover:border-red-300' },
    { name: 'Pediatrics', icon: '👶', description: 'Child healthcare specialists', color: 'bg-blue-50 border-blue-100 hover:border-blue-300' },
    { name: 'Dermatology', icon: '🧴', description: 'Skin care & treatment', color: 'bg-purple-50 border-purple-100 hover:border-purple-300' },
    { name: 'Orthopedics', icon: '🦴', description: 'Bone & joint specialists', color: 'bg-green-50 border-green-100 hover:border-green-300' },
    { name: 'Neurology', icon: '🧠', description: 'Brain & nervous system', color: 'bg-amber-50 border-amber-100 hover:border-amber-300' },
    { name: 'General Medicine', icon: '🩺', description: 'Primary healthcare', color: 'bg-cyan-50 border-cyan-100 hover:border-cyan-300' },
  ];

  const stats = [
    { value: '50+', label: 'Expert Doctors', icon: '👨‍⚕️' },
    { value: '10k+', label: 'Happy Patients', icon: '😊' },
    { value: '15+', label: 'Departments', icon: '🏥' },
    { value: '98%', label: 'Satisfaction', icon: '⭐' },
  ];

  return (
    <div className="min-h-screen">
      {/* ── Hero Section ── */}
      <section className="relative overflow-hidden bg-gradient-to-br from-healthcare-deeper via-healthcare-dark to-healthcare-primary">
        {/* Decorative blobs */}
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-healthcare-secondary/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-healthcare-accent/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/3" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            {/* Left */}
            <div className="animate-fadeInUp">
              <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm text-white/90 px-4 py-2 rounded-full text-sm font-medium mb-6 border border-white/10">
                <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                Trusted by thousands of patients
              </div>

              <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-white leading-tight mb-6">
                Your Health,{' '}
                <span className="bg-gradient-to-r from-healthcare-accent to-cyan-300 bg-clip-text text-transparent">
                  Our Priority
                </span>
              </h1>

              <p className="text-lg text-blue-100/80 mb-8 max-w-lg leading-relaxed">
                Schedule appointments with top healthcare professionals easily.
                Quality healthcare is just a click away.
              </p>

              <div className="flex flex-col sm:flex-row gap-4">
                {isAuthenticated ? (
                  <Link
                    to="/book-appointment"
                    className="inline-flex items-center justify-center gap-2 bg-white text-healthcare-primary px-8 py-4 rounded-2xl font-bold hover:shadow-xl hover:shadow-white/20 transition-all hover:-translate-y-0.5"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Book Appointment
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/login"
                      className="inline-flex items-center justify-center gap-2 bg-white text-healthcare-primary px-8 py-4 rounded-2xl font-bold hover:shadow-xl hover:shadow-white/20 transition-all hover:-translate-y-0.5"
                    >
                      Get Started
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                      </svg>
                    </Link>
                    <Link
                      to="/doctors"
                      className="inline-flex items-center justify-center gap-2 border-2 border-white/30 text-white px-8 py-4 rounded-2xl font-bold hover:bg-white/10 transition-all"
                    >
                      Explore Doctors
                    </Link>
                  </>
                )}
              </div>
            </div>

            {/* Right — Stats card */}
            <div className="hidden lg:block animate-fadeInUp" style={{ animationDelay: '0.2s' }}>
              <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-3xl p-8 shadow-2xl">
                <div className="text-center mb-6">
                  <div className="text-5xl mb-3">🏥</div>
                  <h3 className="text-2xl font-bold text-white mb-1">Healthcare Center</h3>
                  <p className="text-blue-200/70 text-sm">Modern care, exceptional results</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {stats.map((stat, i) => (
                    <div key={i} className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 text-center border border-white/10 hover:bg-white/15 transition-colors">
                      <div className="text-2xl mb-1">{stat.icon}</div>
                      <div className="text-2xl font-extrabold text-white">{stat.value}</div>
                      <div className="text-xs text-blue-200/70 font-medium mt-0.5">{stat.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Mobile stats */}
          <div className="lg:hidden mt-12 grid grid-cols-4 gap-3">
            {stats.map((stat, i) => (
              <div key={i} className="bg-white/10 backdrop-blur-sm rounded-2xl p-3 text-center border border-white/10">
                <div className="text-xl font-extrabold text-white">{stat.value}</div>
                <div className="text-xs text-blue-200/70 mt-0.5">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Departments Section ── */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <span className="section-label mb-3 block">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
              Our Departments
            </span>
            <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-4">
              Comprehensive Healthcare Services
            </h2>
            <p className="text-gray-500 text-lg max-w-2xl mx-auto">
              World-class care across multiple specializations
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 stagger-children">
            {departments.map((dept, index) => (
              <Link
                to="/doctors"
                key={index}
                className={`group rounded-2xl p-6 border-2 ${dept.color} transition-all duration-300 hover:shadow-lg hover:-translate-y-1 cursor-pointer`}
              >
                <div className="text-4xl mb-3 group-hover:scale-110 transition-transform duration-300 inline-block">{dept.icon}</div>
                <h3 className="text-lg font-bold text-gray-900 mb-1 group-hover:text-healthcare-primary transition-colors">
                  {dept.name}
                </h3>
                <p className="text-sm text-gray-500">{dept.description}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features Section ── */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <span className="section-label mb-3 block">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
              </svg>
              Why Choose Us
            </span>
            <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-4">
              A Seamless Healthcare Experience
            </h2>
            <p className="text-gray-500 text-lg max-w-2xl mx-auto">
              Modern technology meets compassionate care
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 stagger-children">
            {features.map((feature, index) => (
              <div
                key={index}
                className="bg-white rounded-2xl p-6 border border-gray-100 hover:shadow-xl hover:-translate-y-2 transition-all duration-300 group"
              >
                <div className={`w-14 h-14 bg-gradient-to-br ${feature.color} rounded-2xl flex items-center justify-center text-white mb-5 shadow-lg ${feature.shadow} group-hover:scale-110 transition-transform duration-300`}>
                  {feature.icon}
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-sm text-gray-500 leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How It Works Section ── */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <span className="section-label mb-3 block">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              How It Works
            </span>
            <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-4">
              Book in Three Simple Steps
            </h2>
            <p className="text-gray-500 text-lg max-w-2xl mx-auto">
              Getting healthcare has never been easier
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 relative">
            {/* Connector line */}
            <div className="hidden md:block absolute top-12 left-[20%] right-[20%] h-0.5 bg-gradient-to-r from-healthcare-primary via-healthcare-secondary to-healthcare-accent" />

            {[
              { step: '01', title: 'Choose a Doctor', desc: 'Browse our qualified doctors and select one based on your needs.', icon: '🔍' },
              { step: '02', title: 'Select Date & Time', desc: 'Pick a convenient date and time slot that works for your schedule.', icon: '📅' },
              { step: '03', title: 'Confirm Booking', desc: 'Review your details and confirm your booking instantly.', icon: '✅' },
            ].map((item, i) => (
              <div key={i} className="text-center relative">
                <div className="w-24 h-24 bg-gradient-to-br from-healthcare-primary to-healthcare-secondary rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-healthcare-primary/20 relative z-10">
                  <span className="text-4xl">{item.icon}</span>
                </div>
                <div className="text-xs font-bold text-healthcare-primary/60 tracking-widest uppercase mb-2">Step {item.step}</div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">{item.title}</h3>
                <p className="text-sm text-gray-500 max-w-xs mx-auto leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Section ── */}
      <section className="relative overflow-hidden py-20 bg-gradient-to-br from-healthcare-deeper via-healthcare-dark to-healthcare-primary">
        <div className="absolute inset-0">
          <div className="absolute top-0 left-1/4 w-72 h-72 bg-healthcare-secondary/15 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-healthcare-accent/10 rounded-full blur-3xl" />
        </div>
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-5xl font-extrabold text-white mb-6">
            Ready to Take Control of{' '}
            <span className="bg-gradient-to-r from-healthcare-accent to-cyan-300 bg-clip-text text-transparent">
              Your Health?
            </span>
          </h2>
          <p className="text-lg text-blue-100/80 mb-10 max-w-xl mx-auto">
            Join thousands of patients who trust us with their healthcare needs.
          </p>
          <Link
            to={isAuthenticated ? '/book-appointment' : '/login'}
            className="inline-flex items-center gap-2 bg-white text-healthcare-primary px-10 py-4 rounded-2xl font-bold text-lg hover:shadow-2xl hover:shadow-white/20 transition-all hover:-translate-y-1"
          >
            {isAuthenticated ? 'Book Now' : 'Get Started Free'}
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Home;
