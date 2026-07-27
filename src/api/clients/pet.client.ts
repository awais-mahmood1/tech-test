import { APIRequestContext, expect } from '@playwright/test';
import { ApiResponse, ApiResult, Pet, PetStatus } from '../models/pet.model';
import { ApiResponseSchema, PetSchema } from '../models/schemas/pet.schema';
import { BaseApiClient } from './base.client';

/**
 * One method per endpoint on /pet. The endpoint methods are deliberately dumb:
 * they issue the call and hand back the result. No assertions live here, so a
 * reader can see what is being verified in the spec itself.
 */
export class PetClient extends BaseApiClient {
  constructor(request: APIRequestContext) {
    super(request);
  }

  // --- endpoints ---------------------------------------------------------
  //
  // Paths are relative and must NOT start with a slash. Playwright resolves
  // them with the URL() constructor, where a leading slash replaces the base
  // path entirely: new URL('/pet', 'https://host/api/v3') resolves to
  // 'https://host/pet', silently dropping /api/v3. The base URL in
  // src/utils/env.ts carries a trailing slash for the same reason.

  async createPet(pet: Partial<Pet>): Promise<ApiResult<Pet>> {
    return this.post<Pet>('pet', pet);
  }

  async getPetById(petId: number | string): Promise<ApiResult<Pet & ApiResponse>> {
    return this.get<Pet & ApiResponse>(`pet/${petId}`);
  }

  async updatePet(pet: Partial<Pet>): Promise<ApiResult<Pet>> {
    return this.put<Pet>('pet', pet);
  }

  async deletePet(petId: number | string): Promise<ApiResult<ApiResponse>> {
    return this.delete<ApiResponse>(`pet/${petId}`);
  }

  async findByStatus(status: PetStatus | string): Promise<ApiResult<Pet[]>> {
    return this.get<Pet[]>('pet/findByStatus', { status });
  }

  // --- contract assertions -----------------------------------------------

  /**
   * Validates a single-pet payload.
   *
   * Only ever called on records this suite created. There is deliberately no
   * equivalent for list responses: Petstore is a shared, world-writable store
   * and other users have written records missing required fields, so schema
   * validation across a list would fail on their data rather than on anything
   * this suite controls.
   */
  assertPetContract(body: unknown, context = 'Pet'): Pet {
    return this.validateSchema(PetSchema, body, context) as Pet;
  }

  /** Validates Petstore's generic message envelope. */
  assertApiResponseContract(body: unknown, context = 'ApiResponse'): ApiResponse {
    return this.validateSchema(ApiResponseSchema, body, context) as ApiResponse;
  }

  // --- arrangement helpers -----------------------------------------------
  // Used to set up preconditions, never to verify behaviour. Failing loudly
  // during setup is correct and saves every spec writing the same guard.

  async createPetOrFail(pet: Partial<Pet>): Promise<Pet> {
    const result = await this.createPet(pet);
    expect(
      result.status,
      `Test setup failed: could not create pet. Body: ${result.rawBody}`,
    ).toBe(200);
    return result.body;
  }

  /**
   * Best-effort cleanup. A failed delete during teardown must not fail the
   * test, or other users' activity against the shared store would turn into
   * red builds here.
   */
  async deletePetQuietly(petId: number | string): Promise<void> {
    try {
      await this.deletePet(petId);
    } catch {
      // intentionally swallowed - see doc comment
    }
  }

  /**
   * Polls until a pet is retrievable, or gives up.
   *
   * Petstore is eventually consistent under load: an immediate GET after a
   * POST occasionally 404s. The retry is encapsulated here once rather than
   * scattering waitForTimeout() through the specs.
   */
  async getPetByIdEventually(
    petId: number,
    { attempts = 3, delayMs = 500 }: { attempts?: number; delayMs?: number } = {},
  ): Promise<ApiResult<Pet & ApiResponse>> {
    let last: ApiResult<Pet & ApiResponse> | undefined;

    for (let attempt = 1; attempt <= attempts; attempt++) {
      last = await this.getPetById(petId);
      if (last.status === 200) return last;
      if (attempt < attempts) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }

    return last!;
  }
}