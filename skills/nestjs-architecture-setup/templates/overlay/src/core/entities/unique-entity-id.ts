import { randomUUID } from 'node:crypto';

/**
 * UniqueEntityID — identidade de uma entidade.
 *
 * Sem valor gera um UUID novo; com valor reconstitui a identidade vinda do
 * banco (pelo mapper). `equals` compara VALOR, nunca referência: a mesma
 * identidade lida em duas consultas chega em dois objetos distintos.
 */
export class UniqueEntityID {
  private readonly value: string;

  constructor(value?: string) {
    this.value = value ?? randomUUID();
  }

  toString(): string {
    return this.value;
  }

  toValue(): string {
    return this.value;
  }

  equals(id: UniqueEntityID): boolean {
    return id.toValue() === this.value;
  }
}
