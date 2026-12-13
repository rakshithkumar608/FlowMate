import { PublicCapabilitiesDto, publicCapabilitiesSchema } from '@flowmate/contracts';
import { INITIAL_INTEGRATION_CATALOG, NODE_CATEGORIES } from '@flowmate/nodes';

export class CapabilitiesService {
  getPublicCapabilities(): PublicCapabilitiesDto {
    return publicCapabilitiesSchema.parse({
      nodeCategories: [...NODE_CATEGORIES],
      integrations: [...INITIAL_INTEGRATION_CATALOG],
    });
  }
}
