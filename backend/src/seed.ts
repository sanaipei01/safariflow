import { INestApplicationContext } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import * as bcrypt from 'bcrypt';
import { DataSource } from 'typeorm';
import { AppModule } from './app.module';
import { Role } from './common/enums/role.enum';
import { Sacco } from './modules/saccos/entities/sacco.entity';
import { StageLocation } from './modules/stage-locations/entities/stage-location.entity';
import { UsersService } from './modules/users/users.service';

// Development data only. Never use these passwords in a real deployment.
const DEV_PASSWORD = 'Password123!';

const SEED_USERS = [
  { name: 'System Admin', email: 'admin@safariflow.test', role: Role.ADMIN },
  { name: 'Demo Driver', email: 'driver@safariflow.test', role: Role.DRIVER },
  {
    name: 'Demo Passenger',
    email: 'passenger@safariflow.test',
    role: Role.PASSENGER,
  },
];

const SEED_SACCOS = [
  { name: 'Super Metro', registrationNumber: 'SAC/001' },
  { name: 'Metro Trans', registrationNumber: 'SAC/002' },
  { name: 'Embassava', registrationNumber: 'SAC/003' },
];

const SEED_STAGES = [
  { name: 'Nairobi CBD', latitude: -1.2864, longitude: 36.8172 },
  { name: 'Westlands', latitude: -1.2673, longitude: 36.811 },
  { name: 'Githurai', latitude: -1.199, longitude: 36.914 },
  { name: 'Ruiru', latitude: -1.1476, longitude: 36.9608 },
  { name: 'Juja', latitude: -1.1019, longitude: 37.0145 },
  { name: 'Thika', latitude: -1.0332, longitude: 37.0693 },
];

async function seedUsers(app: INestApplicationContext) {
  const usersService = app.get(UsersService);
  const passwordHash = await bcrypt.hash(DEV_PASSWORD, 10);

  for (const seedUser of SEED_USERS) {
    if (await usersService.findByEmail(seedUser.email)) {
      console.log(`Skipped ${seedUser.email} (already exists)`);
      continue;
    }
    await usersService.create({ ...seedUser, phone: null, passwordHash });
    console.log(`Created ${seedUser.role}: ${seedUser.email}`);
  }
}

async function seedSaccos(app: INestApplicationContext) {
  const saccos = app.get(DataSource).getRepository(Sacco);

  for (const seedSacco of SEED_SACCOS) {
    if (await saccos.existsBy({ name: seedSacco.name })) {
      console.log(`Skipped SACCO ${seedSacco.name} (already exists)`);
      continue;
    }
    await saccos.save(saccos.create({ ...seedSacco, phone: null }));
    console.log(`Created SACCO: ${seedSacco.name}`);
  }
}

async function seedStages(app: INestApplicationContext) {
  const stages = app.get(DataSource).getRepository(StageLocation);

  for (const seedStage of SEED_STAGES) {
    if (await stages.existsBy({ name: seedStage.name })) {
      console.log(`Skipped stage ${seedStage.name} (already exists)`);
      continue;
    }
    await stages.save(stages.create(seedStage));
    console.log(`Created stage: ${seedStage.name}`);
  }
}

async function seed() {
  const app = await NestFactory.createApplicationContext(AppModule);
  await seedUsers(app);
  await seedSaccos(app);
  await seedStages(app);
  await app.close();
}

void seed();
