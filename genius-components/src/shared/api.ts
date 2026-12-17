import type { Interaction } from './interaction';
import type { Widget } from './widget';

export interface CreateWidgetRequest {
  name: string;
}

export type ListWidgetsResponse = Widget[];

export type CreateWidgetResponse = Widget;

export type UpdateWidgetRequest = Widget;

export type UpdateWidgetResponse = Widget;

export interface LintRequest {
  fieldKey: string;
  source: string;
}

export interface LintMessage {
  column?: number;
  endColumn?: number;
  endLine?: number;
  fatal?: boolean;
  line?: number;
  message: string;
  ruleId: string | null;
  severity: 1 | 2;
}

export interface LintResponse {
  messages: LintMessage[];
}

export interface CreateInteractionRequest {
  name: string;
}

export type ListInteractionsResponse = Interaction[];

export type CreateInteractionResponse = Interaction;

export type UpdateInteractionRequest = Interaction;

export type UpdateInteractionResponse = Interaction;
