import { APIRequestContext, APIResponse, test } from '@playwright/test';
import { z } from 'zod';
import { ApiResult } from '../models/pet.model';
import { describeSchemaFailure } from '../models/schemas/pet.schema';
import { logger } from '../../utils/logger';

//Thin wrapper over Playwright's APIRequestContext.
export abstract class BaseApiClient {
  protected constructor(protected readonly request: APIRequestContext) {}

  protected async get<T>(url: string, params?: Record<string, string | number>): Promise<ApiResult<T>> {
    return this.send<T>('GET', url, undefined, params);
  }

  protected async post<T>(url: string, data?: unknown): Promise<ApiResult<T>> {
    return this.send<T>('POST', url, data);
  }

  protected async put<T>(url: string, data?: unknown): Promise<ApiResult<T>> {
    return this.send<T>('PUT', url, data);
  }

  protected async delete<T>(url: string): Promise<ApiResult<T>> {
    return this.send<T>('DELETE', url);
  }

  private async send<T>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    url: string,
    data?: unknown,
    params?: Record<string, string | number>,
  ): Promise<ApiResult<T>> {
    const startedAt = Date.now();

    logger.debug(`${method} ${url}`, data);

    const response: APIResponse = await this.request.fetch(url, {
      method,
      params,
      ...(data !== undefined ? { data } : {}),
      
      failOnStatusCode: false,
    });

    const durationMs = Date.now() - startedAt;
    const rawBody = await response.text();

    const result: ApiResult<T> = {
      status: response.status(),
      ok: response.ok(),
      body: this.parseBody<T>(rawBody),
      rawBody,
      headers: response.headers(),
      durationMs,
    };

    await this.attachToReport(method, url, data, result);

    return result;
  }

  private parseBody<T>(rawBody: string): T {
    if (!rawBody) return undefined as T;
    try {
      return JSON.parse(rawBody) as T;
    } catch {
      return rawBody as unknown as T;
    }
  }

  private async attachToReport(
    method: string,
    url: string,
    requestBody: unknown,
    result: ApiResult<unknown>,
  ): Promise<void> {
    const info = test.info();
    if (!info || typeof info.attach !== 'function') return;

    const payload = {
      request: { method, url, body: requestBody ?? null },
      response: {
        status: result.status,
        durationMs: result.durationMs,
        body: result.body ?? null,
      },
    };

    await info.attach(`${method} ${url} -> ${result.status}`, {
      body: JSON.stringify(payload, null, 2),
      contentType: 'application/json',
    });
  }

  protected validateSchema<S extends z.ZodTypeAny>(
    schema: S,
    body: unknown,
    context: string,
  ): z.infer<S> {
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      throw new Error(
        `Response contract violation for ${context}:\n${describeSchemaFailure(parsed.error)}\n` +
          `Received: ${JSON.stringify(body, null, 2)}`,
      );
    }
    return parsed.data;
  }
}
