import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { User, UserDocument } from './schemas/user.schema';
import { normalizeIdentifier } from '../common/normalize';
import { ConflictError, NotFoundError } from '../common/errors';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(@InjectModel(User.name) private userModel: Model<UserDocument>) {}

  async create(data: {
    service: string;
    email: string;
    username?: string | null;
    password: string;
    has_admin_role?: boolean;
    metadata?: Record<string, any>;
  }): Promise<UserDocument> {
    const normalizedEmail = normalizeIdentifier(data.email);
    const normalizedUsername = data.username
      ? normalizeIdentifier(data.username)
      : null;

    // Check if user exists
    const existing = await this.userModel.findOne({
      service: data.service,
      email: normalizedEmail,
    });

    if (existing) {
      throw new ConflictError('USER_EXISTS', 'Este email ya está registrado');
    }

    // Check username uniqueness if provided
    if (normalizedUsername) {
      const existingUsername = await this.userModel.findOne({
        service: data.service,
        username: normalizedUsername,
      });

      if (existingUsername) {
        throw new ConflictError(
          'USER_EXISTS',
          'Este nombre de usuario ya está en uso',
        );
      }
    }

    const password_hash = await bcrypt.hash(data.password, 10);

    const user = new this.userModel({
      service: data.service,
      email: normalizedEmail,
      username: normalizedUsername,
      password_hash,
      has_admin_role: data.has_admin_role || false,
      metadata: data.metadata || {},
      is_migrated: false,
      provider: null,
      provider_user_id: null,
    });

    try {
      return await user.save();
    } catch (error: any) {
      // Catch MongoDB duplicate key errors
      if (error.code === 11000) {
        const field = Object.keys(error.keyPattern || {})[0];
        if (field === 'email' || field?.includes('email')) {
          throw new ConflictError('USER_EXISTS');
        }
        if (field === 'username' || field?.includes('username')) {
          throw new ConflictError('USER_EXISTS');
        }
        throw new ConflictError('USER_EXISTS');
      }
      // Re-throw other errors
      throw error;
    }
  }

  async findByEmailOrUsername(
    service: string,
    email: string,
  ): Promise<UserDocument | null> {
    const normalized = normalizeIdentifier(email);
    return this.userModel.findOne({
      service,
      $or: [{ email: normalized }, { username: normalized }],
    });
  }

  async findById(service: string, id: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ _id: id, service });
  }

  async verifyPassword(user: UserDocument, password: string): Promise<boolean> {
    return bcrypt.compare(password, user.password_hash);
  }

  async markAsMigrated(
    service: string,
    userId: string,
    providerUserId: string,
  ): Promise<UserDocument> {
    this.logger.log(
      `[USERS_SERVICE] markAsMigrated called | service: ${service} | userId: ${userId} | providerUserId: ${providerUserId}`,
    );

    this.logger.log(
      `[USERS_SERVICE] Finding user by ID: ${userId}, service: ${service}`,
    );
    const user = await this.findById(service, userId);

    if (!user) {
      this.logger.warn(
        `[USERS_SERVICE_ERROR] User not found | service: ${service} | userId: ${userId}`,
      );
      throw new NotFoundError('USER_NOT_FOUND');
    }

    this.logger.log(
      `[USERS_SERVICE] User found | id: ${user._id.toString()} | email: ${user.email} | is_migrated: ${user.is_migrated} | current_provider_user_id: ${user.provider_user_id || 'null'}`,
    );

    // If already migrated with same provider_user_id, return success
    if (user.is_migrated && user.provider_user_id === providerUserId) {
      this.logger.log(
        `[USERS_SERVICE] User already migrated with same provider_user_id | returning existing user`,
      );
      return user;
    }

    // If already migrated with different provider_user_id, conflict
    if (user.is_migrated && user.provider_user_id !== providerUserId) {
      this.logger.warn(
        `[USERS_SERVICE_ERROR] Migration conflict | current_provider_user_id: ${user.provider_user_id} | new_provider_user_id: ${providerUserId}`,
      );
      throw new ConflictError('MIGRATION_CONFLICT');
    }

    // Mark as migrated and set provider information
    this.logger.log(
      `[USERS_SERVICE] Marking user as migrated | setting provider: workos | provider_user_id: ${providerUserId}`,
    );
    user.is_migrated = true;
    user.provider = 'workos';
    user.provider_user_id = providerUserId;

    const savedUser = await user.save();
    this.logger.log(
      `[USERS_SERVICE_SUCCESS] User marked as migrated | id: ${savedUser._id.toString()} | is_migrated: ${savedUser.is_migrated} | provider_user_id: ${savedUser.provider_user_id}`,
    );

    return savedUser;
  }

  async findByEmail(
    service: string,
    email: string,
  ): Promise<UserDocument | null> {
    const normalizedEmail = normalizeIdentifier(email);
    return this.userModel.findOne({ service, email: normalizedEmail });
  }
}
