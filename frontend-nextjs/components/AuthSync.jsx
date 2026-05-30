'use client';
import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchUserAvatar } from '@/store/slices/authSlice';

export default function AuthSync() {
  const dispatch = useDispatch();
  const { isAuthenticated, user } = useSelector(s => s.auth);

  useEffect(() => {
    if (isAuthenticated && user?.id) {
      dispatch(fetchUserAvatar());
    }
  }, [isAuthenticated, user?.id, dispatch]);

  return null;
}
