import { describe, expect, it } from 'vitest';
import * as productosPage from './productos-page.component';

type CatalogView = 'tabla' | 'tarjetas';
type CatalogViewStateConstructor = new () => {
  view: CatalogView;
  select(view: CatalogView): void;
};

describe('ProductCatalogViewState', () => {
  it('starts with the existing table view and can switch to cards and back', () => {
    const State = (productosPage as unknown as Record<string, unknown>)['ProductCatalogViewState'] as CatalogViewStateConstructor | undefined;

    expect(State).toBeTypeOf('function');
    if (!State) return;

    const state = new State();
    expect(state.view).toBe('tabla');

    state.select('tarjetas');
    expect(state.view).toBe('tarjetas');

    state.select('tabla');
    expect(state.view).toBe('tabla');
  });
});
