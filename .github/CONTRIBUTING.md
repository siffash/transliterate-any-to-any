# Contributing to transliterate-any-to-any

Thank you for helping to improve the library. Contributions of every size are welcome: a single wrong spelling is a useful report.

## Reporting a wrong transliteration or a bug

Open an [issue](https://github.com/siffash/transliterate-any-to-any/issues) and include:

- the input text, the `from` and `to` languages and the `spelling` option, if you used one;
- the output you got and the output you expected;
- a source for the expected spelling where possible, such as a Wikipedia article in the target language, an official gazetteer or a published style guide;
- the library version (`npm ls transliterate-any-to-any`) and the environment (Node.js version or browser).

The library is meant for proper names: toponyms, personal names and names of organizations or brands. Running text and exonyms are out of scope.

## Asking for help

Use [GitHub Discussions](https://github.com/siffash/transliterate-any-to-any/discussions) for questions about usage, language conventions or integration.

## Contributing code or rules

1. Fork the repository and create a branch from `main`.
2. Install dependencies with `npm ci` (Node.js 22 or later).
3. Make your change. Rule sets live in `src/data/<language>/*.rules.ts`, written in [ICU transform syntax](https://unicode-org.github.io/icu/userguide/transforms/general/rules.html); `src/converters/<source>/<source>-<target>.ts` chains them for each direction.
4. Add a test case for the fixed or new behavior under `tests/`.
5. Run the same checks as the continuous integration:

   ```sh
   npm run format:check
   npm run lint
   npm run type-check
   npm run test:run
   npm run build
   ```

6. Open a pull request that explains the change and, for spelling changes, cites the convention it follows.

## Code of conduct

Everyone taking part in this project is expected to follow the [Code of Conduct](CODE_OF_CONDUCT.md).
