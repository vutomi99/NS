# Database Migration Instructions

## To Enable Full Government Authority, Admin, and Roadworthiness Features

### Prerequisites
1. Ensure XAMPP MySQL server is running on localhost:3306
2. Ensure the `rtm_db` database exists

### Migration Steps

1. **Generate Prisma Client** (Already completed)
   ```bash
   npx prisma generate
   ```

2. **Run Database Migration**
   ```bash
   npx prisma migrate dev --name add-government-admin-features
   ```

3. **Seed Database** (Optional - adds sample data)
   ```bash
   npx prisma db seed
   ```

### What the Migration Adds

#### New Tables:
- **analytics_data** - Stores government analytics and traffic data
- **fine_modifications** - Tracks all fine amount changes for fraud detection
- **inspection_alerts** - Manages roadworthiness inspection alerts

#### Enhanced Tables:
- **corruption_detection** - Enhanced with new detection types
- **encrypted_keys** - Updated with new encryption requirements
- **ai_audit_logs** - Enhanced audit trail capabilities

### Features Enabled After Migration

1. **Government Authority Dashboard** (`/government`)
   - Traffic analytics and hotspot identification
   - Strategic planning insights
   - Revenue and enforcement data

2. **System Administrator Fraud Detection** (`/admin`)
   - AI-powered fraud detection
   - Fine modification tracking
   - Pattern analysis and alerts

3. **Roadworthiness Inspector System** (`/roadworthiness`)
   - Vehicle inspection management
   - Real-time alert system
   - Police notification integration

### Current Status
- All API endpoints are configured with **fallback mock data**
- Pages will display sample data until migration is completed
- Full functionality available after running migration

### Troubleshooting

If migration fails:
1. Check MySQL server status
2. Verify database connection in `.env` file
3. Ensure database user has proper permissions
4. Check for any existing table conflicts

### Post-Migration Testing

After successful migration, test these endpoints:
- `/api/analytics/government` - Government analytics data
- `/api/fraud/alerts` - Fraud detection alerts  
- `/api/roadworthiness/vehicles` - Vehicle management
- `/api/roadworthiness/inspections` - Inspection records

All new features are backward compatible with existing system functionality.