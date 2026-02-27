const { google } = require('googleapis');
const path = require('path');

class GoogleSheetsService {
  constructor() {
    this.sheets = null;
    this.spreadsheetId = process.env.GOOGLE_SHEET_ID;
    this.demoMode = false;
    // In-memory storage for demo mode
    this.inMemoryData = {
      Users: [],
      Doctors: [
        {
          DoctorID: 'd1-uuid-1234',
          Name: 'John Smith',
          Email: 'john.smith@hospital.com',
          Department: 'Cardiology',
          Specialization: 'Heart Specialist',
          AvailableDays: 'Mon-Fri',
          WorkingHours: '9:00-17:00',
          Status: 'Active',
        },
        {
          DoctorID: 'd2-uuid-5678',
          Name: 'Sarah Johnson',
          Email: 'sarah.johnson@hospital.com',
          Department: 'Pediatrics',
          Specialization: 'Child Care Specialist',
          AvailableDays: 'Mon-Sat',
          WorkingHours: '10:00-18:00',
          Status: 'Active',
        },
        {
          DoctorID: 'd3-uuid-9012',
          Name: 'Michael Chen',
          Email: 'michael.chen@hospital.com',
          Department: 'Dermatology',
          Specialization: 'Skin Care Expert',
          AvailableDays: 'Tue-Sat',
          WorkingHours: '9:00-16:00',
          Status: 'Active',
        },
        {
          DoctorID: 'd4-uuid-3456',
          Name: 'Emily Davis',
          Email: 'emily.davis@hospital.com',
          Department: 'Orthopedics',
          Specialization: 'Bone & Joint Specialist',
          AvailableDays: 'Mon-Fri',
          WorkingHours: '8:00-16:00',
          Status: 'Active',
        },
        {
          DoctorID: 'd5-uuid-7890',
          Name: 'Robert Wilson',
          Email: 'robert.wilson@hospital.com',
          Department: 'Neurology',
          Specialization: 'Brain & Nerve Specialist',
          AvailableDays: 'Mon-Thu',
          WorkingHours: '9:00-17:00',
          Status: 'Active',
        },
        {
          DoctorID: 'd6-uuid-1111',
          Name: 'Lisa Anderson',
          Email: 'lisa.anderson@hospital.com',
          Department: 'General Medicine',
          Specialization: 'General Physician',
          AvailableDays: 'Mon-Fri',
          WorkingHours: '9:00-18:00',
          Status: 'Active',
        },
      ],
      Appointments: [],
    };
    this.initialize();
  }

  async initialize() {
    try {
      const credentialsPath = path.join(__dirname, '..', process.env.GOOGLE_CREDENTIALS_PATH || './credentials.json');
      const fs = require('fs');
      
      // Check if credentials file exists
      if (!fs.existsSync(credentialsPath)) {
        throw new Error('Credentials file not found');
      }

      const auth = new google.auth.GoogleAuth({
        keyFile: credentialsPath,
        scopes: ['https://www.googleapis.com/auth/spreadsheets'],
      });

      const authClient = await auth.getClient();
      this.sheets = google.sheets({ version: 'v4', auth: authClient });
      console.log('✅ Google Sheets API connected successfully');
    } catch (error) {
      console.error('❌ Google Sheets connection error:', error.message);
      console.log('⚠️  Running in DEMO MODE with in-memory storage');
      console.log('📝 Note: Data will be lost when server restarts');
      this.demoMode = true;
    }
  }

  // Read all rows from a sheet
  async getSheetData(sheetName) {
    try {
      if (this.demoMode || !this.sheets) {
        return this.inMemoryData[sheetName] || [];
      }

      const response = await this.sheets.spreadsheets.values.get({
        spreadsheetId: this.spreadsheetId,
        range: `${sheetName}!A:Z`,
      });

      const rows = response.data.values || [];
      if (rows.length === 0) return [];

      const headers = rows[0];
      const data = rows.slice(1).map((row) => {
        const obj = {};
        headers.forEach((header, index) => {
          obj[header] = row[index] || '';
        });
        return obj;
      });

      return data;
    } catch (error) {
      console.error(`Error reading ${sheetName}:`, error.message);
      return this.inMemoryData[sheetName] || [];
    }
  }

  // Append a new row to sheet
  async appendRow(sheetName, rowData) {
    try {
      if (this.demoMode || !this.sheets) {
        // Store in memory for demo mode
        if (!this.inMemoryData[sheetName]) {
          this.inMemoryData[sheetName] = [];
        }
        this.inMemoryData[sheetName].push(rowData);
        console.log(`📝 Demo mode: Added to ${sheetName}`);
        return { success: true, demo: true };
      }

      // Get headers first
      const headersResponse = await this.sheets.spreadsheets.values.get({
        spreadsheetId: this.spreadsheetId,
        range: `${sheetName}!1:1`,
      });

      const headers = headersResponse.data.values[0];
      const rowValues = headers.map((header) => rowData[header] || '');

      const response = await this.sheets.spreadsheets.values.append({
        spreadsheetId: this.spreadsheetId,
        range: `${sheetName}!A:Z`,
        valueInputOption: 'USER_ENTERED',
        insertDataOption: 'INSERT_ROWS',
        resource: {
          values: [rowValues],
        },
      });

      return response.data;
    } catch (error) {
      console.error(`Error appending to ${sheetName}:`, error.message);
      throw error;
    }
  }

