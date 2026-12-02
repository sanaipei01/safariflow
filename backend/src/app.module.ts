import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './modules/auth/auth.module';
import { DriversModule } from './modules/drivers/drivers.module';
import { MatatusModule } from './modules/matatus/matatus.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { RouteSearchModule } from './modules/route-search/route-search.module';
import { RoutesModule } from './modules/routes/routes.module';
import { SaccosModule } from './modules/saccos/saccos.module';
import { StageLocationsModule } from './modules/stage-locations/stage-locations.module';
import { TripsModule } from './modules/trips/trips.module';
import { UsersModule } from './modules/users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '.env' }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'better-sqlite3',
        database: config.get<string>('DB_DATABASE', 'safariflow.db'),
        autoLoadEntities: true,
        synchronize: config.get<string>('NODE_ENV') !== 'production',
      }),
    }),
    ThrottlerModule.forRoot([
      { name: 'short', ttl: 1_000, limit: 10 },
      { name: 'medium', ttl: 10_000, limit: 60 },
      { name: 'long', ttl: 60_000, limit: 300 },
    ]),
    UsersModule,
    AuthModule,
    SaccosModule,
    MatatusModule,
    DriversModule,
    RoutesModule,
    RouteSearchModule,
    StageLocationsModule,
    NotificationsModule,
    TripsModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
