import { z } from 'zod';

export const employeeStatusSchema = z.enum(['active', 'suspended', 'archived']);

export const roleSchema = z.object({
  id: z.string(),
  name: z.string(),
  permissions_json: z.string(),
  // Родительская связь используется только для навигации; права ролей независимы.
  parent_role_id: z.string().optional(),
  active: z.boolean(),
  cloud_version: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
  archived_at: z.string().optional(),
});

export type Role = z.infer<typeof roleSchema>;

export const employeeSchema = z.object({
  id: z.string(),
  role_id: z.string(),
  // Для all_restaurants сотрудника (organization.manage) backend возвращает restaurant_ids = null.
  restaurant_ids: z.array(z.string()).nullable(),
  all_restaurants: z.boolean(),
  name: z.string(),
  status: employeeStatusSchema,
  pin_configured: z.boolean(),
  pin_credential_version: z.number(),
  permission_snapshot_json: z.string(),
  cloud_version: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
  suspended_at: z.string().optional(),
  archived_at: z.string().optional(),
  // telegram_login — chat_id/@username бота telegram-worker для отчета закрытия смены.
  telegram_login: z.string().optional(),
});

export type Employee = z.infer<typeof employeeSchema>;
