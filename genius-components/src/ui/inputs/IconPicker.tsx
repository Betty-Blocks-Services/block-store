import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
} from 'react';

import { Portal } from '../overlays/Portal';
import { PencilIcon } from '../icons/Icons';
import { computeGridPosition, type GridPosition } from './iconPickerPosition';

const OPTION_BASE_CLASSES =
  'h-[40px] w-[60px] cursor-pointer rounded-sm object-contain max-[800px]:h-[34px] max-[800px]:w-[50px] max-[420px]:h-[30px] max-[420px]:w-[45px]';

const OPTION_SELECTED_CLASSES: Record<'selected' | 'unselected', string> = {
  selected: 'border-2 border-accent',
  unselected: 'border border-border',
};

export const icons: Record<string, string> = {
  AccordionIcon: 'accordion.svg',
  AccordionItemIcon: 'accordion-item.svg',
  AlertIcon: 'alert.svg',
  AutoCompleteIcon: 'auto-complete.svg',
  AvatarIcon: 'avatar.svg',
  BarChartIcon: 'bar-chart.svg',
  BreadcrumbIcon: 'breadcrumb.svg',
  BreadcrumbItemIcon: 'breadcrumb-item.svg',
  ButtonGroupIcon: 'button-group.svg',
  ButtonIcon: 'button.svg',
  CardActionsIcon: 'card-actions.svg',
  CardContentIcon: 'card-content.svg',
  CardHeaderIcon: 'card-header.svg',
  CardIcon: 'card.svg',
  CardMediaIcon: 'card-media.svg',
  CheckboxGroupIcon: 'checkbox-group.svg',
  CheckboxIcon: 'checkbox.svg',
  ChipIcon: 'chip.svg',
  Column2Icon: 'columns-2.svg',
  Column3Icon: 'columns-3.svg',
  ColumnIcon: 'column.svg',
  ConditionalIcon: 'conditional.svg',
  ContainerIcon: 'container.svg',
  CreateFormIcon: 'create-form.svg',
  DataContainer: 'data-container.svg',
  DataList: 'data-list.svg',
  DataTable: 'data-table.svg',
  DataTableBody: 'data-table-body.svg',
  DataTableColumn: 'data-table-column.svg',
  DataTableHead: 'data-table-head.svg',
  DataTableRow: 'data-table-row.svg',
  DatePickerIcon: 'date-picker.svg',
  DateTimePickerIcon: 'date-time-picker.svg',
  DecimalInputIcon: 'decimal.svg',
  DefinitionListIcon: 'definition-list.svg',
  DeleteRecordIcon: 'delete-record.svg',
  DetailViewIcon: 'detail-view.svg',
  DialogIcon: 'dialog.svg',
  DrawerIcon: 'drawer.svg',
  DynamicFormIcon: 'dynamic-form.svg',
  DynamicTableIcon: 'dynamic-table.svg',
  DynamicTilesIcon: 'dynamic-tiles.svg',
  EmailInputIcon: 'email-address.svg',
  FileInputIcon: 'file-upload.svg',
  FilterIcon: 'filter.svg',
  FormIcon: 'form.svg',
  GridIcon: 'grid.svg',
  HiddenInputIcon: 'hidden-form-input.svg',
  HorizontalRuleIcon: 'horizontal-rule.svg',
  HtmlIcon: 'html.svg',
  IbanInputIcon: 'iban.svg',
  IconIcon: 'icon.svg',
  ImageCarouselIcon: 'image-carousel.svg',
  ImageIcon: 'image.svg',
  ImageInputIcon: 'image-upload.svg',
  IncludeIcon: 'include.svg',
  LabelIcon: 'label.svg',
  Layout1Icon: 'layout1.svg',
  Layout2Icon: 'layout2.svg',
  Layout3333Icon: 'layout3333.svg',
  Layout363Icon: 'layout363.svg',
  Layout444Icon: 'layout444.svg',
  Layout48Icon: 'layout48.svg',
  Layout66Icon: 'layout66.svg',
  Layout84Icon: 'layout84.svg',
  ListItemIcon: 'list-item.svg',
  ListWithDataIcon: 'list-with-data.svg',
  LoginFormIcon: 'login-form.svg',
  LogoutIcon: 'logout.svg',
  MenuIcon: 'menu.svg',
  MenuItemIcon: 'menu-item.svg',
  MultiLineIcon: 'multi-line.svg',
  MultiSelectIcon: 'multi-select.svg',
  NavbarIcon: 'navbar.svg',
  NavItemIcon: 'navigation-item.svg',
  NavSidebarIcon: 'nav-sidebar.svg',
  NumberInputIcon: 'number.svg',
  OpenPageIcon: 'open-page.svg',
  OrderedListIcon: 'ordered-list.svg',
  PanelIcon: 'panel.svg',
  PaperIcon: 'paper.svg',
  ParagraphIcon: 'paragraph.svg',
  PasswordInputIcon: 'password.svg',
  PhoneInputIcon: 'phone.svg',
  PieChartIcon: 'pie-chart.svg',
  PriceInputIcon: 'price.svg',
  ProgressBarIcon: 'progress-bar.svg',
  RadioButtonIcon: 'radio-button.svg',
  RatingIcon: 'rating.svg',
  RichTextEditorIcon: 'rich-text-editor.svg',
  RowColumnIcon: 'row-column.svg',
  RowIcon: 'row.svg',
  SelectIcon: 'dropdown.svg',
  SidebarLeftIcon: 'sidebar-left.svg',
  SliderComponentIcon: 'slider-component.svg',
  SnackbarIcon: 'snackbar.svg',
  StepIcon: 'step.svg',
  StepperIcon: 'stepper.svg',
  SubmitButtonIcon: 'submit-button.svg',
  SubViewIcon: 'sub-view.svg',
  SubViewItemIcon: 'sub-view-item.svg',
  SwitcherIcon: 'switcher.svg',
  TabIcon: 'tab-group-item.svg',
  TableIcon: 'table.svg',
  TabsIcon: 'tab-group.svg',
  TextareaIcon: 'text-area.svg',
  TextInputIcon: 'text.svg',
  TimePickerIcon: 'time-picker.svg',
  TitleIcon: 'title.svg',
  UnorderedListIcon: 'unordered-list.svg',
  UpdateFormIcon: 'update-form.svg',
  UrlInputIcon: 'url.svg',
};

