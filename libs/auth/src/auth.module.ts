import { Module } from '@nestjs/common';
import { Auth0JwtGuard } from './auth0-jwt.guard';

@Module({
  providers: [Auth0JwtGuard],
  exports: [Auth0JwtGuard],
})
export class AuthModule {}
