import type { ViewBoxRect } from '#lib/map-search';
import type { MapPoint } from '#lib/map-editor';

export type ToolMode = 'label' | 'select' | 'transform' | 'rect' | 'polygon' | 'path' | 'river' | 'gate' | 'building-entrance';
export type PathGroup = 'main' | 'campus2' | 'river';
export type TransformHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

export type Selection =
  | { type: 'building'; id: string }
  | { type: 'label'; index: number; placement: number }
  | { type: 'park'; index: number }
  | { type: 'gate'; index: number }
  | { type: 'path'; group: PathGroup; index: number }
  | null;

export const featureTypes = {
  buildings: { label: 'Buildings', search: 'buildings', icon: 'M4 21V8l8-5 8 5v13M2 21h20M9 21v-5h6v5M9 10h.01M15 10h.01' },
  parks: { label: 'Parks', search: 'parks', icon: 'M12 22v-5M12 2l-5 7h3l-5 7h14l-5-7h3z' },
  gates: { label: 'Gates', search: 'gates', icon: 'M3 21V5h4v16m10 0V5h4v16M7 8h10M7 17h10M12 8v9' },
  entrances: { label: 'Building entrances', search: 'entrances', icon: 'M13 4h6v16h-6M4 12h11m-4-4 4 4-4 4' },
  labels: { label: 'Labels', search: 'labels', icon: 'M4 7V4h16v3M12 4v16M8 20h8' },
  rivers: { label: 'Rivers', search: 'rivers', icon: 'M2 8q2.5-4 5 0t5 0 5 0 5 0M2 16q2.5-4 5 0t5 0 5 0 5 0' },
  walkways: { label: 'Walkways', search: 'walkways', icon: 'M4 20c10 0 3-16 13-16m-7 16c10 0 3-16 11-16' },
} as const;

export type FeatureType = keyof typeof featureTypes;

export interface FeatureRow {
  key: string;
  name: string;
  target: NonNullable<Selection>;
  type: FeatureType;
  detail?: string;
}

export type CreationTool = Exclude<ToolMode, 'select' | 'transform'>;

export const drawingTools = [
  { id: 'rect', label: 'Rectangle', activeLabel: 'Draw rectangle', icon: 'M4 6h16v12H4z' },
  { id: 'polygon', label: 'Polygon', activeLabel: 'Draw polygon', icon: 'M12 3 21 9l-3.5 11h-11L3 9z' },
  { id: 'river', label: 'River', activeLabel: 'Draw river', icon: featureTypes.rivers.icon },
  { id: 'path', label: 'Walkway', activeLabel: 'Draw walkway', icon: 'M4 20c10 0 3-16 13-16m-7 16c10 0 3-16 11-16' },
] as const;

export const markerTools = [
  { id: 'label', label: 'Label', activeLabel: 'Add label', icon: featureTypes.labels.icon },
  { id: 'gate', label: 'Gate', activeLabel: 'Add gate', icon: 'M3 21V5h4v16m10 0V5h4v16M7 8h10M7 17h10M12 8v9' },
  { id: 'building-entrance', label: 'Building entrance', activeLabel: 'Add building entrance', icon: 'M13 4h6v16h-6M4 12h11m-4-4 4 4-4 4' },
] as const;

export const toolButton = 'inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-brand-crimson disabled:cursor-not-allowed disabled:opacity-45';
export const activeTool = 'border-brand-crimson/30 bg-brand-crimson-wash text-brand-crimson';
export const inactiveTool = 'border-border-subtle bg-canvas-paper text-ink-secondary hover:border-brand-crimson hover:text-ink-primary';
export const featureTypeOptions = Object.keys(featureTypes) as FeatureType[];

export interface PendingShape {
  kind: 'closed' | 'gate' | 'building-entrance';
  svgPath?: string;
  x: number;
  y: number;
}

export interface HistorySnapshot {
  svgPath: string;
  centerX: number;
  centerY: number;
  labelTransform?: { scale: number; rotation: number };
}

export function formatViewBox(vb: ViewBoxRect): string {
  return `${vb.x} ${vb.y} ${vb.width} ${vb.height}`;
}

export function rotatePoint(p: MapPoint, center: MapPoint, angle: number): MapPoint {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const dx = p.x - center.x;
  const dy = p.y - center.y;
  return {
    x: center.x + dx * cos - dy * sin,
    y: center.y + dx * sin + dy * cos,
  };
}

export function transformHandlesForBounds(bounds: { minX: number; minY: number; maxX: number; maxY: number }) {
  const { minX, minY, maxX, maxY } = bounds;
  const midX = (minX + maxX) / 2;
  const midY = (minY + maxY) / 2;
  return [
    { id: 'nw' as TransformHandle, x: minX, y: minY, cursor: 'cursor-nwse-resize' },
    { id: 'n' as TransformHandle, x: midX, y: minY, cursor: 'cursor-ns-resize' },
    { id: 'ne' as TransformHandle, x: maxX, y: minY, cursor: 'cursor-nesw-resize' },
    { id: 'e' as TransformHandle, x: maxX, y: midY, cursor: 'cursor-ew-resize' },
    { id: 'se' as TransformHandle, x: maxX, y: maxY, cursor: 'cursor-nwse-resize' },
    { id: 's' as TransformHandle, x: midX, y: maxY, cursor: 'cursor-ns-resize' },
    { id: 'sw' as TransformHandle, x: minX, y: maxY, cursor: 'cursor-nesw-resize' },
    { id: 'w' as TransformHandle, x: minX, y: midY, cursor: 'cursor-ew-resize' },
  ];
}
