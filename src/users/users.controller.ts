import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AdminRoute } from '../auth/decorators';
import { PERMISSIONS } from '../auth/permissions';
import { ListQueryDto } from '../common/dto/list-query.dto';
import { UsersService } from './users.service';

@ApiTags('admin: users & roles')
@Controller('admin')
@AdminRoute(PERMISSIONS.USERS_MANAGE)
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('users')
  list(@Query() q: ListQueryDto) {
    return this.users.list(q);
  }

  @Get('roles')
  roles() {
    return this.users.roles();
  }

  @Get('permissions')
  permissions() {
    return this.users.permissions();
  }
}