  // Update a specific row by finding it first
  async updateRow(sheetName, identifierColumn, identifierValue, updateData) {
    try {
      if (this.demoMode || !this.sheets) {
        // Update in memory for demo mode
        const data = this.inMemoryData[sheetName] || [];
        const rowIndex = data.findIndex(
          (row) => row[identifierColumn] === identifierValue
        );
        if (rowIndex !== -1) {
          this.inMemoryData[sheetName][rowIndex] = {
            ...this.inMemoryData[sheetName][rowIndex],
            ...updateData,
          };
        }
        console.log(`📝 Demo mode: Updated ${sheetName} where ${identifierColumn}=${identifierValue}`);
        return { success: true, demo: true };
      }

      const data = await this.getSheetData(sheetName);
      const rowIndex = data.findIndex(
        (row) => row[identifierColumn] === identifierValue
      );

      if (rowIndex === -1) {
        throw new Error(`Row with ${identifierColumn}=${identifierValue} not found`);
      }

      // Get headers
      const headersResponse = await this.sheets.spreadsheets.values.get({
        spreadsheetId: this.spreadsheetId,
        range: `${sheetName}!1:1`,
      });

      const headers = headersResponse.data.values[0];

      // Merge existing data with updates
      const existingRow = data[rowIndex];
      const updatedRow = { ...existingRow, ...updateData };
      const rowValues = headers.map((header) => updatedRow[header] || '');

      // Row index + 2 (1 for header, 1 for 0-based index)
      const actualRowNumber = rowIndex + 2;

      const response = await this.sheets.spreadsheets.values.update({
        spreadsheetId: this.spreadsheetId,
        range: `${sheetName}!A${actualRowNumber}:Z${actualRowNumber}`,
        valueInputOption: 'USER_ENTERED',
        resource: {
          values: [rowValues],
        },
      });

      return response.data;
    } catch (error) {
      console.error(`Error updating ${sheetName}:`, error.message);
      throw error;
    }
  }

  // Delete a row
  async deleteRow(sheetName, identifierColumn, identifierValue) {
    try {
      if (this.demoMode || !this.sheets) {
        // Delete from memory for demo mode
        const data = this.inMemoryData[sheetName] || [];
        const rowIndex = data.findIndex(
          (row) => row[identifierColumn] === identifierValue
        );
        if (rowIndex !== -1) {
          this.inMemoryData[sheetName].splice(rowIndex, 1);
        }
        console.log(`📝 Demo mode: Deleted from ${sheetName} where ${identifierColumn}=${identifierValue}`);
        return { success: true, demo: true };
      }

      const data = await this.getSheetData(sheetName);
      const rowIndex = data.findIndex(
        (row) => row[identifierColumn] === identifierValue
      );

      if (rowIndex === -1) {
        throw new Error(`Row with ${identifierColumn}=${identifierValue} not found`);
      }

      // Get sheet ID for the specific sheet
      const spreadsheet = await this.sheets.spreadsheets.get({
        spreadsheetId: this.spreadsheetId,
      });

      const sheet = spreadsheet.data.sheets.find(
        (s) => s.properties.title === sheetName
      );

      if (!sheet) {
        throw new Error(`Sheet ${sheetName} not found`);
      }

      const sheetId = sheet.properties.sheetId;
      const actualRowNumber = rowIndex + 1; // +1 for header

      // Delete the row
      await this.sheets.spreadsheets.batchUpdate({
        spreadsheetId: this.spreadsheetId,
        resource: {
          requests: [
            {
              deleteDimension: {
                range: {
                  sheetId: sheetId,
                  dimension: 'ROWS',
                  startIndex: actualRowNumber,
                  endIndex: actualRowNumber + 1,
                },
              },
            },
          ],
        },
      });

      return { success: true, message: 'Row deleted successfully' };
    } catch (error) {
      console.error(`Error deleting from ${sheetName}:`, error.message);
      throw error;
    }
  }

  // Find rows matching criteria
  async findRows(sheetName, criteria) {
    try {
      const data = await this.getSheetData(sheetName);
      return data.filter((row) => {
        return Object.entries(criteria).every(
          ([key, value]) => row[key] === value
        );
      });
    } catch (error) {
      console.error(`Error finding rows in ${sheetName}:`, error.message);
      throw error;
    }
  }
}

module.exports = new GoogleSheetsService();
