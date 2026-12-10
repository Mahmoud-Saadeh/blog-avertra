import { Module } from '@nestjs/common';
import { PrismaUsersRepository } from './prisma-users.repository.js';
import { UsersRepository } from './users.repository.js';
import { UsersService } from './users.service.js';

@Module({
  providers: [{ provide: UsersRepository, useClass: PrismaUsersRepository }, UsersService],
  // The repository stays private: other modules go through the service.
  exports: [UsersService],
})
export class UsersModule {}
