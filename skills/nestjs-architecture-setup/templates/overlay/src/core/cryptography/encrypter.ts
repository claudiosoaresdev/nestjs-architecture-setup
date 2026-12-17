/**
 * Port de emissão de token de acesso assinado. O domínio pede um token opaco a
 * partir de um payload; algoritmo, chave e prazo são do adapter.
 */
export abstract class Encrypter {
  abstract encrypt(payload: Record<string, unknown>): Promise<string>;
}
