/**
 * Widget registry: lesson JSON names a widget ("two-link-arm"), and this maps
 * the name to its component. Each widget is its own small file, loaded only
 * when a lesson uses it.
 */
import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { WidgetProps } from './TwoLinkArmWidget';

export const widgets: Record<string, LazyExoticComponent<ComponentType<WidgetProps>>> = {
  'two-link-arm': lazy(() => import('./TwoLinkArmWidget')),
  'unit-circle': lazy(() => import('./UnitCircleWidget')),
  lever: lazy(() => import('./LeverWidget')),
  circuit: lazy(() => import('./CircuitWidget')),
  battery: lazy(() => import('./BatteryWidget')),
};

export const widgetNames = Object.keys(widgets);
