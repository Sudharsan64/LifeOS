// src/hooks/useAuthListener.js
import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { subscribeToAuthChanges } from '../services/firebase/authService';
import { setUser, setAuthError } from '../redux/slices/authSlice';

/**
 * Mounted once at the app root. Resolves `authLoading` in authSlice by
 * either setting a real user or null, so RootNavigator can decide between
 * the Auth stack and Main tabs. Firebase controls the session.
 */
const useAuthListener = () => {
  const dispatch = useDispatch();

  useEffect(() => {
    let unsubscribe = () => {};
    try {
      unsubscribe = subscribeToAuthChanges((user) => {
        dispatch(setUser(user));
      });
    } catch (err) {
      dispatch(setAuthError(err?.message ?? 'Failed to initialize authentication'));
    }
    return () => unsubscribe();
  }, [dispatch]);
};

export default useAuthListener;
