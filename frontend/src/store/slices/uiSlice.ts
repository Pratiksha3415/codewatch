import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface UiState {
  sidebarCollapsed: boolean;
  activeScanId: string | null;
  scanProgress: Record<string, { progress: number; stage: string }>;
}

const uiSlice = createSlice({
  name: 'ui',
  initialState: { sidebarCollapsed: false, activeScanId: null, scanProgress: {} } as UiState,
  reducers: {
    toggleSidebar: (state) => { state.sidebarCollapsed = !state.sidebarCollapsed; },
    setScanProgress: (state, action: PayloadAction<{ scanId: string; progress: number; stage: string }>) => {
      state.scanProgress[action.payload.scanId] = { progress: action.payload.progress, stage: action.payload.stage };
    },
    clearScanProgress: (state, action: PayloadAction<string>) => {
      delete state.scanProgress[action.payload];
    },
    setActiveScan: (state, action: PayloadAction<string | null>) => {
      state.activeScanId = action.payload;
    },
  },
});

export const { toggleSidebar, setScanProgress, clearScanProgress, setActiveScan } = uiSlice.actions;
export default uiSlice.reducer;
