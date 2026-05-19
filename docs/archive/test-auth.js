const testAuth = async () => {
  try {
    const res = await fetch('http://localhost:3000/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'test123456@example.com', password: 'Password123!', name: 'Test User' })
    });
    const text = await res.text();
    console.log('REGISTER RESPONSE:', res.status, text);

    const res2 = await fetch('http://localhost:3000/api/inquiry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'test@example.com', subject: 'Test', message: 'Message' })
    });
    const text2 = await res2.text();
    console.log('INQUIRY RESPONSE:', res2.status, text2);
    
    // Login
    const res3 = await fetch('http://localhost:3000/api/auth/callback/credentials', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ email: 'test123456@example.com', password: 'Password123!' })
    });
    const text3 = await res3.text();
    console.log('LOGIN RESPONSE:', res3.status, text3);

  } catch (e) {
    console.error(e);
  }
}
testAuth();
