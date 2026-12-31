import { Layers, Wand2, Users, Shirt, Scale, Crosshair } from 'lucide-react';
import { Flame } from './DofusGlyphs';
import { DOFUS_UI_ICONS as icons } from '../data/uiIcons';
import type { GuidesSubSection } from './GuidesHubView';
import type { StudioTab } from './StuffsView';
import type { Choice } from './EclipseNav';

export const workshop: Choice<StudioTab>[] = [
  { id:'browse', label:'Catalogue', icon:<Layers size={15}/> },
  { id:'meta', label:'Équipement 3D', icon:<Flame size={15}/> },
  { id:'creator', label:'Créer un build', icon:<Wand2 size={15}/> },
  { id:'showroom', label:'Apparence', detail:'Apparats et couleurs', icon:<Shirt size={18}/> },
  { id:'catalog', label:'Communauté', icon:<Users size={15}/> },
  { id:'compare', label:'Comparateur', detail:'Comparer deux builds', icon:<Scale size={18}/> },
  { id:'poutch', label:'Poutch DPS', detail:'Tester les dégâts', icon:<Crosshair size={18}/> },
];
export const guides: Choice<GuidesSubSection>[] = [
  {id:'active',label:'Mon guide',icon:<img src={icons.guidesDofus} alt=""/>},
  {id:'library',label:'Choisir un guide',icon:<img src={icons.beginnerManual} alt=""/>},
  {id:'all-quests',label:'Quêtes',icon:<img src={icons.questsScroll} alt=""/>},
  {id:'ocre',label:'Dofus Ocre',icon:<img src={icons.dofusOcre} alt=""/>},
];
/** L'onglet où se range une rubrique : tout ce qui sert à choisir est dans « Choisir un guide ». */
export const guidesTab = (s: GuidesSubSection) => guides.find((g) => g.id === s) ?? guides[1];
