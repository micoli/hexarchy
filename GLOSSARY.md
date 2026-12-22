# Glossaire

STR spatial en vue isométrique 3D, jouable sur des lunes ou planètes exotiques, sur grille hexagonale.

## Termes

**Camp** : Un des 2 à 6 participants d'une partie, humains et Bots confondus. Un camp incarne une Faction et possède un QG, des unités et des bâtiments.

**Faction** : Identité jouable d'un camp. Partage le socle commun avec les autres factions et se distingue par une ou plusieurs Capacités signature.

**Socle commun** : Ensemble d'unités et de bâtiments de base identiques pour toutes les Factions (ouvrier, QG, unité de base).

**Capacité signature** : Aptitude spéciale propre à une Faction. Une passive permanente (identité de la Faction) et une ou deux actives, à coût en Cristal et temps de recharge, ciblées sur une Case ou une unité.

**Case** : Cellule hexagonale de la carte. Contient au plus une unité au sol et une unité aérienne, et un seul bâtiment.

**Couche** : Niveau d'une unité sur une Case : sol, air ou souterrain. Certaines attaques ne touchent qu'une Couche.

**Souterrain** : Couche propre aux Fouisseurs. Une unité enterrée est invisible au Brouillard de guerre, non ciblable et ne peut pas attaquer ; elle surgit en embuscade avec un bonus de dégâts. Détectable par une unité détectrice ou en proximité immédiate.

**Raffinerie** : Bâtiment du Socle commun où les Ouvriers déposent Minerai et Cristal, comme au QG ; permet de raccourcir les trajets.

**Caserne** : Bâtiment du Socle commun qui produit les unités.

**Générateur d'énergie** : Bâtiment du Socle commun qui relève le Plafond de population.

**Fantassin** : Unité de base au sol, courte portée.

**Tireur** : Unité de base au sol, portée moyenne.

**Palier technologique** : Un des 3 niveaux de l'arbre technologique court ; débloque unités d'élite et Capacités signature.

**Zone d'influence** : Rayon autour du QG et des bâtiments existants dans lequel un Camp peut construire ; s'étend avec chaque bâtiment.

**Réservation de Case** : Mécanisme de déplacement : une unité ne peut entrer dans une Case de sa Couche déjà occupée ou réservée.

**Terrain** : Type d'une Case (effets sur déplacement, défense et vision).

**Corps céleste** : Lune ou planète exotique sur laquelle se déroule une partie ; un biome dominant, quelques biomes secondaires et un danger environnemental.

**Danger environnemental** : Phénomène propre à un Corps céleste (tempête, radiation, chaleur) qui affecte périodiquement une zone.

**Ressource** : Matière extraite sur des Gisements. Deux types : Minerai et Cristal.

**Minerai** : Ressource de base, sert à produire unités et bâtiments.

**Cristal** : Ressource rare, sert aux Capacités signature, aux améliorations et aux unités d'élite. Gisements situés en zones dangereuses ou centrales.

**Gisement** : Source finie de Ressource située sur une Case.

**Ouvrier** : Unité du Socle commun qui collecte les Ressources.

**QG** : Bâtiment principal d'un Camp. Sa destruction, sans unité de production restante, élimine le Camp. Accepte les dépôts de Ressources des Ouvriers, comme une Raffinerie.

**Brouillard de guerre** : Zone de la carte non visible par un Camp ; la visibilité dépend de la portée de vision de ses unités.

**Stance** : Posture d'une unité de combat. Agressif : poursuit et attaque les ennemis à portée de vision. Défensif : ne tire que sur ce qui entre à portée, sans quitter sa position.

**A-move** : Déplacement qui engage automatiquement tout ennemi rencontré en chemin (touche F puis clic).

**Palier** : Niveau technologique d'un Camp (1 à 3). Monter de Palier se recherche au QG contre Minerai et Cristal ; il débloque unités et bâtiments.

**Élite** : Unité de haut Palier payée en Minerai et Cristal ; chaque Camp en aligne trois au maximum.

**Danger environnemental** : Zone d'environ 4 Cases, annoncée 30 s à l'avance par une Alerte, active ~20 s avec dégâts continus. Sa position vient de la Seed.

**Alerte** : Message ambre du HUD (attaque sur le QG, Danger imminent). L'ambre est réservé aux Alertes.

**Bot** : Camp piloté par la simulation avec les règles d'un Joueur (il ne voit que son Brouillard). Trois difficultés : vitesse d'expansion, agressivité, précision du micro.

