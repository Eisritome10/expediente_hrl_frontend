// Contratos contrastados con las fuentes instaladas de @hrl/core-ui v2.1.2.
declare module '@hrl/core-ui' {
  import type {
    ButtonHTMLAttributes, ChangeEventHandler, CSSProperties, ElementType,
    HTMLAttributes, Key, MouseEvent, ReactElement, ReactNode, Ref,
  } from 'react'

  export type Theme = 'claro' | 'oscuro'
  export type Tone = 'ok' | 'info' | 'warn' | 'crit' | 'none' | 'violet'
  export type BadgeTone = Exclude<Tone, 'violet'>
  export type IconName =
    | 'sh-diamond' | 'sh-check' | 'sh-lines' | 'sh-pie' | 'sh-table'
    | 'sh-swap' | 'sh-bell' | 'sh-close' | 'sh-chevron' | 'sh-arrow-right'
    | 'sh-crit' | 'sh-eye' | 'sh-eye-off' | 'sh-chevron-down' | 'sh-info'
    | 'sh-upload' | 'sh-trash' | 'sh-doc' | 'sh-ok' | 'sh-warn' | 'sh-export'
    | 'sh-expand' | 'sh-chart' | 'sh-none' | 'sh-people' | 'sh-calendar'
    | 'sh-flask' | 'sh-pulse' | 'sh-clock' | 'sh-home' | 'sh-profile'
    | 'sh-folder' | 'sh-bill' | 'sh-shield' | 'sh-gear' | 'sh-sidebar-collapse'
    | 'sh-pill' | 'sh-drop' | 'sh-scalpel' | 'sh-washer' | 'sh-cutlery'
    | 'sh-xray' | 'sh-wrench' | 'sh-baby' | 'sh-send' | 'sh-share'
    | 'sh-stamp' | 'sh-traffic-light' | 'sh-bulletin' | 'sh-inbox'
    | 'sh-pencil' | 'sh-scissors' | 'sh-box' | 'sh-search' | 'sh-plus'
    | 'sh-sort' | 'sh-more' | 'sh-logout' | 'sh-refresh' | 'sh-stethoscope'
    | 'sh-door' | 'sh-print' | 'sh-fullscreen'
  export interface IconProps {
    name: IconName; size?: number; className?: string; style?: CSSProperties; title?: string
  }
  export function Icon(props: IconProps): ReactElement
  export function IconSprite(): ReactElement
  export const Sprite: typeof IconSprite
  export const ICONS: readonly IconName[]
  export const ICON_ALIASES: Readonly<{
    'sh-chevron-abajo': 'sh-chevron-down'; 'sh-plegar': 'sh-sidebar-collapse'
    'sh-pastilla': 'sh-pill'; 'sh-gota': 'sh-drop'; 'sh-bisturi': 'sh-scalpel'
    'sh-lavadora': 'sh-washer'; 'sh-cubiertos': 'sh-cutlery'; 'sh-radiografia': 'sh-xray'
    'sh-llave': 'sh-wrench'; 'sh-bebe': 'sh-baby'; 'sh-enviar': 'sh-send'
    'sh-remitir': 'sh-share'; 'sh-sello': 'sh-stamp'; 'sh-semaforo': 'sh-traffic-light'
    'sh-boletin': 'sh-bulletin'; 'sh-bandeja': 'sh-inbox'; 'sh-lapiz': 'sh-pencil'
    'sh-tijeras': 'sh-scissors'; 'sh-caja': 'sh-box'
  }>

