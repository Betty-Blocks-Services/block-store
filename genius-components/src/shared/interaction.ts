export interface InteractionDependency {
  name: string;
}

export interface InteractionOptionValidations {
  required?: boolean;
}

export interface InteractionOptionMeta {
  hidden?: boolean;
  source?: string;
  type: string;
  validations?: InteractionOptionValidations;
}

export interface InteractionOptionDependsOn {
  action: string;
  option: string;
}

export interface InteractionOptionConfiguration {
  allowedKinds?: string[];
  dependsOn?: InteractionOptionDependsOn[];
}

export interface InteractionOption {
  configuration?: InteractionOptionConfiguration;
  info: string;
  label: string;
  meta: InteractionOptionMeta;
  name: string;
}

export interface InteractionArgument {
  option: string;
  type: string;
}

export interface Interaction {
  arguments: InteractionArgument[];
  dependencies?: InteractionDependency[];
  description: string;
  function: string;
  index?: number;
  label: string;
  name: string;
  options: InteractionOption[];
  type: string;
  version: string;
}
