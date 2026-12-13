// Ids shared by SegmentedTabs and the panel it controls.
export function tabPanelId(idBase: string) {
  return `${idBase}-panel`;
}

export function tabId(idBase: string, value: string) {
  return `${idBase}-tab-${value}`;
}
