require('dotenv').config()
const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding users...')

  const cleartextPassword = 'password'
  const passwordHash = await bcrypt.hash(cleartextPassword, 10)

  const users = [
    { UserID: '8501015049083', FirstName: 'John', LastName: 'Doe', Email: 'john.doe@example.com', Role: 'Traffic_Officer' },
    { UserID: '8001015009083', FirstName: 'Alice', LastName: 'Admin', Email: 'alice.admin@example.com', Role: 'System_Administrator' },
    { UserID: '8202025049083', FirstName: 'Peter', LastName: 'Inspector', Email: 'peter.inspector@example.com', Role: 'Roadworthiness_Inspector' },
    { UserID: '7903035049083', FirstName: 'Mary', LastName: 'Gov', Email: 'mary.gov@example.com', Role: 'Government_Authority' },
    { UserID: '9004045049083', FirstName: 'Sam', LastName: 'Driver', Email: 'sam.driver@example.com', Role: 'Driver' },
    // additional public users for demo
    { UserID: '9105055059083', FirstName: 'Lena', LastName: 'Public', Email: 'lena.public@example.com', Role: 'Driver' },
    { UserID: '9206066069083', FirstName: 'Mohit', LastName: 'Public', Email: 'mohit.public@example.com', Role: 'Driver' },
    { UserID: '9307077079083', FirstName: 'Aisha', LastName: 'Public', Email: 'aisha.public@example.com', Role: 'Driver' }
  ]

  for (const u of users) {
    await prisma.users.upsert({
      where: { UserID: u.UserID },
      update: {
        FirstName: u.FirstName,
        LastName: u.LastName,
        Email: u.Email,
        Role: u.Role,
        PasswordHash: passwordHash,
        IsActive: true
      },
      create: {
        UserID: u.UserID,
        FirstName: u.FirstName,
        LastName: u.LastName,
        Email: u.Email,
        Role: u.Role,
        PasswordHash: passwordHash,
        IsActive: true
      }
    })
    console.log(`Upserted user ${u.UserID} (${u.Role})`)
  }

  // Seed one vehicle per seeded user and link by OwnerID (UserID)
  console.log('\nSeeding vehicles linked to users...')

  const vehicles = [
    {
      RegistrationNumber: 'FB 34 HJ GP',
      OwnerID: '8501015049083',
      Make: 'Toyota',
      Model: 'Corolla',
      Year: 2015,
      Color: 'Silver',
      VIN: 'JTDBU4EE9B9123456'
    },
    {
      RegistrationNumber: 'AA 12 BC GP',
      OwnerID: '8001015009083',
      Make: 'Honda',
      Model: 'Civic',
      Year: 2018,
      Color: 'Black',
      VIN: '2HGFB2F59FH123456'
    },
    {
      RegistrationNumber: 'GK 22 XY GP',
      OwnerID: '8202025049083',
      Make: 'Ford',
      Model: 'Focus',
      Year: 2017,
      Color: 'White',
      VIN: '1FADP3F26HL123456'
    },
    {
      RegistrationNumber: 'TR 45 ZZ GP',
      OwnerID: '7903035049083',
      Make: 'Volkswagen',
      Model: 'Polo',
      Year: 2016,
      Color: 'Blue',
      VIN: '9BWDE61JX74012345'
    },
    {
      RegistrationNumber: 'DV 88 LK GP',
      OwnerID: '9004045049083',
      Make: 'Nissan',
      Model: 'Almera',
      Year: 2019,
      Color: 'Grey',
      VIN: '3N1CN7AP6KL123456'
    }
    ,
    {
      RegistrationNumber: 'DV 99 LM GP',
      OwnerID: '9004045049083',
      Make: 'Hyundai',
      Model: 'Accent',
      Year: 2021,
      Color: 'Red',
      VIN: 'KMHCT4AE0MU123456'
    }
  ]

  for (const v of vehicles) {
    try {
      await prisma.vehicles.upsert({
        where: { RegistrationNumber: v.RegistrationNumber },
        update: {
          OwnerID: v.OwnerID,
          Make: v.Make,
          Model: v.Model,
          Year: v.Year,
          Color: v.Color,
          VIN: v.VIN
        },
        create: {
          RegistrationNumber: v.RegistrationNumber,
          OwnerID: v.OwnerID,
          Make: v.Make,
          Model: v.Model,
          Year: v.Year,
          Color: v.Color,
          VIN: v.VIN
        }
      })
      console.log(`Upserted vehicle ${v.RegistrationNumber} (owner ${v.OwnerID})`)
    } catch (err) {
      console.error(`Failed to upsert vehicle ${v.RegistrationNumber}:`, err.message || err)
    }
  }

  // Seed some sample violations and notifications for demo
  console.log('\nSeeding sample violations and notifications...')
  const sampleViolations = [
    { VehicleRegistration: 'DV 88 LK GP', VehicleOwnerID: '9004045049083', OfficerID: '8501015049083', OffenceType: 'Speeding', FineAmount: 800, Status: 'Unpaid' },
    { VehicleRegistration: 'FB 34 HJ GP', VehicleOwnerID: '8501015049083', OfficerID: '8501015049083', OffenceType: 'Red_Light_Violation', FineAmount: 1200, Status: 'Unpaid' }
  ]

  for (const sv of sampleViolations) {
    try {
      if (prisma) {
        // find vehicle id
        const vehicle = await prisma.vehicles.findUnique({ where: { RegistrationNumber: sv.VehicleRegistration } })
        const created = await prisma.violations.create({ data: {
          VehicleID: vehicle ? vehicle.VehicleID : 0,
          OfficerID: sv.OfficerID,
          Date: new Date(),
          Location: 'Demo location',
          OffenceType: sv.OffenceType,
          FineAmount: sv.FineAmount,
          Status: sv.Status,
          Description: 'Seeded sample violation'
        }})
        console.log('Created violation', created.ViolationID)

        // create notification for vehicle owner
        if (vehicle) {
          await prisma.notifications.create({ data: { UserID: sv.VehicleOwnerID, Type: 'New_Fine', Title: 'New fine issued', Message: `A new fine was issued for ${sv.VehicleRegistration}` } })
        }
      }
    } catch (err) {
      console.error('Violation seed error', err.message || err)
    }
  }

  console.log('\nSeed complete. Credentials (dev only):')
  users.forEach(u => console.log(`  ID: ${u.UserID}  password: ${cleartextPassword}  role: ${u.Role}`))
  
  // Seed some demo AI corruption detection data
  console.log('\nSeeding AI corruption detection demo data...')
  try {
    // Create some sample corruption detections
    const demoDetections = [
      {
        TransactionID: 'demo-txn-001',
        TransactionType: 'Payment_Transaction',
        OfficerID: '8501015049083',
        RiskScore: 0.15,
        AnomalyFactors: JSON.stringify({
          timeAnomalies: [],
          patternAnomalies: [],
          behavioralAnomalies: [],
          financialAnomalies: [],
          technicalAnomalies: []
        }),
        AIModelVersion: '1.0.0',
        DetectionStatus: 'Cleared'
      },
      {
        TransactionID: 'demo-txn-002',
        TransactionType: 'Violation_Recording',
        OfficerID: '8501015049083',
        RiskScore: 0.65,
        AnomalyFactors: JSON.stringify({
          timeAnomalies: ['Transaction occurred outside normal business hours'],
          patternAnomalies: [],
          behavioralAnomalies: [],
          financialAnomalies: ['Unusually large payment amount'],
          technicalAnomalies: []
        }),
        AIModelVersion: '1.0.0',
        DetectionStatus: 'Flagged'
      }
    ]

    for (const detection of demoDetections) {
      await prisma.corruption_detection.create({ data: detection })
    }

    // Create some sample AI audit logs
    const demoLogs = [
      {
        TransactionID: 'demo-txn-001',
        ActionType: 'Corruption_Scan',
        UserID: '8501015049083',
        IPAddress: '192.168.1.1',
        UserAgent: 'Mozilla/5.0',
        AIDecisionFactors: JSON.stringify({ riskScore: 0.15, recommendation: 'allow' }),
        Severity: 'Info'
      },
      {
        TransactionID: 'demo-txn-002',
        ActionType: 'Corruption_Scan',
        UserID: '8501015049083',
        IPAddress: '192.168.1.1',
        UserAgent: 'Mozilla/5.0',
        AIDecisionFactors: JSON.stringify({ riskScore: 0.65, recommendation: 'flag' }),
        Severity: 'Medium'
      }
    ]

    for (const log of demoLogs) {
      await prisma.ai_audit_logs.create({ data: log })
    }

    console.log('Created demo corruption detection and audit data')
  } catch (err) {
    console.error('Error seeding AI demo data:', err.message || err)
  }
}

main()
  .then(async () => {
    await prisma.$disconnect()
    process.exit(0)
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })
