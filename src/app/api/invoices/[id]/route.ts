import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET: Get invoice by ID
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const invoice = await db.invoice.findUnique({
      where: { id },
      include: {
        purchaseOrder: {
          select: {
            id: true,
            poNumber: true,
            rfq: { select: { id: true, title: true } },
            vendor: { select: { id: true, name: true, email: true, phone: true, address: true } },
          },
        },
      },
    })

    if (!invoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })
    }

    // Parse JSON fields
    const parsedInvoice = {
      ...invoice,
      items: JSON.parse(invoice.items || '[]'),
    }

    return NextResponse.json({ invoice: parsedInvoice })
  } catch (error) {
    console.error('Get invoice error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// PUT: Update invoice
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    const existingInvoice = await db.invoice.findUnique({ where: { id } })
    if (!existingInvoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })
    }

    const updateData: Record<string, unknown> = {}
    if (body.items !== undefined) updateData.items = typeof body.items === 'string' ? body.items : JSON.stringify(body.items)
    if (body.subtotal !== undefined) {
      updateData.subtotal = parseFloat(body.subtotal)
    }
    if (body.taxRate !== undefined) {
      updateData.taxRate = parseFloat(body.taxRate)
    }
    if (body.status !== undefined) updateData.status = body.status
    if (body.dueDate !== undefined) updateData.dueDate = body.dueDate ? new Date(body.dueDate) : null
    if (body.paidDate !== undefined) updateData.paidDate = body.paidDate ? new Date(body.paidDate) : null

    // Recalculate tax and total if subtotal or taxRate changed
    const subtotal = body.subtotal !== undefined ? parseFloat(body.subtotal) : existingInvoice.subtotal
    const taxRate = body.taxRate !== undefined ? parseFloat(body.taxRate) : existingInvoice.taxRate
    updateData.taxAmount = (subtotal * taxRate) / 100
    updateData.totalAmount = subtotal + (subtotal * taxRate) / 100

    const invoice = await db.invoice.update({
      where: { id },
      data: updateData,
      include: {
        purchaseOrder: {
          select: { id: true, poNumber: true, vendor: { select: { name: true } } },
        },
      },
    })

    // Log activity
    await db.activityLog.create({
      data: {
        action: 'INVOICE_UPDATED',
        details: `Invoice ${existingInvoice.invoiceNumber} updated${body.status ? ` to status: ${body.status}` : ''}`,
        entityType: 'Invoice',
        entityId: invoice.id,
      },
    })

    // Parse JSON fields
    const parsedInvoice = {
      ...invoice,
      items: JSON.parse(invoice.items || '[]'),
    }

    return NextResponse.json({ invoice: parsedInvoice, message: 'Invoice updated successfully' })
  } catch (error) {
    console.error('Update invoice error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
