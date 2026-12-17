/**
 * Port de geração de hash LENTO, só para senha. O domínio não conhece o
 * algoritmo (bcrypt, scrypt): trocar é trocar o adapter (`HASH_PROVIDER`).
 */
export abstract class HashGenerator {
  abstract hash(plain: string): Promise<string>;
}
