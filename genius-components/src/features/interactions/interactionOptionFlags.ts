import type { Interaction, InteractionOption } from '@/shared';
import { setOptionHidden, setOptionRequired } from './interactionModel';

export interface InteractionOptionFlag {
  changeId: string;
  label: string;
  read: (option: InteractionOption) => boolean | undefined;
  set: (interaction: Interaction, name: string, value: boolean) => Interaction;
}

export const INTERACTION_OPTION_FLAGS: InteractionOptionFlag[] = [
  {
    changeId: 'meta.validations.required',
    label: 'Required',
    read: (option) => option.meta.validations?.required,
    set: setOptionRequired,
  },
  {
    changeId: 'meta.hidden',
    label: 'Hidden',
    read: (option) => option.meta.hidden,
    set: setOptionHidden,
  },
];
