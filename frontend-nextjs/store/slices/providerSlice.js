'use client';
import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  providers: [],
  selectedProvider: null,
  loading: false,
  error: null,
  filters: { query: '', category: '', city: '', minRating: 0 },
};

const providerSlice = createSlice({
  name: 'provider',
  initialState,
  reducers: {
    setProviders:        (state, action) => { state.providers        = action.payload; },
    setSelectedProvider: (state, action) => { state.selectedProvider = action.payload; },
    setLoading:          (state, action) => { state.loading          = action.payload; },
    setError:            (state, action) => { state.error            = action.payload; },
    setFilters:          (state, action) => { state.filters = { ...state.filters, ...action.payload }; },
  },
});

export const { setProviders, setSelectedProvider, setLoading, setError, setFilters } = providerSlice.actions;
export default providerSlice.reducer;
