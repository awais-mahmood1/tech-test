import { test as base, request as playwrightRequest } from '@playwright/test';
import { PetClient } from '../api/clients/pet.client';
import { env } from '../utils/env';

export interface ApiFixtures {
  petClient: PetClient;
  registerPetForCleanup: (petId: number) => void;
}

export const apiTest = base.extend<ApiFixtures>({
  petClient: async ({ playwright }, use) => {
    const context = await playwright.request.newContext({
      baseURL: env.api.baseUrl,
      timeout: env.api.timeoutMs,
      extraHTTPHeaders: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
    });

    await use(new PetClient(context));

    await context.dispose();
  },

  registerPetForCleanup: async ({ petClient }, use) => {
    const petIds: number[] = [];

    await use((petId: number) => {
      petIds.push(petId);
    });

    for (const petId of petIds) {
      await petClient.deletePetQuietly(petId);
    }
  },
});

export async function createStandalonePetClient(): Promise<PetClient> {
  const context = await playwrightRequest.newContext({
    baseURL: env.api.baseUrl,
    timeout: env.api.timeoutMs,
  });
  return new PetClient(context);
}
