import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { environment } from './environments/environment';

void import('@sentry/angular').then((Sentry) => {
  Sentry.init({
    dsn: environment.sentryDsn,
    integrations: [Sentry.browserTracingIntegration()],
    tracesSampleRate: environment.production ? 0.1 : 0,
    tracePropagationTargets: ['localhost', /^https:\/\/evgardens-api\.vercel\.app\/api/],
  });
});

bootstrapApplication(App, appConfig).catch((err) => console.error(err));

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => console.error(err));
  });
}
