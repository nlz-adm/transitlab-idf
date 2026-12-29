// Lanceur carte principale : configuration puis moteur partagé map-core.js.
globalThis.__transitlabMapConfig={beta:false,
  dataCacheDb:'transitlab-data-vnext',themeStorage:'idf-map-theme-v1',
  storage:'idf-hypothetical-metro-lines-v1'};
await import('./map-core.js?v=14');
