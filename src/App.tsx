import { useEffect, useState } from 'react';
import BookingPage from '@/pages/BookingPage';
import AdminPage from '@/pages/AdminPage';

function getPath(): string {
  return window.location.pathname;
}

export default function App() {
  const [path, setPath] = useState<string>(getPath());

  useEffect(() => {
    const onPop = () => setPath(getPath());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  if (path.startsWith('/admin')) {
    return <AdminPage />;
  }
  return <BookingPage />;
}
