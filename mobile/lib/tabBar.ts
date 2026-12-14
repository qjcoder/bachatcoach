/**
 * Floating glass tab bar geometry — shared by the tab layout and every tab screen
 * so content can scroll underneath the bar without being hidden by it.
 */
export const TAB_BAR_HEIGHT = 64;
export const TAB_BAR_SIDE_MARGIN = 16;

/** Distance from the screen bottom to the bar's bottom edge. */
export function tabBarBottomOffset(safeBottom: number) {
  return Math.max(safeBottom, 12);
}

/** Space a scroll view needs at its bottom so the last item clears the bar. */
export function tabBarInset(safeBottom: number) {
  return TAB_BAR_HEIGHT + tabBarBottomOffset(safeBottom) + 12;
}
