import { Module } from '@nestjs/common';
import { UsersRepository } from './users.repository.js';
import { UsersService } from './users.service.js';

@Module({
  providers: [UsersRepository, UsersService],
  // The repository stays private: other modules go through the service.
  exports: [UsersService],
})
export class UsersModule {}
