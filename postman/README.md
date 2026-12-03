# Nesser Postman API Tests

This folder contains the Postman collection, a safe environment template, and a summary of the second recorded Collection Runner execution.

## Contents

- `Nesser.postman_collection.json` — API test collection (Postman Collection v2.1).
- `Nesser.postman_environment.example.json` — importable template; credentials and tokens are blank.
- `reports/RUN-2-2026-12-03.md` — summary of Run 2 results.

## Import into Postman

1. Import `Nesser.postman_collection.json`.
2. Import `Nesser.postman_environment.example.json`.
3. Select the imported `Nesser - Example` environment.
4. Duplicate the environment locally and rename the duplicate to `Nesser - Local`.
5. Fill `adminEmail` and `adminPassword` in the local copy. Keep tokens and customer credentials local; the collection generates customer credentials during registration.
6. Confirm `baseUrl` points to the intended API deployment.
7. Populate fixture IDs only with IDs from the target test database, or automate their setup in the collection.

## Security notes

- Never commit a real Postman environment export containing tokens, passwords, private IDs, or other local data.
- Commit only this example environment. The local environment is excluded by `.gitignore`.
- Do not place production credentials or live JWTs in collection scripts, request bodies, screenshots, or reports.
- The admin credentials are parameterized as `{{adminEmail}}` and `{{adminPassword}}`.

## Run status

Run 2 recorded **275 passed assertions and 82 failed assertions** (77.03% pass rate). This is an interim test result, not a final sign-off. Review the report before citing the result in a portfolio or project README.
