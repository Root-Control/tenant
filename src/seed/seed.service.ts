import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { UsersService } from '../users/users.service';

@Injectable()
export class SeedService implements OnModuleInit {
  private readonly logger = new Logger(SeedService.name);

  constructor(private usersService: UsersService) {}

  async onModuleInit() {
    const seedEmail = 'l2oot.control@gmail.com';
    const seedService = 'regnum';
    const seedPassword = 'Secretsystem1@';
    const seedUsername = 'l2oot.control';

    try {
      const existing = await this.usersService.findByEmail(
        seedService,
        seedEmail,
      );

      if (!existing) {
        await this.usersService.create({
          service: seedService,
          email: seedEmail,
          username: seedUsername,
          password: seedPassword,
          has_admin_role: true,
          metadata: {},
        });
        this.logger.log('Seed user ensured');
      } else {
        this.logger.log('Seed user already exists');
      }
    } catch (error) {
      this.logger.error('Error seeding user', error);
    }
  }
}
