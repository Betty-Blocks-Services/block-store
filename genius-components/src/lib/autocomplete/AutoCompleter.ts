import prettier from 'prettier';
import parserBabel from 'prettier/plugins/babel';
import pluginEstree from 'prettier/plugins/estree';

import { createLoopDetector } from './loopDetector';
import type {
  AutoCompleteComponent,
  AutoCompleteState,
  AutoCompleteStatefulResult,
  AutoCompleterInstance,
  VisitorArg,
} from './types';

const ADVANCE = Symbol('ADVANCE');
const STOP = Symbol('STOP');

type VisitorResult = typeof ADVANCE | typeof STOP | string | null | undefined;
type Visitor = (arg: VisitorArg) => VisitorResult;

export const AutoCompleter = (
  components: AutoCompleteComponent[] = [],
): AutoCompleterInstance => {
  const componentNames = components.map(({ name }) => name);
  const log: (...args: unknown[]) => void = () => {};

  return {
    async complete(
      jsx: string,
      prettify?: boolean,
      state?: AutoCompleteState,
    ): Promise<string | AutoCompleteStatefulResult> {
      const stateGiven = Boolean(state);

      state ??= {};
      state.pos ??= 0;
      state.completions ??= [];
      state.queue ??= [];

      let pos = state.pos;
      const completions = [...state.completions];
      const queue = [...state.queue];

      const code = jsx
        .replace(/[\n\r\t]/gm, ' ')
        .replaceAll(
          /(["'])([\w\d\s]+)\1(#[A-Fa-f0-9]{6})\1/g,
          (m, q, pre, hex) => {
            console.warn('[WARNING] Malformed HEX color code found:', m);
            return `${q}${pre} ${hex}${q}`;
          },
        );

      let abort = false;
      const loopDetector = createLoopDetector();

      const logState = (label: string): void => {
        const { pos, completions, queue } = state;

        log(`${label} state:`);
        log(' * Pos:', pos);
        log(' * Read:', code.slice(0, pos));
        log(' * Completions:', JSON.stringify(completions));
        log(' * Queue:', JSON.stringify(queue));
      };

      const eof = (): boolean => pos >= code.length;
      const read = (): string => code.slice(0, pos);
      const remaining = (): string => code.slice(pos);

      const record = (): void => {
        if (abort) return;
        state.pos = pos;
        state.completions = [...completions];
        state.queue = [...queue];
        logState('Record');
      };

      const advance = (
        pattern: RegExp | string = /./,
        cidx?: number,
      ): string | null => {
        loopDetector.check(pos, code.slice(pos, pos + 1));

        const regExp =
          typeof pattern === 'string'
            ? new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
            : pattern;

        const match = remaining().match(new RegExp(regExp.source, 'i'));

        if (match?.index === 0) {
          pos += match[0].length;
          pos += remaining().match(/^\s+/)?.[0].length ?? 0;
          if (cidx !== undefined) {
            complete('', { cidx });
          }
          return match[0];
        }

        return null;
      };

      const peek = (pattern: RegExp | string = /./): string | null => {
        const currentPos = pos;
        const result = advance(pattern);
        pos = currentPos;
        return result;
      };

      const rewind = (pattern: string, delta = 0): number =>
        (pos = read().lastIndexOf(pattern) + delta);

      const visit = (
        name: string,
        arg: VisitorArg = {},
      ): typeof ADVANCE | typeof STOP | undefined => {
        if (abort || eof() || !name) return undefined;

        record();
        log('[VISIT]', name, JSON.stringify(peek(/........./)));
        const result = VISITORS[name](arg) ?? STOP;

        if (result === STOP) {
          if (arg.snapshot) {
            pos = arg.snapshot;
          }
          abort = true;
          log('[ABORT]', name, arg);
          return result;
        }

        return ADVANCE;
      };

      const complete = (
        text: string,
        { cidx, pos: position }: { cidx?: number; pos?: number } = {},
      ): number | undefined => {
        if (cidx !== undefined) {
          completions[cidx].text = text;
          return undefined;
        }
        completions.push({ pos: position ?? pos, text });
        return completions.length - 1;
      };

      const parse = (
        arg: VisitorArg = {},
      ): typeof ADVANCE | typeof STOP | undefined => {
        advance(/\s*/);

        if (!abort && !eof()) {
          log('[PARSE]', JSON.stringify(peek()));

          switch (peek()) {
            case '<':
              return visit('ELEMENT', arg);
            case '[':
              return visit('ARRAY', arg);
            case '{':
              return visit('OBJECT', arg);
            case '"':
            case "'":
            case '`':
              return visit('STRING', arg);
            case '-':
            case '0':
            case '1':
            case '2':
            case '3':
            case '4':
            case '5':
            case '6':
            case '7':
            case '8':
            case '9':
              return visit('NUMBER', arg);
          }

          return visit('LITERAL', arg);
        }
        return undefined;
      };

      const VISITORS: Record<string, Visitor> = {
        ANY: parse,
        ELEMENT: () => {
          if (!advance('<')) return undefined;

          const tag = advance(/[^\s}/>]+/);
          const name = componentNames.length
            ? componentNames.includes(tag ?? '')
              ? tag
              : ''
            : tag;

          if (!name) {
            const names = componentNames.filter((n) => n.startsWith(tag ?? ''));
            if (names.length === 1) {
              complete(`<${names[0]}/>`, { pos: 0 });
            }
            rewind('<');
            return undefined;
          }

          const cidx = complete('/>');
          advance(/<[^\s}/>]+/);
          enqueue(['PROPS'], ['CLOSE_TAG', { name, cidx }]);

          return ADVANCE;
        },
        PROPS: () => {
          if (peek(/[/|>]/)) return ADVANCE;

          const snapshot = pos;
          enqueue(['PROP', { snapshot }], ['PROPS']);

          return ADVANCE;
        },
        PROP: ({ snapshot }) => {
          const match = advance(/[a-z0-9-_]+/);

          if (!match || eof()) {
            return undefined;
          }

          if (advance('=')) {
            enqueue([peek('{') ? 'EXPRESSION' : 'STRING', { snapshot }]);
          }

          return ADVANCE;
        },
        CLOSE_TAG: ({ name, cidx }) => {
          if (advance('/>', cidx)) {
            return ADVANCE;
          }

          if (advance('/')) {
            complete('>', { cidx });
            return undefined;
          }

          if (advance('>')) {
            complete(`</${name}>`, { cidx });
            enqueue(['CHILDREN'], ['CLOSE_ELEMENT', { name, cidx }]);
            return ADVANCE;
          }
          return undefined;
        },
        CHILDREN: () => {
          if (peek('</')) return ADVANCE;

          let type: string;

          switch (peek()) {
            case '<':
              type = 'ELEMENT';
              break;
            case '{':
              type = 'EXPRESSION';
              break;
            default:
              type = 'TEXT';
              break;
          }

          enqueue([type], ['CHILDREN']);

          return ADVANCE;
        },
        CLOSE_ELEMENT: ({ name, cidx }) => advance(`</${name}>`, cidx),
        ARRAY: ({ allowTrailingComma }) => {
          if (!advance('[')) return undefined;

          const cidx = complete(']');
          enqueue(['ITEMS', { allowTrailingComma }], ['CLOSE_ARRAY', { cidx }]);

          return ADVANCE;
        },
        ITEMS: ({ allowTrailingComma }) => {
          if (!allowTrailingComma && peek(/,\s*(}|$)/)) return undefined;

          const snapshot = pos;
          advance(',');

          if (peek(']')) return ADVANCE;

          if (eof()) {
            pos = snapshot;
            return undefined;
          }

          enqueue(
            ['ANY', { allowTrailingComma, snapshot }],
            ['ITEMS', { allowTrailingComma }],
          );

          return ADVANCE;
        },
        CLOSE_ARRAY: ({ cidx }) => advance(']', cidx),
        OBJECT: ({ allowTrailingComma }) => {
          if (!advance('{')) return undefined;

          const cidx = complete('}');
          enqueue(
            ['PAIRS', { allowTrailingComma }],
            ['CLOSE_OBJECT', { cidx }],
          );

          return ADVANCE;
        },
        PAIRS: ({ allowTrailingComma }) => {
          if (!allowTrailingComma && peek(/,\s*(}|$)/)) return undefined;

          const snapshot = pos;
          advance(',');

          if (peek('}')) return ADVANCE;

          if (eof()) {
            pos = snapshot;
            return undefined;
          }

          enqueue(
            ['KEY', { snapshot }],
            ['ANY', { allowTrailingComma, snapshot }],
            ['PAIRS', { allowTrailingComma }],
          );

          return ADVANCE;
        },
        KEY: () => {
          const quote = peek(/["']/);
          const match = quote
            ? advance(new RegExp(`${quote}.*?${quote}`))
            : advance(/[a-z][\w]*/);

          if (!match || !advance(':') || eof()) {
            return undefined;
          }

          return ADVANCE;
        },
        CLOSE_OBJECT: ({ cidx }) => advance('}', cidx),
        EXPRESSION: () => {
          if (!advance('{')) return undefined;
          if (eof()) return undefined;

          const cidx = complete('}');
          enqueue(
            ['ANY', { allowTrailingComma: true }],
            ['CLOSE_EXPRESSION', { cidx }],
          );

          return ADVANCE;
        },
        CLOSE_EXPRESSION: ({ cidx }) => advance('}', cidx),
        STRING: () => {
          const quote = advance(/["'`]/);
          if (!quote) return undefined;

          const cidx = complete(quote);
          const regExp = new RegExp(`(?:\\\\${quote}|[^${quote}])*`);
          advance(regExp);

          if (advance(quote)) {
            complete('', { cidx });
          } else {
            abort = true;
            if (eof() && code.slice(pos - 2, pos).match(/[^\\]\\$/)) {
              pos--;
            }
          }

          return ADVANCE;
        },
        LITERAL: () => advance(/true|false|null/),
        NUMBER: () => advance(/-?[0-9]+(\.[0-9]+)?/),
        TEXT: () => advance(/[^{}<]+/),
      };

      const enqueue = (...jobs: [string, VisitorArg?][]): void => {
        jobs.reverse().forEach(([name, arg]) => {
          queue.push({ name, arg: arg ?? {} });
        });
        log('[QUEUED]', JSON.stringify(queue));
      };

      const visitQueued = (): typeof ADVANCE | typeof STOP | undefined => {
        const index = queue.length - 1;
        const queued = queue[index];

        if (!abort && !eof() && queued) {
          const { name, arg } = queued;

          log('[VISIT QUEUED]', name, arg, JSON.stringify(queue));
          const result = visit(name, arg);
          if (result === ADVANCE) {
            queue.splice(index, 1);
          }

          return result;
        }
        return undefined;
      };

      const resolveCompletions = (): string => {
        const segments: string[] = [];
        completions.filter((completion) => {
          if (pos >= completion.pos) {
            segments.unshift(completion.text);
          }
          return (state.pos ?? 0) > completion.pos;
        });
        return segments.join('');
      };

      return (async () => {
        logState('Initial');

        while (!abort && !eof()) {
          const result = visitQueued();
          if (result) {
            if (result !== ADVANCE) break;
          } else {
            if (parse() !== ADVANCE) break;
          }
        }

        const completed = read() + resolveCompletions();
        logState('Final');

        log('Pos:', pos);
        log('Read:', read());
        log('Completions:', JSON.stringify([...completions].reverse()));
        log('Queue:', JSON.stringify(queue));
        log('Completed:', completed);
        log(JSON.stringify(state, null, 2));

        try {
          if (prettify) {
            const prettified = (
              await prettier.format(completed, {
                parser: 'babel',
                plugins: [parserBabel, pluginEstree],
              })
            ).replace(/;$/m, '');
            return stateGiven ? { completed: prettified, state } : prettified;
          }
          // eslint-disable-next-line no-empty
        } catch {}

        return stateGiven ? { completed, state } : completed;
      })();
    },
  };
};
