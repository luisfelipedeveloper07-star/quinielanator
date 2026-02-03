import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PicksController } from './picks.controller';
import { PicksService } from './picks.service';
import { Pick, PickSchema } from './pick.schema';
import { Auth0JwtGuard } from '../auth0.guard';

@Module({
  imports: [MongooseModule.forFeature([{ name: Pick.name, schema: PickSchema }])],
  controllers: [PicksController],
  providers: [PicksService, Auth0JwtGuard],
})
export class PicksModule {}
