import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import type { NewUser } from './interfaces/new-user.interface.js';
import type { UserRecord } from './types/user-record.type.js';

// Every query omits the hash unless it explicitly asks for it (findCredentials).
const withoutHash = { passwordHash: true } as const;

@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Throws Prisma's unique violation (P2002) when the email is taken. */
  create(data: NewUser): Promise<UserRecord> {
    return this.prisma.user.create({ data, omit: withoutHash });
  }

  findById(id: string): Promise<UserRecord | null> {
    return this.prisma.user.findUnique({ where: { id }, omit: withoutHash });
  }

  /** The only way to read a password hash: for checking a sign-in, nothing else. */
  async findCredentials(email: string): Promise<{ user: UserRecord; passwordHash: string } | null> {
    const row = await this.prisma.user.findUnique({ where: { email } });
    if (!row) return null;
    const { passwordHash, ...user } = row;
    return { user, passwordHash };
  }
}
