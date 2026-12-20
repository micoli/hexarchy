# Sons

Aucun fichier audio n'est distribué : les six effets sont **calculés au démarrage** par `src/audio/synth.ts` (oscillateurs sinus et carrés, bruit pseudo-aléatoire déterministe, enveloppes) à partir des recettes de `src/audio/sounds.ts`, encodés en WAV 16 bits mono 22 050 Hz puis lus par Howler. Ils sont donc originaux, sans licence tierce.

| Effet | Déclencheur | Recette |
| --- | --- | --- |
| `shot` | un tir est visible pendant le Tick | carré descendant 1400 → 300 Hz + bruit bref |
| `explosion` | tir indirect, zone de dégâts, unité détruite sous le feu | bruit long + sinus grave 120 → 35 Hz |
| `alert` | une nouvelle Alerte apparaît | deux notes carrées 880 puis 660 Hz |
| `build` | un bâtiment du Camp est terminé | sinus montant 300 → 520 Hz + claquement |
| `produced` | une unité du Camp sort de production | deux sinus montants |
| `ability` | une Capacité active du Camp est lancée | balayage sinus 200 → 1200 Hz |

Volume et sourdine sont des préférences locales (`localStorage`, clé `hexarchy.audio`), réglables dans le HUD et sur la Home. Pas de musique en v1.
