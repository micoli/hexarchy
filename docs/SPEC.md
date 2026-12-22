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
- Table de dégâts (jalon 4) : cinétique 125/50/150 %, énergie 100/125/100 %, explosif 100/150/50 % (légère/lourde/bouclier). Les dégâts passent par le Bouclier de zone, puis le Bouclier d'unité, puis la coque (multiplicateur − armure, minimum 1). Un ridge bloque la ligne de vue du tir direct au sol.
- Raccourcis : F = A-move, X = stop, G = bascule de Stance. Recherche de Palier au QG (Minerai + Cristal) ; Élites limitées à 3 par Camp.
- **Illusion** : sans dégâts, 1 PV, ~30 s, coût en Cristal ; démasquée au premier coup reçu ou par une unité détectrice proche.
- **Souterrain** : unité enterrée invisible, non ciblable, sans attaque ; surgit avec un bonus de dégâts ; détectable par proximité immédiate ou unité détectrice.

## Déplacement et commandes

- A* sur grille hex, coût par Terrain, **Réservation de Case** à chaque Tick, contournement local, pas de poussée entre unités.
- Commandes v1 : déplacer, attaquer, **A-move**, stop, **Stance** agressif/défensif. Pas de formations ni de patrouille.
- Caméra isométrique à angle fixe, rotation par paliers de 60°, zoom borné. Une seule grammaire souris et tactile : clic pour sélectionner ou ordonner, glisser pour la caméra, rectangle via le lasso (L), clic droit ou Échap pour annuler. Groupes de contrôle Ctrl+1-9. **Ping** sur la carte.

## Factions

Socle commun + une ou plusieurs Capacités signature par Faction : une passive dès le départ, une active au Palier 2, une au Palier 3 (coût en Cristal, recharge, ciblées sur une Case ou une unité). 1-2 unités uniques et 1 bâtiment spécial par Faction.

