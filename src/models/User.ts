import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  email: string;
  password?: string; // Hashed password
  role: 'admin';
}

const UserSchema: Schema = new Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String },
  role: { type: String, default: 'admin' },
});

export default mongoose.models.User || mongoose.model<IUser>('User', UserSchema);
