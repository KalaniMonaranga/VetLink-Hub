import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div style={{ padding: '2rem', fontFamily: 'sans-serif' }}>
      <h1>Page Not Found</h1>
      <Link to="/">Return home</Link>
    </div>
  );
}
