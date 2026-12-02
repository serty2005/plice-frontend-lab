import { FloorPlan, RestaurantSection, RestaurantTable } from '../topology';
import type { LifecycleStatus } from '../../shared/types';

export type FloorPlanFormValues = {
  name: string;
  section_ids: string[];
};

export type FloorPlanUpdateFormValues = FloorPlanFormValues & {
  status: LifecycleStatus;
};

export type TableFormValues = {
  floor_plan_id: string;
  section_id: string;
  name: string;
  seats: number;
  status: LifecycleStatus;
};

export const defaultFloorPlanValues: FloorPlanFormValues = {
  name: '',
  section_ids: [],
};

export const defaultFloorPlanUpdateValues: FloorPlanUpdateFormValues = {
  name: '',
  section_ids: [],
  status: 'published',
};

export const defaultTableValues: TableFormValues = {
  floor_plan_id: '',
  section_id: '',
  name: '',
  seats: 2,
  status: 'published',
};

function normalizeSeats(seats: number) {
  return Math.max(1, Math.floor(Number.isFinite(seats) ? seats : 1));
}

export function buildCreateFloorPlanPayload(values: FloorPlanFormValues) {
  return {
    name: values.name.trim(),
    section_ids: values.section_ids,
  };
}

export function buildUpdateFloorPlanPayload(values: FloorPlanUpdateFormValues) {
  return {
    name: values.name.trim(),
    section_ids: values.section_ids,
    status: values.status,
  };
}

export function buildCreateTablePayload(values: TableFormValues) {
  return {
    section_id: values.section_id,
    name: values.name.trim(),
    seats: normalizeSeats(values.seats),
  };
}

export function buildUpdateTablePayload(values: TableFormValues) {
  return {
    section_id: values.section_id,
    name: values.name.trim(),
    seats: normalizeSeats(values.seats),
    status: values.status,
  };
}

export function toFloorPlanValues(floorPlan: FloorPlan): FloorPlanUpdateFormValues {
  return {
    name: floorPlan.name,
    section_ids: floorPlan.section_ids,
    status: floorPlan.status,
  };
}

export function toTableValues(table: RestaurantTable): TableFormValues {
  return {
    floor_plan_id: table.floor_plan_id,
    section_id: table.section_id,
    name: table.name,
    seats: table.seats,
    status: table.status,
  };
}

/** Возвращает секции зала, включая черновые: стол необходим для их активации. */
export function sectionsForFloorPlan(sections: RestaurantSection[], floorPlanId: string) {
  return sections.filter(section => section.mode === 'hall_section' && !section.is_default && Boolean(floorPlanId) && section.floor_plan_id === floorPlanId);
}

/** Подставляет секцию только при единственном варианте; выбор из нескольких остаётся явным. */
export function onlySectionId(sections: RestaurantSection[], floorPlanId: string) {
 const choices = sectionsForFloorPlan(sections, floorPlanId);
 return choices.length === 1 ? choices[0].id : '';
}
