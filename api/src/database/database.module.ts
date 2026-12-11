import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';

// Global on purpose: every repository needs it, and one client means one connection pool.
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class DatabaseModule {}
