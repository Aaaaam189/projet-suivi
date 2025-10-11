import React from 'react';
import { useSearchParams } from 'react-router-dom';

function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  console.log('ResetPassword component rendered!');
  console.log('Token:', token);

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial' }}>
      <h1>Reset Password Page</h1>
      <p>Token from URL: {token || 'No token found'}</p>
      <form>
        <div>
          <label>New Password: </label>
          <input type="password" />
        </div>
        <div>
          <label>Confirm Password: </label>
          <input type="password" />
        </div>
        <button type="submit">Reset Password</button>
      </form>
    </div>
  );
}

export default ResetPassword;