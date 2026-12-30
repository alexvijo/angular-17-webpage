import { provideServerRendering, withRoutes } from '@angular/ssr';
import { mergeApplicationConfig, ApplicationConfig } from '@angular/core';
import { TranslateLoader } from '@ngx-translate/core';
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';
import { ServerTranslateLoader } from './server-translate.loader';

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    // En el servidor, traducciones desde disco (ver ServerTranslateLoader).
    { provide: TranslateLoader, useClass: ServerTranslateLoader },
  ]
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
