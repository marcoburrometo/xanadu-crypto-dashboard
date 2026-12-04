import type { AppStore } from './store';

export function syncTheme(store: AppStore, root: HTMLElement): () => void {
  let brand = store.getState().preferences.brand;
  root.dataset.theme = brand;

  return store.subscribe(() => {
    const current = store.getState().preferences.brand;
    if (current === brand) return;
    brand = current;
    root.dataset.theme = brand;
  });
}
