import { db } from '@/lib/db'
import { NextResponse } from 'next/server'

// GET: Return dashboard stats (total vendors, active RFQs, pending approvals, total spend, monthly trends)
export async function GET() {
  try {
    // Total vendors
    const totalVendors = await db.vendor.count()
    const activeVendors = await db.vendor.count({ where: { status: 'active' } })

    // Active RFQs
    const totalRFQs = await db.rFQ.count()
    const activeRFQs = await db.rFQ.count({ where: { status: 'sent' } })
    const draftRFQs = await db.rFQ.count({ where: { status: 'draft' } })
    const closedRFQs = await db.rFQ.count({ where: { status: 'closed' } })

    // Quotations
    const totalQuotations = await db.quotation.count()
    const pendingQuotations = await db.quotation.count({ where: { status: 'submitted' } })
    const shortlistedQuotations = await db.quotation.count({ where: { status: 'shortlisted' } })
    const acceptedQuotations = await db.quotation.count({ where: { status: 'accepted' } })

    // Pending approvals
    const pendingApprovals = await db.approval.count({ where: { status: 'pending' } })
    const approvedApprovals = await db.approval.count({ where: { status: 'approved' } })
    const rejectedApprovals = await db.approval.count({ where: { status: 'rejected' } })

    // Purchase orders
    const totalPurchaseOrders = await db.purchaseOrder.count()
    const draftPOs = await db.purchaseOrder.count({ where: { status: 'draft' } })
    const issuedPOs = await db.purchaseOrder.count({ where: { status: 'issued' } })
    const deliveredPOs = await db.purchaseOrder.count({ where: { status: 'delivered' } })
    const completedPOs = await db.purchaseOrder.count({ where: { status: 'completed' } })

    // Invoices
    const totalInvoices = await db.invoice.count()
    const paidInvoices = await db.invoice.count({ where: { status: 'paid' } })
    const overdueInvoices = await db.invoice.count({ where: { status: 'overdue' } })

    // Total spend (from completed/delivered POs)
    const totalSpendResult = await db.purchaseOrder.aggregate({
      _sum: { totalAmount: true },
      where: { status: { in: ['delivered', 'completed'] } },
    })
    const totalSpend = totalSpendResult._sum.totalAmount || 0

    // Total invoiced
    const totalInvoicedResult = await db.invoice.aggregate({
      _sum: { totalAmount: true },
    })
    const totalInvoiced = totalInvoicedResult._sum.totalAmount || 0

    // Total paid
    const totalPaidResult = await db.invoice.aggregate({
      _sum: { totalAmount: true },
      where: { status: 'paid' },
    })
    const totalPaid = totalPaidResult._sum.totalAmount || 0

    // Monthly trends - last 6 months
    const now = new Date()
    const monthlyTrends = []
    for (let i = 5; i >= 0; i--) {
      const monthStart = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59)
      const monthName = monthStart.toLocaleString('default', { month: 'short', year: '2-digit' })

      const [rfqCount, poCount, poSpend, vendorCount] = await Promise.all([
        db.rFQ.count({
          where: {
            createdAt: { gte: monthStart, lte: monthEnd },
          },
        }),
        db.purchaseOrder.count({
          where: {
            createdAt: { gte: monthStart, lte: monthEnd },
          },
        }),
        db.purchaseOrder.aggregate({
          _sum: { totalAmount: true },
          where: {
            createdAt: { gte: monthStart, lte: monthEnd },
            status: { in: ['delivered', 'completed'] },
          },
        }),
        db.vendor.count({
          where: {
            createdAt: { gte: monthStart, lte: monthEnd },
          },
        }),
      ])

      monthlyTrends.push({
        month: monthName,
        rfqs: rfqCount,
        purchaseOrders: poCount,
        spend: poSpend._sum.totalAmount || 0,
        newVendors: vendorCount,
      })
    }

    // Vendor categories breakdown
    const vendorsByCategory = await db.vendor.groupBy({
      by: ['category'],
      _count: { category: true },
      orderBy: { _count: { category: 'desc' } },
    })

    // Recent activity
    const recentActivity = await db.activityLog.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { name: true, avatar: true } },
      },
    })

    return NextResponse.json({
      stats: {
        totalVendors,
        activeVendors,
        totalRFQs,
        activeRFQs,
        draftRFQs,
        closedRFQs,
        totalQuotations,
        pendingQuotations,
        shortlistedQuotations,
        acceptedQuotations,
        pendingApprovals,
        approvedApprovals,
        rejectedApprovals,
        totalPurchaseOrders,
        draftPOs,
        issuedPOs,
        deliveredPOs,
        completedPOs,
        totalInvoices,
        paidInvoices,
        overdueInvoices,
        totalSpend,
        totalInvoiced,
        totalPaid,
      },
      monthlyTrends,
      vendorsByCategory: vendorsByCategory.map((v) => ({
        category: v.category,
        count: v._count.category,
      })),
      recentActivity,
    })
  } catch (error) {
    console.error('Get reports error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
