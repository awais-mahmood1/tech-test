import { test, expect } from '../../../src/fixtures/index';
import petData from '../../../data/pets.json';

test.describe('GET /pet/{petId}', { tag: ['@api', '@pet', '@negative'] }, () => {
  console.log('RESOLVED BASE URL:', require('../../../src/utils/env').env.api.baseUrl);
  test('returns 404 for an id that does not exist', async ({ petClient }) => {
    
    const nonExistentId = 8_000_000_000_000;

    const result = await petClient.getPetById(nonExistentId);

    expect(result.status).toBe(404);
    
    expect(result.rawBody).toMatch(/not found/i);
  });

  const malformedIds = [
    { scenario: 'non-numeric', id: petData.invalidPetIds.nonNumeric },
    { scenario: 'SQL injection attempt', id: petData.invalidPetIds.sqlInjectionAttempt },
  ];

  for (const { scenario, id } of malformedIds) {
    test(`rejects a malformed pet id: ${scenario}`, async ({ petClient }) => {
      const result = await petClient.getPetById(id);
      expect(
        result.status,
        `Malformed id "${id}" produced ${result.status}. Body: ${result.rawBody.slice(0, 200)}`,
      ).toBeGreaterThanOrEqual(400);

      expect(result.status).toBeLessThan(500);
    });
  }
});

test.describe('GET /pet/findByStatus', { tag: ['@api', '@pet'] }, () => {
  test('returns only pets matching the requested status', async ({ petClient }) => {
    const result = await petClient.findByStatus('sold');

    expect(result.status).toBe(200);

    const pets = result.body as Array<{ id: number; status?: string }>;
    expect(Array.isArray(pets)).toBe(true);

    const mismatched = pets.filter((pet) => pet.status !== 'sold');
    expect(
      mismatched.slice(0, 5),
      `findByStatus=sold returned ${mismatched.length} pets with a different status`,
    ).toEqual([]);
  });
});