import { test, expect } from '../../../src/fixtures/index';
import { PetBuilder } from '../../../src/api/builders/pet.builder';

test.describe('POST /pet - create', { tag: ['@api', '@pet'] }, () => {
  test('creates a pet and returns the persisted resource', async ({
    petClient,
    registerPetForCleanup,
  }) => {
    const pet = new PetBuilder()
      .withName('automation-happy-path')
      .withStatus('available')
      .build();

    const result = await petClient.createPet(pet);

    expect(result.status, 'HTTP status').toBe(200);

    // Validates the whole response body against the schema, not just the
    // fields asserted below. Catches type drift anywhere in the payload.
    const created = petClient.assertPetContract(result.body, 'POST /pet response');

    expect(created.id).toBe(pet.id);
    expect(created.name).toBe(pet.name);
    expect(created.status).toBe('available');
    expect(created.photoUrls).toEqual(pet.photoUrls);
    expect(created.category).toMatchObject({ name: 'dogs' });

    registerPetForCleanup(created.id);
  });
});