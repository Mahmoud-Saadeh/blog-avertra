import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { databaseUrl } from '../config/database-url.js';
import type { Env } from '../config/env.schema.js';
import { PrismaClient } from '../generated/prisma/client.js';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor(configService: ConfigService<Env, true>) {
    const url = databaseUrl({
      POSTGRES_USER: configService.get('POSTGRES_USER', { infer: true }),
      POSTGRES_PASSWORD: configService.get('POSTGRES_PASSWORD', { infer: true }),
      POSTGRES_DB: configService.get('POSTGRES_DB', { infer: true }),
      DB_HOST: configService.get('DB_HOST', { infer: true }),
      DB_PORT: configService.get('DB_PORT', { infer: true }),
    });
    super({ adapter: new PrismaPg({ connectionString: url }) });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
