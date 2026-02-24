const path = require('path');

// Identical to rspack.config.js except jsc.baseUrl is set.
// This causes SWC to canonicalize symlinked file paths, breaking
// resolve.symlinks: false.
module.exports = {
  entry: './src/index.ts',
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: 'bundle.js',
  },
  resolve: {
    extensions: ['.ts', '.js'],
    symlinks: false,
  },
  module: {
    rules: [
      {
        test: /\.ts$/,
        loader: 'builtin:swc-loader',
        options: {
          jsc: {
            baseUrl: __dirname, // <-- THIS BREAKS SYMLINK RESOLUTION
            parser: {
              syntax: 'typescript',
            },
          },
        },
      },
    ],
  },
  mode: 'development',
  target: 'node',
};
