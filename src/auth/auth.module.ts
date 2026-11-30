import { Global, Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { SessionService } from './session.service';
import { SessionGuard } from './session.guard';
import { PermissionsGuard } from './permissions.guard';
import { CsrfGuard } from './csrf.guard';

@Global()
@Module({
  controllers: [AuthController],
  providers: [AuthService, SessionService, SessionGuard, PermissionsGuard, CsrfGuard],
  exports: [SessionService, SessionGuard, PermissionsGuard, CsrfGuard, AuthService],
})
export class AuthModule {}
