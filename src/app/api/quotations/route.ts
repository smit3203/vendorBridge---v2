import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET: List quotations (with optional filter by rfqId, vendorId, status)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const rfqId = searchParams.get('rfqId') || ''
    const vendorId = searchParams.get('vendorId') || ''
    const status = searchParams.get('status') || ''

    const where: Record<string, unknown> = {}

    if (rfqId) {
      where.rfqId = rfqId
    }

    if (vendorId) {
      where.vendorId = vendorId
    }

    if (status) {
      where.status = status
    }

    const quotations = await db.quotation.findMany({
      where,
      include: {
        rfq: { select: { id: true, title: true, status: true, deadline: true } },
        vendor: { select: { id: true, name: true, email: true, rating: true } },
        submitter: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    })

    // Parse JSON items field
    const parsedQuotations = quotations.map((q) => ({
      ...q,
      items: JSON.parse(q.items || '[]'),
    }))

    return NextResponse.json({ quotations: parsedQuotations })
  } catch (error) {
    console.error('Get quotations error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST: Create quotation
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { rfqId, vendorId, items, totalPrice, deliveryDays, notes, status, validUntil, createdBy } = body

    if (!rfqId || !vendorId || !items || totalPrice === undefined || !deliveryDays || !createdBy) {
      return NextResponse.json({ error: 'rfqId, vendorId, items, totalPrice, deliveryDays, and createdBy are required' }, { status: 400 })
    }

    // Verify RFQ exists
    const rfq = await db.rFQ.findUnique({ where: { id: rfqId } })
    if (!rfq) {
      return NextResponse.json({ error: 'RFQ not found' }, { status: 404 })
    }

    // Verify vendor exists
    const vendor = await db.vendor.findUnique({ where: { id: vendorId } })
    if (!vendor) {
      return NextResponse.json({ error: 'Vendor not found' }, { status: 404 })
    }

    // Verify user exists
    const user = await db.user.findUnique({ where: { id: createdBy } })
    if (!user) {
      return NextResponse.json({ error: 'Creator user not found' }, { status: 404 })
    }

    const quotation = await db.quotation.create({
      data: {
        rfqId,
        vendorId,
        items: typeof items === 'string' ? items : JSON.stringify(items),
        totalPrice: parseFloat(totalPrice),
        deliveryDays: parseInt(deliveryDays),
        notes: notes || null,
        status: status || 'submitted',
        validUntil: validUntil ? new Date(validUntil) : null,
        createdBy,
      },
      include: {
        rfq: { select: { id: true, title: true } },
        vendor: { select: { id: true, name: true } },
        submitter: { select: { id: true, name: true } },
      },
    })

    // Log activity
    await db.activityLog.create({
      data: {
        userId: createdBy,
        action: 'QUOTATION_SUBMITTED',
        details: `Quotation submitted by ${vendor.name} for RFQ "${rfq.title}"`,
        entityType: 'Quotation',
        entityId: quotation.id,
      },
    })

    // Return with parsed JSON
    const parsedQuotation = {
      ...quotation,
      items: JSON.parse(quotation.items || '[]'),
    }

    return NextResponse.json({ quotation: parsedQuotation, message: 'Quotation submitted successfully' }, { status: 201 })
  } catch (error) {
    console.error('Create quotation error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
