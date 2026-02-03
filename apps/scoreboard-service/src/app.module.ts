import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScoreboardModule } from './scoreboard/scoreboard.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScoreboardModule,
  ],
})
export class AppModule {}