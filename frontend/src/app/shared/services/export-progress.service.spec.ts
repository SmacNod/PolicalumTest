import { TestBed } from '@angular/core/testing';
import { ToastService } from './toast.service';
import { ExportProgressService } from './export-progress.service';

describe('ExportProgressService', () => {
  it('keeps a completed export visible and creates a completion notification', () => {
    const toast = { success: vi.fn() };
    TestBed.configureTestingModule({
      providers: [{ provide: ToastService, useValue: toast }],
    });
    const service = TestBed.inject(ExportProgressService);

    service.begin('B001-041.pdf');
    service.update(38);
    expect(service.state().progress).toBe(38);

    service.complete();
    expect(service.state().complete).toBe(true);
    expect(service.state().progress).toBe(100);
    expect(service.state().open).toBe(true);
    expect(toast.success).toHaveBeenCalledWith('Archivo B001-041.pdf generado');
  });
});
