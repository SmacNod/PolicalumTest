import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, effect, inject, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { filter } from 'rxjs';
import { TokenService } from '../../../services/token.service';
import { QUICK_LINKS } from '../../navigation';
import { QuickLinkUsageService } from '../../quick-link-usage.service';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { RoleAccessService } from '../../../shared/services/role-access.service';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule, IconComponent],
  templateUrl: './navbar.html',
  styleUrls: ['./navbar.css'],
})
export class NavbarComponent implements OnInit {
  links = QUICK_LINKS;
  moreOpen = false;
  private readonly router = inject(Router);
  private readonly tokens = inject(TokenService);
  private readonly usage = inject(QuickLinkUsageService);
  private readonly destroyRef = inject(DestroyRef);
  private lastVisitKey = '';
  private readonly acceso = inject(RoleAccessService);
  private readonly permisos = effect(() => {
    this.acceso.revisiones();
    untracked(() => this.updateForUrl(this.router.url));
  });

  ngOnInit(): void {
    this.updateForUrl(this.router.url);
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((event) => this.updateForUrl(event.urlAfterRedirects));
  }

  toggleMore(): void {
    this.moreOpen = !this.moreOpen;
  }

  closeMore(): void {
    this.moreOpen = false;
  }

  private updateForUrl(url: string): void {
    const userId = this.tokens.getUserId();
    const path = this.quickLinkPath(url);
    const visitKey = userId && path ? `${userId}:${path}` : '';

    if (userId && path && visitKey !== this.lastVisitKey) {
      this.usage.recordVisit(userId, path);
    }

    this.lastVisitKey = visitKey;
    this.links = this.usage.orderLinks(QUICK_LINKS, userId)
      .filter((link) => this.acceso.puedeVer(link.path));
  }

  private quickLinkPath(url: string): string | null {
    const path = url.split(/[?#]/, 1)[0] || '/';
    return QUICK_LINKS.find((link) => path === link.path || path.startsWith(`${link.path}/`))?.path ?? null;
  }
}
