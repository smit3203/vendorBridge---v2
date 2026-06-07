import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET: Get vendor by ID
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const vendor = await db.vendor.findUnique({
      where: { id },
      include: {
        quotations: {
          include: {
            rfq: { select: { id: true, title: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    })

    if (!vendor) {
      return NextResponse.json({ error: 'Vendor not found' }, { status: 404 })
    }

    return NextResponse.json({ vendor })
  } catch (error) {
    console.error('Get vendor error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// PUT: Update vendor
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    const existingVendor = await db.vendor.findUnique({ where: { id } })
    if (!existingVendor) {
      return NextResponse.json({ error: 'Vendor not found' }, { status: 404 })
    }

    // Check email uniqueness if changing
    if (body.email && body.email !== existingVendor.email) {
      const emailExists = await db.vendor.findUnique({ where: { email: body.email } })
      if (emailExists) {
        return NextResponse.json({ error: 'Email already in use' }, { status: 409 })
      }
    }

    const vendor = await db.vendor.update({
      where: { id },
      data: {
        name: body.name,
        email: body.email,
        phone: body.phone,
        category: body.category,
        gstNumber: body.gstNumber,
        address: body.address,
        contactPerson: body.contactPerson,
        bankName: body.bankName,
        bankAccount: body.bankAccount,
        notes: body.notes,
        status: body.status,
        rating: body.rating,
      },
    })

    // Log activity
    await db.activityLog.create({
      data: {
        action: 'VENDOR_UPDATED',
        details: `Vendor ${vendor.name} updated`,
        entityType: 'Vendor',
        entityId: vendor.id,
      },
    })

    return NextResponse.json({ vendor, message: 'Vendor updated successfully' })
  } catch (error) {
    console.error('Update vendor error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// DELETE: Delete vendor
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const existingVendor = await db.vendor.findUnique({ where: { id } })
    if (!existingVendor) {
      return NextResponse.json({ error: 'Vendor not found' }, { status: 404 })
    }

    // Check if vendor has quotations
    const quotationCount = await db.quotation.count({ where: { vendorId: id } })
    if (quotationCount > 0) {
      return NextResponse.json(
        { error: 'Cannot delete vendor with existing quotations. Deactivate instead.' },
        { status: 400 }
      )
    }

    await db.vendor.delete({ where: { id } })

    // Log activity
    await db.activityLog.create({
      data: {
        action: 'VENDOR_DELETED',
        details: `Vendor ${existingVendor.name} deleted`,
        entityType: 'Vendor',
        entityId: id,
      },
    })

    return NextResponse.json({ message: 'Vendor deleted successfully' })
  } catch (error) {
    console.error('Delete vendor error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
