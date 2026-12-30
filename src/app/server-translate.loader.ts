import { TranslateLoader } from '@ngx-translate/core';
import { Observable, of } from 'rxjs';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Loader de traducciones para SSR/prerender.
 *
 * El loader HTTP del navegador pide `./assets/i18n/<lang>.json` relativo al base-href
 * (https://alex-vicente.dev/), así que en el prerender descargaba las traducciones de la
 * versión YA publicada: cada build salía con los textos del despliegue anterior.
 * En el servidor las leemos del disco para que el HTML prerenderizado use las actuales.
 */
export class ServerTranslateLoader implements TranslateLoader {
  getTranslation(lang: string): Observable<Record<string, unknown>> {
    const candidates = [
      join(process.cwd(), 'src', 'assets', 'i18n', `${lang}.json`),
      join(process.cwd(), 'dist', 'alexvijo', 'browser', 'assets', 'i18n', `${lang}.json`),
    ];
    const file = candidates.find((f) => existsSync(f));
    return of(file ? JSON.parse(readFileSync(file, 'utf8')) : {});
  }
}
