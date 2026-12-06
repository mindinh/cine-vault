import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { dynamicImport } from '../../common/utils/esm-import';

type NeonEnvModule = typeof import('@neon/env');

@Injectable()
export class NeonService {
  async pingHelloFunction() {
    if (!process.env.NEON_BRANCH_ID || !process.env.NEON_FUNCTION_HOST_SUFFIX) {
      throw new ServiceUnavailableException('Neon Functions branch environment is not configured.');
    }

    const { functionBaseUrl } = await dynamicImport<NeonEnvModule>('@neon/env');
    const url = functionBaseUrl('hello');
    const response = await fetch(url);
    const body = await response.text();

    return {
      ok: response.ok,
      status: response.status,
      url,
      body,
    };
  }
}
