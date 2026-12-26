/** Type de succès, tel que le jeu les répartit. */
export type AchievementKind = 'Victoire' | 'Défi' | 'Duo' | 'Trio' | 'Compagnon' | 'Spécial';
export const ACHIEVEMENT_KINDS: AchievementKind[] = ['Victoire', 'Défi', 'Duo', 'Trio', 'Compagnon', 'Spécial'];

export interface BossAchievement {
  /** `live-ach-<id DofusDB>` : le même identifiant que les succès chargés en direct. */
  id: string;
  name: string;
  kind: AchievementKind;
  tip: string;
}

export interface DungeonBoss {
  id: string;
  name: string;
  /** Identifiant du donjon sur DofusDB. */
  dungeonId: number;
  dungeonName: string;
  level: number;
  zone: string;
  imgUrl: string;
  /** Point à rejoindre : l'entrée, ou l'accès depuis le Monde des Douze si l'entrée est sur une autre carte. */
  entrance: { x: number; y: number; label: string };
  /** Position de l'entrée quand elle se trouve sur une carte séparée. */
  inside?: { x: number; y: number; map: string };
  access: string;
  delockSteps: string[];
  combatStrategy: string[];
  dangerAlerts: string[];
  achievements: BossAchievement[];
}

const RULES = {
  Blitzkrieg: 'Un ennemi attaqué doit mourir avant le début de son tour.',
  'Circulez !': 'Ne pas tenter de retirer de PM aux ennemis.',
  Collant: 'Chaque allié finit son tour collé à un autre allié.',
  Dernier: 'Le boss doit mourir en dernier.',
  Focus: 'Un ennemi attaqué doit mourir avant qu\'on en attaque un autre.',
  Hardi: 'Chaque allié finit son tour collé à un ennemi.',
  Liberté: 'Ne pas tenter de retirer de PM ou de PO aux ennemis.',
  'Mains propres': 'Achever les ennemis sans dégâts directs : poisons, poussée, renvois, pièges, glyphes, runes ou invocations.',
  Misanthrope: 'Aucun allié ne finit son tour collé à un autre allié.',
  Mystique: 'N\'utiliser que des sorts, jamais l\'arme.',
  Premier: 'Le boss doit mourir en premier.',
  Prudent: 'Aucun allié ne finit son tour collé à un ennemi.',
  Statue: 'Chaque allié finit son tour sur la case où il l\'a commencé.',
  Versatile: 'Ne pas utiliser deux fois la même action dans un tour.',
  Zombie: 'Chaque allié utilise exactement 1 PM par tour.',
};

const entry = (id: number, name: string, kind: AchievementKind, tip: string): BossAchievement => ({
  id: `live-ach-${id}`,
  name,
  kind,
  tip,
});
const win = (id: number) => entry(id, 'Victoire', 'Victoire', 'Vaincre le boss dans son donjon.');
const duo = (id: number, turns: number) =>
  entry(id, 'Duo', 'Duo', `2 personnages maximum, en moins de ${turns} tours.`);
const trio = (id: number, turns: number) =>
  entry(id, 'Trio', 'Trio', `3 personnages maximum, en moins de ${turns} tours.`);
const defi = (id: number, name: keyof typeof RULES) => entry(id, name, 'Défi', RULES[name]);
const special = (id: number, name: string, tip: string) => entry(id, name, 'Spécial', tip);
const compagnon = (id: number, companions: string) =>
  entry(id, 'Compagnon', 'Compagnon', `4 personnages minimum, dont un de ces compagnons : ${companions}.`);

