export interface AutoCompleteComponent {
  name: string;
}

export interface AutoCompleteCompletion {
  pos: number;
  text: string;
}

export interface VisitorArg {
  allowTrailingComma?: boolean;
  cidx?: number;
  name?: string;
  snapshot?: number;
}

export interface AutoCompleteQueueItem {
  arg: VisitorArg;
  name: string;
}

export interface AutoCompleteState {
  completions?: AutoCompleteCompletion[];
  pos?: number;
  queue?: AutoCompleteQueueItem[];
}

export interface AutoCompleteStatefulResult {
  completed: string;
  state: AutoCompleteState;
}

export interface AutoCompleterInstance {
  complete: (
    jsx: string,
    prettify?: boolean,
    state?: AutoCompleteState,
  ) => Promise<string | AutoCompleteStatefulResult>;
}