export interface IconPickerProps {
  onChange?: (icon: string) => void;
  value?: string;
}

export const IconPicker = ({
  onChange,
  value,
}: IconPickerProps): ReactElement => {
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState<GridPosition | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const handleSelect = (icon: string): void => {
    setIsOpen(false);
    onChange?.(icon);
  };

  useLayoutEffect(() => {
    if (!isOpen) return undefined;

    const updatePosition = (): void => {
      const trigger = triggerRef.current;
      if (!trigger) return;

      setPosition(
        computeGridPosition(trigger.getBoundingClientRect(), gridRef.current, {
          height: window.innerHeight,
          width: window.innerWidth,
        }),
      );
    };

    updatePosition();

    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);

    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handlePointerDown = (event: PointerEvent): void => {
      const { target } = event;
      if (!(target instanceof Node)) return;
      if (triggerRef.current?.contains(target)) return;
      if (gridRef.current?.contains(target)) return;

      setIsOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div className="relative inline-block">
      <button
        aria-label={value ? `Change icon (${value})` : 'Pick an icon'}
        className="group relative grid h-[60px] w-[60px] place-items-center rounded-md border border-border bg-surface-alt text-accent transition-[border-color,box-shadow] duration-150 hover:border-accent hover:[box-shadow:0_0_0_3px_var(--color-focus-highlight-bg)] focus-visible:border-accent focus-visible:outline-none focus-visible:[box-shadow:0_0_0_3px_var(--color-focus-highlight-bg)]"
        onClick={() => setIsOpen((current) => !current)}
        ref={triggerRef}
        type="button"
      >
        {value ? (
          <img
            alt=""
            className="h-auto w-10 object-contain"
            src={`/icons/${icons[value]}`}
          />
        ) : (
          <span className="px-2 text-center text-xs text-text-secondary">
            Pick an icon
          </span>
        )}
        <span
          aria-hidden="true"
          className="absolute inset-0 grid place-items-center gap-1 rounded-[inherit] bg-accent p-1 text-center text-xs font-bold tracking-[0.04em] text-accent-contrast opacity-0 transition-opacity duration-[140ms] group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          <PencilIcon className="h-[17px] w-[17px]" />
          Change
        </span>
        <span
          aria-hidden="true"
          className="absolute bottom-[-8px] right-[-8px] grid h-7 w-7 place-items-center rounded-full border-2 border-surface-alt bg-accent text-accent-contrast transition-transform duration-[120ms] group-hover:scale-[1.12] group-focus-visible:scale-[1.12]"
        >
          <PencilIcon className="h-[13px] w-[13px]" />
        </span>
      </button>

      {isOpen && (
        <Portal>
          <div
            className="fixed z-50 grid grid-cols-[repeat(10,60px)] gap-4 rounded-sm border border-border bg-surface p-6 shadow-popover max-h-[70vh] overflow-y-auto max-[800px]:grid-cols-[repeat(6,50px)] max-[420px]:grid-cols-[repeat(4,45px)] max-[420px]:gap-3 max-[420px]:p-5"
            ref={gridRef}
            style={position ? { left: position.left, top: position.top } : {}}
          >
            {Object.entries(icons).map(([key, file]) => (
              <img
                alt={key}
                className={`${OPTION_BASE_CLASSES} ${OPTION_SELECTED_CLASSES[value === key ? 'selected' : 'unselected']}`}
                key={key}
                onClick={() => handleSelect(key)}
                src={`/icons/${file}`}
              />
            ))}
          </div>
        </Portal>
      )}
    </div>
  );
};
