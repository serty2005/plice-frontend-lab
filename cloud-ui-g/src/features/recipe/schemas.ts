import { z } from 'zod';
import { inventoryCalculationSummarySchema, inventoryReplayJobSummarySchema } from '../inventory';

export const recipeVersionStatusSchema = z.enum(['draft', 'review_pending', 'active', 'archived']);

export const recipeVersionSchema = z.object({
  id: z.string(),
  restaurant_id: z.string(),
  owner_catalog_item_id: z.string(),
  version: z.number(),
  name: z.string(),
  status: recipeVersionStatusSchema,
  yield_quantity: z.number(),
  yield_unit: z.string(),
  created_by_employee_id: z.string().optional().default(''),
  submitted_by_employee_id: z.string().optional().default(''),
  approved_by_employee_id: z.string().optional().default(''),
  reviewed_by_employee_id: z.string().optional().default(''),
  effective_business_date_local: z.string().optional().default(''),
  activation_sequence: z.number().optional().default(0),
  base_version_id: z.string().optional().default(''),
  revision: z.number(),
  content_hash: z.string().optional().default(''),
  submit_reason: z.string().optional().default(''),
  decision_reason: z.string().optional().default(''),
  replay_job_id: z.string().optional().default(''),
  approval_command_id: z.string().optional().default(''),
  created_at: z.string(),
  updated_at: z.string(),
  submitted_at: z.string().optional(),
  approved_at: z.string().optional(),
  reviewed_at: z.string().optional(),
});

export type RecipeVersion = z.infer<typeof recipeVersionSchema>;

export const recipeLineSchema = z.object({
  id: z.string(),
  recipe_version_id: z.string(),
  component_catalog_item_id: z.string(),
  quantity: z.number(),
  unit: z.string(),
  loss_percent: z.number(),
  sort_order: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type RecipeLine = z.infer<typeof recipeLineSchema>;

export const recipeVersionViewSchema = z.object({
  version: recipeVersionSchema,
  lines: z.array(recipeLineSchema),
});

export type RecipeVersionView = z.infer<typeof recipeVersionViewSchema>;

export const recipeOwnerSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  sku: z.string(),
  kind: z.string(),
  folder_id: z.string().optional().default(''),
  status: z.string(),
});

export const recipeFeedItemSchema = z.object({
  owner: recipeOwnerSummarySchema,
  current_version: recipeVersionSchema.optional(),
  working_version: recipeVersionSchema.optional(),
  version_count: z.number(),
  attention_rank: z.number(),
  latest_updated_at: z.string().optional().default(''),
});

export type RecipeFeedItem = z.infer<typeof recipeFeedItemSchema>;

export const recipePreviewIssueSchema = z.object({
  code: z.string(),
  message_key: z.string(),
  field: z.string().optional().default(''),
  line_index: z.number().optional(),
  blocking: z.boolean(),
});

export type RecipePreviewIssue = z.infer<typeof recipePreviewIssueSchema>;

// Узел authoritative дерева раскрытия. Количества приходят строками фиксированной
// точности: пересчет в number на фронте потерял бы разряды складского учета.
export const recipeExplosionNodeSchema = z.object({
  depth: z.number(),
  catalog_item_id: z.string(),
  quantity: z.string(),
  unit_code: z.string().optional().default(''),
  normalized_quantity: z.string().optional().default(''),
  normalized_unit_code: z.string().optional().default(''),
  role: z.string().optional().default(''),
  recipe_version_id: z.string().optional().default(''),
  content_hash: z.string().optional().default(''),
  yield_quantity: z.string().optional().default(''),
  yield_unit: z.string().optional().default(''),
  issue_code: z.string().optional().default(''),
  message_key: z.string().optional().default(''),
});

export type RecipeExplosionNode = z.infer<typeof recipeExplosionNodeSchema>;

export const recipeExplosionLeafSchema = z.object({
  catalog_item_id: z.string(),
  quantity: z.string(),
  unit_code: z.string().optional().default(''),
  average_unit_cost_minor: z.number(),
  cost_minor: z.number(),
  has_cost_basis: z.boolean(),
});

export type RecipeExplosionLeaf = z.infer<typeof recipeExplosionLeafSchema>;

export const recipeExplosionSchema = z.object({
  nodes: z.array(recipeExplosionNodeSchema).nullish().transform((value) => value ?? []),
  leaves: z.array(recipeExplosionLeafSchema).nullish().transform((value) => value ?? []),
  issues: z.array(recipePreviewIssueSchema).nullish().transform((value) => value ?? []),
  total_cost_minor: z.number(),
  cost_per_yield_unit: z.string().optional().default(''),
  cost_basis_complete: z.boolean(),
});

export type RecipeExplosion = z.infer<typeof recipeExplosionSchema>;

export const recipePreviewResultSchema = z.object({
  valid: z.boolean(),
  // Пустая коллекция может прийти как null: схема остается терпимой к этому,
  // иначе валидный ответ без замечаний ломает разбор целиком.
  issues: z.array(recipePreviewIssueSchema).nullish().transform((value) => value ?? []),
  effective_business_date_local: z.string().optional().default(''),
  yield_quantity: z.number(),
  yield_unit: z.string(),
  lines: z.array(z.object({
    component_catalog_item_id: z.string(),
    quantity: z.number(),
    unit: z.string(),
    loss_percent: z.number(),
    sort_order: z.number(),
  })).nullish().transform((value) => value ?? []),
  explosion: recipeExplosionSchema.nullish().transform((value) => value ?? undefined),
  calculated_at: z.string(),
});

export type RecipePreviewResult = z.infer<typeof recipePreviewResultSchema>;

export const recipeApprovalResultSchema = z.object({
  version: recipeVersionSchema,
  lines: z.array(recipeLineSchema),
  replay_job: inventoryReplayJobSummarySchema.optional(),
  inventory_calculation: inventoryCalculationSummarySchema,
  edge_publication_updated: z.boolean(),
});

export type RecipeApprovalResult = z.infer<typeof recipeApprovalResultSchema>;
