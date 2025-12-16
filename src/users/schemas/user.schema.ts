import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type UserDocument = User & Document;

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true, index: true })
  service: string;

  @Prop({ required: true, index: true })
  email: string;

  @Prop({ type: String, default: null, index: true, sparse: true })
  username: string | null;

  @Prop({ required: true })
  password_hash: string;

  @Prop({ default: false })
  is_migrated: boolean;

  @Prop({ type: String, enum: ['workos'], default: null })
  provider: 'workos' | null;

  @Prop({ type: String, default: null })
  provider_user_id: string | null;

  @Prop({ default: false })
  has_admin_role: boolean;

  @Prop({ type: Object, default: {} })
  metadata: Record<string, any>;
}

export const UserSchema = SchemaFactory.createForClass(User);

// Unique index on service + email
UserSchema.index({ service: 1, email: 1 }, { unique: true });

// Unique partial index on service + username (only when username is not null)
UserSchema.index(
  { service: 1, username: 1 },
  {
    unique: true,
    partialFilterExpression: { username: { $type: 'string' } },
  },
);
