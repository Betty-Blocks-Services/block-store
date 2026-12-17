import { useMemo, type ReactElement } from 'react';

import { getWidgetFormatter } from '@/lib/formatter';
import { useEditorStore } from '@/stores/editorStore';
import {
  IconPicker,
  InfoBanner,
  InlineEditable,
  LockIcon,
  SegmentedControl,
  Tooltip,
} from '@/ui';
import type { Widget, WidgetType } from '@/shared';
import { InlineCodeEditor } from './InlineCodeEditor';
import { useFocusTarget } from './useFocusTarget';
import { getOptionUsageNotes } from './validation';

const CODE_NAME_HINT =
  "This is the component's permanent identity. Other components reference " +
  "it in JSX by this exact name — it can't change after the component is " +
  'created.';

const WIDGET_TYPE_HINT =
  'Component — a reusable building block placed inside other widgets, not ' +
  'rendered on its own. Widget — a top-level element rendered directly on ' +
  'the page and configured by app builders.';

const WIDGET_TYPE_OPTIONS: { label: string; value: WidgetType }[] = [
  { label: 'Component', value: 'component' },
  { label: 'Widget', value: 'widget' },
];

export interface MetadataTabProps {
  draft: Widget;
  isVisible?: boolean;
}

export const MetadataTab = ({
  draft,
  isVisible = true,
}: MetadataTabProps): ReactElement => {
  const setDraftField = useEditorStore((state) => state.setDraftField);

  const optionUsageNotes = useMemo(
    () => getOptionUsageNotes(draft),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [draft.jsx, draft.jss, draft.params],
  );

  const icon = useFocusTarget<HTMLDivElement>('icon');
  const displayName = useFocusTarget<HTMLDivElement>('displayName');
  const type = useFocusTarget<HTMLDivElement>('type');
  const category = useFocusTarget<HTMLDivElement>('category');
  const description = useFocusTarget<HTMLDivElement>('description');
  const purpose = useFocusTarget<HTMLDivElement>('purpose');
  const instructions = useFocusTarget<HTMLDivElement>('instructions');
  const tags = useFocusTarget<HTMLDivElement>('tags');

  return (
    <div className="flex flex-col gap-[1.25rem] px-8 py-7 text-text max-[800px]:px-6 max-[800px]:py-6">
      <div className="grid grid-cols-[minmax(0,auto)_1fr_minmax(0,auto)] items-stretch gap-[1.25rem] rounded-md border border-border bg-surface-alt px-[1.2rem] py-6 min-w-0 max-[1100px]:grid-cols-1 max-[1100px]:gap-5 max-[800px]:gap-5 max-[800px]:px-6 max-[800px]:py-5 max-[600px]:grid-cols-1">
        <div className="flex min-w-0 flex-wrap items-stretch gap-6 max-[800px]:gap-5">
          <div
            className={`flex flex-col ${icon.isFocused ? 'focus-highlight' : ''}`}
            ref={icon.ref}
          >
            <p className="mb-2 flex flex-none items-center gap-2 text-xs font-bold uppercase tracking-[0.13em] text-text-secondary">
              Icon
            </p>
            <div className="flex min-w-0 flex-1 items-center">
              <IconPicker
                onChange={(nextIcon) => setDraftField('icon', nextIcon)}
                value={draft.icon}
              />
            </div>
          </div>
          <div
            className={`flex min-w-0 flex-col ${displayName.isFocused ? 'focus-highlight' : ''}`}
            ref={displayName.ref}
          >
            <p className="mb-2 flex flex-none items-center gap-2 text-xs font-bold uppercase tracking-[0.13em] text-text-secondary">
              Display name
            </p>
            <div className="flex min-w-0 flex-1 items-center">
              <InlineEditable
                pencilClassName="h-[17px] w-[17px]"
                setValue={(nextDisplayName) =>
                  setDraftField('displayName', nextDisplayName)
                }
                showEditIcon
                style={{ fontSize: '1.45rem', fontWeight: 700 }}
                value={draft.displayName ?? draft.name}
                wrapperClassName="min-w-0 overflow-hidden border-border transition-[border-color,box-shadow] duration-[120ms] hover:border-accent hover:shadow-[0_0_0_3px_var(--color-focus-highlight-bg)] focus-within:border-accent focus-within:shadow-[0_0_0_3px_var(--color-focus-highlight-bg)]"
              />
            </div>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="w-px self-stretch bg-border opacity-60 max-[1100px]:hidden max-[600px]:hidden"
        />

        <div className="flex min-w-0 flex-wrap items-stretch gap-7 max-[800px]:gap-5">
          <div className="flex flex-col">
            <p className="mb-2 flex flex-none items-center gap-2 text-xs font-bold uppercase tracking-[0.13em] text-text-secondary">
              Code name
              <Tooltip title={CODE_NAME_HINT}>
                <span
                  className="inline-grid h-[14px] w-[14px] place-items-center rounded-full border border-text-secondary text-xs font-bold leading-none text-text-secondary hover:border-accent hover:text-accent focus-visible:border-accent focus-visible:text-accent focus-visible:outline-none"
                  tabIndex={0}
                >
                  ?
                </span>
              </Tooltip>
            </p>
            <div className="flex min-w-0 flex-1 items-center">
              <code className="inline-flex min-w-0 max-w-full items-center gap-3 overflow-hidden rounded-md border border-dashed border-border bg-surface-sunken px-4 py-3 font-mono text-base text-text-secondary">
                <LockIcon className="h-[13px] w-[13px] flex-none opacity-80" />
                <b className="overflow-hidden text-ellipsis whitespace-nowrap font-semibold text-text">{`<${draft.name} />`}</b>
              </code>
            </div>
          </div>

          <div
            className={`flex flex-col ${type.isFocused ? 'focus-highlight' : ''}`}
            ref={type.ref}
          >
            <p className="mb-2 flex flex-none items-center gap-2 text-xs font-bold uppercase tracking-[0.13em] text-text-secondary">
              Type
              <Tooltip title={WIDGET_TYPE_HINT}>
                <span
                  className="inline-grid h-[14px] w-[14px] place-items-center rounded-full border border-text-secondary text-xs font-bold leading-none text-text-secondary hover:border-accent hover:text-accent focus-visible:border-accent focus-visible:text-accent focus-visible:outline-none"
                  tabIndex={0}
                >
                  ?
                </span>
              </Tooltip>
            </p>
            <div className="flex min-w-0 flex-1 items-center">
              <SegmentedControl<WidgetType>
                aria-label="Widget type"
                onChange={(value) => setDraftField('type', value)}
                options={WIDGET_TYPE_OPTIONS}
                tone="accent"
                value={draft.type}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-5">
        <div
          className={category.isFocused ? 'focus-highlight' : ''}
          ref={category.ref}
        >
          <InlineEditable
            label="Category"
            setValue={(nextCategory) => setDraftField('category', nextCategory)}
            value={draft.category}
          />
        </div>
        <div
          className={description.isFocused ? 'focus-highlight' : ''}
          ref={description.ref}
        >
          <InlineEditable
            label="Description"
            setValue={(nextDescription) =>
              setDraftField('description', nextDescription)
            }
            value={draft.description}
          />
        </div>
        <div
          className={purpose.isFocused ? 'focus-highlight' : ''}
          ref={purpose.ref}
        >
          <InlineEditable
            label="Purpose"
            setValue={(nextPurpose) => setDraftField('purpose', nextPurpose)}
            value={draft.purpose ?? ''}
          />
        </div>
        <div
          className={instructions.isFocused ? 'focus-highlight' : ''}
          ref={instructions.ref}
        >
          <InlineEditable
            label="Instructions"
            multiline
            setValue={(nextInstructions) =>
              setDraftField('instructions', nextInstructions)
            }
            value={draft.instructions ?? ''}
          />
        </div>
        <div className={tags.isFocused ? 'focus-highlight' : ''} ref={tags.ref}>
          <InlineEditable
            label="Tags"
            setValue={(nextTags) => setDraftField('tags', nextTags)}
            value={draft.tags ?? ''}
          />
        </div>
      </div>

      <InlineCodeEditor
        draft={draft}
        fieldKey="metadata"
        formatBeforeSave={getWidgetFormatter('metadata')}
        isVisible={isVisible}
        language="json"
        title="Component Metadata"
        variant="embedded"
      />

      <InfoBanner items={optionUsageNotes} title="Option usage notes" />
    </div>
  );
};
