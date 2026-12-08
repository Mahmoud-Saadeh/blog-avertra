import { Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import { envSchema } from './env.schema.js';

// Validates the whole environment once, at startup. The .env file is already
// loaded by load-env.ts (shared with the Prisma CLI), so Nest doesn't read it again.
@Module({
  imports: [
    NestConfigModule.forRoot({
      isGlobal: true,
      ignoreEnvFile: true,
      validationSchema: envSchema,
    }),
  ],
})
export class ConfigModule {}
