import type { TableLayout } from '../topology';

// validateTableLayout проверяет UX bounds той же процентной модели: bounds после
// вращения, precision<=2 и круг с равными сторонами. Backend остаётся authority.
export function validateTableLayout(layout: TableLayout): boolean {
  const values = [layout.x_percent, layout.y_percent, layout.width_percent, layout.height_percent];
  if (values.some(value => !/^\d{1,3}(\.\d{1,2})?$/.test(value))) return false;
  const [x,y,width,height] = values.map(Number);
  if ((layout.shape !== 'circle' && layout.shape !== 'rectangle') || width <= 0 || height <= 0 || !Number.isInteger(layout.rotation_degrees) || layout.rotation_degrees < 0 || layout.rotation_degrees > 359 || (layout.shape === 'circle' && width !== height)) return false;
  const angle = layout.rotation_degrees * Math.PI / 180;
  const boundingWidth = layout.shape === 'circle' ? width : Math.abs(width * Math.cos(angle)) + Math.abs(height * Math.sin(angle));
  const boundingHeight = layout.shape === 'circle' ? height : Math.abs(width * Math.sin(angle)) + Math.abs(height * Math.cos(angle));
  const centerX = x + width / 2; const centerY = y + height / 2; const tolerance = 1e-8;
  return centerX - boundingWidth / 2 >= -tolerance && centerY - boundingHeight / 2 >= -tolerance && centerX + boundingWidth / 2 <= 100 + tolerance && centerY + boundingHeight / 2 <= 100 + tolerance;
}

// moveTableLayout сохраняет decimal strings; неверный шаг не меняет draft.
export function moveTableLayout(layout: TableLayout, dx: number, dy: number, resize = false): TableLayout {
  const x = resize ? 'width_percent' : 'x_percent'; const y = resize ? 'height_percent' : 'y_percent';
  const next = { ...layout, [x]: (Number(layout[x]) + dx).toFixed(2), [y]: (Number(layout[y]) + dy).toFixed(2) };
  // Любая ось keyboard resize меняет диаметр круга, сохраняя равные стороны.
  if (resize && layout.shape === 'circle') {
    next.width_percent = (Number(layout.width_percent) + (dx || dy)).toFixed(2);
    next.height_percent = next.width_percent;
  }
  return validateTableLayout(next) ? next : layout;
}
