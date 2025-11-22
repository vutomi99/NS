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
    },
    {
      RegistrationNumber: 'DV 99 LM GP',
      OwnerID: '9004045049083',
      Make: 'Hyundai',
      Model: 'Accent',
      Year: 2021,
      Color: 'Red',
      VIN: 'KMHCT4AE0MU123456'
    },
    // Additional vehicles for other public users
    {
      RegistrationNumber: 'LP 56 TK GP',
      OwnerID: '9105055059083', // Lena Public
      Make: 'Kia',
      Model: 'Rio',
      Year: 2020,
      Color: 'White',
      VIN: 'KNDJN2A26L7123456'
    },
    {
      RegistrationNumber: 'MH 78 RD GP',
      OwnerID: '9206066069083', // Mohit Public
      Make: 'Suzuki',
      Model: 'Swift',
      Year: 2019,
      Color: 'Blue',
      VIN: 'JS2YB7A55K6123456'
    },
    {
      RegistrationNumber: 'AS 91 PQ GP',
      OwnerID: '9307077079083', // Aisha Public
      Make: 'Renault',
      Model: 'Sandero',
      Year: 2018,
      Color: 'Silver',
      VIN: 'VF1SD3G0355123456'
    },
    {
      RegistrationNumber: 'LN 23 MX GP',
      OwnerID: '9105055059083', // Lena Public - second car
      Make: 'Datsun',
      Model: 'Go',
      Year: 2017,
      Color: 'Red',
      VIN: 'MDHAJ11A4J0123456'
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
          VIN: v.VIN,
          RoadworthyStatus: 'Pending_Inspection' // Ensure valid enum value
        },
        create: {
          RegistrationNumber: v.RegistrationNumber,
          OwnerID: v.OwnerID,
          Make: v.Make,
          Model: v.Model,
          Year: v.Year,
          Color: v.Color,
          VIN: v.VIN,
          RoadworthyStatus: 'Pending_Inspection' // Ensure valid enum value
        }
      })
      console.log(`Upserted vehicle ${v.RegistrationNumber} (owner ${v.OwnerID})`)
    } catch (err) {
      console.error(`Failed to upsert vehicle ${v.RegistrationNumber}:`, err.message || err)
    }
  }

  // Seed roadworthiness inspection history
  console.log('\nSeeding roadworthiness inspection history...')
  const inspectionData = [
    {
      vehicleReg: 'AA 12 BC GP',
      status: 'Not_Roadworthy',
      inspectionDate: new Date('2025-11-20'),
      notes: 'Brake pads worn down, tire tread insufficient',
      nextInspectionDate: new Date('2025-11-27')
    },
    {
      vehicleReg: 'FB 34 HJ GP', 
      status: 'Roadworthy',
      inspectionDate: new Date('2025-11-18'),
      notes: 'All systems functioning properly',
      nextInspectionDate: new Date('2026-11-18')
    },
    {
      vehicleReg: 'GK 22 XY GP',
      status: 'Roadworthy',
      inspectionDate: new Date('2025-11-15'),
      notes: 'Minor cosmetic issues, mechanically sound',
      nextInspectionDate: new Date('2026-11-15')
    },
    {
      vehicleReg: 'DV 88 LK GP',
      status: 'Not_Roadworthy',
      inspectionDate: new Date('2025-11-10'),
      notes: 'Needs follow-up inspection for exhaust system',
      nextInspectionDate: new Date('2025-11-25')
    },
    {
      vehicleReg: 'LP 56 TK GP',
      status: 'Roadworthy',
      inspectionDate: new Date('2025-11-12'),
      notes: 'Passed all safety checks',
      nextInspectionDate: new Date('2026-11-12')
    }
  ]

  for (const inspection of inspectionData) {
    try {
      const vehicle = await prisma.vehicles.findUnique({
        where: { RegistrationNumber: inspection.vehicleReg }
      })

      if (vehicle) {
        await prisma.roadworthiness.create({
          data: {
            VehicleID: vehicle.VehicleID,
            InspectionDate: inspection.inspectionDate,
            InspectorID: '8202025049083', // Peter Inspector
            Status: inspection.status,
            Notes: inspection.notes,
            NextInspectionDate: inspection.nextInspectionDate
          }
        })

        // Update vehicle status to match latest inspection
        await prisma.vehicles.update({
          where: { VehicleID: vehicle.VehicleID },
          data: { RoadworthyStatus: inspection.status }
        })

        console.log(`Created inspection for ${inspection.vehicleReg} with status ${inspection.status}`)
      }
    } catch (err) {
      console.error(`Failed to create inspection for ${inspection.vehicleReg}:`, err.message || err)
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
          await prisma.notifications.create({ data: { UserID: sv.VehicleOwnerID, Type: 'New_Fine', Title: 'New fine issued', Message: `A new fine of R${sv.FineAmount} was issued for ${sv.VehicleRegistration}` } })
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
          patternAnomalies: ['Multiple violations recorded in short time period'],
          behavioralAnomalies: [],
          financialAnomalies: ['Unusually high fine amount detected'],
          technicalAnomalies: []
        }),
        AIModelVersion: '1.0.0',
        DetectionStatus: 'Flagged'
      },
      {
        TransactionID: 'demo-txn-003',
        TransactionType: 'Fine_Modification',
        OfficerID: '8001015009083',
        RiskScore: 0.85,
        AnomalyFactors: JSON.stringify({
          timeAnomalies: ['Modified after business hours'],
          patternAnomalies: ['Frequent fine reductions by same officer'],
          behavioralAnomalies: ['Officer modifying own issued violations'],
          financialAnomalies: ['Significant reduction without proper justification'],
          technicalAnomalies: []
        }),
        AIModelVersion: '1.0.0',
        DetectionStatus: 'Flagged'
      },
      {
        TransactionID: 'demo-txn-004',
        TransactionType: 'Payment_Transaction',
        OfficerID: '8501015049083',
        RiskScore: 0.42,
        AnomalyFactors: JSON.stringify({
          timeAnomalies: [],
          patternAnomalies: ['Unusual payment processing pattern'],
          behavioralAnomalies: [],
          financialAnomalies: [],
          technicalAnomalies: ['Multiple IP address changes during transaction']
        }),
        AIModelVersion: '1.0.0',
        DetectionStatus: 'Under_Review'
      }
    ]

    for (const detection of demoDetections) {
      await prisma.corruption_detection.create({ data: detection })
    }

    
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

  // Seed fine modifications data
  console.log('\nSeeding fine modifications demo data...')
  try {
    // Get some violations to create modifications for
    const violations = await prisma.violations.findMany({
      take: 2,
      orderBy: { ViolationID: 'desc' }
    })

    if (violations.length > 0) {
      const fineModifications = [
        {
          ViolationID: violations[0].ViolationID,
          ModifierID: '8001015009083', // Admin user  
          OriginalAmount: violations[0].FineAmount,
          NewAmount: violations[0].FineAmount * 0.5, // 50% reduction
          ReasonCode: 'Hardship_Case',
          Justification: 'Driver has clean record, applying hardship reduction',
          Status: 'Approved',
          ApprovedBy: '8001015009083',
          ReviewNotes: 'Approved due to clean driving record'
        }
      ]

      if (violations.length > 1) {
        fineModifications.push({
          ViolationID: violations[1].ViolationID,
          ModifierID: '8501015049083', // Officer
          OriginalAmount: violations[1].FineAmount,
          NewAmount: violations[1].FineAmount * 0.75, // 25% reduction
          ReasonCode: 'Administrative_Error',
          Justification: 'Minor administrative correction needed',
          Status: 'Pending_Review',
          ApprovedBy: null,
          ReviewNotes: null
        })
      }

      for (const mod of fineModifications) {
        await prisma.fine_modifications.create({ data: mod })
      }

      console.log('Created fine modifications demo data')
    }
  } catch (err) {
    console.error('Error seeding fine modifications:', err.message || err)
  }

  // Seed inspection alerts data
  console.log('\\nSeeding inspection alerts demo data...')
  try {
    // Get some vehicles to create inspection alerts for
    const vehicles = await prisma.vehicles.findMany({
      take: 3,
      orderBy: { VehicleID: 'desc' }
    })

    if (vehicles.length > 0) {
      const inspectionAlerts = [
        {
          VehicleID: vehicles[0].VehicleID,
          AlertType: 'Expired_Inspection',
          Priority: 'High',
          Message: 'Vehicle inspection expired 45 days ago',
          ActionRequired: 'Schedule immediate inspection',
          Status: 'Active'
        },
        {
          VehicleID: vehicles[1] ? vehicles[1].VehicleID : vehicles[0].VehicleID,
          AlertType: 'Failed_Inspection',
          Priority: 'Critical',
          Message: 'Vehicle failed roadworthiness inspection - brakes defective',
          ActionRequired: 'Repair brakes and re-inspect before road use',
          Status: 'Active'
        }
      ]

      if (vehicles.length > 2) {
        inspectionAlerts.push({
          VehicleID: vehicles[2].VehicleID,
          AlertType: 'Critical_Safety_Issue',
          Priority: 'Critical',
          Message: 'Critical safety issue detected - suspension failure',
          ActionRequired: 'Immediate repair required before road use',
          Status: 'Active'
        })
      }

      for (const alert of inspectionAlerts) {
        await prisma.inspection_alerts.create({ data: alert })
      }

      console.log('Created inspection alerts demo data')
    }
  } catch (err) {
    console.error('Error seeding inspection alerts:', err.message || err)
  }

  // Cleanup any invalid RoadworthyStatus values
  console.log('\nCleaning up invalid roadworthy status values...')
  try {
    const updatedCount = await prisma.vehicles.updateMany({
      where: {
        OR: [
          { RoadworthyStatus: null },
          // Add any other invalid status values that might exist
        ]
      },
      data: {
        RoadworthyStatus: 'Pending_Inspection'
      }
    })
    console.log(`Updated ${updatedCount.count} vehicles with invalid status values`)
  } catch (err) {
    console.error('Error cleaning up roadworthy status:', err.message || err)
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
