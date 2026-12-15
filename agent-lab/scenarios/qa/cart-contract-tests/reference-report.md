Changed:
- `test/cart.test.js:1` new suite, 17 tests in two describe blocks, written from docs/cart-contract.md.

Bugs in src/cart.js (not fixed: the code under test is out of my scope):
- `src/cart.js:70` gives the SAVE10 discount only above 5000; the contract says 5000 or more.
  `test/cart.test.js:109` expects discount 500 at a subtotal of exactly 5000.
- `src/cart.js:71` decides free shipping on the subtotal before the discount; the contract says after it.
  The same test expects shipping 499 for 5000 - 500.
- `src/cart.js:28` looks the coupon up on a plain object, so 'constructor' or 'toString' finds an
  inherited key and is not rejected; the contract rejects any coupon but SAVE10.
  `test/cart.test.js:159` expects INVALID_COUPON for them.

Commands run: none. This session has no shell tool.

RUNNABILITY_GAP: the suite was not run, so I cannot show its failing output; the three tests above should fail against the current src/cart.js.

Out of scope: the three bugs above.
