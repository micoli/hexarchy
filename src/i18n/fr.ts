export const fr = {
  title: 'Hexarchy',
  language: 'Langue',
  hud: {
    body: 'Corps céleste',
    seed: 'Seed',
    rotateLeft: 'Pivoter à gauche',
    rotateRight: 'Pivoter à droite',
    help: 'Clic gauche ou rectangle : sélectionner · Clic droit : ordonner · WASD : caméra · Q/E : pivoter · Molette : zoom',
    resources: { ore: 'Minerai', crystal: 'Cristal', population: 'Population', time: 'Temps' },
    build: {
      title: 'Construire',
      cost: 'Minerai',
      placing: 'Choisissez une Case libre de la Zone d’influence · clic droit ou Échap : annuler',
    },
    production: {
      title: 'Production',
      queue: 'File',
      empty: 'File vide',
      underConstruction: 'En construction',
      rally: 'Rally point',
      rallyHint: 'Clic droit sur une Case : définir le Rally point',
      noRally: 'Aucun',
      produce: 'Produire',
    },
    selection: {
      title: 'Sélection',
      none: 'Aucune unité sélectionnée',
      workerHint: 'Clic droit sur un Gisement : collecter. Dépôt au QG ou à la Raffinerie la plus proche.',
    },
    reasons: {
      invalid: 'Ordre invalide',
      'tile-occupied': 'Case occupée',
      'out-of-influence': 'Hors de la Zone d’influence',
      'insufficient-resources': 'Ressources insuffisantes',
      'tier-locked': 'Palier technologique insuffisant',
      'queue-full': 'File de production pleine',
      'population-cap': 'Plafond de population atteint',
      'not-built': 'Bâtiment en construction',
    },
  },
  buildings: {
    hq: 'QG',
    refinery: 'Raffinerie',
    barracks: 'Caserne',
    generator: 'Générateur d’énergie',
  },
  units: {
    worker: 'Ouvrier',
    infantry: 'Fantassin',
    shooter: 'Tireur',
  },
  bodies: {
    'cinder-moon': 'Lune de cendre',
  },
}

export type Messages = typeof fr
