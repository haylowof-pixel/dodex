export type TabId = 'progress' | 'hub' | 'dofus' | 'dungeons' | 'stuffs' | 'hunt' | 'ocre' | 'wanted' | 'profiles' | 'settings';
export type AnyNavTarget = TabId | 'beginner' | 'quests';

export interface ToastState {
  id: number;
  title: string;
  subtitle?: string;
  tone: 'success' | 'warn' | 'info';
}
