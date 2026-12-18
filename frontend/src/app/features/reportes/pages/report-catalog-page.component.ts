import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { ToastService } from '../../../shared/services/toast.service';
import {
  filterReportCatalog,
  REPORT_AREAS,
  REPORT_CATALOG,
  ReportArea,
} from '../data-access/report-catalog';

@Component({
  selector: 'app-report-catalog-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, IconComponent],
  templateUrl: './report-catalog-page.component.html',
  styleUrls: ['./report-catalog-page.component.css'],
})
export class ReportCatalogPageComponent {
  searchTerm = '';
  selectedArea: ReportArea | 'Todas' = 'Todas';
  favoritesOnly = false;
  favoriteIds = new Set<string>();

  constructor(private readonly toast: ToastService, private readonly auth: AuthService) {
    this.loadFavorites();
  }

  get areas(): ReportArea[] {
    const role = this.auth.getCurrentUser()?.rol ?? '';
    return REPORT_AREAS.filter((area) => filterReportCatalog('', area, new Set(), false, role).length > 0);
  }

  get totalReports(): number {
    return this.filteredReports.length;
  }

  get filteredReports() {
    const role = this.auth.getCurrentUser()?.rol ?? '';
    return filterReportCatalog(this.searchTerm, this.selectedArea, this.favoriteIds, this.favoritesOnly, role);
  }

  isFavorite(id: string): boolean {
    return this.favoriteIds.has(id);
  }

  toggleFavorite(id: string): void {
    const updated = new Set(this.favoriteIds);
    if (updated.has(id)) updated.delete(id);
    else updated.add(id);

    try {
      localStorage.setItem('policalum-report-favorites', JSON.stringify([...updated]));
      this.favoriteIds = updated;
    } catch {
      this.toast.error('No se pudo guardar el reporte favorito en este navegador.');
    }
  }

  private loadFavorites(): void {
    try {
      const saved = localStorage.getItem('policalum-report-favorites');
      if (!saved) return;
      const parsed: unknown = JSON.parse(saved);
      if (!Array.isArray(parsed) || !parsed.every((value) => typeof value === 'string')) {
        throw new Error('El formato de favoritos no es válido.');
      }
      this.favoriteIds = new Set(parsed);
    } catch {
      this.toast.error('No se pudieron cargar los reportes favoritos guardados.');
    }
  }
}
