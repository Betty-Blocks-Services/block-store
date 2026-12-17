export interface ResyncDecisionInput {
  externalValue: string;
  hasPendingWrite: boolean;
  localValue: string;
}

export const shouldAdoptExternalValue = ({
  externalValue,
  hasPendingWrite,
  localValue,
}: ResyncDecisionInput): boolean =>
  !hasPendingWrite && externalValue !== localValue;
