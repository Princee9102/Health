import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Home = () => {
  const { isAuthenticated } = useAuth();

  const features = [
    {
      icon: (
        <svg className="w-12 h-12" fill="currentColor" viewBox="0 0 20 20">
          <path
            fillRule="evenodd"
            d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z"
            clipRule="evenodd"
          />
        </svg>
      ),
      title: 'Easy Scheduling',
      description:
        'Book appointments with just a few clicks. Choose your preferred doctor, date, and time slot.',
    },
    {
      icon: (
        <svg className="w-12 h-12" fill="currentColor" viewBox="0 0 20 20">
          <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" />
        </svg>
      ),
      title: 'Expert Doctors',
      description:
        'Access to a network of qualified healthcare professionals across various specializations.',
    },
    {
      icon: (
        <svg className="w-12 h-12" fill="currentColor" viewBox="0 0 20 20">
          <path
            fillRule="evenodd"
            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
            clipRule="evenodd"
          />
        </svg>
      ),
      title: 'Real-time Updates',
      description:
        'Get instant notifications about your appointments. Modify or cancel anytime.',
    },
    {
      icon: (
        <svg className="w-12 h-12" fill="currentColor" viewBox="0 0 20 20">
          <path
            fillRule="evenodd"
            d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
            clipRule="evenodd"
          />
        </svg>
      ),
      title: 'Secure & Private',
      description:
        'Your health data is protected with enterprise-grade security measures.',
    },
  ];

  const departments = [
    { name: 'Cardiology', icon: '❤️', description: 'Heart and cardiovascular care' },
    { name: 'Pediatrics', icon: '👶', description: 'Child healthcare specialists' },
    { name: 'Dermatology', icon: '🧴', description: 'Skin care and treatment' },
    { name: 'Orthopedics', icon: '🦴', description: 'Bone and joint specialists' },
    { name: 'Neurology', icon: '🧠', description: 'Brain and nervous system' },
    { name: 'General Medicine', icon: '🩺', description: 'Primary healthcare' },
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-healthcare-primary to-healthcare-dark text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <h1 className="text-4xl md:text-5xl font-bold mb-6">
                Your Health, Our Priority
              </h1>
              <p className="text-xl text-healthcare-light mb-8">
                Schedule appointments with top healthcare professionals easily.
                Quality healthcare is just a click away.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                {isAuthenticated ? (
                  <Link
                    to="/book-appointment"
                    className="bg-white text-healthcare-primary px-8 py-4 rounded-lg font-semibold text-center hover:bg-healthcare-light transition-colors"
                  >
                    Book Appointment
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/register"
                      className="bg-white text-healthcare-primary px-8 py-4 rounded-lg font-semibold text-center hover:bg-healthcare-light transition-colors"
                    >
                      Get Started
                    </Link>
                    <Link
                      to="/login"
                      className="border-2 border-white text-white px-8 py-4 rounded-lg font-semibold text-center hover:bg-white hover:text-healthcare-primary transition-colors"
                    >
                      Login
                    </Link>
                  </>
                )}
              </div>
            </div>
            <div className="hidden md:block">
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8">
                <div className="text-center">
                  <div className="text-6xl mb-4">🏥</div>
                  <h3 className="text-2xl font-bold mb-2">Healthcare Center</h3>
                  <p className="text-healthcare-light">
                    Trusted by thousands of patients
                  </p>
                  <div className="mt-6 grid grid-cols-3 gap-4 text-center">
                    <div>
                      <div className="text-3xl font-bold">50+</div>
                      <div className="text-sm text-healthcare-light">Doctors</div>
                    </div>
                    <div>
                      <div className="text-3xl font-bold">10k+</div>
                      <div className="text-sm text-healthcare-light">Patients</div>
                    </div>
                    <div>
                      <div className="text-3xl font-bold">15+</div>
                      <div className="text-sm text-healthcare-light">Departments</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Departments Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Our Departments
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Comprehensive healthcare services across multiple specializations
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {departments.map((dept, index) => (
              <div
                key={index}
                className="bg-gray-50 rounded-xl p-6 hover:bg-healthcare-light transition-colors cursor-pointer group"
              >
                <div className="text-4xl mb-3">{dept.icon}</div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2 group-hover:text-healthcare-primary">
                  {dept.name}
                </h3>
                <p className="text-gray-600">{dept.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Why Choose Us
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              We provide a seamless healthcare experience with modern technology
              and compassionate care.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <div
                key={index}
                className="card text-center hover:transform hover:-translate-y-2 transition-all duration-300"
              >
                <div className="text-healthcare-primary mb-4 flex justify-center">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              How It Works
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Book your appointment in three simple steps
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-16 h-16 bg-healthcare-primary text-white rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4">
                1
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Choose a Doctor
              </h3>
              <p className="text-gray-600">
                Browse our list of qualified doctors and select one based on your needs
              </p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-healthcare-primary text-white rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4">
                2
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Select Date & Time
              </h3>
              <p className="text-gray-600">
                Pick a convenient date and time slot that works for your schedule
              </p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-healthcare-primary text-white rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4">
                3
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Confirm Booking
              </h3>
              <p className="text-gray-600">
                Review your appointment details and confirm your booking instantly
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-healthcare-primary">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
            Ready to Take Control of Your Health?
          </h2>
          <p className="text-xl text-healthcare-light mb-8">
            Join thousands of patients who trust us with their healthcare needs.
          </p>
          <Link
            to={isAuthenticated ? '/book-appointment' : '/register'}
            className="inline-block bg-white text-healthcare-primary px-8 py-4 rounded-lg font-semibold hover:bg-healthcare-light transition-colors"
          >
            {isAuthenticated ? 'Book Now' : 'Create Free Account'}
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Home;
