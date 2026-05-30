import React from 'react';
import { useLocation } from 'react-router-dom';
import Navbar from './Navbar';

const STANDALONE_ROUTES = ['/login', '/register', '/forgot-password', '/emergency', '/chatbot', '/admin', '/provider', '/client', '/messages', '/search'];

export default function Navigation() {
  const { pathname } = useLocation();
  const isStandalone = STANDALONE_ROUTES.some(r => pathname === r || pathname.startsWith(r + '/') || pathname.startsWith(r + '?'));
  if (isStandalone) return null;
  return <Navbar />;
}
