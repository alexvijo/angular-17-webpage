import { Injectable, inject, PLATFORM_ID } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { isPlatformBrowser } from '@angular/common';
import { firstValueFrom } from 'rxjs';
import { VISIT_STATS_RECIPIENT } from './visit-stats.config';

interface CountApiResponse {
  value: number;
}

@Injectable({ providedIn: 'root' })
export class VisitStatsMailService {
  private http = inject(HttpClient);
  private platformId = inject(PLATFORM_ID);

  // Aviso por email de cada visita (FormSubmit, gratuito). La primera vez envia un correo de activacion que hay que confirmar.
  private readonly recipientEmail = VISIT_STATS_RECIPIENT;
  private readonly countApiNamespace = 'alex-vicente-dev';
  private readonly throttleHours = 1;

  async trackVisitAndSendStats(): Promise<void> {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    if (!this.recipientEmail || this.isThrottled()) {
      return;
    }

    try {
      const now = new Date();
      const dateKey = now.toISOString().slice(0, 10);
      // El contador es opcional: si falla, el aviso se envia igualmente.
      const [total, today] = await Promise.all([
        this.hitCounter('visits-total').catch(() => null),
        this.hitCounter(`visits-${dateKey}`).catch(() => null),
      ]);

      const path = window.location.pathname;
      const language = document.documentElement.lang || 'es';
      const timestamp = now.toISOString();

      await this.sendEmail({
        totalVisits: total,
        todayVisits: today,
        path,
        language,
        timestamp,
        ...this.visitorInfo(),
      });

      localStorage.setItem('visit-stats-last-mail-ts', Date.now().toString());
    } catch {
      // Silencioso: nunca bloquea la carga de la web por un error de telemetria.
    }
  }

  private async hitCounter(key: string): Promise<number> {
    const url = `https://api.countapi.xyz/hit/${this.countApiNamespace}/${key}`;
    const response = await firstValueFrom(this.http.get<CountApiResponse>(url));
    return response.value;
  }

  private async sendEmail(data: {
    totalVisits: number | null;
    todayVisits: number | null;
    path: string;
    language: string;
    timestamp: string;
    [key: string]: string | number | null;
  }): Promise<void> {
    const url = `https://formsubmit.co/ajax/${encodeURIComponent(this.recipientEmail)}`;

    const body = {
      _subject: 'Estadisticas sencillas de visitas - alex-vicente.dev',
      _template: 'table',
      _captcha: 'false',
      pagina: data.path,
      idioma: data.language,
      visitas_hoy: data.todayVisits ?? 'n/d',
      visitas_totales: data.totalVisits ?? 'n/d',
      fecha_iso: data.timestamp,
      origen: data['origen'],
      idioma_navegador: data['idioma_navegador'],
      zona_horaria: data['zona_horaria'],
      pantalla: data['pantalla'],
      dispositivo: data['dispositivo'],
      navegador: data['navegador'],
    };

    await firstValueFrom(this.http.post(url, body));
  }

  // Datos no identificativos: no se recoge IP ni nada que identifique a la persona.
  private visitorInfo(): Record<string, string> {
    const ua = navigator.userAgent;
    const browser = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera'
      : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome'
      : /Safari\//.test(ua) ? 'Safari' : 'Otro';
    return {
      origen: document.referrer || 'directo',
      idioma_navegador: navigator.language,
      zona_horaria: Intl.DateTimeFormat().resolvedOptions().timeZone,
      pantalla: `${screen.width}x${screen.height}`,
      dispositivo: /Mobi|Android|iPhone/i.test(ua) ? 'movil' : 'escritorio',
      navegador: browser,
    };
  }

  private isThrottled(): boolean {
    const last = localStorage.getItem('visit-stats-last-mail-ts');
    if (!last) {
      return false;
    }

    const elapsed = Date.now() - Number(last);
    return elapsed < this.throttleHours * 60 * 60 * 1000;
  }
}