  export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    ref?: Ref<HTMLButtonElement>
    tone?: 'cta' | 'blue' | 'ghost' | 'danger' | 'plain' | 'link'
    size?: 'md' | 'sm'; icon?: IconName; loading?: boolean; loadingText?: ReactNode
  }
  export function Button(props: ButtonProps): ReactElement
  export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    ref?: Ref<HTMLButtonElement>
    icon: IconName; 'aria-label': string; tone?: 'plain' | 'action' | 'plano' | 'accion'
  }
  export function IconButton(props: IconButtonProps): ReactElement
  export interface SelectOption { value: string | number; label: string }
  export interface InputProps {
    label?: string; kind?: 'text' | 'number' | 'date' | 'time' | 'month' | 'password' | 'select'
    placeholder?: string; required?: boolean; searchIcon?: boolean
    hint?: ReactNode; info?: ReactNode; error?: ReactNode
    options?: (string | SelectOption)[]; groups?: { label: string; options: SelectOption[] }[]
    value?: string | number; onChange?: ChangeEventHandler<HTMLInputElement | HTMLSelectElement>
    autoComplete?: string; autoFocus?: boolean; disabled?: boolean; labelHidden?: boolean
  }
  // Input no propaga name, ref, onBlur ni atributos HTML adicionales.
  export function Input(props: InputProps): ReactElement
  export interface CompactSelectProps {
    'aria-label': string; options?: (string | SelectOption)[]; value?: string | number
    onChange?: ChangeEventHandler<HTMLSelectElement>; disabled?: boolean; width?: CSSProperties['width']
  }
  export function CompactSelect(props: CompactSelectProps): ReactElement
  export interface CheckboxProps {
    checked?: boolean; onChange?: (checked: boolean) => void
    label?: ReactNode; 'aria-label'?: string; disabled?: boolean
  }
  export function Checkbox(props: CheckboxProps): ReactElement
  export interface SwitchProps {
    label: string; checked?: boolean; onChange?: (checked: boolean) => void
    description?: ReactNode; className?: string
  }
  export function Switch(props: SwitchProps): ReactElement
  export interface SegmentedControlProps<V extends string | number = string> {
    label: string; options?: { value: V; label: ReactNode; ariaLabel?: string }[]
    value?: V; onChange?: (value: V) => void; className?: string
  }
  export function SegmentedControl<V extends string | number = string>(props: SegmentedControlProps<V>): ReactElement
  export interface Tab<K extends Key = string> { key: K; label: ReactNode; icon?: IconName }
  export interface TabsProps<K extends Key = string> {
    tabs: Tab<K>[]; active?: K; onChange?: (key: K) => void
    alerts?: Record<string, ReactNode>; style?: CSSProperties
  }
  export function Tabs<K extends Key = string>(props: TabsProps<K>): ReactElement
  export function PageTabs<K extends Key = string>(props: Omit<TabsProps<K>, 'tabs' | 'style'> & { tabs?: (Tab<K> & { href?: string })[]; label?: string }): ReactElement | null
  export type StepStatus = 'empty' | 'partial' | 'ok' | 'error'
  export interface Step<K extends Key = string> { key: K; title: ReactNode; note?: ReactNode; status?: StepStatus }
  export interface StepsProps<K extends Key = string> {
    steps?: Step<K>[]; active?: K; onChange?: (key: K) => void; label?: string
  }
  export function Steps<K extends Key = string>(props: StepsProps<K>): ReactElement
  export function ProgressSteps<K extends Key = string>(props: Omit<StepsProps<K>, 'onChange'>): ReactElement
  export interface SelectionItem<K extends Key = string> {
    key: K; title: string; subtitle?: ReactNode; marked?: boolean; tip?: TipContent; description?: string
  }
  export function SelectionStrip<K extends Key = string>(props: {
    items?: SelectionItem<K>[]; active?: K; onChange?: (key: K) => void; label?: string
  }): ReactElement
  export interface DropdownItem {
    id?: Key; label?: ReactNode; icon?: IconName; onSelect?: () => void
    tone?: 'danger' | 'peligro'; disabled?: boolean; separator?: boolean; shortcut?: ReactNode
  }
  export interface DropdownMenuProps {
    trigger: ReactNode; items?: DropdownItem[]; align?: 'left' | 'right' | 'izquierda' | 'derecha'; label?: string
  }
  export function DropdownMenu(props: DropdownMenuProps): ReactElement
  export interface TipContent { title?: ReactNode; body?: ReactNode }
  export interface FloatingTipState extends TipContent { x: number; y: number; gap?: number }
  export interface TooltipProps extends TipContent {
    children?: ReactNode; focusable?: boolean; as?: ElementType; style?: CSSProperties; placement?: 'top' | 'right'
  }
  export function Tooltip(props: TooltipProps): ReactElement
  export interface InfoTipProps extends TipContent {
    label?: string; children?: ReactNode; size?: number; className?: string
  }
  export function InfoTip(props: InfoTipProps): ReactElement
  export type DataTipAnchor = { x: number; y: number; top?: number; bottom?: number }
    | { x: number; top: number; bottom: number; y?: number }
  export interface DataTipProps {
    open?: boolean; anchor?: DataTipAnchor | null; label?: ReactNode; value?: ReactNode
    detail?: ReactNode; children?: ReactNode; hint?: ReactNode; expanded?: boolean; id?: string
  }
  export function DataTip(props: DataTipProps): ReactElement | null
  export function FloatingTip(props: { tip?: FloatingTipState | null }): ReactElement | null
  export function TruncatedText(props: { text?: string | number; width?: CSSProperties['width']; label?: string; empty?: ReactNode }): ReactElement
  export interface CardProps {
    title?: ReactNode; subtitle?: ReactNode; total?: ReactNode; accent?: string
    meta?: ReactNode; actions?: ReactNode; flush?: boolean; wide?: boolean
    headingLevel?: 1 | 2 | 3 | 4 | 5 | 6; children?: ReactNode
  }
  export function Card(props: CardProps): ReactElement
  export interface DialogProps {
    title: string; subtitle?: ReactNode; onClose: () => void; maxWidth?: CSSProperties['maxWidth']
    size?: 'md' | 'full'; closeButton?: boolean; children?: ReactNode; footer?: ReactNode
  }
  export function Dialog(props: DialogProps): ReactElement
  export interface BadgeProps { label?: ReactNode; tone?: BadgeTone }
  export function Badge(props: BadgeProps): ReactElement
  export interface DetailDialogProps {
    tone?: string; toneText?: string; icon: IconName; badge: BadgeProps; title: string
    subtitle?: ReactNode; fields?: ReactNode; block: { title?: ReactNode; text?: ReactNode }
    aside?: ReactNode; onClose: () => void; note?: ReactNode
  }
  export function DetailDialog(props: DetailDialogProps): ReactElement
  export function Field(props: { k?: ReactNode; v?: ReactNode; mono?: boolean }): ReactElement
  export interface TimelineItem { key?: Key; date?: ReactNode; title?: ReactNode; detail?: ReactNode; mark?: ReactNode }
  export function Timeline(props: {
    title?: ReactNode; items?: TimelineItem[]; status?: 'ok' | 'loading' | 'error'
    empty?: ReactNode; messages?: { loading?: ReactNode; error?: ReactNode; empty?: ReactNode }
  }): ReactElement
  export interface AlertProps {
    tone?: 'info' | 'success' | 'warning' | 'error'; title?: ReactNode; action?: ReactNode; children?: ReactNode
  }
  export function Alert(props: AlertProps): ReactElement
  export function EmptyState(props: { icon?: IconName; tone?: string; title: ReactNode; body?: ReactNode; children?: ReactNode }): ReactElement
  export function Skeleton(props: { width?: CSSProperties['width']; height?: CSSProperties['height']; radius?: CSSProperties['borderRadius']; style?: CSSProperties }): ReactElement
  export function SkeletonRows(props: { rows?: number; columns?: number }): ReactElement
  export function Spinner(props: { text?: ReactNode; height?: CSSProperties['height'] }): ReactElement
  export function Avatar(props: { name?: string; size?: 'sm' | 'md' | 'lg'; tone?: Tone; label?: string }): ReactElement
  export interface SeriesPoint { key?: Key; label: string; title?: string; value: number | null; detail?: string }
  export interface StatCardProps {
    label?: string; value?: ReactNode; note?: ReactNode
    severity?: 'neutral' | 'normal' | 'suspect' | 'abnormal' | 'nodata'
    percent?: number; info?: ReactNode; delay?: number; onClick?: (event: MouseEvent<HTMLButtonElement>) => void
    trend?: { points: SeriesPoint[]; label?: string; format?: (value: number) => string }
  }
  export function StatCard(props: StatCardProps): ReactElement
  export interface LayoutProps extends HTMLAttributes<HTMLElement> { as?: ElementType; gap?: 1 | 2 | 3 | 4 | 5 | 6 }
  export interface StackProps extends LayoutProps {
    direction?: 'column' | 'row'; align?: 'start' | 'center' | 'end' | 'stretch' | 'baseline'
    justify?: 'start' | 'center' | 'end' | 'between'; wrap?: boolean
  }
  export function Stack(props: StackProps): ReactElement
  export interface GridProps extends LayoutProps { min?: number; columns?: number }
  export function Grid(props: GridProps): ReactElement
  export interface MosaicProps extends LayoutProps { min?: number; stacked?: boolean }
  export function Mosaic(props: MosaicProps): ReactElement
  export function FilterBar(props: { children?: ReactNode; actions?: ReactNode; footer?: ReactNode; columns?: number }): ReactElement
  export function PageActions(props: { children?: ReactNode }): ReactElement | null
  export const PAGE_ACTIONS_ID: string
  export const PAGE_TABS_ID: string
  export interface Sort { key: string; dir: 'asc' | 'desc' }
  export interface Column<T> {
    key: string; label: ReactNode; width?: CSSProperties['width']; align?: 'left' | 'right' | 'center'
    sortable?: boolean; numeric?: boolean; tooltip?: ReactNode; render?: (row: T) => ReactNode
    group?: string; groupTooltip?: ReactNode
  }
  export interface DataTableProps<T> {
    columns: Column<T>[]; rows: T[]; sort?: Sort | null; onSortChange?: (sort: Sort) => void
    rowKey?: (row: T) => Key; rowClass?: (row: T) => string | undefined
    legend?: ReactNode; empty?: ReactNode; changing?: boolean; loading?: boolean; loadingRows?: number
  }
  export function DataTable<T>(props: DataTableProps<T>): ReactElement
  export interface PaginatedTableProps<T> extends Omit<DataTableProps<T>, 'changing' | 'rowClass' | 'loadingRows'> {
    accent?: string; perPage?: number; presorted?: boolean; resizable?: boolean
  }
  export function PaginatedTable<T>(props: PaginatedTableProps<T>): ReactElement
  export interface PaginationProps {
    page?: number; totalPages?: number; perPage?: number; totalItems?: number; accent?: string
    onChange?: (page: number) => void; onPerPageChange?: (perPage: number) => void; sizes?: number[]
  }
  export function Pagination(props: PaginationProps): ReactElement
  export interface PaginationState<T> {
    pageRows: T[]; page: number; pages: number; total: number; perPage: number
    goTo: (page: number) => void; changing: boolean; hasPages: boolean
  }
  export function usePagination<T>(rows: T[], perPage?: number): PaginationState<T>
  export function Paginator(props: { state: Pick<PaginationState<unknown>, 'hasPages' | 'page' | 'pages' | 'perPage' | 'total' | 'goTo'>; accent?: string }): ReactElement | null
  export const ROWS_PER_PAGE: number
  export const PAGE_SIZES: number[]
  export function nextSort(sort: Sort | null | undefined, column: Pick<Column<unknown>, 'key' | 'numeric'>): Sort
  export function sortRows<T>(rows: T[], sort: Sort | null | undefined, columns: Column<T>[]): T[]
  export function NumberCell(props: {
    value?: number | null; onChange?: (value: number | null) => void; 'aria-label': string
    width?: CSSProperties['width']; error?: boolean; disabled?: boolean; suffix?: ReactNode; placeholder?: string
  }): ReactElement
  export function GaugeArc(props: { value?: number | null; color?: string; label?: string }): ReactElement
  export function Sparkline(props: { values: number[]; color?: string; height?: number }): ReactElement
  export function StackedBars(props: { labels: string[]; series: { name: string; values: (number | null)[]; color?: string }[]; height?: number; emptyLabel?: ReactNode; unit?: string }): ReactElement
  export function SeriesBars(props: { points?: SeriesPoint[]; color?: string; unit?: string; height?: number; format?: (value: number) => string; noDataLabel?: string; emptyTail?: ReactNode; label?: string }): ReactElement
  export interface ChartValue { name: string; value: number; color?: string }
  export function Funnel(props: { stages: ChartValue[] }): ReactElement
  export function Ranking(props: { rows: ChartValue[]; format?: (value: number) => ReactNode }): ReactElement
  export function SplitBar(props: { value: number; total: number; color?: string }): ReactElement
  export interface Breadcrumb { label: string; href?: string }
  export interface PageStatus { icon?: IconName; label?: ReactNode; detail?: ReactNode; tone?: string }
  export interface PageHeaderProps {
    title: ReactNode; description?: ReactNode; breadcrumbs?: Breadcrumb[]; date?: ReactNode
    clock?: boolean; status?: PageStatus; actions?: ReactNode; className?: string
  }
  export function PageHeader(props: PageHeaderProps): ReactElement
  export function PageBanner(props: Omit<PageHeaderProps, 'date'> & { mascot?: MascotState }): ReactElement
  export interface NavItem { id: string; label: string; icon: IconName; group?: string; badge?: ReactNode; href?: string }
  export interface ShellNotification {
    id: Key; unread?: boolean; icon?: IconName; title?: ReactNode; body?: ReactNode
    meta?: ReactNode; bg?: string; color?: string
  }
  export interface AppShellProps {
    navItems?: NavItem[]; collapsibleGroups?: string[]; active?: string; onSelect?: (id: string) => void
    title?: ReactNode; subtitle?: ReactNode; breadcrumbs?: Breadcrumb[]; date?: ReactNode
    actions?: ReactNode; notice?: ReactNode
    banner?: { status?: PageStatus; actions?: ReactNode; clock?: boolean; mascot?: MascotState }
    primaryAction?: { icon?: IconName; label: string; description?: string; onClick?: () => void }
    tabs?: { items: { id: string; label: ReactNode; href?: string }[]; active?: string; onSelect?: (id: string) => void; label?: string }
    user?: { name?: string; email?: string; role?: string; avatar?: string }
    accountItems?: DropdownItem[]; logo?: ReactNode; brand?: string; themeKey?: string; preferencesKey?: string
    notifications?: ShellNotification[]; onSignOut?: () => void; panelLeaving?: boolean; children?: ReactNode
  }
  export function AppShell(props: AppShellProps): ReactElement
  export const ID_CONTENIDO: string
  export type LoginBackdrop = 'dawn' | 'morning' | 'afternoon' | 'dusk' | 'lit-night' | 'night'
  export const LOGIN_BACKDROPS: LoginBackdrop[]
  export function backdropForHour(hour: number): LoginBackdrop
  export interface LoginLabels {
    username?: string; password?: string; submit?: string; submitting?: string; errorTitle?: string
    changeTitle?: string; changeIntro?: string; current?: string; next?: string; repeat?: string
    save?: string; saving?: string; changeErrorTitle?: string; mismatch?: string
  }
  export interface LoginScreenProps {
    systemName?: string; onSubmit: (credentials: { username: string; password: string; remember: boolean }) => void | Promise<unknown>
    backdrop?: LoginBackdrop | 'auto' | 'none'; labels?: LoginLabels; footer?: ReactNode
    remember?: { label: ReactNode; hint?: ReactNode; defaultChecked?: boolean }
  }
  export function LoginScreen(props: LoginScreenProps): ReactElement
  export interface ChangePasswordScreenProps extends Omit<LoginScreenProps, 'onSubmit' | 'remember'> {
    onSubmit: (credentials: { current: string; next: string }) => void | Promise<unknown>; minLength?: number
  }
  export function ChangePasswordScreen(props: ChangePasswordScreenProps): ReactElement
  export function Toast(props: { message?: ReactNode; onClose: () => void; duration?: number }): ReactElement | null
  export function HrlLogo(props: { variant?: 'full' | 'mark'; width?: CSSProperties['width']; label?: string; className?: string; style?: CSSProperties }): ReactElement
  export type MascotState = 'idle' | 'thinking' | 'done' | 'problem' | 'sleeping'
  export const MASCOT_STATES: MascotState[]
  export interface MascotProps {
    state?: MascotState; size?: 'sm' | 'md' | 'lg' | 'xl' | number; mouth?: boolean; interactive?: boolean
    onReact?: (reaction: 'tap' | 'squeeze' | 'dizzy') => void; label?: string; className?: string; style?: CSSProperties
  }
  export function Mascot(props: MascotProps): ReactElement
  export function MascotAlert(props: {
    state?: MascotState; tone?: 'info' | 'success' | 'warning' | 'danger'; label?: ReactNode
    icon?: IconName; title: ReactNode; children?: ReactNode; actions?: ReactNode
    headingLevel?: 1 | 2 | 3 | 4 | 5 | 6; className?: string
  }): ReactElement
  export function Calendar(props: {
    year: number; month: number; selected?: number; onSelect?: (day: number) => void
    statusOf?: (day: number) => 'full' | 'partial' | 'empty'
    detailOf?: (day: number) => ReactNode; descriptionOf?: (day: number) => string; label?: string; legend?: boolean
  }): ReactElement
  export interface LegendItem { label: string; tone?: Tone; outline?: boolean }
  export interface ScheduleColumn { key: Key; label: string; sublabel?: ReactNode; muted?: boolean }
  export interface ScheduleRow { key: Key; title: string; subtitle?: ReactNode }
  export interface ScheduleEntry {
    key: Key; label: string; tone?: Tone; outline?: boolean; tip?: TipContent; ariaLabel?: string; onSelect?: () => void
  }
  export function ScheduleGrid<R extends ScheduleRow = ScheduleRow, C extends ScheduleColumn = ScheduleColumn>(props: {
    columns?: C[]; rows?: R[]; entriesOf?: (row: R, column: C) => ScheduleEntry[]; label: string
    rowHeader?: string; legend?: LegendItem[]; empty?: ReactNode; loading?: boolean
  }): ReactElement
  export interface TimelineBlock extends Omit<ScheduleEntry, 'ariaLabel'> { start: string; end: string; detail?: string }
  export function DayTimeline(props: {
    rows?: (ScheduleRow & { blocks: TimelineBlock[] })[]; start?: string; end?: string; step?: number
    now?: string; label: string; legend?: LegendItem[]; empty?: ReactNode
  }): ReactElement
  export interface Slot {
    key: Key; time: string; status: 'free' | 'taken' | 'held' | 'blocked' | 'past'
    extra?: boolean; note?: string; tip?: TipContent; tone?: Tone
  }
  export function SlotGrid<S extends Slot = Slot>(props: {
    slots?: S[]; label: string; onSelect?: (slot: S) => void; selectable?: (slot: S) => boolean
    selected?: Key; legend?: boolean; empty?: ReactNode
  }): ReactElement
  export function CapacityMeter(props: {
    total?: number | null; segments?: { key: Key; label: string; value: number; tone?: Tone }[]
    label: string; unit?: string; compact?: boolean; format?: (value: number) => string
  }): ReactElement
  export const TONES: Record<Tone, { fg: string; bg: string; line: string }>
  export function toneVars(tone?: Tone, outline?: boolean): CSSProperties & Record<'--tone-fg' | '--tone-bg' | '--tone-line', string>
  export function readTheme(key?: string): Theme
  export function applyTheme(theme: Theme, key?: string): void
  export interface Preferences { contrast: 'system' | 'standard' | 'high'; textScale: 1 | 1.15 | 1.3 | 1.5; underlineLinks: boolean; density: 'compact' | 'comfortable' }
  export const PREFERENCE_DEFAULTS: Readonly<Preferences>
  export const PREFERENCE_OPTIONS: { readonly [K in keyof Preferences]: readonly Preferences[K][] }
  export function readPreferences(key?: string): Preferences
  export function applyPreferences(preferences?: Partial<Preferences>, key?: string): Preferences
  export function resolveContrast(preferences: Preferences): 'high' | 'standard'
  export function usePreferences(key?: string): [Preferences, (partial: Partial<Preferences>) => void, () => void]
  export function token(name: string, fallback?: string): string
  export function literalColor(name: string, theme?: Theme): string | undefined
  export function tokensToCss(options?: { selector?: string; selectorOscuro?: string }): string
  export const preset: {
    color: Record<string, string>; colorOscuro: Record<string, string>; radius: Record<string, string>
    shadow: Record<string, string>; text: Record<string, string>; weight: Record<string, number>
    leading: Record<string, number>; font: Record<string, string>; duration: Record<string, string>
    transition: Record<string, string>; ease: string; touchTarget: Record<string, string>; space: Record<string, string>
  }
  export function variants(base: string, map?: Record<string, Record<string, string>>, defaults?: Record<string, string | number | boolean>): (options?: Record<string, string | number | boolean>) => string
  export function cx(...parts: (string | false | null | undefined | 0)[]): string
  export const DEPRECATED: { readonly icons: typeof ICON_ALIASES; readonly props: Readonly<Record<string, Readonly<Record<string, Readonly<Record<string, string>>>>>> }
  export const EXIT_MS: number
  export function useExitAnimation(onClose?: () => void, ms?: number): { leaving: boolean; close: () => void }
  export function useMountedWhile(open: boolean, ms?: number): { mounted: boolean; leaving: boolean }
  export function useExpandedRows(ms?: number, options?: { single?: boolean }): {
    isOpen: (key: Key) => boolean; isLeaving: (key: Key) => boolean; openCount: number
    toggle: (key: Key) => void; openAll: (keys: Key[]) => void; closeAll: () => void; clear: () => void
  }
  export function useFloatingTip(): {
    tip: FloatingTipState | null; follow: (event: Pick<MouseEvent, 'clientX' | 'clientY'>, title?: ReactNode, body?: ReactNode) => void
    anchor: (element: Element, title?: ReactNode, body?: ReactNode) => void; hide: () => void
  }
  export function memoize<T>(key: string, get: () => Promise<T>): Promise<T>
  export function invalidate(prefix: string): void
}

declare module '@hrl/core-ui/tokens.css'
