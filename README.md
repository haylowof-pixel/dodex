<div align="center">

<img src="docs/dodex-icon.png" alt="Le dragon de DODEX" width="132" />

# DODEX

**Tes guides, ta chasse au trésor et tes fiches de boss, par-dessus Dofus 3.**<br />
Gratuit et open source, pour Windows 10 et 11.

[**Télécharger**](https://github.com/haylowof-pixel/dodex/releases/latest) · [**Voir le site**](https://haylowof-pixel.github.io/dodex/) · [**Signaler un problème**](https://github.com/haylowof-pixel/dodex/issues)

[![Version](https://img.shields.io/github/v/release/haylowof-pixel/dodex?style=flat-square&label=version&labelColor=0b0c0c&color=2fd494)](https://github.com/haylowof-pixel/dodex/releases/latest)
[![Licence MIT](https://img.shields.io/badge/licence-MIT-e2b95f?style=flat-square&labelColor=0b0c0c)](LICENSE)

</div>

<a href="https://haylowof-pixel.github.io/dodex/"><img src="docs/img/en-jeu.jpg" alt="Le HUD de DODEX par-dessus Dofus 3, en taille Normal et Mini" width="100%" /></a>

## Installer

1. Télécharge `DODEX-Setup-2.15.1.exe` depuis la [dernière version](https://github.com/haylowof-pixel/dodex/releases/latest).
2. Lance-le. Windows affiche un avertissement bleu, parce que l'installeur n'a pas de signature payante : clique sur **Informations complémentaires**, puis **Exécuter quand même**.
3. Crée ton personnage, choisis ton objectif, puis ouvre le HUD avec `Alt+H`.

DODEX te prévient ensuite quand une mise à jour sort.

## Le HUD

<table>
<tr>
<td width="33%"><img src="docs/img/hud-guide.webp" alt="Onglet Guide" /></td>
<td width="33%"><img src="docs/img/hud-chasse.webp" alt="Onglet Chasse" /></td>
<td width="33%"><img src="docs/img/hud-boss.webp" alt="Onglet Boss" /></td>
</tr>
</table>

- Il apparaît sur Dofus et se cache quand tu passes sur une autre fenêtre.
- Il rétrécit avec sa fenêtre, sans jamais défiler. Un texte trop long passe en pages.
- `Alt+L` laisse passer tes clics jusqu'au jeu. L'opacité se règle.
- Clique une position : DODEX écrit le `/travel` dans le chat de Dofus. Tu peux couper cet envoi dans les paramètres.

## Les guides

<img src="docs/img/mon-guide.webp" alt="Le guide du Dofus Vulbis" width="100%" />

Dis ce que tu veux faire, DODEX ouvre le bon guide et te montre la suite.

- Les 14 Dofus, la route du niveau 1 à 200, Frigost, Pandala et les alignements.
- 1 998 quêtes, avec leurs étapes, leurs positions et leurs captures.
- 187 guides Ganymède et Tougli, et les tiens.
- La progression est gardée à part pour chaque personnage.

## Les donjons

<img src="docs/img/donjons.webp" alt="La fiche du boss Merkator" width="100%" />

142 donjons : résistances, points de vie, PA, PM, mécaniques, succès, butin, recette de la clé et quêtes à prendre avant d'entrer.

## L'équipement

<img src="docs/img/atelier.webp" alt="L'atelier 3D" width="100%" />

- Les 20 classes en 3D, avec tes couleurs et 1 899 apparences.
- Des stuffs du niveau 30 au niveau 200, avec leurs vraies stats, et un créateur relié à DofusDB.
- L'import depuis DofusBook, le comparateur, le Poutch et le puits de forgemagie.

## Les thèmes

<table>
<tr>
<td width="50%"><img src="docs/img/theme-noir-dofus.webp" alt="Noir Dofus" /></td>
<td width="50%"><img src="docs/img/theme-frigost-glacier.webp" alt="Glacier Frigost" /></td>
</tr>
<tr>
<td><img src="docs/img/theme-amber-vulbis.webp" alt="Flamme Vulbis" /></td>
<td><img src="docs/img/themes.webp" alt="Le créateur de thème" /></td>
</tr>
</table>

Six thèmes, et un créateur : trois couleurs, une ambiance, et un code à partager.

## Et aussi

| | |
| :--- | :--- |
| **Chasse au trésor** | Direction, indice, position. Mode Phorreur et zaap le plus proche. |
| **Éternelle Moisson** | Les 286 archimonstres, tes manquants et tes doublons à échanger. |
| **Avis de recherche** | 82 cibles avec leur zone, leur position et leur récompense. |
| **Almanax** | L'offrande du jour et les six suivantes. |
| **Panier HDV** | Les ressources d'un craft, d'une clé ou de l'Almanax, réunies. |
| **Oracle** | Une IA gratuite qui tourne sur ton PC (2,9 Go, une seule fois) et cherche dans les guides avant de répondre. Tu peux aussi brancher ChatGPT, Gemini ou Ollama. |
| **Compte Discord** | Facultatif, pour retrouver ta progression sur un autre PC. [Ce qui est enregistré](https://haylowof-pixel.github.io/dodex/confidentialite.html). |

## Raccourcis

| Touches | Action |
| :--- | :--- |
| `Alt+H` | Ouvrir ou fermer le HUD |
| `Alt+L` | Laisser passer les clics à travers le HUD |
| `Ctrl+K` | Chercher une quête, un boss, un objet, une position |
| `Alt+1` à `Alt+8` | Changer d'écran |
| `Alt+S` | Ouvrir un guide ou la chasse à côté de l'écran en cours |
| `Alt+F` | Plein écran, sans menu |
| `Alt+B` | Replier le menu |

## Développer

Il faut Windows et Node.js 20 ou plus.

```bash
git clone https://github.com/haylowof-pixel/dodex.git
cd dodex
npm install
npm run dev
```

| Commande | Effet |
| :--- | :--- |
| `npm test` | Lance les tests |
| `npm run check:data` | Vérifie les positions, les quêtes, les donjons et les objets |
| `npm run dist:win` | Fabrique l'installeur dans `release/` |

Les modèles 3D (`public/d3-assets/`, 1,9 Go) ne sont pas dans le dépôt. Ils sont dans l'installeur. Pour publier, joins l'installeur et le fichier `dodex-web-<empreinte>.zip` de la même compilation, sans les renommer.

React 18, TypeScript, Vite 6, Electron 33. Rendu 3D par `d3-ts-renderer`. La connexion Discord est décrite dans [docs/COMPTES-DISCORD.md](docs/COMPTES-DISCORD.md).

## Crédits

DODEX est un projet de joueurs, sans lien avec Ankama. Dofus, ses noms, ses images et ses marques appartiennent à Ankama Games.

Données issues de DofusDB, utilisation soumise à la [LPNC-IA 1.0](https://api.dofusdb.fr/). Almanax : [Dofusdu](https://dofusdu.de). Guides : Dofus pour les Noobs, Ganymède et Tougli. Merci à [MoonEyes](https://github.com/haylowof-pixel/dodex/pulls?q=is%3Apr+is%3Amerged) pour ses contributions.

Le code est sous licence [MIT](LICENSE).
