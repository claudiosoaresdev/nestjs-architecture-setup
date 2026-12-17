import { UniqueEntityID } from './unique-entity-id.js';

/**
 * Entity — identidade por id.
 *
 * O construtor é `protected`: a entidade concreta expõe um factory method
 * estático `create()`, onde defaults e invariantes são aplicados. `props` é
 * mutável de propósito (a entidade muda de estado); o `ValueObject` não.
 */
export abstract class Entity<Props> {
  private readonly _id: UniqueEntityID;
  protected props: Props;

  get id(): UniqueEntityID {
    return this._id;
  }

  protected constructor(props: Props, id?: UniqueEntityID) {
    this.props = props;
    this._id = id ?? new UniqueEntityID();
  }

  public equals(entity: Entity<unknown>): boolean {
    return entity === this || entity.id.equals(this._id);
  }
}
