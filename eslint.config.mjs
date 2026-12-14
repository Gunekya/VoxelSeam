export default [{
 files:['**/*.js','**/*.mjs'],
 rules:{
  'no-unreachable':'error','no-dupe-keys':'error','no-duplicate-case':'error',
  'no-const-assign':'error','no-func-assign':'error','no-self-assign':'error',
  'no-fallthrough':'error','no-loss-of-precision':'error','no-unsafe-finally':'error',
  'no-async-promise-executor':'error','no-unexpected-multiline':'error'
 }
}];
