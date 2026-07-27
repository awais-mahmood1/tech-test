import { Category, Pet, PetStatus, Tag } from '../models/pet.model';

export class PetBuilder {
  private pet: Record<string, unknown>;

  constructor() {
    this.pet = {
      id: PetBuilder.uniqueId(),
      name: `test-pet-${Date.now()}`,
      category: { id: 1, name: 'dogs' },
      photoUrls: ['https://example.com/photo.jpg'],
      tags: [{ id: 1, name: 'automation' }],
      status: 'available' satisfies PetStatus,
    };
  }

  
  static uniqueId(): number {
    const seconds = Math.floor(Date.now() / 1000) % 1_000_000;
    const random = Math.floor(Math.random() * 1000);
    return 9_000_000_000 + seconds * 1000 + random;
  }

  //positive shaping

  withId(id: number): this {
    this.pet.id = id;
    return this;
  }

  withName(name: string): this {
    this.pet.name = name;
    return this;
  }

  withStatus(status: PetStatus): this {
    this.pet.status = status;
    return this;
  }

  withCategory(category: Category): this {
    this.pet.category = category;
    return this;
  }

  withTags(tags: Tag[]): this {
    this.pet.tags = tags;
    return this;
  }

  withPhotoUrls(photoUrls: string[]): this {
    this.pet.photoUrls = photoUrls;
    return this;
  }

  //negative / edge shaping
  withoutName(): this {
    delete this.pet.name;
    return this;
  }

  withoutPhotoUrls(): this {
    delete this.pet.photoUrls;
    return this;
  }

  withoutId(): this {
    delete this.pet.id;
    return this;
  }

  /** Type violation: status must be one of the three enum values. */
  withInvalidStatus(value: unknown = 'not-a-real-status'): this {
    this.pet.status = value;
    return this;
  }

  /** Type violation: id must be a number. */
  withNonNumericId(value: unknown = 'abc'): this {
    this.pet.id = value;
    return this;
  }

  /** Boundary: extremely long name. */
  withOversizedName(length = 10_000): this {
    this.pet.name = 'a'.repeat(length);
    return this;
  }

  /** Injection / encoding edge case. */
  withSpecialCharacterName(): this {
    this.pet.name = `<script>alert('xss')</script> Ünïcødé 名前 🐕 O'Brien "quoted"`;
    return this;
  }

  withEmptyName(): this {
    this.pet.name = '';
    return this;
  }

  /** Adds an arbitrary extra field the schema does not define. */
  withUnknownField(key: string, value: unknown): this {
    this.pet[key] = value;
    return this;
  }

  build(): Pet {
    return this.pet as unknown as Pet;
  }

  /** Escape hatch for payloads that are intentionally not valid Pets. */
  buildRaw(): Record<string, unknown> {
    return { ...this.pet };
  }
}
