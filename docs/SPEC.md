# Hexarchy : spécification v1

STR spatial en vue isométrique 3D sur grille hexagonale, 2 à 6 Camps (humains et Bots), jouable dans le navigateur. Les termes sont définis dans [GLOSSARY.md](../GLOSSARY.md), la décision réseau dans [ADR 0001](adr/0001-deterministic-simulation-in-worker.md).

## Vision

Chaque Camp extrait du Minerai et du Cristal sur des Gisements finis pour faire grandir son armée, et affronte les autres sur une lune ou une planète exotique. Une Faction se distingue par ses Capacités signature, pas par un arbre technologique entièrement différent.

## Partie

- **Durée de partie** choisie au lancement : 5, 10, 20 ou 40 minutes. Elle pilote un preset complet : taille de carte, ressources de départ, richesse des Gisements, Palier technologique initial (5 min : Palier 2 débloqué, carte petite, Gisements riches ; 40 min : départ minimal, arbre complet).
- **Victoire** : destruction du QG d'un Camp sans unité de production restante l'élimine. Le dernier Camp en vie gagne. Si le temps est écoulé, Victoire aux points : pondérations (Cristal extrait 40 %, territoire 30 %, unités détruites 20 %, bâtiments 10 %) définies dans `content`. Un Camp éliminé garde son score mais ne peut plus gagner.
- Pas d'alliances. Pause en solo uniquement.

## Carte