| Faction | Passive | Palier 2 | Palier 3 | Unités uniques | Bâtiment spécial |
| --- | --- | --- | --- | --- | --- |
| Aériens | Haute altitude : +33 % de vitesse aérienne | Frappe aérienne (zone r1, énergie, sol + air, 40 Cristal, 30 s) | Vent porteur (célérité r3, 10 s, 60 Cristal, 45 s) | Chasseur d'assaut, Forteresse volante (Couche air) | Piste d'envol |
| Artilleurs | Tube allongé : +1 de portée indirecte | Barrage (zone r2, explosif, 50 Cristal, 35 s) | Frappe orbitale (zone r2, 160, 100 Cristal, 70 s) | Obusier, Canon électrique | Atelier de siège |
| Gardiens | Bouclier de zone | Surcharge de bouclier (r3, +100, 40 Cristal, 35 s) | Rempart (r4, +300, 80 Cristal, 60 s) | Veilleur (Palier 2) | Générateur de bouclier |
| Illusionnistes | Mirage : Illusions 50 % plus longues | Image miroir (cible une unité, 2 copies, 30 Cristal, 25 s) | Légion fantôme (Case, 5 Illusions armées d'un tir, 70 Cristal, 50 s) | Mystificateur, Fantôme (détecteur) | Flèche de mirage (détecteur) |
| Fouisseurs | Embuscade : +50 % de dégâts au surgissement | Secousse (zone r2, cinétique, 40 Cristal, 30 s) | Séisme (zone r3, 90, 90 Cristal, 60 s) | Fouisseur, Dévoreur (Couche souterraine) | Terrier |
| Essaim | Régénération : 1 PV tous les 10 Ticks | Couvée (4 Essaimeurs, 30 Cristal, 30 s) | Mue (soin r3 +80, 60 Cristal, 45 s) | Essaimeur, Cracheur | Ruche (+12 population) |

Toutes les valeurs vivent dans `src/content/abilities.ts`, `units.ts` et `buildings.ts` ; l'équilibrage est approximatif et se règle dans ces tables.

Règles précisées au jalon 5 :
- **Capacités actives** : Ordre `ability` journalisé (emplacement, Case ou unité cible) ; refus `on-cooldown` ou `insufficient-resources` ; recharge visible dans le panneau de sélection. Touches 1 et 2.
- **Couche souterraine** : un Fouisseur enterré (Ordre `burrow`, touche B) occupe sa propre carte de Réservations, est invisible, non ciblable et ne tire pas. Détecté par toute unité ou tout bâtiment à 1 Case ou par un détecteur à portée. Il surgit seul quand un ennemi visible entre dans sa portée d'embuscade ; son premier tir après le surgissement reçoit le bonus d'embuscade.
- **Illusions** : 1 PV, 0 dégât, ~30 s, hors population. Un rival les voit comme de vraies unités (`snapshotFor` masque la nature de l'Illusion) ; le premier coup ou un détecteur proche les dissipe.
- **Filtrage** : `snapshotFor` retire les unités enterrées non détectées par le Camp spectateur et met à zéro les recharges des rivaux.

## Bots

Règles identiques à celles du joueur (pas de triche), 3 difficultés réglées par paramètres (vitesse d'expansion, agressivité, précision du micro). Comportement par priorités économie → armée → attaque, avec un script de composition d'armée par Faction. Un Camp absent depuis plus de 60 s passe sous Bot.

Les Bots utilisent leurs Capacités actives (seuil de cibles et patience selon la difficulté), enterrent les Fouisseurs et bâtissent le bâtiment spécial de leur Faction. Jusqu'à 5 Bots par partie. Ils ne lisent que leur vue (`BotView`), jamais l'état complet.

## Corps célestes

| Corps | Biome dominant | Secondaires | Danger |
| --- | --- | --- | --- |
| Lune de Cendre | Régolithe | Éboulis, Poussière | Orage électrique |
| Dunes de Braise | Poussière | Éboulis, Régolithe | Vague de chaleur |
| Lune Glaciaire | Régolithe (palette glacée) | Poussière, Éboulis | Pluie de météores |
| Monde Toxique | Éboulis | Poussière, Régolithe | Radiation |

Chacun porte sa palette, son fond et sa définition de Danger dans `src/content/celestialBodies.ts`. Choix et Aperçu dans le Lobby ; les Durées de partie s'appliquent à chacun.

## Multijoueur et lobby

- Hôte-autoritaire en pair-à-pair via Trystero, sans serveur ([ADR 0001](adr/0001-deterministic-simulation-in-worker.md)). Chaque Invité reçoit un **Instantané** par Tick au **Send rate** de sa connexion (10, 5 ou 2,5 par seconde, dégradé vite et regagné lentement). `snapshotFor(camp)` (`net/visibility.ts`) filtre par Brouillard : unités et bâtiments ennemis hors vision, Gisements non explorés et Camps adverses sont masqués ; le Spectateur éliminé reçoit tout. Les emplacements de départ sont connus de tous ; fuite connue : le montant des Gisements explorés.
- Simulation à 10 Hz dans un Worker ; un Ordre d'Invité est appliqué au Tick suivant sa réception, avec retour visuel immédiat côté client. L'Hôte vérifie que l'Ordre porte sur des unités ou bâtiments du Camp de l'émetteur, sinon il est rejeté (`invalid`).
- **Home** : nom, Créer une partie, Rejoindre (code, lien ou QR : le QR est un lien d'invitation que l'on ouvre avec l'appareil photo, sans lecteur dans l'application). Pas de compte.
- Créer ouvre la Carte générée sous la modale **Lobby** : onglets Joueurs (Faction, couleur, prêt, Bots), Partie (Corps céleste, Seed, Durée, nombre de Camps max, difficulté des Bots), Aperçu (Factions). Seul l'Hôte règle ; tout réglage modifié remet les Invités en « pas prêt ». Chaque pair génère la Carte depuis les réglages (seule la configuration circule) ; elle est régénérée pour tous quand le Corps céleste, la Seed, la Durée ou le nombre de Joueurs change, car sa taille en dépend. Couleurs de Camp uniques, Factions libres. Le nombre de Camps d'une partie est celui des Joueurs au lancement (au moins 2) ; le maximum plafonne les places, les arrivants au-delà sont Spectateurs. L'Hôte lance quand tous les humains sont prêts et connectés.
- Un Invité est identifié par un jeton propre à l'onglet ; son **Lien de reprise** (`?join=CODE&resume=JETON`, lien ou QR) permet de retrouver sa place depuis un autre appareil, et prend la place de l'ancien appareil (« remplacé »). Recharger l'onglet suffit à revenir.
- **Away** : un Invité déconnecté garde sa place ; au Lobby il quitte simplement la liste. Après 60 s de partie, son Camp passe sous un vrai Bot (Ordre `control` journalisé, refusé côté Invité) et ses Ordres sont ignorés ; il reprend la main à son retour.
- **Sauvegarde locale** de l'Hôte : IndexedDB, une entrée par Code de partie, 24 h, écrite à chaque changement (au plus une fois par seconde) et toutes les 10 s. Elle contient les réglages, le roster, les jetons et le journal des Ordres horodatés par Tick ; la **Reprise** rejoue ce journal (déterminisme) puis relance la partie. Les Invités attendent sur la partie figée avec un compteur « hôte injoignable depuis X s » et retrouvent leur place avec leur jeton, en Away. Migration d'hôte reportée en v2.
- **Spectateur** : un arrivant en cours de partie, ou un Camp éliminé (ni QG ni Caserne), voit toute la carte et parle sur un canal réservé aux Spectateurs ; il ne peut ni donner d'Ordre ni poser de Ping. À « Retour au salon » (Hôte), les Spectateurs reprennent une place. Chat texte global (200 caractères, 50 derniers messages). **Ping** : bouton ou P puis clic, visible de tous 5 s. Voix en v2.

## Architecture

- Un seul package, namespaces distincts : `sim`, `render`, `game`, `content`, `shared` (comme masquerader).
- `sim` : TypeScript pur et déterministe (PRNG à Seed, aucun `Math.random` ni `Date.now`), Ticks fixes à 10 Hz, dans un Web Worker. Budget : < 8 ms par Tick.
- `render` : Three.js, `InstancedMesh`, LOD simple, terrain hex en un seul mesh fusionné, interpolation entre Ticks. Budget : 60 FPS, < 16 ms par frame, 6 Camps × ~60 unités.
- `game` : pont entre simulation, réseau, rendu et interface. Le HUD n'émet des Ordres que via cette couche.
- `content` : stats, coûts, tables de multiplicateurs, pondérations de score, définitions des Factions et des Corps célestes (données, pas de logique).
- `net` : protocole, sessions Hôte et Invité, Lobby, Sauvegarde locale (s'appuie sur `@micoli/p2p-game` pour le transport Trystero, le Send rate et le stockage IndexedDB, comme masquerader). `game` branche la simulation (Worker) et l'interface sur `net`.
- Pont vers React : Instantané par Tick pour le rendu, store Zustand à 5 Hz pour l'interface.
- Outillage identique à masquerader : Vite, React, Biome, mise, npm, Storybook (HUD), i18n FR/EN, déploiement statique GitHub Pages, Sentry sans données personnelles, Howler.
- **PWA** : installable, assets précachés par un service worker (`vite-plugin-pwa`) ; le solo fonctionne hors ligne après un premier chargement, le multijoueur exige le réseau. Une nouvelle version ne s'active qu'après fermeture de tous les onglets, pour ne pas couper une partie.
- Tests : unitaires (pathfinding, combat, économie) et parties complètes rejouées (Seed + Ordres) comparées par hash d'état final ; Replays de référence en CI.

## Interface

HUD en React superposé au canvas, en HTML/CSS.

- **Style** : holographique façon Jarvis ; fond sombre, bleu/cyan glacé en dominante ; panneaux à cadres fins et coins coupés ; typographie condensée majuscule + monospace pour les micro-données ; barres segmentées, jauges à hachures, bandeaux à chevrons, étiquettes techniques, grands chiffres. L'ambre est réservé aux Alertes. La couleur de Camp n'apparaît que dans des pastilles et sur la minimap.
- **Éléments** : minimap avec brouillard, barre de ressources + population + chrono, panneau de sélection (PV, Bouclier, Capacités actives avec recharge), menu de construction, Alertes (attaque sur le QG, Danger environnemental imminent), chat.

## Son et replays

Effets sonores (tir, explosion, alerte, construction, production terminée, capacité) via Howler, sans musique (v2). Les sons sont synthétisés au démarrage, sans fichier : voir `docs/SOUNDS.md`. Volume et sourdine sont des préférences locales.

**Replay** : à la fin d'une partie l'Hôte enregistre Seed, Corps céleste, Camps et Ordres (`ReplayRecord`) dans IndexedDB (20 derniers), listés sur la Home. La lecture rejoue la simulation à x1, x2 ou x4, caméra libre, minimap incluse, et compare le hash final à celui enregistré (message d'intégrité). L'Hôte transmet le Replay à chaque Invité une seule fois dans l'Instantané, à la fin de la partie ; chacun le sauvegarde localement et peut le rejouer. Des Replays de référence (`src/sim/fixtures/replays`, 4 parties couvrant les 6 Factions et les 4 Corps) sont rejoués en CI et leur hash final comparé ; `npm run replays:update` les régénère après un changement volontaire de règles. Sauvegarde de partie en cours en v2.

## Performance

Budgets : < 8 ms par Tick (simulation, Worker), < 16 ms par frame (rendu).

**Simulation, dans le Worker d'un navigateur** (Vite dev, M1 Pro, partie 40 min, 6 Camps dont 5 Bots difficiles, accélérée x6 pour atteindre les grosses armées ; temps de `step()` seul, hors instantané + hash qui ajoutent ~0,4 ms) :

| | moyenne | p95 | pire Tick |
| --- | --- | --- | --- |
| Avant (Seed 1200563292) | jusqu'à 10 ms | 11-12 ms | 17 ms |
| Après (Seed 58859683) | jusqu'à 2,6 ms | 3,2 ms | 6,3 ms |

Les deux parties n'ont pas la même Seed : la comparaison directe est faite en Node, sur un scénario de charge (6 Camps, 60 unités par Camp posées au départ, Palier 3, Bots difficiles, 360 unités ; moyenne / p95 / pire Tick sur les 250 premiers Ticks) : avant 4,9-5,9 / 10-18 / 25-39 ms, après 3,8 / 6,2 / 16 ms (le pire Tick restant est le démarrage à froid du JIT). Les Bots seuls n'alignent que ~13 unités par Camp ; les 60 unités par Camp n'existent que dans ce scénario.

Cause : le profil (`--cpu-prof`) montrait A* (`findPath`, tas binaire) en tête. Une armée ordonnée d'un coup, ou un embouteillage où chaque unité relance sa recherche toutes les 3 Ticks, déclenchait jusqu'à 14 recherches de ~700 expansions par Tick. Correctif : `RULES.pathSearchesPerTick` (8) borne les recherches d'un Tick ; une unité hors budget garde son but (`pathPending`) et cherche au Tick suivant. Réutiliser les tableaux d'A* au lieu de les réallouer n'apportait rien (mesuré, non retenu).

**Rendu** : terrain en un seul maillage fusionné, unités en `InstancedMesh`, 5 appels de dessin et ~42 000 triangles par frame sur une carte de 6 Camps ; le JavaScript d'une frame (mise à jour des instances + soumission) coûte 0,2-0,3 ms, le gestionnaire d'Instantané 0,06-0,3 ms. Le temps GPU n'a pas pu être chronométré : le panneau navigateur intégré plafonne tout canvas WebGL à ~35 images/s (un canvas 2048x1536 qui ne fait que `clear` y donne 33-40 i/s, une page sans WebGL 121 i/s), indépendamment du pixel ratio, du brouillard ou du terrain. Le budget de 16 ms par frame reste donc à confirmer sur un vrai navigateur de bureau.

Lecture d'un Replay mesurée : x1, x2 et x4 avancent de 6, 12 et 24 s de partie en 6 s réelles.

## Équilibrage

Mesure grossière : chaque paire de Factions (15) jouée Bot normal contre Bot normal, Durée 10 min, Seeds 1 à 6, les deux placements, soit 180 parties de 60 par Faction (toutes finies par élimination, ~5 min de jeu en moyenne).

| | Aériens | Artilleurs | Gardiens | Illusionnistes | Fouisseurs | Essaim |
| --- | --- | --- | --- | --- | --- | --- |
| Avant (Seeds 1-2, 20 parties) | 60 % | 55 % | 100 % | 15 % | 60 % | 10 % |
| Après (Seeds 1-6, Cinder Moon) | 60 % | 62 % | 43 % | 43 % | 48 % | 43 % |
| Après (Seeds 1-6, Lune Glaciaire) | 57 % | 58 % | 35 % | 53 % | 52 % | 45 % |

Causes et réglages, tous dans `content` :
- **Gardiens** écrasaient (Veilleur 140 Minerai / 40 Cristal, 120 PV, 80 de Bouclier) : Veilleur à 190 / 70, 105 PV, 55 de Bouclier.
- **Illusionnistes** ne pouvaient rien produire de propre avant la Flèche de mirage et mouraient avant le Mystificateur : le Mystificateur sort aussi de la Caserne, coûte 75 Minerai / 10 Cristal, 100 PV, 11 de dégâts.
- **Essaim** : Essaimeur 33 PV, 6 de dégâts ; Cracheur 65 PV, 6 de dégâts.
- Frein sur les Factions en tête : Chasseur d'assaut 140 Minerai, 80 PV ; Obusier 190 Minerai, 60 PV ; Fouisseur 100 Minerai.

Limites : les Bots ne jouent pas comme des humains (les parties se règlent avant le Palier 3), l'échantillon reste petit (écart de 10 points entre deux Corps célestes) et l'équilibre humain n'a pas été joué. Les Replays de référence ont été régénérés.

## Jalons

Chaque jalon est jouable et testable seul.

1. Carte hex générée, caméra iso, sélection et déplacement (solo).
2. Économie, construction, production.
3. Réseau : Home, Lobby, Hôte et Invités, Away, Reprise.
4. Combat, Brouillard de guerre, première Faction, premier Bot.
5. Six Factions, Bots complets, Corps célestes, HUD complet, Replay, son.

## Hors v1

Migration d'hôte, voix, musique, sauvegarde de partie en cours, alliances, formations, héros, bâtiments multi-Cases, lockstep.
