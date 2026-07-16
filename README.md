# Healthcare Appointment Booking System

A full-stack healthcare appointment booking system with real-time Google Sheets integration.

## 🏥 Features

- **User Authentication**: Secure registration and login with JWT
- **Appointment Booking**: Schedule appointments with preferred doctors
- **Appointment Management**: View, modify, and cancel appointments
- **Real-time Updates**: Instant notifications via Socket.io
- **Google Sheets Integration**: All data stored and synced with Google Sheets
- **Responsive Design**: Works on desktop and mobile devices

## 🛠️ Tech Stack

### Frontend
- React.js
- Tailwind CSS
- React Router
- Socket.io Client
- Axios
- React Hot Toast

### Backend
- Node.js
- Express.js
- Google Sheets API v4
- Socket.io
- JWT Authentication
- Bcrypt.js

## 📋 Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- Google Cloud Account
- Google Service Account credentials

## 🚀 Getting Started

### 1. Clone the Repository

```bash
cd healthcare-booking-system
```

### 2. Google Sheets Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a new project
3. Enable Google Sheets API
4. Create a Service Account and download credentials JSON
5. Create a Google Sheet with three tabs:
   - **Appointments**: AppointmentID, PatientID, PatientName, Email, Phone, DoctorID, DoctorName, Department, Date, TimeSlot, Status, Notes, CreatedAt, UpdatedAt
   - **Doctors**: DoctorID, Name, Email, Department, Specialization, AvailableDays, WorkingHours, Status
   - **Users**: UserID, Name, Email, PasswordHash, Phone, DateOfBirth, Address, Role, CreatedAt
6. Share the Google Sheet with your service account email

### 3. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Create credentials.json file with your Google Service Account key

# Update .env file with your configuration:
# - GOOGLE_SHEET_ID: Your Google Sheet ID
# - JWT_SECRET: A secure random string

# Start the server
npm run dev
```

### 4. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start the development server
npm start
```

### 5. Add Sample Data

Add some doctors to your Google Sheet's "Doctors" tab:

| DoctorID | Name | Email | Department | Specialization | AvailableDays | WorkingHours | Status |
|----------|------|-------|------------|----------------|---------------|--------------|--------|
| d1-xxxx | John Smith | john@hospital.com | Cardiology | Heart Specialist | Mon-Fri | 9:00-17:00 | Active |
| d2-xxxx | Sarah Johnson | sarah@hospital.com | Pediatrics | Child Care | Mon-Sat | 10:00-18:00 | Active |

## 📁 Project Structure

```
healthcare-booking-system/
├── backend/
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   ├── .env
│   ├── package.json
│   └── server.js
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   └── index.js
│   └── package.json
│
└── README.md
```

## 🔒 Security Features

- JWT token authentication
- Password hashing with bcrypt
- Rate limiting on API endpoints
- CORS configuration
- Helmet.js security headers
- Input validation with Joi

## 📱 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/profile` - Get user profile

### Appointments
- `GET /api/appointments/my-appointments` - Get user's appointments
- `GET /api/appointments/available-slots` - Get available time slots
- `POST /api/appointments` - Create new appointment
- `PUT /api/appointments/:id` - Update appointment
- `DELETE /api/appointments/:id` - Cancel appointment

### Doctors
- `GET /api/doctors` - Get all doctors
- `GET /api/doctors/:id` - Get doctor by ID
- `GET /api/doctors/departments` - Get all departments

## 🌐 Environment Variables

### Backend (.env)
```
PORT=5000
NODE_ENV=development
GOOGLE_SHEET_ID=your_sheet_id
GOOGLE_CREDENTIALS_PATH=./credentials.json
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=7d
FRONTEND_URL=http://localhost:3000
```

### Frontend (.env)
```
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_SOCKET_URL=http://localhost:5000
```

## 📄 License

MIT License

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request
