import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';

// Global on purpose: it's infrastructure every feature's repository needs, and
// one PrismaService means one connection pool for the whole app.
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class DatabaseModule {}
