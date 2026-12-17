import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/**
 * Marca rota (ou controller) como pública. Todo o resto exige token: o guard é
 * global e a regra padrão é FECHADA.
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
