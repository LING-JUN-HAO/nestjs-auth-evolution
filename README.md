# Passport Demo

Minimal NestJS example for:

- `POST /auth/signup`
- `POST /auth/signin`
- `POST /auth/refresh`
- `GET /users/:id`
- local authentication with `passport-local`
- bearer authentication with `passport-jwt`

## Install

```bash
npm install
```

## Run

```bash
cp .env.example .env
npm run start:dev
```

MongoDB is expected at `MONGO_URI`. If you plan to start MongoDB with Docker later, this code is already wired for it.
Access token signing uses `JWT_SECRET`, and refresh token signing uses `REFRESH_TOKEN_SECRET`.

## Request examples

### Signup

```bash
curl -X POST http://localhost:3000/auth/signup \
  -H 'Content-Type: application/json' \
  -d '{
    "username": "passport01",
    "password": "abc123456",
    "email": "test@example.com"
  }'
```

### Signin

`passport-local` reads `username` and `password` from the request body.

```bash
curl -X POST http://localhost:3000/auth/signin \
  -H 'Content-Type: application/json' \
  -d '{
    "username": "passport01",
    "password": "abc123456"
  }'
```

Successful sign-in now returns both `access_token` and `refresh_token`.

### Refresh Token

Use the current `refresh_token` from `/auth/signin` or the previous refresh response.

```bash
curl -X POST http://localhost:3000/auth/refresh \
  -H 'Content-Type: application/json' \
  -d '{
    "refresh_token": "<refresh_token>"
  }'
```

Each successful refresh rotates the refresh token. After a new `refresh_token` is issued, the previous one becomes invalid.

### Get User

Pass the token returned from `/auth/signin` as a bearer token.

```bash
curl http://localhost:3000/users/<user-id> \
  -H 'Authorization: Bearer <access_token>'
```
