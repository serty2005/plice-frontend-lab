import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { useI18n } from '../i18n/I18nProvider';
import { TouchKeyboard } from './TouchKeyboard';
import { useTouchKeyboardContext } from './TouchKeyboardContext';

// Фактическая высота открытой панели публикуется как CSS-переменная на корне документа:
// PosDialog вычитает её из своей доступной высоты, поэтому footer диалога (в том числе
// кнопка подтверждения возврата) остаётся доступным на сенсорном терминале, пока
// клавиатура открыта. Панель по-прежнему самый верхний слой и ничего не знает о диалогах.
const keyboardHeightVariable = '--pos-touch-keyboard-height';

/**
 * Единственная плавающая панель клавиатуры на всё приложение — докается снизу
 * поверх любого открытого PosDialog (z-index выше диалоговых), поэтому modal
 * stacking не требует отдельной логики: панель всегда самый верхний слой.
 * Открывается фокусом на PosTouchInput, закрывается по Escape, по клику вне
 * панели и вне любого touch-keyboard поля, либо кнопкой закрытия в шапке.
 */
export const TouchKeyboardPanel: React.FC = () => {
  const { activeField, closeField } = useTouchKeyboardContext();
  const { t } = useI18n();
  const panelRef = useRef<HTMLDivElement>(null);

  // Высота пересчитывается наблюдателем: simple-keyboard перестраивает раскладку
  // (shift/{lang}/символы) синхронно и меняет высоту панели уже после первого рендера.
  useEffect(() => {
    const panel = panelRef.current;
    const root = document.documentElement;
    if (!activeField || !panel) {
      root.style.removeProperty(keyboardHeightVariable);
      return undefined;
    }
    let focusFrame = 0;
    const publishHeight = () => {
      root.style.setProperty(keyboardHeightVariable, `${Math.round(panel.getBoundingClientRect().height)}px`);
      // После уменьшения viewport редактора держим активное поле над клавиатурой.
      // Прокрутка выполняется после layout, не перехватывает focus и не меняет draft.
      cancelAnimationFrame(focusFrame);
      focusFrame = requestAnimationFrame(() => {
        const field = document.getElementById(activeField.id);
        if (field && document.activeElement === field) field.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      });
    };
    publishHeight();
    const observer = new ResizeObserver(publishHeight);
    observer.observe(panel);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(focusFrame);
      root.style.removeProperty(keyboardHeightVariable);
    };
  }, [activeField]);

  useEffect(() => {
    if (!activeField) return undefined;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeField();
    };
    // Решение «тап был вне клавиатуры» принимается на pointerdown, а исполняется после
    // доставки click. Так закрытие панели (оно меняет доступную высоту диалога через
    // `--pos-touch-keyboard-height`) не двигает нажатый элемент внутри одного тапа:
    // на pointerdown терялся click по кнопке в footer диалога, а на pointerup первый тап
    // по самому полю гасил только что открывшуюся клавиатуру, потому что после reflow
    // под курсором оказывался уже другой элемент.
    let pressedOutside = false;

    // simple-keyboard rebuilds its button DOM synchronously when the layout changes
    // (e.g. {lang}/{shift}), detaching the pressed button before a listener runs —
    // event.target.contains-style checks would see a stale, already-removed node.
    // composedPath() is snapshotted at dispatch time, before any handler can mutate
    // the tree, so it stays reliable regardless of that synchronous rebuild.
    const isInsideKeyboardSurface = (path: EventTarget[]) => {
      if (panelRef.current && path.includes(panelRef.current)) return true;
      return path.some((node) => node instanceof HTMLElement && node.dataset.touchKeyboardField === 'true');
    };
    const onPointerDown = (event: PointerEvent) => {
      pressedOutside = !isInsideKeyboardSurface(event.composedPath());
    };
    const onClick = () => {
      if (!pressedOutside) return;
      pressedOutside = false;
      closeField();
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('click', onClick);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('click', onClick);
    };
  }, [activeField, closeField]);

  if (!activeField) return null;

  return (
    <div
      ref={panelRef}
      id="touch-keyboard-panel"
      className="pos-keyboard-panel fixed inset-x-0 bottom-0 z-[70] border-t border-[var(--pos-border-strong)] bg-[var(--pos-surface-raised)] shadow-2xl select-none"
    >
      <div className="shrink-0 flex items-center justify-between px-4 py-2 border-b border-[var(--pos-border)]">
        <span className="font-sans text-sm font-medium text-[var(--pos-text-muted)] truncate">
          {activeField.label ?? ''}
        </span>
        <button
          type="button"
          id="touch-keyboard-close-btn"
          aria-label={t('common.closeKeyboard')}
          className="inline-flex items-center justify-center gap-2 min-h-12 min-w-12 px-3 border border-[var(--pos-border)] bg-[var(--pos-surface)] text-[var(--pos-text-muted)] hover:text-[var(--pos-text-primary)] hover:bg-[var(--pos-surface-raised)] rounded-[var(--pos-radius-control)] cursor-pointer outline-none focus:ring-2 focus:ring-[var(--pos-focus-ring)]"
          onMouseDown={(event) => event.preventDefault()}
          onClick={closeField}
        >
          <X className="w-4 h-4" />
          <span className="font-sans text-sm font-medium">{t('common.close')}</span>
        </button>
      </div>
      <div className="p-3 w-full max-w-3xl mx-auto min-h-0 overflow-y-auto pos-scrollbar-thin">
        <TouchKeyboard
          kind={activeField.kind}
          value={activeField.value}
          onValueChange={activeField.onValueChange}
          maxLength={activeField.maxLength}
          decimalSeparator={activeField.decimalSeparator}
          showDecimal={activeField.showDecimal}
        />
      </div>
    </div>
  );
};
