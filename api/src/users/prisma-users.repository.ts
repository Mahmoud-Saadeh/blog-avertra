import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import type { UserCredentials } from './interfaces/user-credentials.interface.js';
import type { NewUser } from './types/new-user.type.js';
import type { UserRecord } from './types/user-record.type.js';
import { UsersRepository } from './users.repository.js';

// Every query omits the hash unless it explicitly asks for it (findCredentials).
const withoutHash = { passwordHash: true } as const;

@Injectable()
export class PrismaUsersRepository extends UsersRepository {
  constructor(private readonly prismaService: PrismaService) {
    super();
  }

  create(user: NewUser): Promise<UserRecord> {
    return this.prismaService.user.create({ data: user, omit: withoutHash });
  }

  findById(id: string): Promise<UserRecord | null> {
    return this.prismaService.user.findUnique({ where: { id }, omit: withoutHash });
  }

  async findCredentials(email: string): Promise<UserCredentials | null> {
    const row = await this.prismaService.user.findUnique({ where: { email } });
    if (!row) return null;
    const { passwordHash, ...user } = row;
    return { user, passwordHash };
  }
}
