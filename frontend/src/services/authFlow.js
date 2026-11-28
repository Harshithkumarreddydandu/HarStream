export async function registerUserRequest(api, payload = {}) {
  const {
    name,
    email,
    password,
    confirmPassword,
    plan,
    avatar,
  } = payload;

  return api.post('/auth/register', {
    name,
    email,
    password,
    confirmPassword,
    plan,
    avatar,
  });
}

export async function loginUserRequest(api, payload = {}) {
  const { email, password } = payload;
  return api.post('/auth/login', { email, password });
}
