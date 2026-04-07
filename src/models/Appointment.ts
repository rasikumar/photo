import mongoose, { Schema, Document } from 'mongoose';

export interface IAppointment extends Document {
  clientId: mongoose.Types.ObjectId;
  services: mongoose.Types.ObjectId[];
  date: Date;
  status: 'upcoming' | 'completed' | 'cancelled';
  notes?: string;
}

const AppointmentSchema: Schema = new Schema({
  clientId: { type: Schema.Types.ObjectId, ref: 'Client', required: true },
  services: [{ type: Schema.Types.ObjectId, ref: 'Service' }],
  date: { type: Date, required: true },
  status: { 
    type: String, 
    enum: ['upcoming', 'completed', 'cancelled'], 
    default: 'upcoming' 
  },
  notes: { type: String },
});

export default mongoose.models.Appointment || mongoose.model<IAppointment>('Appointment', AppointmentSchema);
