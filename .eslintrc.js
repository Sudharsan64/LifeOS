module.exports = {
  root: true,
  parser: '@babel/eslint-parser',
  env: { es2022: true, node: true, jest: true },
  extends: ['eslint:recommended', 'plugin:react-hooks/recommended'],
  plugins: ['react'],
  rules: {
    'react/jsx-uses-react': 'error',
    'react/jsx-uses-vars': 'error',
    'react/jsx-no-undef': 'error',
    'react/jsx-no-duplicate-props': 'error',
    'no-unused-vars': ['error', { args: 'none', ignoreRestSiblings: true }],
  },
  ignorePatterns: ['android/**'],
};
