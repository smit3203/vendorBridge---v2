import { db } from '@/lib/db'
import { NextResponse } from 'next/server'

// POST: Seed the database with demo data
export async function POST() {
  try {
    // Clear existing data (in reverse dependency order)
    await db.invoice.deleteMany()
    await db.purchaseOrder.deleteMany()
    await db.approval.deleteMany()
    await db.quotation.deleteMany()
    await db.rFQ.deleteMany()
    await db.activityLog.deleteMany()
    await db.vendor.deleteMany()
    await db.user.deleteMany()

    // ===== Create Users =====
    const admin = await db.user.create({
      data: {
        email: 'admin@vendorbridge.com',
        name: 'Admin User',
        password: Buffer.from('admin123').toString('base64'),
        role: 'admin',
        phone: '+91-9876543210',
      },
    })

    const manager = await db.user.create({
      data: {
        email: 'manager@vendorbridge.com',
        name: 'Rajesh Sharma',
        password: Buffer.from('manager123').toString('base64'),
        role: 'manager',
        phone: '+91-9876543211',
      },
    })

    const officer1 = await db.user.create({
      data: {
        email: 'officer1@vendorbridge.com',
        name: 'Priya Patel',
        password: Buffer.from('officer123').toString('base64'),
        role: 'procurement_officer',
        phone: '+91-9876543212',
      },
    })

    const officer2 = await db.user.create({
      data: {
        email: 'officer2@vendorbridge.com',
        name: 'Amit Kumar',
        password: Buffer.from('officer123').toString('base64'),
        role: 'procurement_officer',
        phone: '+91-9876543213',
      },
    })

    // ===== Create Vendors =====
    const vendor1 = await db.vendor.create({
      data: {
        name: 'TechSupplies India Pvt Ltd',
        email: 'info@techsupplies.in',
        phone: '+91-8012345678',
        category: 'IT Hardware',
        gstNumber: '29AABCT1234F1Z5',
        address: '123 Tech Park, Bangalore, Karnataka 560001',
        status: 'active',
        rating: 4.5,
        contactPerson: 'Suresh Reddy',
        bankName: 'HDFC Bank',
        bankAccount: 'HDFC0001234',
        notes: 'Preferred vendor for IT equipment',
      },
    })

    const vendor2 = await db.vendor.create({
      data: {
        name: 'OfficeMart Solutions',
        email: 'sales@officemart.in',
        phone: '+91-8023456789',
        category: 'Office Supplies',
        gstNumber: '27AABCO5678G2H3',
        address: '456 Commercial Street, Mumbai, Maharashtra 400001',
        status: 'active',
        rating: 4.0,
        contactPerson: 'Kavita Mehta',
        bankName: 'ICICI Bank',
        bankAccount: 'ICIC0005678',
        notes: 'Reliable supplier for office consumables',
      },
    })

    const vendor3 = await db.vendor.create({
      data: {
        name: 'SecureTech Systems',
        email: 'contact@securetech.in',
        phone: '+91-8034567890',
        category: 'Security Systems',
        gstNumber: '06AABCS9012H3I4',
        address: '789 Industrial Area, Gurgaon, Haryana 122001',
        status: 'active',
        rating: 3.8,
        contactPerson: 'Vikram Singh',
        bankName: 'State Bank of India',
        bankAccount: 'SBIN0009012',
        notes: 'Specializes in CCTV and access control systems',
      },
    })

    // ===== Create RFQs =====
    const rfq1 = await db.rFQ.create({
      data: {
        title: 'Laptop Procurement for Engineering Team',
        description: 'Procurement of 50 high-performance laptops for the engineering department. Minimum specs: i7 processor, 16GB RAM, 512GB SSD.',
        items: JSON.stringify([
          { name: 'Laptop - Dell Latitude 5540', quantity: 30, unitPrice: 75000, specifications: 'i7-1365U, 16GB, 512GB SSD' },
          { name: 'Laptop - ThinkPad T14s', quantity: 20, unitPrice: 82000, specifications: 'i7-1360P, 16GB, 512GB SSD' },
        ]),
        deadline: new Date('2024-04-15'),
        status: 'sent',
        priority: 'high',
        assignedVendors: JSON.stringify([vendor1.id]),
        createdBy: officer1.id,
      },
    })

    const rfq2 = await db.rFQ.create({
      data: {
        title: 'Office Stationery Supply - Q2 2024',
        description: 'Quarterly procurement of office stationery and consumables for the Mumbai and Bangalore offices.',
        items: JSON.stringify([
          { name: 'A4 Copy Paper (500 sheets)', quantity: 200, unitPrice: 350 },
          { name: 'Ball Point Pens (Box of 10)', quantity: 100, unitPrice: 120 },
          { name: 'Sticky Notes (Pack of 5)', quantity: 50, unitPrice: 150 },
          { name: 'File Folders', quantity: 200, unitPrice: 45 },
        ]),
        deadline: new Date('2024-03-30'),
        status: 'closed',
        priority: 'medium',
        assignedVendors: JSON.stringify([vendor2.id]),
        createdBy: officer2.id,
      },
    })

    const rfq3 = await db.rFQ.create({
      data: {
        title: 'CCTV Installation - New Office Wing',
        description: 'Installation of CCTV cameras and access control systems for the new office wing in Bangalore.',
        items: JSON.stringify([
          { name: 'IP Camera - Dome Type', quantity: 30, unitPrice: 8500 },
          { name: 'IP Camera - Bullet Type', quantity: 10, unitPrice: 7200 },
          { name: 'NVR 32 Channel', quantity: 2, unitPrice: 45000 },
          { name: 'Access Control System', quantity: 5, unitPrice: 25000 },
        ]),
        deadline: new Date('2024-05-20'),
        status: 'sent',
        priority: 'high',
        assignedVendors: JSON.stringify([vendor3.id, vendor1.id]),
        createdBy: officer1.id,
      },
    })

    const rfq4 = await db.rFQ.create({
      data: {
        title: 'Server Room Equipment Upgrade',
        description: 'Upgrading server room equipment including UPS, rack servers, and network switches.',
        items: JSON.stringify([
          { name: 'Rack Server - Dell PowerEdge', quantity: 3, unitPrice: 350000 },
          { name: 'UPS - 5KVA', quantity: 2, unitPrice: 85000 },
          { name: 'Network Switch - 48 Port', quantity: 4, unitPrice: 45000 },
        ]),
        deadline: new Date('2024-06-01'),
        status: 'draft',
        priority: 'high',
        assignedVendors: JSON.stringify([vendor1.id]),
        createdBy: officer1.id,
      },
    })

    const rfq5 = await db.rFQ.create({
      data: {
        title: 'Annual Office Furniture Procurement',
        description: 'Procurement of ergonomic office furniture for the new floor.',
        items: JSON.stringify([
          { name: 'Ergonomic Chair', quantity: 50, unitPrice: 15000 },
          { name: 'Standing Desk - Motorized', quantity: 20, unitPrice: 35000 },
          { name: 'Meeting Table (8 seater)', quantity: 5, unitPrice: 45000 },
        ]),
        deadline: new Date('2024-04-30'),
        status: 'sent',
        priority: 'medium',
        assignedVendors: JSON.stringify([vendor2.id, vendor3.id]),
        createdBy: officer2.id,
      },
    })

    // ===== Create Quotations =====
    // RFQ1 - Laptop - Vendor1
    const quot1 = await db.quotation.create({
      data: {
        rfqId: rfq1.id,
        vendorId: vendor1.id,
        items: JSON.stringify([
          { name: 'Laptop - Dell Latitude 5540', quantity: 30, unitPrice: 72000, totalPrice: 2160000 },
          { name: 'Laptop - ThinkPad T14s', quantity: 20, unitPrice: 79000, totalPrice: 1580000 },
        ]),
        totalPrice: 3740000,
        deliveryDays: 15,
        notes: 'Including 3-year warranty and on-site support',
        status: 'submitted',
        validUntil: new Date('2024-04-20'),
        createdBy: officer1.id,
      },
    })

    // RFQ2 - Stationery - Vendor2
    const quot2 = await db.quotation.create({
      data: {
        rfqId: rfq2.id,
        vendorId: vendor2.id,
        items: JSON.stringify([
          { name: 'A4 Copy Paper (500 sheets)', quantity: 200, unitPrice: 320, totalPrice: 64000 },
          { name: 'Ball Point Pens (Box of 10)', quantity: 100, unitPrice: 100, totalPrice: 10000 },
          { name: 'Sticky Notes (Pack of 5)', quantity: 50, unitPrice: 130, totalPrice: 6500 },
          { name: 'File Folders', quantity: 200, unitPrice: 40, totalPrice: 8000 },
        ]),
        totalPrice: 88500,
        deliveryDays: 7,
        notes: 'Free delivery for orders above ₹50,000',
        status: 'accepted',
        validUntil: new Date('2024-04-05'),
        createdBy: officer2.id,
      },
    })

    // RFQ3 - CCTV - Vendor3
    const quot3 = await db.quotation.create({
      data: {
        rfqId: rfq3.id,
        vendorId: vendor3.id,
        items: JSON.stringify([
          { name: 'IP Camera - Dome Type', quantity: 30, unitPrice: 7800, totalPrice: 234000 },
          { name: 'IP Camera - Bullet Type', quantity: 10, unitPrice: 6800, totalPrice: 68000 },
          { name: 'NVR 32 Channel', quantity: 2, unitPrice: 42000, totalPrice: 84000 },
          { name: 'Access Control System', quantity: 5, unitPrice: 23000, totalPrice: 115000 },
        ]),
        totalPrice: 501000,
        deliveryDays: 21,
        notes: 'Including installation and 2-year AMC',
        status: 'shortlisted',
        validUntil: new Date('2024-05-25'),
        createdBy: officer1.id,
      },
    })

    // RFQ3 - CCTV - Vendor1 (alternative)
    const quot4 = await db.quotation.create({
      data: {
        rfqId: rfq3.id,
        vendorId: vendor1.id,
        items: JSON.stringify([
          { name: 'IP Camera - Dome Type', quantity: 30, unitPrice: 8200, totalPrice: 246000 },
          { name: 'IP Camera - Bullet Type', quantity: 10, unitPrice: 7100, totalPrice: 71000 },
          { name: 'NVR 32 Channel', quantity: 2, unitPrice: 44000, totalPrice: 88000 },
          { name: 'Access Control System', quantity: 5, unitPrice: 26000, totalPrice: 130000 },
        ]),
        totalPrice: 535000,
        deliveryDays: 18,
        notes: 'Premium brand cameras with cloud backup option',
        status: 'submitted',
        validUntil: new Date('2024-05-25'),
        createdBy: officer1.id,
      },
    })

    // RFQ5 - Furniture - Vendor2
    const quot5 = await db.quotation.create({
      data: {
        rfqId: rfq5.id,
        vendorId: vendor2.id,
        items: JSON.stringify([
          { name: 'Ergonomic Chair', quantity: 50, unitPrice: 14000, totalPrice: 700000 },
          { name: 'Standing Desk - Motorized', quantity: 20, unitPrice: 33000, totalPrice: 660000 },
          { name: 'Meeting Table (8 seater)', quantity: 5, unitPrice: 42000, totalPrice: 210000 },
        ]),
        totalPrice: 1570000,
        deliveryDays: 14,
        notes: 'Bulk discount applied. Free assembly included.',
        status: 'submitted',
        validUntil: new Date('2024-05-05'),
        createdBy: officer2.id,
      },
    })

    // RFQ5 - Furniture - Vendor3
    const quot6 = await db.quotation.create({
      data: {
        rfqId: rfq5.id,
        vendorId: vendor3.id,
        items: JSON.stringify([
          { name: 'Ergonomic Chair', quantity: 50, unitPrice: 13500, totalPrice: 675000 },
          { name: 'Standing Desk - Motorized', quantity: 20, unitPrice: 34500, totalPrice: 690000 },
          { name: 'Meeting Table (8 seater)', quantity: 5, unitPrice: 48000, totalPrice: 240000 },
        ]),
        totalPrice: 1605000,
        deliveryDays: 21,
        notes: 'Premium quality with 5-year warranty',
        status: 'submitted',
        validUntil: new Date('2024-05-05'),
        createdBy: officer2.id,
      },
    })

    // RFQ1 - Laptop alternative from another vendor (using vendor1 already, so let's use vendor1 again - actually let's create from officer2)
    const quot7 = await db.quotation.create({
      data: {
        rfqId: rfq1.id,
        vendorId: vendor1.id,
        items: JSON.stringify([
          { name: 'Laptop - Dell Latitude 5540 (Refurbished)', quantity: 30, unitPrice: 58000, totalPrice: 1740000 },
          { name: 'Laptop - ThinkPad T14s (Refurbished)', quantity: 20, unitPrice: 64000, totalPrice: 1280000 },
        ]),
        totalPrice: 3020000,
        deliveryDays: 10,
        notes: 'Certified refurbished with 1-year warranty. Significant cost savings.',
        status: 'rejected',
        validUntil: new Date('2024-04-20'),
        createdBy: officer2.id,
      },
    })

    // RFQ4 - Server Room - Vendor1
    const quot8 = await db.quotation.create({
      data: {
        rfqId: rfq4.id,
        vendorId: vendor1.id,
        items: JSON.stringify([
          { name: 'Rack Server - Dell PowerEdge R750', quantity: 3, unitPrice: 335000, totalPrice: 1005000 },
          { name: 'UPS - APC 5KVA', quantity: 2, unitPrice: 78000, totalPrice: 156000 },
          { name: 'Network Switch - Cisco 48 Port', quantity: 4, unitPrice: 42000, totalPrice: 168000 },
        ]),
        totalPrice: 1329000,
        deliveryDays: 30,
        notes: 'Enterprise-grade equipment with 5-year warranty',
        status: 'submitted',
        validUntil: new Date('2024-06-15'),
        createdBy: officer1.id,
      },
    })

    // ===== Create Approvals =====
    const approval1 = await db.approval.create({
      data: {
        rfqId: rfq2.id,
        quotationId: quot2.id,
        approvedBy: manager.id,
        status: 'approved',
        remarks: 'Good pricing. Approving for Q2 procurement.',
        level: 1,
      },
    })

    const approval2 = await db.approval.create({
      data: {
        rfqId: rfq3.id,
        quotationId: quot3.id,
        approvedBy: manager.id,
        status: 'approved',
        remarks: 'Competitive pricing from SecureTech. Recommended for approval.',
        level: 1,
      },
    })

    const approval3 = await db.approval.create({
      data: {
        rfqId: rfq1.id,
        quotationId: quot1.id,
        approvedBy: manager.id,
        status: 'pending',
        remarks: null,
        level: 1,
      },
    })

    // ===== Create Purchase Orders =====
    const po1 = await db.purchaseOrder.create({
      data: {
        poNumber: 'PO-2024-001',
        rfqId: rfq2.id,
        quotationId: quot2.id,
        vendorId: vendor2.id,
        items: JSON.stringify([
          { name: 'A4 Copy Paper (500 sheets)', quantity: 200, unitPrice: 320, totalPrice: 64000 },
          { name: 'Ball Point Pens (Box of 10)', quantity: 100, unitPrice: 100, totalPrice: 10000 },
          { name: 'Sticky Notes (Pack of 5)', quantity: 50, unitPrice: 130, totalPrice: 6500 },
          { name: 'File Folders', quantity: 200, unitPrice: 40, totalPrice: 8000 },
        ]),
        subtotal: 88500,
        taxRate: 18,
        taxAmount: 15930,
        totalAmount: 104430,
        status: 'completed',
        paymentTerms: 'Net 30',
        deliveryDate: new Date('2024-04-10'),
        createdBy: officer2.id,
      },
    })

    const po2 = await db.purchaseOrder.create({
      data: {
        poNumber: 'PO-2024-002',
        rfqId: rfq3.id,
        quotationId: quot3.id,
        vendorId: vendor3.id,
        items: JSON.stringify([
          { name: 'IP Camera - Dome Type', quantity: 30, unitPrice: 7800, totalPrice: 234000 },
          { name: 'IP Camera - Bullet Type', quantity: 10, unitPrice: 6800, totalPrice: 68000 },
          { name: 'NVR 32 Channel', quantity: 2, unitPrice: 42000, totalPrice: 84000 },
          { name: 'Access Control System', quantity: 5, unitPrice: 23000, totalPrice: 115000 },
        ]),
        subtotal: 501000,
        taxRate: 18,
        taxAmount: 90180,
        totalAmount: 591180,
        status: 'issued',
        paymentTerms: 'Net 45',
        deliveryDate: new Date('2024-05-30'),
        createdBy: officer1.id,
      },
    })

    // ===== Create Invoice =====
    const invoice1 = await db.invoice.create({
      data: {
        invoiceNumber: 'INV-2024-001',
        purchaseOrderId: po1.id,
        vendorId: vendor2.id,
        items: JSON.stringify([
          { name: 'A4 Copy Paper (500 sheets)', quantity: 200, unitPrice: 320, totalPrice: 64000 },
          { name: 'Ball Point Pens (Box of 10)', quantity: 100, unitPrice: 100, totalPrice: 10000 },
          { name: 'Sticky Notes (Pack of 5)', quantity: 50, unitPrice: 130, totalPrice: 6500 },
          { name: 'File Folders', quantity: 200, unitPrice: 40, totalPrice: 8000 },
        ]),
        subtotal: 88500,
        taxRate: 18,
        taxAmount: 15930,
        totalAmount: 104430,
        status: 'paid',
        dueDate: new Date('2024-05-10'),
        paidDate: new Date('2024-05-08'),
      },
    })

    // ===== Create Activity Logs =====
    await db.activityLog.createMany({
      data: [
        {
          userId: admin.id,
          action: 'USER_LOGIN',
          details: 'Admin User logged in',
          entityType: 'User',
          entityId: admin.id,
          createdAt: new Date('2024-03-01T09:00:00Z'),
        },
        {
          userId: officer1.id,
          action: 'RFQ_CREATED',
          details: 'RFQ "Laptop Procurement for Engineering Team" created',
          entityType: 'RFQ',
          entityId: rfq1.id,
          createdAt: new Date('2024-03-05T10:30:00Z'),
        },
        {
          userId: officer2.id,
          action: 'RFQ_CREATED',
          details: 'RFQ "Office Stationery Supply - Q2 2024" created',
          entityType: 'RFQ',
          entityId: rfq2.id,
          createdAt: new Date('2024-03-06T11:00:00Z'),
        },
        {
          userId: officer1.id,
          action: 'VENDOR_CREATED',
          details: 'Vendor TechSupplies India Pvt Ltd created',
          entityType: 'Vendor',
          entityId: vendor1.id,
          createdAt: new Date('2024-03-02T14:00:00Z'),
        },
        {
          userId: officer1.id,
          action: 'QUOTATION_SUBMITTED',
          details: 'Quotation submitted by TechSupplies India Pvt Ltd for RFQ "Laptop Procurement for Engineering Team"',
          entityType: 'Quotation',
          entityId: quot1.id,
          createdAt: new Date('2024-03-10T09:15:00Z'),
        },
        {
          userId: manager.id,
          action: 'APPROVAL_APPROVED',
          details: 'Approval approved for RFQ "Office Stationery Supply - Q2 2024" by Rajesh Sharma - Remarks: Good pricing. Approving for Q2 procurement.',
          entityType: 'Approval',
          entityId: approval1.id,
          createdAt: new Date('2024-03-12T16:00:00Z'),
        },
        {
          userId: officer2.id,
          action: 'PURCHASE_ORDER_CREATED',
          details: 'Purchase Order PO-2024-001 created for vendor OfficeMart Solutions',
          entityType: 'PurchaseOrder',
          entityId: po1.id,
          createdAt: new Date('2024-03-13T10:00:00Z'),
        },
        {
          userId: null,
          action: 'INVOICE_CREATED',
          details: 'Invoice INV-2024-001 created from PO PO-2024-001',
          entityType: 'Invoice',
          entityId: invoice1.id,
          createdAt: new Date('2024-03-15T11:30:00Z'),
        },
        {
          userId: manager.id,
          action: 'APPROVAL_APPROVED',
          details: 'Approval approved for RFQ "CCTV Installation - New Office Wing" by Rajesh Sharma - Remarks: Competitive pricing from SecureTech. Recommended for approval.',
          entityType: 'Approval',
          entityId: approval2.id,
          createdAt: new Date('2024-03-18T14:00:00Z'),
        },
        {
          userId: officer1.id,
          action: 'PURCHASE_ORDER_CREATED',
          details: 'Purchase Order PO-2024-002 created for vendor SecureTech Systems',
          entityType: 'PurchaseOrder',
          entityId: po2.id,
          createdAt: new Date('2024-03-19T09:00:00Z'),
        },
      ],
    })

    return NextResponse.json({
      message: 'Database seeded successfully',
      data: {
        users: 4,
        vendors: 3,
        rfqs: 5,
        quotations: 8,
        approvals: 3,
        purchaseOrders: 2,
        invoices: 1,
        activityLogs: 10,
      },
      credentials: {
        admin: { email: 'admin@vendorbridge.com', password: 'admin123' },
        manager: { email: 'manager@vendorbridge.com', password: 'manager123' },
        officer1: { email: 'officer1@vendorbridge.com', password: 'officer123' },
        officer2: { email: 'officer2@vendorbridge.com', password: 'officer123' },
      },
    })
  } catch (error) {
    console.error('Seed error:', error)
    return NextResponse.json({ error: 'Failed to seed database', details: String(error) }, { status: 500 })
  }
}
