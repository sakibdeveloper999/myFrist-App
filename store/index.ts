import { configureStore, createSlice, PayloadAction } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  class: string;
  subjects: string[];
  streak: number;
  studyGoalHours: number;
  preferredLang: 'en' | 'bn';
}

interface AuthState {
  isLoggedIn: boolean;
  token: string | null;
  user: UserProfile | null;
  loading: boolean;
}

const initialAuthState: AuthState = {
  isLoggedIn: false,
  token: null,
  user: null,
  loading: true
};

const authSlice = createSlice({
  name: 'auth',
  initialState: initialAuthState,
  reducers: {
    setCredentials: (
      state,
      action: PayloadAction<{ token: string; user: UserProfile }>
    ) => {
      state.isLoggedIn = true;
      state.token = action.payload.token;
      state.user = action.payload.user;
      state.loading = false;
      
      // Save credentials persistently
      AsyncStorage.setItem('auth_token', action.payload.token);
      AsyncStorage.setItem('user_profile', JSON.stringify(action.payload.user));
    },
    updateUserProfile: (state, action: PayloadAction<UserProfile>) => {
      state.user = action.payload;
      AsyncStorage.setItem('user_profile', JSON.stringify(action.payload));
    },
    logout: (state) => {
      state.isLoggedIn = false;
      state.token = null;
      state.user = null;
      state.loading = false;
      
      AsyncStorage.removeItem('auth_token');
      AsyncStorage.removeItem('user_profile');
    },
    setLoaded: (state) => {
      state.loading = false;
    }
  }
});

export const { setCredentials, updateUserProfile, logout, setLoaded } = authSlice.actions;

// Study session Slice for active Pomodoro states
interface StudyState {
  currentTimerMinutes: number;
  isActive: boolean;
  sessionSubject: string | null;
}

const initialStudyState: StudyState = {
  currentTimerMinutes: 25,
  isActive: false,
  sessionSubject: null
};

const studySlice = createSlice({
  name: 'study',
  initialState: initialStudyState,
  reducers: {
    startTimer: (state, action: PayloadAction<{ minutes: number; subject: string }>) => {
      state.currentTimerMinutes = action.payload.minutes;
      state.isActive = true;
      state.sessionSubject = action.payload.subject;
    },
    stopTimer: (state) => {
      state.isActive = false;
      state.sessionSubject = null;
    }
  }
});

export const { startTimer, stopTimer } = studySlice.actions;

// Configure store
export const store = configureStore({
  reducer: {
    auth: authSlice.reducer,
    study: studySlice.reducer
  }
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

// Async function to load saved session at startup
export const bootstrapAuth = async () => {
  try {
    const token = await AsyncStorage.getItem('auth_token');
    const profileJson = await AsyncStorage.getItem('user_profile');
    
    if (token && profileJson) {
      const user = JSON.parse(profileJson);
      store.dispatch(setCredentials({ token, user }));
    } else {
      store.dispatch(setLoaded());
    }
  } catch (e) {
    console.error('Failed to load local auth credentials:', e);
    store.dispatch(setLoaded());
  }
};
