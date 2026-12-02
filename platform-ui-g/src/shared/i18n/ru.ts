import type { Messages } from './types';

/** ru — русская локаль; тип Messages требует полного совпадения ключей с en. */
export const ru: Messages = {
  monitoring: {
    title: 'Мониторинг', hint: 'Сохранённые квитанции инцидентов управляемых серверов, не живая лента алертов.',
    coverageUnknown: 'Текущее покрытие мониторинга неизвестно.',
    loading: 'Загрузка квитанций инцидентов…', unavailable: 'Сохранённые квитанции инцидентов недоступны.',
    empty: 'На этой странице нет сохранённых квитанций. Это не подтверждает, что системы исправны.',
    pages: 'Страницы инцидентов', table: 'Сохранённые квитанции инцидентов',
    columns: { binding: 'Организация / Сервер', state: 'Сохранённое состояние', severity: 'Серьёзность', opened: 'Открыт', resolved: 'Разрешён', recorded: 'Принят CP', updated: 'Последнее сохранённое обновление' },
    states: { open: 'Записан как открытый', resolved: 'Записан как разрешённый' },
    severity: { info: 'Информация', warning: 'Предупреждение', critical: 'Критический' },
  },
  operationsFeed: {
    snapshot: 'Страница {page} · Прочитано {time}',
  },
  platformOverview: {
    title: 'Обзор платформы', lead: 'Реестр клиентов и инфраструктуры. Доступность требует отдельного подтверждения.',
    refresh: 'Обновить', loading: 'Загрузка реестра платформы…', unavailable: 'Реестр платформы недоступен. Состояние здоровья не подтверждено.',
    observedAt: 'Наблюдение: {time}', stale: 'Снимок устарел. Обновите данные перед принятием решений.', inventoryOnly: 'Снимок реестра, не проверка здоровья',
    organizations: 'Активные организации', organizationStates: 'Приостановлены: {suspended} · Архивные: {archived}', openClients: 'Открыть клиентов',
    hosts: 'Хосты в эксплуатации', freshAgents: 'Свежие ответы агентов: {count} · Выведены: {retired}', openHosts: 'Открыть инфраструктуру',
    clouds: 'Активные Cloud', cloudStates: 'Обслуживание: {maintenance} · Свежие наблюдения текущей конфигурации: {fresh}',
    coverageTitle: 'Полнота подтверждений', coverageHint: 'Эти источники ещё не подключены к обзору. Отсутствие данных не означает исправность или отсутствие проблем.',
    unknown: 'Неизвестно', operationCounts: 'Операции: в очереди {queued}, выполняются {running}, заблокированы {blocked}. Сохранённая история ошибок: {failed}.',
    coverage: { runtime_health: 'Доступность Cloud и хостов', backups: 'Проверенные копии и восстановление', releases: 'Product / Platform Stable и сборки', test_environments: 'Внутренние тестовые среды', monitoring: 'Инфраструктурные инциденты' },
  },
  platformRegistry: {
    lead: 'Организации клиентов и доступ к их серверам.', filters: 'Статус организации', empty: 'Нет организаций по выбранному фильтру.', back: 'Все организации',
    controls: 'Фильтры организаций', search: 'Название или код организации', find: 'Найти', sort: 'Сортировать по', created: 'Дата создания', order: 'Порядок', ascending: 'По возрастанию', descending: 'По убыванию',
    pageSummary: 'Страница {page} · Показано {count} из {total} подходящих организаций', pages: 'Страницы организаций', previous: 'Назад', next: 'Далее',
    readError: 'Страница недоступна или срок курсора истёк. Обновите список, чтобы вернуться на первую страницу.',
  },
  app: {
    productName: 'Plice',
  },
  nav: {
    mobileLabel: 'Мобильная навигация',
    skipContent: 'Перейти к содержимому',
    organizations: 'Организации',
    managementGroup: 'Инструменты платформы',
    platformGroup: 'Платформа',
    landmarkLabel: 'Основная навигация',
    openMenu: 'Открыть меню',
    closeMenu: 'Закрыть меню',
  },
  shell: {
    language: 'Язык интерфейса',
    languages: { ru: 'Русский', en: 'English', id: 'Bahasa Indonesia' },
    profile: 'Профиль',
    modeTitle: 'Режим платформы',
    modeText: 'Вы работаете от имени платформы. Видны данные всех организаций; действия записываются в аудит.',
  },
  session: {
    loading: 'Проверяем сессию…',
    unavailable: 'Сервис сессий недоступен. Повторите попытку позже.',
    verified: 'Почта подтверждена',
    notVerified: 'Почта не подтверждена',
  },
  organizations: {
    registry: 'Организации',
    loading: 'Загружаем организации…',
    name: 'Название организации',
  },
  organizationStatuses: { active: 'Активна', suspended: 'Приостановлена', archived: 'В архиве' },
  servers: {
    filterAll: 'Все',
  },
  implementation: {
    reload: 'Обновить',
  },
};
