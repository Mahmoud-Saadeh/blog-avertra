import { ConflictException, Injectable } from '@nestjs/common';
import { isUniqueViolation } from '../common/prisma-errors.js';
import type { NewUser } from './types/new-user.type.js';
import type { UserRecord } from './types/user-record.type.js';
import { UsersRepository } from './users.repository.js';

@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

  /** 409 EMAIL_TAKEN when the email is registered. */
  async create(data: NewUser): Promise<UserRecord> {
    try {
      // Insert and let the unique index decide: a lookup first would race.
      return await this.usersRepository.create(data);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException({ message: 'Email already registered', code: 'EMAIL_TAKEN' });
      }
      throw error;
    }
  }

  findById(id: string): Promise<UserRecord | null> {
    return this.usersRepository.findById(id);
  }

  findCredentials(email: string) {
    return this.usersRepository.findCredentials(email);
  }
}
