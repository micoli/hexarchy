# Simulation déterministe hébergée par un joueur, en pair-à-pair

Il n'y a pas de serveur de jeu : le navigateur de l'Hôte fait tourner toute la simulation, les Invités s'y connectent via Trystero (même mécanisme que masquerader) et envoient des Ordres. Chaque Invité ne reçoit qu'un instantané filtré par son Brouillard de guerre, donc la position des unités hors de sa vue ne circule pas sur le réseau. Nous acceptons que l'Hôte puisse tricher et que la partie dépende de lui, en échange d'un hébergement statique gratuit et d'un modèle déjà éprouvé.

La simulation est un module TypeScript pur (namespace `sim`), sans dépendance au rendu, au DOM ni à Three.js. Elle avance par Ticks fixes (10 Hz), utilise un PRNG à Seed et n'appelle jamais `Math.random` ni `Date.now`. Elle tourne dans un Web Worker, car un onglet en arrière-plan ralentit les minuteurs du thread principal et gèlerait les Invités dès que l'Hôte change d'onglet. Le rendu (Three.js) et l'interface (React) lisent l'état sur le thread principal et interpolent entre deux Ticks.

Le déterminisme n'est pas exigé par le réseau (pas de lockstep). Il sert aux Replays (Seed + Ordres), aux tests de parties complètes par hash d'état final et à un éventuel multijoueur différent plus tard.

## Alternatives écartées

- Lockstep déterministe (chaque pair simule, seuls les Ordres circulent) : bande passante minimale, mais le Brouillard de guerre ne peut pas être imposé, car chaque pair connaît tout l'état.
- Serveur dédié : autorité propre, mais coût d'hébergement et d'exploitation.
- Simulation sur le thread principal de l'Hôte : évite la sérialisation, mais 6 Camps × ~60 unités risquent de peser sur la frame et l'onglet en arrière-plan gèle la partie.

## Conséquences

- Hôte injoignable : v1 = sauvegarde locale de l'Hôte (IndexedDB, une partie, 24 h) et Reprise. La migration vers un successeur est reportée, car il connaîtrait tout l'état, brouillard compris.
- Un Invité absent garde sa place via son Lien de reprise ; son Camp passe sous Bot après 60 s.
- État à sérialiser vers le thread principal et vers les Invités (deltas filtrés par Camp) ; aucune source de non-déterminisme tolérée dans `sim`.
