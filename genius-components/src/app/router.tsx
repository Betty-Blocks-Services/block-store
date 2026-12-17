import {
  createBrowserRouter,
  type LazyRouteFunction,
  type RouteObject,
} from 'react-router';

import { redirectToComponentEditor } from './redirectToComponentEditor';
import { RouteLoadingFallback } from './RouteLoadingFallback';
import { ComponentEditorPage } from '@/pages/componentEditor/ComponentEditorPage';

const lazyAutoCompletePlayback: LazyRouteFunction<RouteObject> = async () => {
  const { AutoCompletePagePlayback } = await import(
    '@/pages/autocompleteDemo/AutoCompletePagePlayback'
  );

  return { Component: AutoCompletePagePlayback };
};

const lazyAutoCompletePlayground: LazyRouteFunction<RouteObject> = async () => {
  const { AutoCompletePlayground } = await import(
    '@/pages/autocompleteDemo/AutoCompletePlayground'
  );

  return { Component: AutoCompletePlayground };
};

const lazyGeneratePage: LazyRouteFunction<RouteObject> = async () => {
  const { GeneratePage } = await import('@/pages/generate/GeneratePage');

  return { Component: GeneratePage };
};

const lazyInteractionsEditorPage: LazyRouteFunction<RouteObject> = async () => {
  const { InteractionsEditorPage } = await import(
    '@/pages/interactionsEditor/InteractionsEditorPage'
  );

  return { Component: InteractionsEditorPage };
};

const lazyPagePreviewPage: LazyRouteFunction<RouteObject> = async () => {
  const { PagePreviewPage } = await import(
    '@/pages/pagePreview/PagePreviewPage'
  );

  return { Component: PagePreviewPage };
};

const lazyPopoutPlaygroundPage: LazyRouteFunction<RouteObject> = async () => {
  const { PopoutPlaygroundPage } = await import(
    '@/pages/popoutPlayground/PopoutPlaygroundPage'
  );

  return { Component: PopoutPlaygroundPage };
};

const lazyWcagReportPage: LazyRouteFunction<RouteObject> = async () => {
  const { WcagReportPage } = await import('@/pages/wcagReport/WcagReportPage');

  return { Component: WcagReportPage };
};

export const router = createBrowserRouter([
  {
    path: '/',
    loader: redirectToComponentEditor,
  },
  {
    path: '/component-editor',
    Component: ComponentEditorPage,
  },
  {
    path: '/component-editor/:componentName',
    Component: ComponentEditorPage,
  },
  {
    path: '/component-editor/:componentName/:tab',
    Component: ComponentEditorPage,
  },
  {
    path: '/interaction-editor',
    lazy: lazyInteractionsEditorPage,
    HydrateFallback: RouteLoadingFallback,
  },
  {
    path: '/interaction-editor/:name',
    lazy: lazyInteractionsEditorPage,
    HydrateFallback: RouteLoadingFallback,
  },
  {
    path: '/interaction-editor/:name/:tab',
    lazy: lazyInteractionsEditorPage,
    HydrateFallback: RouteLoadingFallback,
  },
  {
    path: '/popout-playground',
    lazy: lazyPopoutPlaygroundPage,
    HydrateFallback: RouteLoadingFallback,
  },
  {
    path: '/generate',
    lazy: lazyGeneratePage,
    HydrateFallback: RouteLoadingFallback,
  },
  {
    path: '/preview',
    lazy: lazyPagePreviewPage,
    HydrateFallback: RouteLoadingFallback,
  },
  {
    path: '/preview/:page',
    lazy: lazyPagePreviewPage,
    HydrateFallback: RouteLoadingFallback,
  },
  {
    path: '/wcag-report',
    lazy: lazyWcagReportPage,
    HydrateFallback: RouteLoadingFallback,
  },
  {
    path: '/autocomplete',
    lazy: lazyAutoCompletePlayground,
    HydrateFallback: RouteLoadingFallback,
  },
  {
    path: '/autocomplete/:page',
    lazy: lazyAutoCompletePlayback,
    HydrateFallback: RouteLoadingFallback,
  },
]);
