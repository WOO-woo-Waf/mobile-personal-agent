import Screen from './panel.ui.js';

const route = 'toolpkg:com.personal.fatloss:ui:dinner_budget';
const title = { zh: '减脂助手', en: 'Fat loss assistant' };

export function registerToolPkg(): boolean {
  ToolPkg.registerUiRoute({
    id: 'fatloss_dashboard',
    route,
    runtime: 'compose_dsl',
    screen: Screen,
    params: {},
    title,
  });
  ToolPkg.registerNavigationEntry({
    id: 'fatloss_sidebar',
    route,
    surface: 'main_sidebar_plugins',
    title,
    icon: Icons.Book,
    order: 120,
  });
  return true;
}
