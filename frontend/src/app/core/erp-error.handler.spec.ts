import { ErrorHandler } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { ErpErrorHandler } from './erp-error.handler';

describe('ErpErrorHandler', () => {
  it('keeps public login on screen when a background visual error occurs', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: ErrorHandler, useClass: ErpErrorHandler }],
    });
    const router = TestBed.inject(Router);
    const handler = TestBed.inject(ErrorHandler);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    Object.defineProperty(router, 'url', { value: '/login', configurable: true });

    handler.handleError(new Error('WebGL renderer failed'));

    expect(navigate).not.toHaveBeenCalled();
  });

  it('still routes fatal authenticated failures to the server error page', () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: ErrorHandler, useClass: ErpErrorHandler }],
    });
    const router = TestBed.inject(Router);
    const handler = TestBed.inject(ErrorHandler);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    Object.defineProperty(router, 'url', { value: '/modules/ventas', configurable: true });

    handler.handleError(new Error('Unhandled authenticated application failure'));

    expect(navigate).toHaveBeenCalledWith(['/error', '500'], {
      queryParams: { desde: '/modules/ventas' },
    });
  });
});
