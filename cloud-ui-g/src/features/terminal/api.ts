import { z } from 'zod';
import { request } from '../../shared/api/client';
import { restaurantEdgeNodeSchema, type RestaurantEdgeNode } from './schemas';

export function listRestaurantDevices(restaurantId: string): Promise<RestaurantEdgeNode[]> {
  return request(`/restaurants/${encodeURIComponent(restaurantId)}/devices`, z.array(restaurantEdgeNodeSchema));
}
