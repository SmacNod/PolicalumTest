import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { provideRouter, RouterOutlet } from '@angular/router';

import { ConversacionService } from '../shared/components/asistente/conversacion.service';
import { AvatarService } from '../shared/services/avatar.service';
import { CajaGateService } from '../shared/services/caja-gate.service';
import { LayoutService } from '../shared/services/layout.service';
import { AuthenticatedLayoutComponent } from './authenticated-layout.component';

describe('AuthenticatedLayoutComponent', () => {
  let fixture: ComponentFixture<AuthenticatedLayoutComponent>;

  beforeEach(async () => {
    TestBed.overrideComponent(AuthenticatedLayoutComponent, {
      set: { imports: [CommonModule, RouterOutlet], schemas: [NO_ERRORS_SCHEMA] },
    });

    await TestBed.configureTestingModule({
      imports: [AuthenticatedLayoutComponent],
      providers: [
        provideRouter([]),
        { provide: ConversacionService, useValue: { actual: () => null } },
        { provide: LayoutService, useValue: { collapsed: () => false, mobileOpen: () => false } },
        { provide: CajaGateService, useValue: { vigilar: () => undefined } },
        { provide: AvatarService, useValue: { cargar: () => undefined } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AuthenticatedLayoutComponent);
    fixture.detectChanges();
  });

  it('does not render a footer on authenticated ERP views', () => {
    expect(fixture.nativeElement.querySelector('app-footer')).toBeNull();
  });

  it('places the main column after the sidebar instead of overlapping it', () => {
    const shell = fixture.nativeElement.querySelector('.app-shell') as HTMLElement;
    const main = fixture.nativeElement.querySelector('.app-main') as HTMLElement;
    expect(getComputedStyle(shell).display).toBe('grid');
    expect(getComputedStyle(main).gridColumn).toBe('2');
  });
});
