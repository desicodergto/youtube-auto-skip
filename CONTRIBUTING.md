# Contributing to YouTube Auto Skip

Thank you for helping improve YouTube Auto Skip. Contributions should keep the
extension focused, privacy-conscious, and safe to use.

## Before you start

- Read the [README](README.md) and [security policy](SECURITY.md).
- For a security vulnerability, do not open a public issue. Follow the private
  reporting process in `SECURITY.md`.
- Keep changes focused and explain user-facing behavior clearly.

## Local development

The project has no build step or runtime dependencies. Load the repository as
an unpacked Chrome extension and reload it after source changes.

Run the tests before submitting a change:

```sh
npm test
```

## Coding standards

- Use PascalCase for classes and camelCase for variables and functions.
- Prefer `const` over `let` and use early returns.
- Avoid nested conditionals and single-letter variable names, except loop counters.
- Keep functions under 40 lines and files under 300 lines where practical.
- Add JSDoc comments for exported functions.
- Do not add `console.log` statements to production code.

## Pull requests

1. Create a focused branch from `main`.
2. Make the smallest complete change that solves the problem.
3. Run `npm test` and manually test the extension when behavior changes.
4. Update the README or project notes when user behavior or limitations change.
5. Complete the pull-request template and describe testing performed.

Please do not include secrets, personal data, generated archives, or unrelated
formatting changes in a pull request.
