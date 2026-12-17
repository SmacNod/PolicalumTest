import { describe, expect, it } from 'vitest';
import { IconComponent } from './icon.component';

describe('IconComponent', () => {
  it('renders a dedicated phone path for customer contact actions', () => {
    const icon = new IconComponent();
    icon.name = 'phone';

    expect(icon.path).not.toBe(new IconComponent().path);
    expect(icon.path).toContain('M22');
  });
});
