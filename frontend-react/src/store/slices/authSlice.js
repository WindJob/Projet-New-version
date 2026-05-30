import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { authAPI, userAPI } from '../../services/api';

const savedUser = (() => {
  try { return JSON.parse(localStorage.getItem('user')); } catch { return null; }
})();

const initialState = {
  user: savedUser,
  token: localStorage.getItem('token') || null,
  refreshToken: localStorage.getItem('refresh_token') || null,
  isAuthenticated: !!localStorage.getItem('token'),
  loading: false,
  error: null,
};

export const loginUser = createAsyncThunk('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const res = await authAPI.login(credentials);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.detail || 'Login failed. Please check your credentials.');
  }
});

export const registerUser = createAsyncThunk('auth/register', async (data, { rejectWithValue }) => {
  try {
    const res = await authAPI.register(data);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.detail || 'Registration failed. Please try again.');
  }
});

export const loginWithGoogle = createAsyncThunk('auth/loginWithGoogle', async (credential, { rejectWithValue }) => {
  try {
    const res = await authAPI.loginWithGoogle({ credential });
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.detail || 'Connexion Google échouée. Vérifiez votre compte.');
  }
});

// Fetches avatar_url from the backend and syncs it into Redux + localStorage.
// Called on app startup and after any profile save to ensure consistency across devices.
export const fetchUserAvatar = createAsyncThunk('auth/fetchAvatar', async (_, { getState, rejectWithValue }) => {
  const { user } = getState().auth;
  if (!user?.id) return rejectWithValue('no user');
  try {
    if (user.role === 'provider') {
      const res = await userAPI.getProviderByUser(user.id);
      return res.data?.avatar_url || null;
    }
    const res = await authAPI.getMe();
    return res.data?.avatar_url || null;
  } catch {
    return rejectWithValue('fetch failed');
  }
});

const persistUser = (user) => localStorage.setItem('user', JSON.stringify(user));

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.refreshToken = null;
      state.isAuthenticated = false;
      state.error = null;
      localStorage.removeItem('token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('user');
    },
    setUser: (state, action) => {
      state.user = action.payload;
      persistUser(action.payload);
    },
    setUserAvatar: (state, action) => {
      if (state.user) {
        state.user = { ...state.user, avatar_url: action.payload };
        persistUser(state.user);
      }
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.isAuthenticated = true;
        const token = action.payload.access_token || action.payload.token;
        state.token = token;
        state.refreshToken = action.payload.refresh_token || null;
        state.user = {
          id: action.payload.user_id,
          email: action.payload.email,
          full_name: action.payload.full_name,
          role: action.payload.role,
          avatar_url: action.payload.avatar_url || null,
        };
        localStorage.setItem('token', token);
        if (action.payload.refresh_token) localStorage.setItem('refresh_token', action.payload.refresh_token);
        persistUser(state.user);
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.loading = false;
        state.isAuthenticated = true;
        const token = action.payload.access_token || action.payload.token;
        state.token = token;
        state.refreshToken = action.payload.refresh_token || null;
        state.user = {
          id: action.payload.user_id,
          email: action.payload.email,
          full_name: action.payload.full_name,
          role: action.payload.role,
          avatar_url: action.payload.avatar_url || null,
        };
        localStorage.setItem('token', token);
        if (action.payload.refresh_token) localStorage.setItem('refresh_token', action.payload.refresh_token);
        persistUser(state.user);
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(loginWithGoogle.pending,   (state) => { state.loading = true; state.error = null; })
      .addCase(loginWithGoogle.fulfilled, (state, action) => {
        state.loading = false;
        state.isAuthenticated = true;
        const token = action.payload.access_token || action.payload.token;
        state.token = token;
        state.refreshToken = action.payload.refresh_token || null;
        state.user = { id: action.payload.user_id, email: action.payload.email, full_name: action.payload.full_name, role: action.payload.role, avatar_url: action.payload.avatar_url || null };
        localStorage.setItem('token', token);
        if (action.payload.refresh_token) localStorage.setItem('refresh_token', action.payload.refresh_token);
        persistUser(state.user);
      })
      .addCase(loginWithGoogle.rejected,  (state, action) => { state.loading = false; state.error = action.payload; })
      .addCase(fetchUserAvatar.fulfilled, (state, action) => {
        if (state.user && action.payload) {
          state.user = { ...state.user, avatar_url: action.payload };
          persistUser(state.user);
        }
      });
  },
});

export const { logout, setUser, setUserAvatar, clearError } = authSlice.actions;
export default authSlice.reducer;