- Grille hexagonale, générée par Seed. Taille selon Durée et nombre de Camps (~40×40 pour 2 Camps, ~70×70 pour 6).
- Un **Corps céleste** par partie : un biome dominant, 2-3 secondaires, un **Danger environnemental** (zone d'environ 4 Cases annoncée 30 s avant, active ~20 s, dégâts continus ; position tirée par la Seed). 4 Corps célestes en v1.
- **Terrain** : 4-5 types avec coût de déplacement, bonus de défense et effet sur la vision. Eau infranchissable pour le sol.
- Départs : Camps placés en anneau à distance quasi égale, Gisements équivalents autour de chaque QG ; le reste de la carte est asymétrique.
- **Brouillard de guerre** avec portée de vision par unité.
- Une Case contient au plus une unité au sol, une unité aérienne (et une unité souterraine pour les Fouisseurs) et un bâtiment.

## Économie et construction

- **Minerai** : produit unités et bâtiments. **Cristal** : Capacités signature, améliorations, unités d'élite ; Gisements rares, souvent en zones dangereuses ou centrales.
- Les **Ouvriers** collectent sur les Gisements et déposent à la **Raffinerie** ou au **QG**.
- Construction libre sur toute Case libre de la **Zone d'influence** (QG et bâtiments existants), 1 Case par bâtiment.
- **Socle commun** : QG, Ouvrier, Raffinerie, Caserne, Fantassin, Tireur, Générateur d'énergie. Arbre technologique en 3 Paliers.
- **Plafond de population** ~100, relevé par les Générateurs ; ~30-60 unités actives par Camp en pratique.
- **Production** : file de 5 par Caserne, Rally point, production parallèle.
- **Unités d'élite** : Minerai + Cristal, ~3 par Camp maximum, pas de héros.

## Combat

- PV, armure, portée en Cases. **Couches** sol / air / souterrain ; certaines unités ne touchent qu'une Couche.
- **Types de dégâts** cinétique, énergie, explosif × **Classes d'armure** légère, lourde, bouclier, avec table de multiplicateurs dans `content`.
- **Tir indirect** (artillerie) : dégâts de zone de 1-2 Cases, ignore la ligne de vue, portée minimale.
- **Bouclier** : couche de PV régénérante hors combat, sur une unité ou en zone (générateur, Cases adjacentes). Faible au cinétique, fort à l'explosif.
- **Illusion** : sans dégâts, 1 PV, ~30 s, coût en Cristal ; démasquée au premier coup reçu ou par une unité détectrice proche.
- **Souterrain** : unité enterrée invisible, non ciblable, sans attaque ; surgit avec un bonus de dégâts ; détectable par proximité immédiate ou unité détectrice.

## Déplacement et commandes

- A* sur grille hex, coût par Terrain, **Réservation de Case** à chaque Tick, contournement local, pas de poussée entre unités.
- Commandes v1 : déplacer, attaquer, **A-move**, stop, **Stance** agressif/défensif. Pas de formations ni de patrouille.
- Caméra isométrique à angle fixe, rotation par paliers de 60°, zoom borné. Sélection par rectangle, clic droit pour ordonner, groupes de contrôle Ctrl+1-9. **Ping** sur la carte.

## Factions

Socle commun + une ou plusieurs Capacités signature par Faction : une passive dès le départ, une active au Palier 2, une au Palier 3 (coût en Cristal, recharge, ciblées sur une Case ou une unité). 1-2 unités uniques et 1 bâtiment spécial par Faction.

1. **Aériens** : attaque en vol.
2. **Artilleurs** : artillerie lourde.
3. **Gardiens** : boucliers.
4. **Illusionnistes** : illusions.
5. **Fouisseurs** : mouvement souterrain, embuscade.
6. **Essaim** : unités nombreuses et bon marché, régénération.

## Bots

Règles identiques à celles du joueur (pas de triche), 3 difficultés réglées par paramètres (vitesse d'expansion, agressivité, précision du micro). Comportement par priorités économie → armée → attaque, avec un script de composition d'armée par Faction. Un Camp absent depuis plus de 60 s passe sous Bot.

## Multijoueur et lobby

- Hôte-autoritaire en pair-à-pair via Trystero, sans serveur ([ADR 0001](adr/0001-deterministic-simulation-in-worker.md)). Chaque Invité reçoit un **Instantané** filtré par son Brouillard de guerre, au **Send rate** de sa connexion.
- Simulation à 10 Hz ; un Ordre d'Invité est appliqué au Tick suivant sa réception, avec retour visuel immédiat côté client.
- **Home** : nom, Créer une partie, Rejoindre (code, lien ou QR). Pas de compte.
- Créer ouvre la Carte générée sous la modale **Lobby** : onglets Joueurs (Faction, couleur, prêt, Bots), Partie (Corps céleste, Seed, Durée, nombre de Camps, difficulté des Bots), Aperçu (Factions). Seul l'Hôte règle ; changer Corps céleste ou Seed régénère l'aperçu pour tous. Couleurs uniques, Factions libres.
- **Away** et **Lien de reprise** ; **Sauvegarde locale** de l'Hôte (IndexedDB, 24 h) et **Reprise**. Migration d'hôte reportée en v2.
- Arrivée en cours de partie ou Camp éliminé : **Spectateur** (un éliminé voit toute la carte mais ne peut pas parler aux joueurs en vie). Chat texte global. Voix en v2.

## Architecture

- Un seul package, namespaces distincts : `sim`, `render`, `game`, `content`, `shared` (comme masquerader).
- `sim` : TypeScript pur et déterministe (PRNG à Seed, aucun `Math.random` ni `Date.now`), Ticks fixes à 10 Hz, dans un Web Worker. Budget : < 8 ms par Tick.
- `render` : Three.js, `InstancedMesh`, LOD simple, terrain hex en un seul mesh fusionné, interpolation entre Ticks. Budget : 60 FPS, < 16 ms par frame, 6 Camps × ~60 unités.
- `game` : pont entre simulation, réseau, rendu et interface. Le HUD n'émet des Ordres que via cette couche.
- `content` : stats, coûts, tables de multiplicateurs, pondérations de score, définitions des Factions et des Corps célestes (données, pas de logique).
- Pont vers React : Instantané par Tick pour le rendu, store Zustand à 5 Hz pour l'interface.
- Outillage identique à masquerader : Vite, React, Biome, mise, npm, Storybook (HUD), i18n FR/EN, déploiement statique GitHub Pages, Sentry sans données personnelles, Howler.
- Tests : unitaires (pathfinding, combat, économie) et parties complètes rejouées (Seed + Ordres) comparées par hash d'état final ; Replays de référence en CI.

## Interface

HUD en React superposé au canvas, en HTML/CSS.

- **Style** : holographique façon Jarvis ; fond sombre, bleu/cyan glacé en dominante ; panneaux à cadres fins et coins coupés ; typographie condensée majuscule + monospace pour les micro-données ; barres segmentées, jauges à hachures, bandeaux à chevrons, étiquettes techniques, grands chiffres. L'ambre est réservé aux Alertes. La couleur de Camp n'apparaît que dans des pastilles et sur la minimap.
- **Éléments** : minimap avec brouillard, barre de ressources + population + chrono, panneau de sélection (PV, Bouclier, Capacités actives avec recharge), menu de construction, Alertes (attaque sur le QG, Danger environnemental imminent), chat.

## Son et replays

Effets sonores minimaux (tir, explosion, alerte) via Howler ; musique en v2. **Replay** (Seed + Ordres) en v1 ; sauvegarde de partie en cours en v2 (hors Sauvegarde locale de l'Hôte).

## Jalons

Chaque jalon est jouable et testable seul.

1. Carte hex générée, caméra iso, sélection et déplacement (solo).
2. Économie, construction, production.
3. Réseau : Home, Lobby, Hôte et Invités, Away, Reprise.
4. Combat, Brouillard de guerre, première Faction, premier Bot.
5. Six Factions, Bots complets, Corps célestes, HUD complet, Replay, son.

## Hors v1

Migration d'hôte, voix, musique, sauvegarde de partie en cours, alliances, formations, héros, bâtiments multi-Cases, lockstep.
