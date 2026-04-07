import express from 'express';
import Invoice from '../models/Invoice.ts';

const router = express.Router();

// Get all invoices
router.get('/', async (req, res) => {
  try {
    const invoices = await Invoice.find()
      .populate('clientId')
      .sort({ createdAt: -1 });
    res.json(invoices);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching invoices' });
  }
});

// Create invoice
router.post('/', async (req, res) => {
  try {
    const { 
      clientId, 
      appointmentId, 
      eventType, 
      eventDate, 
      location, 
      services, 
      subtotal, 
      tax, 
      discount, 
      advancePayment,
      total, 
      status 
    } = req.body;
    
    // Generate Invoice ID: INV-YYYY-XXXX
    const year = new Date().getFullYear();
    const count = await Invoice.countDocuments({ createdAt: { $gte: new Date(year, 0, 1) } });
    const invoiceId = `INV-${year}-${(count + 1).toString().padStart(4, '0')}`;

    const invoice = new Invoice({ 
      invoiceId, 
      clientId, 
      appointmentId, 
      eventType,
      eventDate,
      location,
      services, 
      subtotal, 
      tax, 
      discount, 
      advancePayment,
      total, 
      status 
    });
    await invoice.save();
    res.status(201).json(invoice);
  } catch (error) {
    res.status(400).json({ message: 'Error creating invoice' });
  }
});

// Update invoice
router.put('/:id', async (req, res) => {
  try {
    const invoice = await Invoice.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(invoice);
  } catch (error) {
    res.status(400).json({ message: 'Error updating invoice' });
  }
});

// Delete invoice
router.delete('/:id', async (req, res) => {
  try {
    await Invoice.findByIdAndDelete(req.params.id);
    res.json({ message: 'Invoice deleted' });
  } catch (error) {
    res.status(400).json({ message: 'Error deleting invoice' });
  }
});

export default router;
