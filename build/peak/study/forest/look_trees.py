import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from common import *
import common
W = sys.argv[sys.argv.index('--') + 1]; P = sys.argv[sys.argv.index('--') + 2]; sheet = sys.argv[sys.argv.index('--') + 3]
begin(1500, 820, 40, sun=(30, 140)); L = leaf(sheet); B = plain('bark', (.11, .085, .065)); N = snowy('pad', 26, .3)
which = lambda a: 0 if a[2] < 18 or a[2] > 39 else 2 if a[2] < 20 else 1
ground(150)
D = {(k, l): load(f"{W}/{k}_{l}.json", [L, B, N], which)[0] for k in ("tree8", "tree9", "tree7") for l in (0, 1, 2, 3)}
for j, k in enumerate(("tree8", "tree9", "tree7")):
    for l in range(4): put(D[k, l], -20 + l * 9.0 + (0, 0, 27 * 0)[j], (0, 12, -7)[j] * 1.0, 0) if j != 1 else put(D[k, l], -15.5 + l * 9.0, -3.5, 0)
shoot(P + "/trees.jpg", (-2, -34, 7), (-4, 0, 7), 60)
shoot(P + "/tree_near.jpg", (-17.2, -9, 1.9), (-19.6, 0, 4.2), 58)
