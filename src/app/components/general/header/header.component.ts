import { ChangeDetectionStrategy, Component, HostListener, OnInit, ViewChild, PLATFORM_ID, inject } from '@angular/core';
import { FormControl } from '@angular/forms';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { Language, LanguageService } from '../../../services/language.service';
import { TranslateModule} from '@ngx-translate/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { NgbDropdown, NgbModule, NgbNavModule } from '@ng-bootstrap/ng-bootstrap';
import { filter } from 'rxjs';

@Component({
    selector: 'app-header',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [TranslateModule, CommonModule, NgbModule, NgbNavModule, RouterModule],
    templateUrl: './header.component.html',
    styleUrl: './header.component.scss'
})
export class HeaderComponent implements OnInit {

  responsiveMenuVisible: Boolean = false;
  pageYPosition: number | undefined;
  languageFormControl: FormControl= new FormControl();
  cvName: string = "";
  activePage: string = '';
  christmas = false;
  // Copos de nieve: posición, tamaño, duración y retardo pseudoaleatorios pero estables
  snowflakes = Array.from({ length: 40 }, (_, i) => ({
    left: (i * 37) % 100,
    size: 2 + ((i * 7) % 5),
    duration: 22 + ((i * 5) % 16),
    delay: -((i * 7) % 36),
    drift: ((i * 11) % 40) - 20,
    opacity: 0.25 + ((i * 13) % 5) / 12
  }));
  private platformId = inject(PLATFORM_ID);

  @ViewChild('myDropdown') myDropdown!: NgbDropdown;

  constructor(
    private router: Router,
    public languageService: LanguageService
  ) { }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      // Decoración navideña: del 19 de diciembre al 6 de enero (ambos incluidos)
      const now = new Date();
      const m = now.getMonth(), d = now.getDate();
      this.christmas = (m === 11 && d >= 19) || (m === 0 && d <= 6);
    }
    this.languageFormControl.setValue(this.languageService.getLanguage(), { emitEvent: false });
    this.updateActivePage();

    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => this.updateActivePage());
  }

  private updateActivePage(): void {
    this.activePage = this.getCurrentPathSegments()[1] || 'inicio';
  }

  isActivePage(page: string): boolean {
    return this.activePage === page;
  }

  navigateTo(page: string) {
    const language = this.getCurrentLanguage();
    this.router.navigate(['/', language, page]);
    this.responsiveMenuVisible = false;
  }

  private getCurrentLanguage(): Language {
    return (this.languageFormControl.value as Language) || this.languageService.getLanguage();
  }

  private getCurrentPathSegments(): string[] {
    return this.router.url.split('?')[0].split('#')[0].split('/').filter(Boolean);
  }

  @HostListener('window:scroll', ['getScrollPosition($event)'])
    getScrollPosition(event: any) {
        this.pageYPosition = window.scrollY;
    }

    setLanguage(language: Language) {
      this.languageService.setLanguage(language);
      this.languageFormControl.setValue(language, { emitEvent: false });

      const currentSegments = this.getCurrentPathSegments();
      if (currentSegments.length === 0) {
        this.router.navigate(['/', language, 'inicio']);
      } else {
        currentSegments[0] = language;
        this.router.navigate(['/', ...currentSegments]);
      }

      if (this.myDropdown) {
        this.myDropdown.close();
      }
    }
}
