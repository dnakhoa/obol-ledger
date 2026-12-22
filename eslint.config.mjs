import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier/flat';

// `no-restricted-syntax` replaces its list rather than adding to it, so a block
// that needs more selectors has to repeat these.
const restrictedEverywhere = [
  {
    // Money is stored in integer minor units. Floating point arithmetic on
    // it silently loses cents, so the domain uses bigint end to end.
    selector: "NewExpression[callee.name='Number'][arguments.0.type='Identifier']",
    message: 'Do not coerce money values with Number(); keep them as bigint.',
  },
  {
    // Short arrows stay fine as callbacks and one-line helpers. Anything
    // with a body at module level gets the keyword, so it reads as a step.
    selector:
      ":matches(Program, ExportNamedDeclaration) > VariableDeclaration > VariableDeclarator > ArrowFunctionExpression[body.type='BlockStatement']",
    message: 'Write a module-level function with a body as a `function` declaration.',
  },
];

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      'no-restricted-syntax': ['error', ...restrictedEverywhere],
      // A function that changes its argument looks the same at the call site as
      // one that only reads it. Return the new value instead.
      'no-param-reassign': ['error', { props: true }],
    },
  },
  {
    // Pages and components are left out: their return type is always JSX, and
    // `condition ? <A /> : <B />` is how JSX branches.
    files: ['src/server/**/*.ts', 'src/lib/**/*.ts'],
    rules: {
      '@typescript-eslint/explicit-module-boundary-types': 'error',
      'no-nested-ternary': 'error',
    },
  },
  {
    // A service's type is `ReturnType` of its factory. Writing it on the factory
    // too would list every method twice, so here the methods state theirs.
    files: ['src/server/services/**/*.ts', 'src/server/container.ts'],
    rules: {
      '@typescript-eslint/explicit-module-boundary-types': 'off',
      'no-restricted-syntax': [
        'error',
        ...restrictedEverywhere,
        {
          selector:
            'ExportNamedDeclaration > FunctionDeclaration:not([returnType]):not([id.name=/^(create[A-Z]|servicesFor$)/])',
          message: 'State the return type of an exported function.',
        },
        {
          selector:
            'ReturnStatement > ObjectExpression > Property[method=true] > FunctionExpression:not([returnType])',
          message: 'State the return type of a service method.',
        },
      ],
    },
  },
  globalIgnores(['.next/**', 'out/**', 'build/**', 'coverage/**', 'next-env.d.ts', 'drizzle/**']),
]);
