import {
    Body,
    Controller,
    Get,
    Headers,
    Post,
    Query,
    UnauthorizedException,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { ProvisionUserDto } from './dto';

@ApiTags('users')
@Controller('users')
export class UsersController {
    constructor(private readonly service: UsersService) { }

    @Get('/health')
    health() {
        return { ok: true };
    }

    /**
     * Called ONLY by Auth0 Action (server-to-server).
     * Protect with a shared secret header.
     */
    @Post('/internal/provision')
    async provision(
        @Headers('x-provision-secret') secret: string | undefined,
        @Body() dto: ProvisionUserDto,
    ) {
        if (!process.env.PROVISION_SECRET) {
            throw new UnauthorizedException('PROVISION_SECRET not configured');
        }
        if (!secret || secret !== process.env.PROVISION_SECRET) {
            throw new UnauthorizedException('Invalid provision secret');
        }

        return this.service.provision(dto);
    }

    @Get('/public')
    async resolvePublic(@Query('ids') ids?: string) {
        const list = (ids ?? '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);

        const users = await this.service.resolveByIds(list);

        return (users as any[]).map((u) => ({
            userId: String(u._id),
            displayName: u.displayName,
        }));
    }
}
