import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

import type { UserPayload } from './user-payload.js';

/** Injeta o payload validado do token: `@CurrentUser() user: UserPayload`. */
export const CurrentUser = createParamDecorator(
  (_: never, context: ExecutionContext): UserPayload => {
    const request = context.switchToHttp().getRequest<Request>();

    return request.user as UserPayload;
  },
);
