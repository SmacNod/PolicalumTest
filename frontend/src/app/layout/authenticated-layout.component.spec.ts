import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { provideRouter, RouterOutlet } from '@angular/router';

import { ConversacionService } from '../shared/components/asistente/conversacion.service';
import { AvatarService } from '../shared/services/avatar.service';
import { CajaGateService } from '../shared/services/caja-gate.service';
import { LayoutService } from '../shared/services/layout.service';
import { AuthenticatedLayoutComponent } from './authenticated-layout.component';
import { TemporadaErpService } from '../shared/services/temporada-erp.service';
import { RoleAccessService } from '../shared/services/role-access.service';
import { of } from 'rxjs';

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
        { provide: TemporadaErpService, useValue: { tema: () => null, acento: () => null, intensidad: () => '0%' } },
        { provide: RoleAccessService, useValue: { cargar: () => of({}) } },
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

  it('owns viewport height and keeps the module area as the independent scroll region', () => {
    const shell = fixture.nativeElement.querySelector('.app-shell') as HTMLElement;
    const main = fixture.nativeElement.querySelector('.app-main') as HTMLElement;
    const content = fixture.nativeElement.querySelector('.app-content') as HTMLElement;

    expect(shell.getAttribute('data-app-shell')).toBe('');
    expect(getComputedStyle(shell).height).toBe('100dvh');
    expect(getComputedStyle(shell).overflow).toBe('hidden');
    expect(getComputedStyle(main).minWidth).toBe('0px');
    expect(getComputedStyle(content).overflowY).toBe('auto');
  });
});