// Noms, niveaux, positions et succès sont comparés à DofusDB par scripts/check-data.cjs.
export const DUNGEON_BOSSES: DungeonBoss[] = [
  {
    id: 'crocabulia',
    name: 'Crocabulia',
    dungeonId: 7,
    dungeonName: 'Antre de Crocabulia',
    level: 120,
    zone: 'Sanctuaire des Dragoeufs, Amakna',
    imgUrl: 'https://api.dofusdb.fr/img/monsters/479.png',
    entrance: { x: -4, y: 24, label: 'Kanojedo' },
    inside: { x: -2, y: 25, map: 'Sanctuaire des Dragoeufs' },
    access: 'Entre dans le Kanojedo et parle à Ziho.',
    delockSteps: [
      'Crocabulia n\'est pas invulnérable, mais elle invoque des Coquilles au hasard : ce sont elles qui compliquent le combat.',
      'Tue en priorité la Soigneuse et la Protectrice. Tu peux laisser la Véloce et la Brutale.',
      'Achève les Coquilles à plus de 8 PO pour ne pas prendre leur explosion.',
    ],
    combatStrategy: [
      'Garde Crocabulia pour la fin et nettoie la salle avant.',
      'Tiens-la à distance pendant que tu tues les autres monstres.',
    ],
    dangerAlerts: [
      'Ne finis pas ton tour dans le glyphe rouge de son Souffle.',
    ],
    achievements: [
      win(51),
      duo(526, 20),
      defi(724, 'Statue'),
      defi(725, 'Versatile'),
      special(6196, 'En cassant des œufs', 'Achever chaque coquille avant son troisième tour, sans qu\'un allié prenne de dégâts de leur explosion.'),
    ],
  },
  {
    id: 'comte-harebourg',
    name: 'Comte Harebourg',
    dungeonId: 71,
    dungeonName: 'Donjon du Comte Harebourg',
    level: 200,
    zone: 'Tour de la Clepsydre, Frigost',
    imgUrl: 'https://api.dofusdb.fr/img/monsters/993.png',
    entrance: { x: -59, y: -89, label: 'Haut de la Clepsydre' },
    inside: { x: -59, y: -89, map: 'Château de Harebourg' },
    access: 'Il faut avoir battu Nileza, Missiz Frizz, Klime et Sylargh.',
    delockSteps: [
      'Le Comte est invulnérable. Cet état ne peut sauter que pendant les tours pairs (2, 4, 6…).',
      'Quand tu le frappes en tour pair, il se téléporte à l\'opposé, symétriquement par rapport à toi. S\'il tombe sur la case d\'une autre entité, ils échangent leur place et il devient vulnérable.',
      'En tour impair, c\'est toi qui es téléporté symétriquement autour de lui.',
    ],
    combatStrategy: [
      'Confusion : au début de ton tour, tes sorts sont tournés de 90, 180 ou 270° selon tes PV. L\'angle est affiché dans tes effets.',
      'Joue en ligne ou en diagonale : la rotation est plus facile à lire. Tes invocations ne sont pas touchées.',
      'Tue le Cycloïde en premier. Garde le Comte pour la fin si tu découvres le combat.',
    ],
    dangerAlerts: [
      'Si la case d\'arrivée de la téléportation est impossible (obstacle, bord de carte), toute l\'équipe meurt.',
      'N\'utilise pas une invocation alliée pour l\'échange de place : les alliés à moins de 3 cases du Comte meurent.',
      'Il pose un glyphe au début de son tour : commencer ton tour dedans te tue.',
    ],
    achievements: [
      win(892),
      duo(895, 40),
      defi(893, 'Versatile'),
      defi(894, 'Statue'),
      compagnon(6027, 'Inferno, Styx, Mandrin, Will Killson'),
      special(6238, 'L\'échec n\'est pas une option', 'Les ennemis ne doivent subir aucun dégât de mêlée.'),
    ],
  },
  {
    id: 'dantinea',
    name: 'Dantinéa',
    dungeonId: 99,
    dungeonName: 'Palais de Dantinéa',
    level: 200,
    zone: 'Domaine des Trithons, Profondeurs de Sufokia',
    imgUrl: 'https://api.dofusdb.fr/img/monsters/1321.png',
    entrance: { x: 23, y: 24, label: 'Sufokia' },
    inside: { x: 19, y: 26, map: 'Profondeurs de Sufokia' },
    access: 'Accès par Sufokia [23,24], puis les profondeurs.',
    delockSteps: [
      'Dantinéa n\'est pas invulnérable. Elle invoque un Grokillage par personnage, relié à lui par un numéro.',
      'Tant que ton Grokillage est en vie, tu fais 50 % de dégâts en moins et tu perds 1 PM par tour.',
      'Commence donc par tuer le tien : il a 1 000 PV et ne bouge pas.',
    ],
    combatStrategy: [
      'Une fois les Grokillages morts, le combat redevient classique.',
    ],
    dangerAlerts: [
      'Au début de chaque tour, chaque Grokillage frappe en ligne : ne reste pas aligné avec eux.',
    ],
    achievements: [
      win(1478),
      duo(1481, 40),
      defi(1479, 'Dernier'),
      defi(1480, 'Statue'),
      compagnon(5964, 'Krosmoglob, Korbax, Masse, Chevalier d\'Astrub'),
      special(6247, 'Chasse aux coquillages', 'Chaque Grokillage ne doit être frappé que par le personnage auquel il est relié.'),
    ],
  },
  {
    id: 'capitaine-meno',
    name: 'Capitaine Meno',
    dungeonId: 97,
    dungeonName: 'Vaisseau du Capitaine Meno',
    level: 200,
    zone: 'Ville submergée, Profondeurs de Sufokia',
    imgUrl: 'https://api.dofusdb.fr/img/monsters/1430.png',
    entrance: { x: 23, y: 24, label: 'Sufokia' },
    inside: { x: 24, y: 27, map: 'Profondeurs de Sufokia' },
    access: 'Accès par Sufokia [23,24], puis les profondeurs.',
    delockSteps: [
      'Meno n\'est pas invulnérable, mais il subit 50 % de dégâts en moins pendant tout le combat. Les poisons ne sont pas réduits.',
      'Tes personnages gagnent 20 % de dégâts finaux par tour : le temps joue pour toi si tu survis.',
    ],
    combatStrategy: [
      'Joue la survie : retrait de PM et poussées pour garder les monstres loin.',
      'Place-toi en diagonale.',
    ],
    dangerAlerts: [
      'Les dégâts que les monstres vous infligent soignent Meno.',
      'Dès le tour 2 il invoque 2 monstres par tour (3 si vous êtes 5 ou plus).',
    ],
    achievements: [
      win(1464),
      duo(1467, 40),
      defi(1465, 'Blitzkrieg'),
      defi(1466, 'Prudent'),
      compagnon(5977, 'Riktus fine-lame, Riktus archer, Riktus baroudeur, Riktus ensorceleuse'),
      special(6245, 'Parfum de mutinerie', 'Chaque allié finit son tour en ligne avec un autre allié.'),
    ],
  },
  {
    id: 'koutoulou',
    name: 'Larve de Koutoulou',
    dungeonId: 98,
    dungeonName: 'Temple de Koutoulou',
    level: 200,
    zone: 'Plateau de R\'lyugluglu, Profondeurs de Sufokia',
    imgUrl: 'https://api.dofusdb.fr/img/monsters/1423.png',
    entrance: { x: 23, y: 24, label: 'Sufokia' },
    inside: { x: 27, y: 26, map: 'Profondeurs de Sufokia' },
    access: 'Accès par Sufokia [23,24], puis les profondeurs.',
    delockSteps: [
      'La Larve n\'est pas invulnérable au départ. Chaque coup direct t\'échange de place avec l\'entité la plus proche.',
      'Deux échanges avec le même ennemi dans un tour le rendent invulnérable et te donnent de la Folie. Deux échanges avec le même allié donnent aussi de la Folie.',
      'Tu perds 1 Folie par tour, et frapper un allié en retire une.',
    ],
    combatStrategy: [
      'Tue le Klûtiste, puis le Li-Fo.',
      'Ensuite, reste hors de la ligne de vue du boss et à plus de 6 cases.',
    ],
    dangerAlerts: [
      'À 10 de Folie, tu meurs.',
    ],
    achievements: [
      win(1471),
      duo(1474, 40),
      defi(1472, 'Prudent'),
      defi(1473, 'Hardi'),
      compagnon(6026, 'Inferno, Styx, Mandrin, Will Killson'),
      special(6246, 'Chaises musicales', 'Après son premier tour, chaque ennemi doit échanger de place avec un allié au moins une fois entre deux de ses tours.'),
    ],
  },
  {
    id: 'ilyzaelle',
    name: 'Ilyzaelle',
    dungeonId: 107,
    dungeonName: 'Belvédère d\'Ilyzaelle',
    level: 200,
    zone: 'Caserne du Jour sans fin, Frigost',
    imgUrl: 'https://api.dofusdb.fr/img/monsters/1628.png',
    entrance: { x: -73, y: -76, label: 'Belvédère d\'Ilyzaelle' },
    inside: { x: -73, y: -76, map: 'Château de Harebourg' },
    access: 'Sur Frigost III.',
    delockSteps: [
      'À 75 % puis à 50 % de ses PV, elle se téléporte dans votre camp et reste invulnérable 2 tours.',
      'Elle pose alors un glyphe de taille 3 : +400 % de dégâts et 30 % de dégâts subis en moins pour ceux qui y sont.',
      'Objectif : l\'amener à 50 %, puis survivre 2 tours.',
    ],
    combatStrategy: [
      'Les autres monstres ont +300 % de vitalité : tue-les depuis le glyphe, ou pousse-les dedans (15 000 dégâts).',
      'Elle a 250 de résistance critique : évite un équipement tout critique.',
    ],
    dangerAlerts: [
      'Des renforts arrivent tous les 3 tours.',
      'Prépare vos protections avant de passer sous 75 % ou 50 %.',
    ],
    achievements: [
      win(1623),
      duo(1626, 40),
      defi(1624, 'Liberté'),
      defi(1625, 'Focus'),
      compagnon(5978, 'Riktus fine-lame, Riktus archer, Riktus baroudeur, Riktus ensorceleuse'),
      special(6250, 'Aux portes d\'Externam', 'Achever Ilyzaelle avant la troisième vague de monstres.'),
    ],
  },
  {
    id: 'solar',
    name: 'Solar',
    dungeonId: 109,
    dungeonName: 'Tour de Solar',
    level: 200,
    zone: 'Marches Magmatiques',
    imgUrl: 'https://api.dofusdb.fr/img/monsters/1661.png',
    entrance: { x: -31, y: 15, label: 'Tour de Solar' },
    access: 'Il faut avoir fini « La colère des dieux » pour la zone et « L\'arme fatale » pour le sort Nécronyx.',
    delockSteps: [
      'Solar change d\'état : Aurore (tours 1 à 3), Zénith (4 à 6), Crépuscule (7 à 9), Nadir (à partir du tour 10).',
      'Il n\'est vulnérable que pendant le Nadir.',
      'Nécronyx lui fait sauter un état, une fois par tour : sers-t\'en pour arriver plus vite au Nadir.',
    ],
    combatStrategy: [
      'Lance Nécronyx sur chaque monstre avant de le tuer, et sur Solar avant de l\'achever.',
    ],
    dangerAlerts: [
      'Un ennemi qui meurt sans Nécronyx fait perdre le combat à toute l\'équipe.',
      'Il renvoie les dégâts dans un carré de 1 case autour de lui.',
      'Le glyphe au bord de la carte fait mal.',
    ],
    achievements: [
      win(1634),
      duo(1637, 40),
      defi(1635, 'Versatile'),
      defi(1636, 'Focus'),
      compagnon(5999, 'Kocksis, Kubitus, Kalkanéus, Hectaupe, Hichète'),
      special(6252, 'La mort sait attendre', 'Aucun ennemi sauf Solar ne doit entrer dans l\'état Nécronyx avant sa mort.'),
    ],
  },
  {
    id: 'bethel',
    name: 'Bethel Akarna',
    dungeonId: 108,
    dungeonName: 'Tour de Bethel',
    level: 200,
    zone: 'Épaves Silencieuses, Frigost',
    imgUrl: 'https://api.dofusdb.fr/img/monsters/1670.png',
    entrance: { x: -48, y: -82, label: 'Tour de Bethel' },
    inside: { x: -48, y: -82, map: 'Épaves Silencieuses' },
    access: 'Il faut avoir fini « La colère des dieux » pour la zone et « L\'arme fatale » pour le sort Nécronyx.',
    delockSteps: [
      'Tue le Monolithe : il est invulnérable à distance, seule la mêlée le touche.',
      'Le Dagon des profondeurs passe alors dans votre camp, contrôlé par le joueur le plus proche.',
      'Seul ce Dagon peut blesser Bethel, en mêlée, avec Souffle chaud : protège-le et boost-le. S\'il meurt, il faut retuer un Monolithe.',
    ],
    combatStrategy: [
      'Lance Nécronyx sur chaque monstre avant de le tuer, et sur Bethel. Il le retire au bout de 3 tours : relance-le.',
      'Dès le tour 2, finis ton tour à 6 PO ou moins d\'un monstre.',
    ],
    dangerAlerts: [
      'Bethel doit mourir sous Nécronyx, sinon toute l\'équipe meurt.',
      'Le Monolithe repousse ses voisins et gagne 20 % de ses PV en bouclier à chaque tour.',
      'Après la mort du Monolithe, évite son glyphe en étoile : dégâts Eau, −4 PA et −2 PM.',
    ],
    achievements: [
      win(1641),
      duo(1644, 40),
      defi(1642, 'Mystique'),
      defi(1643, 'Zombie'),
      compagnon(5998, 'Kocksis, Kubitus, Kalkanéus, Hectaupe, Hichète'),
      special(6251, 'La mort sait attendre', 'Aucun ennemi ne doit entrer dans l\'état Nécronyx avant la mort de Bethel.'),
    ],
  },
  {
    id: 'servitude',
    name: 'Servitude',
    dungeonId: 118,
    dungeonName: 'Fers de la Tyrannie',
    level: 200,
    zone: 'Galère de Servitude',
    imgUrl: 'https://api.dofusdb.fr/img/monsters/1958.png',
    entrance: { x: 10, y: -19, label: 'Mine Hable' },
    inside: { x: 4, y: -3, map: 'Galère de Servitude' },
    access: 'Zaap de l\'Arche de Vili [15,-20], accessible par la faille de la Mine Hable [10,-19].',
    delockSteps: [
      'Servitude renvoie 200 % des dégâts, sauf si tu es dans l\'état Traître.',
      'Finis ton tour sur un glyphe blanc pour obtenir Traître 1, puis frappe un allié pour monter l\'état (5 au maximum).',
      'Chaque ligne de dégâts sur Servitude consomme un niveau de Traître.',
    ],
    combatStrategy: [
      'Prépare plusieurs niveaux de Traître avant de la frapper avec tes sorts les plus forts.',
      'Tue vite les Armécréantes.',
    ],
    dangerAlerts: [
      'Elle invoque une Armécréante à chaque tour impair, jusqu\'à 6.',
      'Un coup de trop sans Traître et le renvoi peut te tuer.',
    ],
    achievements: [
      win(2271),
      duo(2274, 40),
      defi(2272, 'Focus'),
      defi(2273, 'Versatile'),
      special(6256, 'Bain de foule', 'Les alliés ne doivent achever aucune Armécréante invoquée.'),
    ],
  },
  {
    id: 'guerre',
    name: 'Guerre',
    dungeonId: 120,
    dungeonName: 'Trône de Sang',
    level: 200,
    zone: 'Blessures de Guerre',
    imgUrl: 'https://api.dofusdb.fr/img/monsters/1985.png',
    entrance: { x: 10, y: -19, label: 'Mine Hable' },
    inside: { x: 4, y: -3, map: 'Blessures de Guerre' },
    access: 'Zaap de l\'Arche de Vili [15,-20], accessible par la faille de la Mine Hable [10,-19].',
    delockSteps: [
      'Guerre est invulnérable tant qu\'il reste d\'autres monstres : tue-les tous d\'abord.',
      'Au tour qui suit la mort du dernier, elle enfourche sa monture et devient vulnérable.',
    ],
    combatStrategy: [
      'Bravoure la lie à un seul personnage pendant 2 tours, tous les 3 tours : lui seul peut la frapper plusieurs fois par tour.',
      'Elle ne peut pas être déplacée : va vers elle, pas l\'inverse.',
    ],
    dangerAlerts: [
      'Si elle est liée à un autre, ton premier coup sur elle te rend Pacifiste.',
      'Elle invoque une arme à chaque tranche de 20 % de PV perdus, avec des dégâts de zone.',
      'Elle érode : finis le combat rapidement.',
    ],
    achievements: [
      win(2264),
      duo(2267, 40),
      defi(2265, 'Zombie'),
      defi(2266, 'Misanthrope'),
      special(6258, 'Arsenal total', 'Les alliés ne doivent ni achever ni déplacer les armes de Guerre.'),
    ],
  },
  {
    id: 'minotot',
    name: 'Minotot',
    dungeonId: 53,
    dungeonName: 'Salle du Minotot',
    level: 160,
    zone: 'Île du Minotoror',
    imgUrl: 'https://api.dofusdb.fr/img/monsters/459.png',
    entrance: { x: -42, y: -17, label: 'Île du Minotoror' },
    inside: { x: -39, y: -11, map: 'Labyrinthe du Minotoror' },
    access: 'Il faut battre le Minotoror avant.',
    delockSteps: [
      'Le Minotot n\'est pas invulnérable. Le danger vient de Destinos, lancé aux tours 4, 7 et 10 : il transforme en tofu et retire 100 PA pendant 3 tours.',
      'Tue-le avant le tour 4, ou reste loin de lui ces tours-là. Destinos peut être désenvoûté.',
    ],
    combatStrategy: [
      'Il est faible à l\'Eau et à l\'Air.',
      'Garde tes distances et désenvoûte son boost Motivatos.',
    ],
    dangerAlerts: [
      'Le retrait de PM et de PO ne marche pas sur lui.',
    ],
    achievements: [
      win(71),
      duo(536, 20),
      defi(744, 'Circulez !'),
      defi(745, 'Premier'),
      special(6213, 'Tofu-phobie', 'Aucun allié ne doit subir Destinos.'),
    ],
  },
  {
    id: 'moon',
    name: 'Moon',
    dungeonId: 92,
    dungeonName: 'Arbre de Moon',
    level: 100,
    zone: 'Jungle Interdite, Île de Moon',
    imgUrl: 'https://api.dofusdb.fr/img/monsters/123.png',
    entrance: { x: 29, y: 6, label: 'Arbre de Moon' },
    access: 'Sur l\'île de Moon.',
    delockSteps: [
      'Moon a 100 % de résistance dans tous les éléments.',
      'Darkli Moon invoque des totems et des glyphes : rouge pour le Feu, vert pour l\'Air, bleu pour l\'Eau, jaune pour la Terre.',
      'Frappe un totem avec son élément, en ligne, pour l\'attirer sur le glyphe de sa couleur : Moon perd ses 100 % dans cet élément.',
    ],
    combatStrategy: [
      'Débloque l\'élément de ton équipe en premier.',
    ],
    dangerAlerts: [
      'Ne frappe pas Darkli Moon : tu échanges ta place avec lui et Moon gagne 100 de puissance.',
    ],
    achievements: [
      win(485),
      duo(513, 20),
      defi(704, 'Versatile'),
      defi(705, 'Statue'),
      compagnon(6016, 'Mirh, Rekto Topi, Traçon, Logram'),
      special(6183, 'Animal totem', 'Les totems de Darkli Moon ne doivent jamais perdre de vie.'),
    ],
  },
  {
    id: 'misere',
    name: 'Misère',
    dungeonId: 119,
    dungeonName: 'Sentence de la Balance',
    level: 200,
    zone: 'Désert de Misère',
    imgUrl: 'https://api.dofusdb.fr/img/monsters/1966.png',
    entrance: { x: 10, y: -19, label: 'Mine Hable' },
    inside: { x: 1, y: 0, map: 'Désert de Misère' },
    access: 'Zaap de l\'Arche de Vili [15,-20], accessible par la faille de la Mine Hable [10,-19].',
    delockSteps: [
      'Pas de délock classique : à 50 % de ses PV, Misère enfourche sa monture, devient invulnérable un tour et gagne 4 PM.',
      'Au début de son tour, elle vole les caractéristiques des monstres dans l\'état Collecte qui sont dans sa ligne de vue : coupe la ligne de vue ou tue-les.',
    ],
    combatStrategy: [
      'Garde de quoi encaisser un tour quand elle passe sous 50 %.',
    ],
    dangerAlerts: [
      'Tenter de lui retirer des PA, PM ou PO lui donne 10 d\'esquive.',
      'Une fois montée, elle ne peut plus être taclée.',
    ],
    achievements: [
      win(2278),
      duo(2281, 40),
      defi(2279, 'Hardi'),
      defi(2280, 'Mains propres'),
      special(6257, 'Abjecte opulence', 'Achever Misère en premier, et la faire entrer dans l\'état Collecte au moins une fois par tour.'),
    ],
  },
  {
    id: 'kabahal',
    name: 'Kabahal',
    dungeonId: 135,
    dungeonName: 'Rituel de Kabahal',
    level: 200,
    zone: 'Pandamonium, Atoll des Possédés',
    imgUrl: 'https://api.dofusdb.fr/img/monsters/2192.png',
    entrance: { x: 43, y: -57, label: 'Rituel de Kabahal' },
    access: 'Sur l\'Atoll des Possédés.',
    delockSteps: [
      'Kabahal est invulnérable en permanence : seuls les Bras Démoniaques le blessent.',
      'Amène-le dans le glyphe d\'un Bras (rayon 3), ou finis ton tour sur un glyphe pour contrôler ce Bras et ses 2 sorts.',
    ],
    combatStrategy: [
      'Tue Eninferno en premier.',
      'Un Pandawa aide beaucoup à le placer.',
      'Commence à le blesser dès le tour 1.',
    ],
    dangerAlerts: [
      'Tes propres sorts ne lui font rien : garde tes PA pour le placement et les autres monstres.',
    ],
    achievements: [
      win(5069),
      duo(5072, 40),
      defi(5070, 'Hardi'),
      defi(5071, 'Mains propres'),
      special(6261, 'Gros Bras', 'Les ennemis ne doivent être achevés que par les Bras Démoniaques.'),
    ],
  },
  {
    id: 'reine-des-voleurs',
    name: 'Reine des Voleurs',
    dungeonId: 83,
    dungeonName: 'Trône de la Cour Sombre',
    level: 200,
    zone: 'Hauts Ténébreux, Srambad',
    imgUrl: 'https://api.dofusdb.fr/img/monsters/1141.png',
    entrance: { x: -22, y: -24, label: 'Tour des Voyageurs' },
    inside: { x: 8, y: -4, map: 'Srambad' },
    access: 'Lance une chasse au portail à la Tour des Voyageurs pour entrer dans Srambad.',
    delockSteps: [
      'La Reine n\'est pas invulnérable, mais elle subit 10 % de dégâts en moins par bombe présente sur le terrain.',
      'Chaque personnage pose une Bonbombe par tour. Quand il en a 2, la première explose et déclenche celles qui sont alignées avec elle.',
      'À partir du tour 4, Brume la rend invisible dans un glyphe noir : elle est toujours sur une des 3 cases du haut du glyphe.',
    ],
    combatStrategy: [
      'Une seule salle, 5 vagues : tue vite chaque vague pour ne pas les cumuler.',
      'Tue les Terristocrates et retire de la PO aux Magouilles.',
      'Place les monstres dans l\'alignement des bombes.',
    ],
    dangerAlerts: [
      'Mort en sursis tue en 6 tours, sauf si une Bonbombe te soigne ou si la Reine meurt avant.',
      'Au corps à corps elle frappe jusqu\'à deux fois par tour, avec 50 % de critique.',
      'Chaque nouvelle vague est invulnérable pendant 1 tour.',
    ],
    achievements: [
      win(1108),
      trio(1116, 80),
      defi(1114, 'Premier'),
      defi(1115, 'Collant'),
      compagnon(5992, 'Grüt, Gobeuf, Turyé, Piggy Paupe'),
      special(6241, 'La vie est une chausse-trappe', 'Aucun allié ne doit être soigné par une Bonbombe bleue.'),
    ],
  },
  {
    id: 'chene-mou',
    name: 'Chêne Mou',
    dungeonId: 10,
    dungeonName: 'Clairière du Chêne Mou',
    level: 140,
    zone: 'Forêt des Abraknydes',
    imgUrl: 'https://api.dofusdb.fr/img/monsters/147.png',
    entrance: { x: -14, y: -13, label: 'Clairière du Chêne Mou' },
    access: 'Parle à Josette Taplane.',
    delockSteps: [
      'Le Chêne Mou n\'est pas invulnérable. Tue d\'abord ses 2 Branches : la soignante et l\'invocatrice.',
      'Pendant ce temps, garde-le loin avec du retrait de PM.',
    ],
    combatStrategy: [
      'Désenvoûte son boost de PO.',
      'Termine-le à l\'Eau ou à l\'Air.',
    ],
    dangerAlerts: [
      'Il attire les personnages alignés avec lui.',
    ],
    achievements: [
      win(53),
      duo(530, 20),
      defi(732, 'Liberté'),
      defi(733, 'Premier'),
      special(6202, 'Enchaînemou', 'Chaque allié (hors invocations statiques) finit son tour en ligne avec un ennemi.'),
    ],
  },
  {
    id: 'royalmouth',
    name: 'Royalmouth',
    dungeonId: 54,
    dungeonName: 'Serre du Royalmouth',
    level: 120,
    zone: 'Champs de glace, Frigost',
    imgUrl: 'https://api.dofusdb.fr/img/monsters/775.png',
    entrance: { x: -84, y: -49, label: 'Serre du Royalmouth' },
    access: 'Dans les Champs de glace.',
    delockSteps: [
      'Le Royalmouth est invulnérable. Pousse-le : il devient vulnérable pendant un tour, mais gagne 4 PM.',
    ],
    combatStrategy: [
      'Il invoque un monstre au tour 1, puis tous les 3 tours. Tue ces monstres : chaque mort lui donne un malus.',
      'Dégage la place derrière lui avant de le pousser.',
    ],
    dangerAlerts: [
      'Ne lui inflige jamais de dégâts de poussée (contre un obstacle ou une entité) : les personnages alignés avec lui meurent et ses alliés sont renforcés.',
    ],
    achievements: [
      win(72),
      duo(523, 20),
      defi(718, 'Mains propres'),
      defi(719, 'Premier'),
      special(6197, 'Parcimonie royale', 'Un allié qui déplace un ennemi ne doit plus le blesser jusqu\'à la fin de son tour.'),
    ],
  },
  {
    id: 'dragon-cochon',
    name: 'Dragon Cochon',
    dungeonId: 6,
    dungeonName: 'Antre du Dragon Cochon',
    level: 100,
    zone: 'Île des Porcos',
    imgUrl: 'https://api.dofusdb.fr/img/monsters/60.png',
    entrance: { x: -1, y: 33, label: 'Île des Porcos (Fwoued)' },
    inside: { x: 5, y: 32, map: 'Labyrinthe du Dragon Cochon' },
    access: 'Parle à Fwoued, puis traverse le labyrinthe jusqu\'au centre. Il faut une clef pour le labyrinthe et une pour l\'antre.',
    delockSteps: [
      'Le Dragon Cochon n\'est pas invulnérable : tue les monstres qui l\'accompagnent, puis lui.',
    ],
    combatStrategy: [
      'Traverse vite les deux premières salles.',
    ],
    dangerAlerts: [
      'Attention au Gaz Méphitique dans les premières salles.',
      'Le Dofus Turquoise ne tombe plus sur lui : il s\'obtient par une suite de quêtes.',
    ],
    achievements: [
      win(22),
      duo(510, 20),
      defi(698, 'Hardi'),
      defi(699, 'Versatile'),
      compagnon(5988, 'Grüt, Gobeuf, Turyé, Piggy Paupe'),
      special(6178, 'Faut pas pousser les cochons dans la confiture d\'orties', 'Aucun allié ne doit recevoir de dégâts de poussée.'),
    ],
  },
  {
    id: 'wa-wabbit',
    name: 'Wa Wabbit',
    dungeonId: 52,
    dungeonName: 'Château du Wa Wabbit',
    level: 60,
    zone: 'Îlot de la Couronne, Île des Wabbits',
    imgUrl: 'https://api.dofusdb.fr/img/monsters/101.png',
    entrance: { x: 24, y: -13, label: 'Château du Wa Wabbit' },
    access: 'Sur l\'Île des Wabbits.',
    delockSteps: [
      'Le Wa Wabbit n\'est pas invulnérable. Il est très résistant et frappe peu : garde-le pour la fin.',
      'Tue le Wo Wabbit, puis les Grand Pa Wabbits.',
    ],
    combatStrategy: [
      'Il est faible à l\'Eau et à l\'Air.',
    ],
    dangerAlerts: [
      'Son coup à distance a 10 % de critique, plus 10 % par Cawotte présente.',
      'Les glyphes de Cawotte empêchent de te soigner.',
    ],
    achievements: [
      win(57),
      duo(501, 20),
      defi(680, 'Hardi'),
      defi(681, 'Blitzkrieg'),
      special(6167, 'Mené à la cawotte', 'Quand une Cawotte Woyale est présente, seul le Wa Wabbit doit subir des dégâts.'),
    ],
  },
  {
    id: 'bouftou-royal',
    name: 'Bouftou Royal',
    dungeonId: 1,
    dungeonName: 'Cour du Bouftou Royal',
    level: 30,
    zone: 'Tainéla, Astrub',
    imgUrl: 'https://api.dofusdb.fr/img/monsters/74.png',
    entrance: { x: 2, y: -34, label: 'Cour du Bouftou Royal' },
    access: 'Près d\'Astrub.',
    delockSteps: [
      'Le Bouftou Royal n\'est pas invulnérable. Il soigne ses alliés à 6 PO ou moins, mais pas lui-même.',
      'Éloigne les autres monstres de lui et tue-les un par un.',
    ],
    combatStrategy: [
      'Il ne frappe qu\'au corps à corps : garde tes distances.',
    ],
    dangerAlerts: [
      'Il recule après avoir frappé : ne le suis pas au milieu des autres.',
    ],
    achievements: [
      win(37),
      duo(490, 20),
      defi(658, 'Prudent'),
      defi(659, 'Blitzkrieg'),
      special(6151, 'Un Mulou dans la Bergerie', 'Les ennemis ne doivent recevoir aucun soin.'),
    ],
  },
];

