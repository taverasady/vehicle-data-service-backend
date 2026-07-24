import { Injectable } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import { NetworkError } from '../common/errors/domain.errors';
import { AppConfigService } from '../config/config.service';
import { transformMakesXml, transformVehicleTypesXml } from './transformer';
import { MakeDto, VehicleTypeDto } from './types';

@Injectable()
export class VpicClient {
  constructor(
    private readonly config: AppConfigService,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(VpicClient.name);
  }

  async getAllMakes(): Promise<MakeDto[]> {
    const url = `${this.config.vpic.baseUrl}/getallmakes?format=XML`;
    const xml = await this.fetchXml(url);
    return transformMakesXml(xml);
  }

  async getVehicleTypesForMakeId(makeId: number): Promise<VehicleTypeDto[]> {
    const url = `${this.config.vpic.baseUrl}/GetVehicleTypesForMakeId/${makeId}?format=xml`;
    const xml = await this.fetchXml(url);
    return transformVehicleTypesXml(xml);
  }

  private async fetchXml(url: string): Promise<string> {
    const { maxRetries, retryBaseDelayMs, requestTimeoutMs } = this.config.vpic;
    let attempt = 0;
    let lastError: unknown;

    while (attempt <= maxRetries) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), requestTimeoutMs);

      try {
        const response = await fetch(url, {
          method: 'GET',
          headers: { Accept: 'application/xml, text/xml, */*' },
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new NetworkError(
            `vPIC request failed with status ${response.status} for ${url}`,
          );
        }

        return await response.text();
      } catch (error: unknown) {
        lastError = error;
        const isLastAttempt = attempt === maxRetries;
        this.logger.warn(
          {
            err: error,
            url,
            attempt: attempt + 1,
            maxRetries: maxRetries + 1,
          },
          'vPIC API request failed',
        );

        if (isLastAttempt) {
          break;
        }

        const delay = retryBaseDelayMs * 2 ** attempt;
        await this.sleep(delay);
        attempt += 1;
      } finally {
        clearTimeout(timeout);
      }
    }

    throw new NetworkError(`Failed to fetch XML from ${url}`, lastError);
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
