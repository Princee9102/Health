require('dotenv').config();
const { google } = require('googleapis');
const path = require('path');

async function setupSheets() {
  try {
    console.log('🔧 Setting up Google Sheets...\n');

    const auth = new google.auth.GoogleAuth({
      keyFile: path.join(__dirname, process.env.GOOGLE_CREDENTIALS_PATH || './credentials.json'),
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });

    const authClient = await auth.getClient();
    const sheets = google.sheets({ version: 'v4', auth: authClient });
    const spreadsheetId = process.env.GOOGLE_SHEET_ID;

    console.log('✅ Connected to Google Sheets API');
    console.log(`📊 Spreadsheet ID: ${spreadsheetId}\n`);

    // Get existing sheets
    const spreadsheet = await sheets.spreadsheets.get({ spreadsheetId });
    const existingSheets = spreadsheet.data.sheets.map(s => s.properties.title);
    console.log('📋 Existing sheets:', existingSheets.join(', '));

    // Sheets to create with their headers
    const sheetsConfig = [
      {
        name: 'Appointments',
        headers: ['AppointmentID', 'PatientID', 'PatientName', 'Email', 'Phone', 'DoctorID', 'DoctorName', 'Department', 'Date', 'TimeSlot', 'Status', 'Notes', 'CreatedAt', 'UpdatedAt']
      },
      {
        name: 'Doctors',
        headers: ['DoctorID', 'Name', 'Email', 'Department', 'Specialization', 'AvailableDays', 'WorkingHours', 'Status']
      },
      {
        name: 'Users',
        headers: ['UserID', 'Name', 'Email', 'PasswordHash', 'Phone', 'DateOfBirth', 'Address', 'Role', 'CreatedAt']
      }
    ];

    // Create sheets that don't exist
    const requests = [];
    
    for (const config of sheetsConfig) {
      if (!existingSheets.includes(config.name)) {
        requests.push({
          addSheet: {
            properties: { title: config.name }
          }
        });
      }
    }

    // Delete default Sheet1 if other sheets exist
    if (existingSheets.includes('Sheet1') && sheetsConfig.some(c => existingSheets.includes(c.name))) {
      const sheet1 = spreadsheet.data.sheets.find(s => s.properties.title === 'Sheet1');
      if (sheet1) {
        requests.push({
          deleteSheet: { sheetId: sheet1.properties.sheetId }
        });
      }
    }

    if (requests.length > 0) {
      await sheets.spreadsheets.batchUpdate({
        spreadsheetId,
        resource: { requests }
      });
      console.log('✅ Created missing sheets');
    }

    // Add headers to each sheet
    for (const config of sheetsConfig) {
      try {
        // Check if headers already exist
        const response = await sheets.spreadsheets.values.get({
          spreadsheetId,
          range: `${config.name}!1:1`,
        });

        const existingHeaders = response.data.values?.[0] || [];
        
        if (existingHeaders.length === 0) {
          await sheets.spreadsheets.values.update({
            spreadsheetId,
            range: `${config.name}!A1`,
            valueInputOption: 'RAW',
            resource: { values: [config.headers] }
          });
          console.log(`✅ Added headers to ${config.name}`);
        } else {
          console.log(`ℹ️  ${config.name} already has headers`);
        }
      } catch (error) {
        // Sheet might not exist yet, try to add headers
        await sheets.spreadsheets.values.update({
          spreadsheetId,
          range: `${config.name}!A1`,
          valueInputOption: 'RAW',
          resource: { values: [config.headers] }
        });
        console.log(`✅ Added headers to ${config.name}`);
      }
    }

    // Add sample doctors
    const doctorsResponse = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: 'Doctors!A:A',
    });

    const existingDoctors = doctorsResponse.data.values || [];
    
    if (existingDoctors.length <= 1) { // Only headers or empty
      const sampleDoctors = [
        ['d1-uuid-1234', 'John Smith', 'john.smith@hospital.com', 'Cardiology', 'Heart Specialist', 'Mon-Fri', '9:00-17:00', 'Active'],
        ['d2-uuid-5678', 'Sarah Johnson', 'sarah.johnson@hospital.com', 'Pediatrics', 'Child Care Specialist', 'Mon-Sat', '10:00-18:00', 'Active'],
        ['d3-uuid-9012', 'Michael Chen', 'michael.chen@hospital.com', 'Dermatology', 'Skin Care Expert', 'Tue-Sat', '9:00-16:00', 'Active'],
        ['d4-uuid-3456', 'Emily Davis', 'emily.davis@hospital.com', 'Orthopedics', 'Bone & Joint Specialist', 'Mon-Fri', '8:00-16:00', 'Active'],
        ['d5-uuid-7890', 'Robert Wilson', 'robert.wilson@hospital.com', 'Neurology', 'Brain & Nerve Specialist', 'Mon-Thu', '9:00-17:00', 'Active'],
        ['d6-uuid-1111', 'Lisa Anderson', 'lisa.anderson@hospital.com', 'General Medicine', 'General Physician', 'Mon-Fri', '9:00-18:00', 'Active'],
      ];

      await sheets.spreadsheets.values.append({
        spreadsheetId,
        range: 'Doctors!A2',
        valueInputOption: 'RAW',
        insertDataOption: 'INSERT_ROWS',
        resource: { values: sampleDoctors }
      });
      console.log('✅ Added 6 sample doctors');
    } else {
      console.log(`ℹ️  Doctors sheet already has ${existingDoctors.length - 1} doctor(s)`);
    }

    console.log('\n🎉 Google Sheets setup complete!');
    console.log('\n📝 Sheet structure:');
    console.log('   - Appointments: For storing appointment bookings');
    console.log('   - Doctors: Contains 6 sample doctors');
    console.log('   - Users: For user registration data');
    
  } catch (error) {
    if (error.message.includes('not have permission')) {
      console.error('\n❌ Permission Error!');
      console.error('Please share your Google Sheet with this email (as Editor):');
      console.error('📧 sheets-writer@healthcaresheetapi.iam.gserviceaccount.com\n');
    } else {
      console.error('❌ Setup error:', error.message);
    }
    process.exit(1);
  }
}

setupSheets();
