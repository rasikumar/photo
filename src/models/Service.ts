import mongoose, { Schema, Document } from 'mongoose';

export interface IService extends Document {
  name: string;
  price: number;
  duration: number; // in minutes
}

const ServiceSchema: Schema = new Schema({
  name: { type: String, required: true },
  price: { type: Number, required: true },
  duration: { type: Number, required: true },
});

export default mongoose.models.Service || mongoose.model<IService>('Service', ServiceSchema);
