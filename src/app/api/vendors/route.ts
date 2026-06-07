import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET: List all vendors (with optional search/filter by category/status)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const category = searchParams.get('category') || ''
    const status = searchParams.get('status') || ''

    const where: Record<string, unknown> = {}

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { email: { contains: search } },
        { contactPerson: { contains: search } },
        { gstNumber: { contains: search } },
      ]
    }

    if (category) {
      where.category = category
    }

    if (status) {
      where.status = status
    }

    const vendors = await db.vendor.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ vendors })
  } catch (error) {
    console.error('Get vendors error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST: Create vendor
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, email, phone, category, gstNumber, address, contactPerson, bankName, bankAccount, notes, status, rating } = body

    if (!name || !email || !phone || !category) {
      return NextResponse.json({ error: 'Name, email, phone, and category are required' }, { status: 400 })
    }

    // Check if vendor email already exists
    const existingVendor = await db.vendor.findUnique({ where: { email } })
    if (existingVendor) {
      return NextResponse.json({ error: 'Vendor with this email already exists' }, { status: 409 })
    }

    const vendor = await db.vendor.create({
      data: {
        name,
        email,
        phone,
        category,
        gstNumber: gstNumber || null,
        address: address || null,
        contactPerson: contactPerson || null,
        bankName: bankName || null,
        bankAccount: bankAccount || null,
        notes: notes || null,
        status: status || 'active',
        rating: rating || 0,
      },
    })

    // Log activity
    await db.activityLog.create({
      data: {
        action: 'VENDOR_CREATED',
        details: `Vendor ${vendor.name} created`,
        entityType: 'Vendor',
        entityId: vendor.id,
      },
    })

    return NextResponse.json({ vendor, message: 'Vendor created successfully' }, { status: 201 })
  } catch (error) {
    console.error('Create vendor error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