**Victoire aux points** : À la fin du temps de partie, le Camp au plus haut score gagne : Cristal extrait 40 %, territoire (Cases de la Zone d'influence) 30 %, unités détruites 20 %, bâtiments complets vivants 10 %. Égalité : pas de vainqueur.

**Tir indirect** : Attaque d'artillerie qui ignore la ligne de vue, avec dégâts de zone et portée minimale.

**Bouclier** : Couche de PV supplémentaire qui se régénère hors combat. Existe au niveau d'une unité et au niveau d'une zone (générateur protégeant les Cases adjacentes). Faible au cinétique, fort à l'explosif.

**Illusion** : Leurre sans dégâts, 1 PV, de durée limitée et coûtant du Cristal. Démasqué au premier coup reçu ou par une unité détectrice proche.

**Durée de partie** : Limite de temps choisie au lancement (5, 10, 20 ou 40 minutes). Pilote un preset complet : taille de la carte, ressources de départ, richesse des Gisements, Palier technologique initial.

**Victoire aux points** : Issue d'une partie dont le temps est écoulé sans QG détruit ; score fondé sur QG vivants, Cristal extrait, unités détruites et territoire.

**Unité d'élite** : Unité débloquée par un Palier technologique, coûte Minerai et Cristal, limitée à environ 3 par Camp. Pas de héros ni de montée en niveau.

**Rally point** : Case de rassemblement vers laquelle une Caserne envoie ses unités produites.

**File de production** : Liste d'attente (5 unités max) d'une Caserne.

**Type de dégâts** : Cinétique, énergie ou explosif.

**Classe d'armure** : Légère, lourde ou bouclier. Une table de multiplicateurs croise Type de dégâts et Classe d'armure.

**Stance** : Comportement d'une unité sans ordre : agressif ou défensif.

**A-move** : Ordre de déplacement qui engage tout ennemi croisé en chemin.

**Tick** : Pas fixe de la simulation (10 par seconde). Toute évolution de l'état du jeu se produit à un Tick.

**Ordre** : Commande donnée à une unité ou un bâtiment, horodatée par Tick (déplacer, attaquer, construire, produire, activer une Capacité signature).

**Seed** : Valeur qui fixe la génération de la carte et le hasard de la simulation.

**Replay** : Enregistrement d'une partie (Seed + Ordres) permettant de la rejouer à l'identique.

**Alerte** : Notification au joueur d'un événement important (attaque sur le QG, Danger environnemental imminent).

**Plafond de population** : Nombre maximal d'unités d'un Camp, relevé par des bâtiments.

## Multijoueur

**Joueur** : Participant à une partie, humain ou Bot.

**Bot** : Joueur piloté par le jeu, avec une difficulté choisie par l'Hôte. Évite : IA.

**Hôte** : Joueur dont le navigateur fait tourner la simulation de toute la partie ; seul à modifier les réglages du Lobby. Il vérifie que chaque Ordre vise les unités de son émetteur.

**Invité** : Joueur humain connecté à l'Hôte.

**Home** : Page d'accueil : nom du joueur, Créer une partie, Rejoindre.

**Code de partie** : Identifiant court, partagé par code, lien ou QR (bouton Inviter), qui permet de rejoindre une partie.

**Lobby** : Modale affichée au-dessus d'une Carte déjà générée avant le début d'une partie. Onglets Joueurs (Faction, couleur, prêt, Bots), Partie (Corps céleste, Seed, Durée, nombre de Camps, difficulté des Bots), Aperçu (Factions et Capacités signature). L'Hôte lance quand tous les humains sont prêts. Seul l'Hôte règle ; les Invités voient.

**Couleur de Camp** : Couleur unique d'un Camp dans une partie. Deux joueurs peuvent jouer la même Faction, jamais la même couleur.

**Away** : Joueur dont la connexion est perdue et dont la place est gardée. Après 60 s de partie, son Camp passe sous un vrai Bot (difficulté normale) ; il reprend la main à son retour. Au Lobby, il quitte simplement la liste.

**Lien de reprise** : Lien personnel ou QR (il contient le jeton de la place) permettant de retrouver sa place depuis n'importe quel appareil ; le partager donne la place, et l'ouvrir ailleurs prend la place de l'ancien appareil.

**Send rate** : Fréquence à laquelle l'Hôte met à jour un Joueur (10, 5 ou 2,5 Instantanés par seconde), réduite vite si sa connexion est lente et regagnée lentement.

**Instantané** : État de la partie envoyé à un Joueur, filtré par son Brouillard de guerre : un Invité ne reçoit ni les unités ni les bâtiments ennemis hors de sa vision. Un Spectateur éliminé reçoit l'état complet.

**Sauvegarde locale** : Copie de la dernière partie que l'Hôte garde sur son appareil (24 h, une par Code de partie) : réglages, roster, jetons et journal des Ordres, d'où il peut la Reprendre.

**Reprise** : L'Hôte relance sa Sauvegarde locale en rejouant ses Ordres ; chaque autre humain, d'abord en Away, retrouve sa place avec son jeton après un compteur « hôte injoignable depuis X s ».

**Spectateur** : Joueur qui regarde sans jouer : arrivé en cours de partie ou au-delà du nombre de Camps max (il rejoint la suivante), ou Camp éliminé (vision complète, canal de chat réservé aux Spectateurs). Ne donne ni Ordre ni Ping.

**Ping** : Marqueur posé sur la carte (bouton ou P puis clic) par un Joueur en vie, visible de tous pendant 5 s.

**Pause** : Arrêt de la simulation, possible en solo uniquement.

## Factions

1. **Aériens** : attaque en vol.
2. **Artilleurs** : artillerie lourde.
3. **Gardiens** : boucliers.
4. **Illusionnistes** : illusions.
5. **Fouisseurs** : mouvement souterrain et embuscade.
6. **Essaim** : unités nombreuses, bon marché, régénération.

**Capacité active** : Capacité signature déclenchée par un Ordre, aux Paliers 2 et 3. Coûte du Cristal, puis se recharge ; cible une Case ou une unité.

**Recharge** : Délai, en Ticks, avant qu'une Capacité active puisse être relancée.

**Détecteur** : Unité ou bâtiment qui révèle les unités enterrées et dissipe les Illusions dans sa portée de détection.

**Embuscade** : Bonus de dégâts du premier tir d'un Fouisseur qui vient de surgir.

**Replay de référence** : Replay versionné dans le dépôt, rejoué en CI avec comparaison du hash final pour détecter toute dérive de la simulation.
