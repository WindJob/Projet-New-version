'use client';
import { configureStore } from '@reduxjs/toolkit';
import authReducer    from '@/store/slices/authSlice';
import userReducer    from '@/store/slices/userSlice';
import providerReducer from '@/store/slices/providerSlice';

export const store = configureStore({
  reducer: {
    auth:     authReducer,
    user:     userReducer,
    provider: providerReducer,
  },
});

export default store;
