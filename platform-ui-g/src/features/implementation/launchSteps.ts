import type { ImplementationStage, ImplementationStageKind, ImplementationStageStatus } from './api';

/** LaunchStepID — пять человеческих шагов экрана прогресса (docs/ui/PLATFORM-UI-REDESIGN-DECISIONS.md, п. 11). */
export type LaunchStepID = 'create' | 'place' | 'install' | 'license' | 'publish';
export type LaunchStepStatus = 'complete' | 'in_progress' | 'pending' | 'blocked';
/** LaunchActor — кто сейчас действует: платформа или клиент (заявка на лицензию). Только подпись, не право. */
export type LaunchActor = 'platform' | 'customer' | 'admin';

export interface LaunchStep {
  id: LaunchStepID;
  status: LaunchStepStatus;
  actor: LaunchActor;
  /** Последнее серверное время наблюдения этапов шага; ETA не вычисляется. */
  observedAt?: string;
  /** Первый незавершённый этап шага — для подписи причины из server evidence. */
  problem?: ImplementationStage;
}

export interface LaunchProgress {
  steps: LaunchStep[];
  completed: number;
  /** Номер текущего шага (1..5) или undefined, если запуск завершён. */
  current?: number;
  finished: boolean;
}

const stepStages: Array<[LaunchStepID, ImplementationStageKind[]]> = [
  ['create', ['organization', 'deployment']],
  ['place', ['host_bootstrap', 'agent_enrollment']],
  ['install', ['release']],
  ['license', ['license']],
  ['publish', ['ingress']],
];

// Лицензию ждёт клиент, пока её нет совсем, она истекла или отозвана; активация — работа платформы.
const customerLicenseEvidence = new Set(['license.intent_required', 'license.expired', 'license.revoked']);

/** stepStatus сводит статусы этапов шага: сбой важнее хода работы, ход работы — ожидания. */
function stepStatus(statuses: ImplementationStageStatus[]): LaunchStepStatus {
  if (statuses.length === 0) return 'pending';
  if (statuses.some((status) => status === 'failed' || status === 'blocked')) return 'blocked';
  if (statuses.every((status) => status === 'complete')) return 'complete';
  if (statuses.some((status) => status === 'in_progress' || status === 'complete')) return 'in_progress';
  return 'pending';
}

function latest(values: Array<string | undefined>): string | undefined {
  return values.filter((value): value is string => !!value).sort((a, b) => Date.parse(b) - Date.parse(a))[0];
}

/** buildLaunchProgress строит пять шагов только из server-owned stages; backup и observability
 * в шаги не входят: они настраиваются после запуска и не блокируют «Открыть Cloud». */
export function buildLaunchProgress(stages: ImplementationStage[], canRequestLicense: boolean): LaunchProgress {
  const steps = stepStages.map(([id, kinds]): LaunchStep => {
    const own = stages.filter((stage) => kinds.includes(stage.kind));
    const status = stepStatus(own.map((stage) => stage.status));
    const problem = own.find((stage) => stage.status !== 'complete');
    let actor: LaunchActor = 'platform';
    if (id === 'license' && status !== 'complete' && problem && customerLicenseEvidence.has(problem.evidenceCode)) actor = canRequestLicense ? 'customer' : 'admin';
    return { id, status, actor, observedAt: latest(own.map((stage) => stage.observedAt)), problem };
  });
  const completed = steps.filter((step) => step.status === 'complete').length;
  const currentIndex = steps.findIndex((step) => step.status !== 'complete');
  return { steps, completed, current: currentIndex === -1 ? undefined : currentIndex + 1, finished: currentIndex === -1 };
}
