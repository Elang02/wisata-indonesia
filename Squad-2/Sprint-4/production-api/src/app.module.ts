import { Module } from '@nestjs/common';
import { InfrastructureModule } from './infrastructure/infrastructure.module';
import { ReservationsController } from './reservations/reservations.controller';
import { ReservationsService } from './reservations/reservations.service';
import { HealthController } from './health.controller';

@Module({
  imports: [InfrastructureModule],
  controllers: [HealthController, ReservationsController],
  providers: [ReservationsService],
})
export class AppModule {}
