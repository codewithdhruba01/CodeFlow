import type { WebviewToExtensionMessage } from '@codeflow/shared';

interface VsCodeApi {
  postMessage(message: WebviewToExtensionMessage): void;
  getState<T>(): T | undefined;
  setState<T>(state: T): void;
}

declare function acquireVsCodeApi(): VsCodeApi;

let cachedApi: VsCodeApi | null = null;

export function getVsCodeApi(): VsCodeApi {
  if (!cachedApi) {
    if (typeof acquireVsCodeApi === 'function') {
      cachedApi = acquireVsCodeApi();
    } else {
      // Fallback for standalone browser preview
      cachedApi = {
        postMessage: (msg) => console.debug('[CodeFlow mock postMessage]', msg),
        getState: () => undefined,
        setState: () => undefined,
      };
    }
  }
  return cachedApi;
}

export function postToExtension(message: WebviewToExtensionMessage): void {
  getVsCodeApi().postMessage(message);
}
