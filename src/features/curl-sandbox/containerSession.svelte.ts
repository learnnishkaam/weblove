export type ContainerStatus = 'idle' | 'starting' | 'active';

export interface ContainerSession {
  readonly status: ContainerStatus;
  readonly requestCount: number;
  activate: () => void;
  setRequestCount: (count: number) => void;
  reset: () => void;
  destroy: () => void;
}

export function createContainerSession(bootDelayMs = 850): ContainerSession {
  let status = $state<ContainerStatus>('idle');
  let requestCount = $state(0);
  let startTimer: ReturnType<typeof setTimeout> | null = null;

  function clearTimer() {
    if (startTimer) {
      clearTimeout(startTimer);
      startTimer = null;
    }
  }

  function activate() {
    if (status !== 'idle') return;

    status = 'starting';
    clearTimer();

    startTimer = setTimeout(() => {
      status = 'active';
      startTimer = null;
    }, bootDelayMs);
  }

  function setRequestCount(count: number) {
    requestCount = count;
  }

  function reset() {
    clearTimer();
    status = 'idle';
    requestCount = 0;
  }

  return {
    get status() {
      return status;
    },
    get requestCount() {
      return requestCount;
    },
    activate,
    setRequestCount,
    reset,
    destroy: clearTimer
  };
}
