'use strict';

// The FDK serverless runtime loads each module in a sandbox where
// `exports = { ... }` replaces the module's exports. Plain Node keeps the
// original object instead, so under Node every module would export nothing.
// This hook makes Node read the reassigned `exports` for files in server/.
const Module = require('module');
const path = require('path');

const serverDir = path.resolve(__dirname, '../server') + path.sep;
const compile = Module.prototype._compile;

Module.prototype._compile = function (content, filename) {
  if (filename.startsWith(serverDir)) {
    return compile.call(this, `${content}\nmodule.exports = exports;\n`, filename);
  }
  return compile.call(this, content, filename);
};
