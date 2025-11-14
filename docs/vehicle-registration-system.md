# Vehicle Registration System

A comprehensive public vehicle registration system integrated with AI-powered anti-corruption monitoring.

## Features

### 🚗 **Multi-Step Vehicle Registration**
- **Step 1**: Vehicle Information
  - Registration number with province validation
  - Make, model, year, color
  - Vehicle type (Passenger, Commercial, Motorcycle, etc.)
  - Fuel type (Petrol, Diesel, Electric, Hybrid, etc.)
  - Optional VIN and engine number

- **Step 2**: Owner Details
  - South African ID number validation
  - Personal information (name, email, phone)
  - Driver's license number (optional)
  - Insurance policy number (optional)

- **Step 3**: Review & Submit
  - Complete information review
  - Secure submission with AI monitoring

### 🔒 **Security Features**
- AI-powered corruption detection on all registrations
- Automatic risk assessment and scoring
- Complete audit trail for compliance
- Input validation and sanitization
- Encrypted data transmission

### 🤖 **AI Integration**
- Real-time transaction monitoring
- Pattern recognition for fraudulent registrations
- Anomaly detection for suspicious activities
- Automated risk scoring and recommendations

### 👥 **Account Management**
- Automatic user account creation for new vehicle owners
- Email confirmation and credentials
- Role-based access (Driver role for public users)
- Integration with existing authentication system

## Usage

### For Public Users

1. **Access Registration**:
   ```
   Navigate to: /register
   ```

2. **Complete Registration**:
   - Fill in vehicle information
   - Provide owner details
   - Review and submit

3. **Account Creation**:
   - System automatically creates user account
   - Email sent with login credentials
   - Access to user dashboard upon login

### For System Integration

1. **API Endpoint**:
   ```typescript
   POST /api/vehicles/register
   ```

2. **Request Format**:
   ```json
   {
     "registrationNumber": "ABC 123 DEF GP",
     "ownerId": "1234567890123",
     "make": "Toyota",
     "model": "Corolla",
     "year": 2020,
     "color": "Silver",
     "ownerFirstName": "John",
     "ownerLastName": "Doe",
     "ownerEmail": "john@example.com",
     "ownerPhone": "+27123456789"
   }
   ```

3. **Response Format**:
   ```json
   {
     "success": true,
     "message": "Vehicle registered successfully",
     "vehicle": {
       "VehicleID": 123,
       "RegistrationNumber": "ABC 123 DEF GP",
       "Make": "Toyota",
       "Model": "Corolla",
       "Year": 2020,
       "Status": "Pending_Inspection"
     },
     "owner": {
       "UserID": "1234567890123",
       "FirstName": "John",
       "LastName": "Doe",
       "Email": "john@example.com"
     }
   }
   ```

## Validation Rules

### Vehicle Information
- **Registration Number**: Must match SA format (e.g., "ABC 123 DEF GP")
- **Year**: Between 1980 and current year + 1
- **Make**: Must be from predefined list or "Other"
- **Model**: Required field, any text

### Owner Information
- **ID Number**: Must be exactly 13 digits
- **Email**: Valid email format required
- **Phone**: Optional, SA format (+27xxxxxxxxx or 0xxxxxxxxx)
- **Names**: Required, alphabetic characters

## Database Schema

### Tables Affected
- `vehicles`: Primary vehicle information
- `users`: Owner account creation
- `notifications`: Registration confirmations
- `corruption_detection`: AI security monitoring
- `ai_audit_logs`: Complete audit trail

### Key Fields
```sql
-- Vehicles table additions
RoadworthyStatus ENUM('Roadworthy', 'Not_Roadworthy', 'Pending_Inspection') DEFAULT 'Pending_Inspection'

-- Users table
Role ENUM(..., 'Driver') -- Driver role for public users
IsActive BOOLEAN DEFAULT true
```

## Security Implementation

### AI Corruption Detection
```typescript
// Automatic monitoring on registration
const scanResult = await corruptionDetector.scanTransaction({
  userId: ownerId,
  transactionType: 'data_manipulation',
  timestamp: new Date(),
  // ... other metadata
})
```

### Input Validation
- Server-side validation for all fields
- SQL injection prevention
- XSS protection
- Registration number format validation
- ID number format validation

### Audit Trail
- All registrations logged in `ai_audit_logs`
- IP address and user agent tracking
- Request/response data logging
- Security risk assessment logging

## Integration Points

### With Existing System
1. **Authentication**: Uses existing auth hooks and JWT
2. **Database**: Extends existing Prisma schema
3. **Notifications**: Uses existing notification system
4. **UI**: Consistent with Material-UI design system

### With AI System
1. **Corruption Detection**: Automatic scanning
2. **Risk Assessment**: Real-time security monitoring
3. **Audit Logging**: Complete activity tracking
4. **Pattern Recognition**: Fraud detection

## Error Handling

### Common Errors
- `409`: Vehicle already registered
- `400`: Invalid input format
- `403`: Security scan blocked registration
- `500`: Database or system error

### User-Friendly Messages
- Clear validation error messages
- Step-by-step guidance
- Progress indication
- Success confirmations

## Future Enhancements

### Planned Features
- **Document Upload**: License, insurance, ID documents
- **Payment Integration**: Registration fees
- **SMS Notifications**: Mobile confirmations
- **QR Code Generation**: Vehicle registration certificates
- **Renewal System**: Annual registration renewals

### AI Enhancements
- **Image Recognition**: Document validation
- **Behavioral Analysis**: Advanced fraud detection
- **Risk Profiling**: User behavior patterns
- **Predictive Analytics**: Fraud prevention

## Development Notes

### File Structure
```
src/
├── app/
│   ├── register/
│   │   └── page.tsx                 # Main registration UI
│   └── api/
│       └── vehicles/
│           └── register/
│               └── route.ts         # Registration API
├── lib/
│   ├── ai-corruption-detector.ts   # AI monitoring
│   └── anti-corruption-middleware.ts # Security wrapper
└── components/
    └── [registration components]    # Reusable UI components
```

### Key Dependencies
- `@tensorflow/tfjs`: AI corruption detection
- `@mui/material`: UI components
- `@prisma/client`: Database operations
- `bcryptjs`: Password hashing
- `uuid`: Transaction ID generation

### Testing
- Unit tests for validation functions
- Integration tests for API endpoints
- E2E tests for registration flow
- Security tests for corruption detection

## Maintenance

### Regular Tasks
- Monitor AI detection accuracy
- Review flagged registrations
- Update vehicle make/model lists
- Audit security logs

### Performance Optimization
- Database query optimization
- AI model performance monitoring
- Response time tracking
- Error rate monitoring

## Support

### For Users
- Registration help documentation
- Contact information for support
- FAQ for common issues
- Video tutorials (planned)

### For Developers
- API documentation
- Code comments and documentation
- Development environment setup
- Debugging guides