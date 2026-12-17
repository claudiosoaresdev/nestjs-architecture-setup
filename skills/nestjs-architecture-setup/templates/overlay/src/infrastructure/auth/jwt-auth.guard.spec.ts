import type { ExecutionContext } from '@nestjs/common';
import { Controller, Get } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';

import { JwtAuthGuard } from './jwt-auth.guard.js';
import { Public } from './public.decorator.js';

@Controller()
class SampleController {
  @Public()
  @Get('open')
  open() {}

  @Get('closed')
  closed() {}
}

@Public()
@Controller()
class PublicController {
  @Get()
  any() {}
}

function contextFor(
  controller: new () => unknown,
  handler: () => void,
): ExecutionContext {
  return {
    getHandler: () => handler,
    getClass: () => controller,
  } as unknown as ExecutionContext;
}

describe('JwtAuthGuard', () => {
  const guard = new JwtAuthGuard(new Reflector());
  const parentCanActivate = vi
    .spyOn(AuthGuard('jwt').prototype, 'canActivate')
    .mockReturnValue(false);

  beforeEach(() => parentCanActivate.mockClear());

  it('lets @Public() handlers through without a token', () => {
    const result = guard.canActivate(
      contextFor(SampleController, SampleController.prototype.open),
    );

    expect(result).toBe(true);
    expect(parentCanActivate).not.toHaveBeenCalled();
  });

  it('lets @Public() controllers through', () => {
    expect(
      guard.canActivate(
        contextFor(PublicController, PublicController.prototype.any),
      ),
    ).toBe(true);
  });

  it('delegates everything else to the JWT strategy', () => {
    const result = guard.canActivate(
      contextFor(SampleController, SampleController.prototype.closed),
    );

    expect(result).toBe(false);
    expect(parentCanActivate).toHaveBeenCalledOnce();
  });
});
