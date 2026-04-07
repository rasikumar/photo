import mongoose, { Schema, Document } from 'mongoose';

export interface IInvoice extends Document {
  invoiceId: string; // INV-YYYY-XXXX
  clientId: mongoose.Types.ObjectId;
  appointmentId?: mongoose.Types.ObjectId;
  eventType?: string;
  eventDate?: Date;
  location?: string;
  services: {
    name: string;
    price: number;
    description?: string;
  }[];
  subtotal: number;
  tax: number;
  discount: number;
  advancePayment: number;
  total: number;
  status: 'paid' | 'unpaid' | 'cancelled';
  createdAt: Date;
}

const InvoiceSchema: Schema = new Schema({
  invoiceId: { type: String, required: true, unique: true },
  clientId: { type: Schema.Types.ObjectId, ref: 'Client', required: true },
  appointmentId: { type: Schema.Types.ObjectId, ref: 'Appointment' },
  eventType: { type: String },
  eventDate: { type: Date },
  location: { type: String },
  services: [{
    name: { type: String, required: true },
    price: { type: Number, required: true },
    description: { type: String },
  }],
  subtotal: { type: Number, required: true },
  tax: { type: Number, default: 0 },
  discount: { type: Number, default: 0 },
  advancePayment: { type: Number, default: 0 },
  total: { type: Number, required: true },
  status: { 
    type: String, 
    enum: ['paid', 'unpaid', 'cancelled'], 
    default: 'unpaid' 
  },
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.models.Invoice || mongoose.model<IInvoice>('Invoice', InvoiceSchema);
