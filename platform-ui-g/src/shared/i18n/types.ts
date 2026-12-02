import type { en } from './en';

/** MessageShape повторяет вложенность эталонного словаря, заменяя тексты на string. */
export type MessageShape<T> = { [K in keyof T]: T[K] extends string ? string : MessageShape<T[K]> };

/** Messages — обязательный набор ключей любой локали; лишний или пропущенный ключ ломает компиляцию. */
export type Messages = MessageShape<typeof en>;