/** Phrase qui situe l'entrée quand elle n'est pas sur la carte principale. */
export function insideNote(boss: DungeonBoss): string | undefined {
  return boss.inside && `Entrée en [${boss.inside.x},${boss.inside.y}] sur la carte « ${boss.inside.map} ».`;
}

// Anciens défis écrits à la main. Ceux qui n'existent pas en jeu deviennent la victoire sur le boss.
const OLD_ACHIEVEMENTS: Record<string, number> = {
  'croc-duo': 526,
  'croc-blitz': 51,
  'croc-hardi': 51,
  'har-duo': 895,
  'har-statue': 894,
  'har-versatile': 893,
  'dant-duo': 1481,
  'dant-premier': 1478,
  'dant-pusi': 1478,
  'meno-duo': 1467,
  'meno-dernier': 1464,
  'kout-duo': 1474,
  'kout-liberte': 1471,
  'ily-duo': 1626,
  'ily-blitz': 1623,
  'sol-duo': 1637,
  'sol-dernier': 1634,
  'beth-duo': 1644,
  'beth-collant': 1641,
  'serv-duo': 2274,
  'serv-hardi': 2271,
  'gue-duo': 2267,
  'gue-dernier': 2264,
  'mis-duo': 2281,
  'mis-dernier': 2278,
  'tot-duo': 536,
  'tot-premier': 745,
  'moon-duo': 513,
  'moon-pusi': 485,
  'kab-duo': 5072,
  'kab-blitz': 5069,
  'rdv-duo': 1108,
  'rdv-dernier': 1108,
  'cm-duo': 530,
  'cm-pusi': 53,
  'rm-duo': 523,
  'rm-premier': 719,
  'dc-duo': 510,
  'dc-blitz': 22,
  'wa-duo': 501,
  'wa-dernier': 57,
  'br-duo': 490,
  'br-blitz': 659,
};

export function migrateAchievements(ids: string[] | undefined): string[] | undefined {
  if (!ids?.some((id) => id in OLD_ACHIEVEMENTS)) return ids;
  return [...new Set(ids.map((id) => (id in OLD_ACHIEVEMENTS ? `live-ach-${OLD_ACHIEVEMENTS[id]}` : id)))];
}
