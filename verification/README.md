# Doctor Verification System

A full-stack doctor verification system using HTML, Tailwind CSS, JavaScript, and Firebase (Firestore + Firebase Storage + Firebase Auth).

## 🌟 Features

### Doctor Registration
- ✅ Form with validation for all required fields
- ✅ Firebase Authentication (email/password signup)
- ✅ Degree certificate upload to Firebase Storage
- ✅ Data saved to `pending_doctors` collection with "pending" status
- ✅ Drag-and-drop file upload with progress indicator
- ✅ Success state showing pending review message

### Admin Dashboard
- ✅ Protected admin login page
- ✅ Real-time statistics (pending, approved, rejected counts)
- ✅ Doctor cards with preview functionality
- ✅ Approve/Reject actions with confirmation modals
- ✅ Search by name, email, or hospital
- ✅ Filter by specialization
- ✅ Sort by date or name
- ✅ Loading skeletons while fetching data
- ✅ Toast notifications for all actions
- ✅ Responsive design

### Security
- ✅ Admin email verification
- ✅ Firestore security rules included
- ✅ Storage security rules included
- ✅ Audit trail for rejected applications

## 📁 Folder Structure

```
verification/
├── doctor-register.html       # Doctor registration page
├── firestore.rules.js         # Security rules reference
├── README.md                  # This file
├── admin/
│   ├── admin-login.html       # Admin login page
│   └── admin-dashboard.html   # Admin dashboard
└── js/
    ├── firebase-config.js     # Firebase initialization
    ├── doctor-register.js     # Registration logic
    ├── admin-login.js         # Login logic
    └── admin-dashboard.js     # Dashboard logic
```

## 🚀 Setup Instructions

### 1. Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Add Project" and follow the setup wizard
3. Enable Google Analytics (optional)

### 2. Enable Firebase Services

#### Authentication
1. Go to **Authentication > Sign-in method**
2. Enable **Email/Password** provider
3. Click Save

#### Firestore Database
1. Go to **Firestore Database**
2. Click "Create database"
3. Choose "Start in test mode" (we'll add rules later)
4. Select your region

#### Storage
1. Go to **Storage**
2. Click "Get started"
3. Choose "Start in test mode"

### 3. Get Firebase Config

1. Go to **Project Settings** (gear icon)
2. Under "Your apps", click **Web** (`</>`)
3. Register your app with a nickname
4. Copy the `firebaseConfig` object

### 4. Update Firebase Config

Open `js/firebase-config.js` and replace the config:

```javascript
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_PROJECT_ID.appspot.com",
    messagingSenderId: "YOUR_SENDER_ID",
    appId: "YOUR_APP_ID"
};
```

### 5. Create Admin Account

1. Go to Firebase Console > Authentication > Users
2. Click "Add user"
3. Enter email: `admin@healthclinic.com`
4. Enter a secure password
5. Click "Add user"

### 6. Deploy Security Rules

#### Firestore Rules
1. Go to Firestore Database > Rules
2. Copy rules from `firestore.rules.js`
3. Click "Publish"

#### Storage Rules
1. Go to Storage > Rules
2. Copy storage rules from `firestore.rules.js`
3. Click "Publish"

### 7. Serve the Application

You can use any static file server. Here are some options:

#### Using VS Code Live Server
1. Install the "Live Server" extension
2. Right-click on `doctor-register.html`
3. Select "Open with Live Server"

#### Using Python
```bash
cd verification
python -m http.server 8080
```

#### Using Node.js
```bash
npm install -g http-server
cd verification
http-server -p 8080
```

Open `http://localhost:8080/doctor-register.html`

## 📝 Usage

### Doctor Registration Flow
1. Doctor fills out the registration form
2. Uploads medical degree certificate (PDF/Image)
3. Submits the application
4. Account created in Firebase Auth
5. Data saved in `pending_doctors` collection
6. Doctor sees "pending review" confirmation

### Admin Approval Flow
1. Admin logs in at `/admin/admin-login.html`
2. Dashboard shows all pending applications
3. Admin can view doctor details and certificates
4. Click "Approve" to move to `approved_doctors`
5. Click "Reject" to delete (and log in `rejected_doctors`)
6. Doctor receives notification (implement with Cloud Functions)

## 🎨 Customization

### Colors
Update Tailwind config in each HTML file:
```javascript
tailwind.config = {
    theme: {
        extend: {
            colors: {
                primary: '#YOUR_COLOR',
                secondary: '#YOUR_COLOR',
                accent: '#YOUR_COLOR'
            }
        }
    }
}
```

### Admin Email
Update in `js/firebase-config.js`:
```javascript
const ADMIN_EMAIL = "your-admin@email.com";
```

### Specializations
Edit the `<select>` options in:
- `doctor-register.html`
- `admin/admin-dashboard.html`

## 🔒 Security Considerations

1. **Use Custom Claims**: In production, use Firebase Custom Claims instead of email-based admin verification
2. **Rate Limiting**: Implement rate limiting using Cloud Functions
3. **Email Verification**: Require email verification before registration
4. **HTTPS**: Always use HTTPS in production
5. **Environment Variables**: Don't expose Firebase config in public repos

## 🐛 Troubleshooting

### "Firebase is not defined"
- Check that Firebase SDK scripts are loaded before your JS files
- Ensure correct script order in HTML

### "Permission denied" errors
- Check Firestore/Storage security rules
- Ensure admin email matches exactly
- Verify user is authenticated

### File upload fails
- Check file size (max 5MB)
- Verify file type (PDF, JPG, PNG)
- Check Storage rules

## 📚 Technologies Used

- **HTML5** - Structure
- **Tailwind CSS** (CDN) - Styling
- **JavaScript (ES6+)** - Logic
- **Firebase Auth** - Authentication
- **Cloud Firestore** - Database
- **Firebase Storage** - File storage

## 📄 License

MIT License - Feel free to use and modify for your projects.

## 👨‍💻 Author

Built for HealthClinic Doctor Verification System
