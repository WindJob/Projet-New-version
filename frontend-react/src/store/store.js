import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import userReducer from './slices/userSlice';
import providerReducer from './slices/providerSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    user: userReducer,
    provider: providerReducer,
  },
});

export default store;
