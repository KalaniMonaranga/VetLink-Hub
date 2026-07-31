import { Link } from 'react-router-dom';

export function UnauthorizedPage() {
  return (
    <div style={{ padding: '2rem', fontFamily: 'sans-serif' }}>
      <h1>Unauthorized</h1>
      <p>Your account role does not have access to this page.</p>
      <Link to="/">Return home</Link>
    </div>
  );
}
