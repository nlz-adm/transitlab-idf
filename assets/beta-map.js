// Lanceur atelier bêta : configuration puis moteur partagé map-core.js.
globalThis.__transitlabMapConfig={beta:true,
  dataCacheDb:'transitlab-beta-data-v1',themeStorage:'transitlab-beta-theme-v1',
  storage:'transitlab-beta-projets-v1'};
await import('./map-core.js?v=14');
