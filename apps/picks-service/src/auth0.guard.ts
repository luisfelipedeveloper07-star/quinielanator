import {
    CanActivate,
    ExecutionContext,
    Injectable,
    UnauthorizedException,
  } from '@nestjs/common';
  import * as jwt from 'jsonwebtoken';
  import jwksRsa from 'jwks-rsa';
  
  @Injectable()
  export class Auth0JwtGuard implements CanActivate {
    private readonly issuer = process.env.AUTH0_ISSUER;
    private readonly audience = process.env.AUTH0_AUDIENCE;
  
    private readonly client = jwksRsa({
      jwksUri: `${process.env.AUTH0_ISSUER}.well-known/jwks.json`,
      cache: true,
      rateLimit: true,
      jwksRequestsPerMinute: 10,
    });
  
    private getKey(header: jwt.JwtHeader, callback: jwt.SigningKeyCallback) {
      if (!header.kid) return callback(new Error('Missing kid'));
  
      this.client.getSigningKey(header.kid, (err, key) => {
        if (err) return callback(err);
        if (!key) return callback(new Error('Signing key not found'));
        callback(null, key.getPublicKey());
      });
    }
  
    async canActivate(context: ExecutionContext): Promise<boolean> {
      const req = context.switchToHttp().getRequest();
      const auth = req.headers.authorization as string | undefined;
      const token = auth?.startsWith('Bearer ') ? auth.slice(7) : undefined;
  
      if (!token) throw new UnauthorizedException('Falta Bearer token');
  
      if (!this.issuer || !this.audience) {
        throw new UnauthorizedException('Auth0 no configurado (issuer/audience)');
      }
  
      return new Promise((resolve, reject) => {
        jwt.verify(
          token,
          this.getKey.bind(this),
          { issuer: this.issuer, audience: this.audience, algorithms: ['RS256'] },
          (err, decoded) => {
            if (err || !decoded) return reject(new UnauthorizedException('Token inválido'));
            req.user = decoded;
            resolve(true);
          }
        );
      });
    }
  }
  