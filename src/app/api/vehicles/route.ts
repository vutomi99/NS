import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'


export async function GET(request: Request) {
  const url = new URL(request.url)
  const plate = url.searchParams.get('plate')
  const ownerId = url.searchParams.get('ownerId')

  try {
    if (plate) {
      const vehicle = await prisma.vehicles.findUnique({ where: { RegistrationNumber: plate } })
      if (!vehicle) return NextResponse.json({ error: 'not found' }, { status: 404 })
      return NextResponse.json(vehicle)
    }

    if (ownerId) {
      const vehicles = await prisma.vehicles.findMany({ where: { OwnerID: ownerId } })

      // Compute a placeholder RegistrationDiscExpiry: use UpdatedAt or CreatedAt + 1 year
      const mapped = vehicles.map(v => {
        const ref = v.UpdatedAt || v.CreatedAt || new Date()
        const expiry = new Date(ref)
        expiry.setFullYear(expiry.getFullYear() + 1)
        return {
          VehicleID: v.VehicleID,
          RegistrationNumber: v.RegistrationNumber,
          Make: v.Make,
          Model: v.Model,
          Year: v.Year,
          RegistrationDiscExpiry: expiry.toISOString().split('T')[0]
        }
      })

      return NextResponse.json(mapped)
    }

    return NextResponse.json({ error: 'plate or ownerId query required' }, { status: 400 })
  } catch (err) {
    console.error('prisma error', err)
    return NextResponse.json({ error: 'internal' }, { status: 500 })
  }
}
