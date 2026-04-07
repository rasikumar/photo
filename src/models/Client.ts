import mongoose, { Schema, Document } from 'mongoose';

export interface IClient extends Document {
  name: string;
  phone: string;
  email?: string;
  notes?: string;
  createdAt: Date;
}

const ClientSchema: Schema = new Schema({
  name: { type: String, required: true },
  phone: { type: String, required: true },
  email: { type: String },
  notes: { type: String },
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.models.Client || mongoose.model<IClient>('Client', ClientSchema);
