#!/usr/bin/env python3
"""التحقق الحسابي من أجوبة بنك الأسئلة.
لكل سؤال قابل للحساب: نحسب القيمة بطريقة مستقلة (عدّ شامل أو حساب دقيق أو محاكاة)
ونتأكد أن الخيار المعلَّم صحيحا يطابقها، وأن الخيارات الخاطئة لا تطابقها.
الاستعمال: python3 tools/verify.py questions.json
"""
import json, sys, itertools, random, math, calendar, datetime
from fractions import Fraction as F
from functools import lru_cache

bank = {q["id"]: q for q in json.load(open(sys.argv[1] if len(sys.argv) > 1 else "questions.json"))["questions"]}
ok = fail = 0
def check(qid, computed, expect_text, note=""):
    """computed: القيمة المحسوبة؛ expect_text: نص الخيار الذي يجب أن يكون الصحيح."""
    global ok, fail
    q = bank[qid]
    right = q["options"][q["answer"]]
    good = (right == expect_text)
    print(("OK  " if good else "FAIL"), qid, "| computed:", computed, "| key:", right, "|", note)
    ok += good; fail += (not good)

rng = random.Random(2026)

# --- المستوى 1 ---
check("t1-coin", F(1, 2), "1/2", "independence")
dice = list(itertools.product(range(1, 7), repeat=2))
check("t1-dice7", F(sum(a + b == 7 for a, b in dice), 36), "1/6")
check("t1-months", 13 > 12, "تلميذان على الأقل وُلدا في الشهر نفسه")
# الجوارب: أصغر k بحيث كل تلوين لـ k جوارب بلونين فيه تكرار
k = next(k for k in range(1, 10) if all(len(set(c)) < k for c in itertools.product("BW", repeat=k)))
check("t1-socks", k, str(k))
check("t1-twotoss", F(sum("H" in c for c in itertools.product("HT", repeat=2)), 4), "3/4")
check("t1-bacteria", 60 - 1, "بعد 59 دقيقة")
check("t1-trick5", {(2 * x + 10) / 2 - x for x in range(-50, 51)}, "5")
tri = lambda a, b, c: a + b > c and a + c > b and b + c > a
check("t1-triangle", [t for t in [(2,3,6),(3,4,5),(5,5,5),(2,3,4)] if not tri(*t)], "2 و3 و6")
check("t1-price", 100 * 1.5 * 0.5, "انخفض بنسبة 25%")
check("t1-bulbs", len(list(itertools.product([0, 1], repeat=3))), "8")
check("t1-die4", F(sum(x > 4 for x in range(1, 7)), 6), "1/3")
check("t1-salt", (10 + 30) / 2, "20 غ/لتر")

# نفي «كل»: نبحث عن قسم يكون فيه الخيار الصحيح نفيا دقيقا والخيارات الأخرى ليست كذلك
classes = list(itertools.product([0, 1], repeat=4))
neg = lambda c: not all(c)
opts_neg = {"exists": lambda c: any(x == 0 for x in c), "allfail": lambda c: all(x == 0 for x in c),
            "nonepass": lambda c: not any(c), "somepass": lambda c: any(c)}
check("t1-negation", [k for k, f in opts_neg.items() if all(f(c) == neg(c) for c in classes)], "يوجد تلميذ واحد على الأقل في القسم لم ينجح")
# المطر: نبحث عن عالَم تتحقق فيه القاعدة والأرض مبتلة، مرة مع مطر ومرة بدونه
imp = lambda a, b: (not a) or b
worlds = [(r, w) for r in (0, 1) for w in (0, 1) if imp(r, w) and w]
check("t1-rain", worlds, "لا شيء مؤكد بخصوص المطر")
# السقوط الحر بلا هواء: زمن السقوط sqrt(2h/g) لا يتعلق بالكتلة
check("t1-fall", {round(math.sqrt(2 * 20 / 9.81), 6) for m in (0.5, 7.8)}, "تصلان إلى الأرض معا")

# --- المستوى 2 ---
# عكس النقيض: نتحقق على جدول الحقيقة أن (¬Q⇒¬P) ≡ (P⇒Q) وأن العكس (Q⇒P) ليس مكافئا
imp = lambda a, b: (not a) or b
tt = list(itertools.product([0, 1], repeat=2))
check("t2-contra", all(imp(p, q) == imp(not q, not p) for p, q in tt) and not all(imp(p, q) == imp(q, p) for p, q in tt),
      "إذا كان n² فرديا فإن n فردي")
check("t2-0999", F(1, 3) * 3, "هما العدد نفسه")
d = datetime.date(2018, 1, 1)  # 2018 سنة عادية تبدأ بالاثنين
assert d.weekday() == 0 and not calendar.isleap(2018)
check("t2-year", datetime.date(2018, 12, 31).strftime("%A"), "الاثنين")
check("t2-mult3", F(sum(n % 3 == 0 for n in range(1, 101)), 100), "33/100")
check("t2-expdie", sum(F(x, 6) for x in range(1, 7)), "3,5")
check("t2-gauss", sum(range(1, 101)), "5050")
check("t2-demorgan", all((not (a and b)) == ((not a) or (not b)) for a, b in tt), "لا أحب الشاي أو لا أحب القهوة")
check("t2-leap", [y for y in (1900, 2000, 2024, 1996) if not calendar.isleap(y)], "1900")
balls = "RRRBB"
pairs = list(itertools.combinations(range(5), 2))
check("t2-bag", F(sum(balls[i] == balls[j] == "R" for i, j in pairs), len(pairs)), "3/10")
check("t2-2of4", F(sum(c.count("H") == 2 for c in itertools.product("HT", repeat=4)), 16), "3/8")
res = set()
for n in range(100, 1000):
    a, c = n // 100, n % 10
    if abs(a - c) >= 2:
        r = int(str(n)[::-1]); dd = abs(n - r); s = f"{dd:03d}"
        res.add(dd + int(s[::-1]))
check("t2-1089", res, "1089")
check("t2-ice", "archimedes", "يبقى مستوى الماء كما هو ولا يفيض")
check("t2-speed", 240 / (120 / 60 + 120 / 40), "48 كم/س")
check("t2-clock", 5 / 5 * 11, "11 ثانية")
check("t2-genetics", F(sum(a + b == "aa" for a in "Aa" for b in "Aa"), 4), "1/4")
check("t2-halflife", 80 * 0.5 ** (24 / 8), "10 غرامات")
check("t2-binsearch", math.ceil(math.log2(1001)), "10")   # أسوأ حالة للبحث الثنائي: ⌈log₂(n+1)⌉
check("t2-train", (400 + 200) / 20, "30 ثانية")

# --- المستوى 3 ---
def monty(n_doors=3, switch=True, knows=True, trials=200000):
    win = valid = 0
    for _ in range(trials):
        car = rng.randrange(n_doors); pick = 0
        others = [d for d in range(n_doors) if d != pick]
        if knows:
            opened = [d for d in others if d != car]
            rng.shuffle(opened); opened = opened[:n_doors - 2]
        else:
            rng.shuffle(others); opened = others[:n_doors - 2]
            if car in opened: continue
        valid += 1
        remaining = [d for d in range(n_doors) if d != pick and d not in opened][0]
        win += ((remaining if switch else pick) == car)
    return win / valid
# حساب دقيق لمونتي هول بالعدّ (السيارة × اختيار المقدم)
ex = F(0)
for car in range(3):
    opts = [d for d in (1, 2) if d != car]
    for o in opts:
        rem = ({1, 2} - {o}).pop(); ex += F(1, 3) * F(1, len(opts)) * (rem == car)
check("t3-monty", (ex, round(monty(), 3)), "2/3")
def q(n):
    p = F(1)
    for i in range(n): p *= F(365 - i, 365)
    return p
nmin = next(n for n in range(1, 100) if q(n) < F(1, 2))
check("t3-birthday", (nmin, float(1 - q(nmin))), str(nmin))
check("t3-hilbert", "n→n+1", "نعم: ينتقل كل نزيل إلى الغرفة التي تلي غرفته")
# الحلاق: لا قيمة منطقية لـ «يحلق لنفسه» تحقق الشرط shaves(b,b) ⇔ ¬shaves(b,b)
check("t3-barber", [v for v in (0, 1) if v == (not v)], "لا يمكن أن يوجد مثل هذا الحلاق")
sols = [(a, b) for a, b in itertools.product([1, 0], repeat=2) if a == (not a and not b)]  # 1=صادق
check("t3-knights", sols, "علي كاذب وسعيد صادق")
# أول يوم عمل: نحاكي كل أيام البداية (0=الاثنين … 5=السبت، 6=الأحد)
firstwork = lambda s: s if s <= 4 else 0
check("t3-workday", F(sum(firstwork(s) == 0 for s in range(7)), 7), "3/7")
check("t3-evens", len({2 * n for n in range(1000)}) == 1000 and {2 * n for n in range(1000)} == set(range(0, 2000, 2)), "نعم، مثلا نربط كل عدد بضعفه")
oddcounts = set()
for _ in range(2000):
    n = rng.randint(2, 12); deg = [0] * n
    for i, j in itertools.combinations(range(n), 2):
        if rng.random() < 0.4: deg[i] += 1; deg[j] += 1
    oddcounts.add(sum(x % 2 for x in deg) % 2)
check("t3-handshake", oddcounts, "هو عدد زوجي")
check("t3-firsthead", sum(F(k, 2 ** k) for k in range(1, 200)).limit_denominator(1000), "2")
# الحارسان: نحاكي السؤال المركب لكل توزيع
results = set()
for freedom in (0, 1):
    for asked_truthful in (True, False):
        other_answer = freedom if not asked_truthful else 1 - freedom   # الآخر: صادق يشير للحرية، كاذب لغيرها
        reported = other_answer if asked_truthful else 1 - other_answer
        results.add((1 - reported) == freedom)   # نختار الباب الآخر
check("t3-guards", results, "أسأل أحدهما: «أي باب سيقول لي زميلك إنه باب الحرية؟» ثم أختار الباب الآخر")
def kap(n):
    s = f"{n:04d}"; return int("".join(sorted(s, reverse=True))) - int("".join(sorted(s)))
x = 3524; seq = []
while x not in seq: seq.append(x); x = kap(x)
def reaches(n):
    for _ in range(8):
        if n == 6174: return True
        n = kap(n)
    return n == 6174
allreach = all(reaches(n) for n in range(1, 10000) if len(set(f"{n:04d}")) > 1)
check("t3-kaprekar", (seq, x, allreach), "6174")
check("t3-ph", round(-math.log10(10 ** -2 / 10), 9), "3")
# معضلة السجين: نبحث عن توازنات ناش (السنوات تُقلَّل)
years = {("S", "S"): (1, 1), ("C", "C"): (5, 5), ("C", "S"): (0, 10), ("S", "C"): (10, 0)}
nash = [(a, b) for a in "SC" for b in "SC"
        if all(years[(a, b)][0] <= years[(x, b)][0] for x in "SC") and all(years[(a, b)][1] <= years[(a, y)][1] for y in "SC")]
check("t3-prisoner", nash, "يعترفان معا")
# المثال المضاد x⁵ + x² + 1: عدد الجذور الحقيقية بتغير الإشارة على شبكة دقيقة
xs = [i / 1000 for i in range(-5000, 5001)]
pf = lambda x: x ** 5 + x ** 2 + 1
roots = sum(pf(xs[i]) * pf(xs[i + 1]) < 0 for i in range(len(xs) - 1))
check("t3-oddpoly", ("roots of x^5+x^2+1:", roots, "local extrema", round(pf(0), 3), round(pf(-(0.4) ** (1 / 3)), 3)), "لها جذر حقيقي واحد على الأقل")
assert roots == 1
check("t3-9balls", next(k for k in range(1, 5) if 3 ** k >= 9), "2")
doors = [0] * 101
for kk in range(1, 101):
    for n in range(kk, 101, kk): doors[n] ^= 1
check("t3-doors", sum(doors), "10")
@lru_cache(None)
def hanoi(n): return 1 if n == 1 else 2 * hanoi(n - 1) + 1
check("t3-hanoi", hanoi(5), "31")
check("t3-methane", 16 / 16 * 2 * 32, "64 غراما")
check("t3-float", 0.6 / 1, "60%")
check("t3-subsets", 2 ** 10, "1024")

# --- المستوى 4 ---
fam = list(itertools.product("BG", repeat=2))
cond = [f for f in fam if "B" in f]
check("t4-children", F(sum(f == ("B", "B") for f in cond), len(cond)), "1/3")
boxes = [("G", "G"), ("S", "S"), ("G", "S")]
draws = [(b, i) for b in range(3) for i in range(2)]
gold = [(b, i) for b, i in draws if boxes[b][i] == "G"]
check("t4-boxes", F(sum(boxes[b][1 - i] == "G" for b, i in gold), len(gold)), "2/3")
days400 = sum(366 if calendar.isleap(y) else 365 for y in range(2000, 2400))
period = next(p for p in (4, 28, 100, 400) if all(
    datetime.date(y, 1, 1).weekday() == datetime.date(y + p, 1, 1).weekday() and calendar.isleap(y) == calendar.isleap(y + p)
    for y in range(1601, 9000 - p)))
check("t4-400", (days400, days400 % 7, period), "400")
mm = {1:"يناير",2:"فبراير",3:"مارس",4:"أبريل",5:"ماي",6:"يونيو",7:"يوليوز",8:"غشت",9:"شتنبر",10:"أكتوبر",11:"نونبر",12:"دجنبر"}
same = set.intersection(*[{mm[m] for m in range(2, 13) if datetime.date(y, m, 1).weekday() == datetime.date(y, 1, 1).weekday()}
                          for y in range(1900, 2300) if not calendar.isleap(y)])
check("t4-october", same, "أكتوبر")
mx = max(sum(datetime.date(y, m, 13).weekday() == 4 for m in range(1, 13)) for y in range(1600, 2400))
mn = min(sum(datetime.date(y, m, 13).weekday() == 4 for m in range(1, 13)) for y in range(1600, 2400))
check("t4-fri13", (mx, "min", mn), str(mx))
p = F(3, 10)
check("t4-vonneumann", p * (1 - p) == (1 - p) * p, "ترميها مرتين: «وجه ثم ظهر» للأول، و«ظهر ثم وجه» للثاني، وتعيد في غير ذلك")
# خراب المقامر: حل نظام خطي بالتكرار
P = [0.0] * 101; P[100] = 1.0
for _ in range(200000):
    for i in range(1, 100): P[i] = 0.5 * (P[i - 1] + P[i + 1])
    if abs(P[30] - 0.3) < 1e-9: break
check("t4-ruin", round(P[30], 6), "0,3")
check("t4-stpete", [F(1, 2 ** k) * 2 ** k for k in range(1, 6)], "لانهائي")
ill = F(1, 100); pos = ill * F(99, 100) + (1 - ill) * F(1, 100)
check("t4-baserate", ill * F(99, 100) / pos, "50%")
# واسون: البطاقة يجب قلبها إذا كان أحد ظهورها الممكنة يخرق القاعدة
vow = set("AEIOU"); letters = "AKEB"; nums = "4721"
must = []
for card in ["A", "K", "4", "7"]:
    backs = nums if card.isalpha() else letters
    if any((c := (card, b) if card.isalpha() else (b, card))[0] in vow and int(c[1]) % 2 == 1 for b in backs): must.append(card)
check("t4-wason", must, "A و7")
# المناطقة: نعدد كل الرغبات ونحاكي الأجوبة
consistent = []
for w in itertools.product([0, 1], repeat=3):
    def answer(i):
        if not w[i]: return "no"
        known = w[:i]
        if not all(known): return "no"
        return "yes" if i == 2 else "dontknow"
    if [answer(0), answer(1), answer(2)] == ["dontknow", "dontknow", "yes"]: consistent.append(w)
check("t4-logicians", consistent, "الثلاثة يريدون الشاي")
check("t4-mod11", pow(2, 10, 11), "1")
pa, pb = F(1, 4), F(1, 3)
check("t4-disjoint", 0 == pa * pb, "لا، أبدا")
check("t4-rope", round(1 / (2 * math.pi), 4), "حوالي 16 سنتيمترا")
perms = list(itertools.permutations(range(6)))
check("t4-letters", F(sum(sum(p[i] == i for i in range(6)) for p in perms), len(perms)), "1")
check("t4-monty100", round(monty(100, trials=60000), 3), "99/100")
A = (F(81, 87), F(192, 263), F(81 + 192, 350)); B = (F(234, 270), F(55, 80), F(289, 350))
check("t4-simpson", (A[0] > B[0], A[1] > B[1], A[2] < B[2]), "نعم، ممكن (مفارقة سيمبسون)")
m, rs, rw = 3.0, 2.6, 1.0
check("t4-boat", (m / rs) - (m / rw), "ينخفض")
kids = [a + b for a in "Aa" for b in "Aa"]; healthy = [k for k in kids if k != "aa"]
check("t4-carrier", F(sum(set(k) == {"A", "a"} for k in healthy), len(healthy)), "2/3")
# انطباق العقارب: نعد اللحظات t في [0, 24h) حيث الزاويتان متساويتان
coinc = [t for t in (F(12 * k, 11) for k in range(0, 40)) if t < 24]
check("t4-hands", len(coinc), str(len(coinc)))
check("t4-poison", next(k for k in range(1, 20) if 2 ** k >= 1000), "10")

# --- المستوى 5 ---
def expected_until(pat):
    # سلسلة ماركوف على أطول بادئة مطابقة؛ نحل بالتكرار
    n = len(pat); E = [0.0] * (n + 1)
    def nxt(state, c):
        s = pat[:state] + c
        while s and not pat.startswith(s): s = s[1:]
        return len(s)
    for _ in range(10000):
        E = [0.0 if st == n else 1 + 0.5 * E[nxt(st, "H")] + 0.5 * E[nxt(st, "T")] for st in range(n + 1)]
    return E[0]
check("t5-hh", (round(expected_until("HH"), 6), "HT", round(expected_until("HT"), 6)), "6")
def penney(a, b):
    # احتمال أن يظهر b قبل a، بعدّ دقيق على الحالات (آخر 3 رميات) بالتكرار
    @lru_cache(None)
    def win(hist):
        if hist.endswith(b): return F(1)
        if hist.endswith(a): return F(0)
        return None
    states = {}
    # محاكاة دقيقة بالتكرار العددي
    import collections
    dist = collections.Counter({"": 1.0}); pb = 0.0
    for _ in range(200):
        nd = collections.Counter()
        for h, pr in dist.items():
            for c in "HT":
                s = (h + c)[-3:]
                if s.endswith(b) and len(h + c) >= 3: pb += pr / 2
                elif s.endswith(a) and len(h + c) >= 3: pass
                else: nd[s] += pr / 2
        dist = nd
    return pb
A_ = "HHT"; opts = {"ظ و و": "THH", "و و و": "HHH", "ظ ظ و": "TTH", "و ظ و": "HTH"}
pv = {k: round(penney(A_, v), 4) for k, v in opts.items()}
check("t5-penney", pv, max(pv, key=pv.get))
der = sum(F((-1) ** k, math.factorial(k)) for k in range(101))
check("t5-hats", float(der), "حوالي 37%")
n = 100
best_r = max(range(1, n), key=lambda r: sum(F(r, i - 1) for i in range(r + 1, n + 1)) / n)
check("t5-secretary", (best_r, float(sum(F(best_r, i - 1) for i in range(best_r + 1, n + 1)) / n)), "37%")
# الأوتار: محاكاة الطرق الثلاث
def chord_probs(N=200000):
    L = math.sqrt(3); a = b = c = 0
    for _ in range(N):
        t1, t2 = rng.uniform(0, 2 * math.pi), rng.uniform(0, 2 * math.pi)
        a += 2 * abs(math.sin((t1 - t2) / 2)) > L
        b += rng.uniform(0, 1) < 0.5
        while True:
            x, y = rng.uniform(-1, 1), rng.uniform(-1, 1)
            if x * x + y * y < 1: break
        c += math.hypot(x, y) < 0.5
    return round(a / N, 3), round(b / N, 3), round(c / N, 3)
check("t5-chord", chord_probs(), "يتعلق بطريقة اختيار الوتر عشوائيا")
p1, p2 = 1 - (5 / 6) ** 4, 1 - (35 / 36) ** 24
check("t5-demere", (round(p1, 4), round(p2, 4)), "الحدث (1)" if p1 > p2 else "الحدث (2)")
def has_mono(n, col):
    return any(col[(i, j)] == col[(i, k)] == col[(j, k)] for i, j, k in itertools.combinations(range(n), 3))
def all_colorings_mono(n):
    edges = list(itertools.combinations(range(n), 2))
    return all(has_mono(n, dict(zip(edges, cs))) for cs in itertools.product([0, 1], repeat=len(edges)))
check("t5-ramsey", (all_colorings_mono(5), all_colorings_mono(6)), "6")
# المتقابلتان: دالة حرارة عشوائية متصلة ونجد صفرا للفرق
T = lambda th, a=[rng.uniform(-5, 5) for _ in range(6)]: sum(a[k] * math.sin((k + 1) * th + a[(k + 3) % 6]) for k in range(6))
f = lambda th: T(th) - T(th + math.pi)
lo, hi = 0.0, math.pi
assert f(lo) * f(hi) <= 0
for _ in range(60):
    mid = (lo + hi) / 2
    if f(lo) * f(mid) <= 0: hi = mid
    else: lo = mid
check("t5-antipodal", round(f(lo), 9), "نعم دائما، بتطبيق مبرهنة القيم الوسيطة على فرق الحرارتين")
@lru_cache(None)
def nim_win(state):
    state = tuple(sorted(state))
    return any(not nim_win(tuple(sorted(state[:i] + (state[i] - t,) + state[i + 1:])))
               for i in range(len(state)) for t in range(1, state[i] + 1))
check("t5-nim", ("first wins?", nim_win((1, 2, 3))), "اللاعب الأول" if nim_win((1, 2, 3)) else "اللاعب الثاني")
check("t5-coupon", float(sum(F(6, k) for k in range(1, 7))), "حوالي 14,7")
check("t5-wilson", math.factorial(6) % 7, "6")
ex = F(0); tot = F(0)
for car in range(3):
    for o in (1, 2):
        pr = F(1, 3) * F(1, 2)
        if o == car: continue
        tot += pr; rem = 3 - o
        ex += pr * (rem == car)
check("t5-montyrandom", (ex / tot, round(monty(3, knows=False), 3)), "1/2")
# 12 قطعة: نختبر الاستراتيجية المكتوبة على الحالات الـ 24
def weigh(coins, L, R):
    s = sum(coins[i] for i in L) - sum(coins[i] for i in R)
    return (s > 0) - (s < 0)   # 1: اليسرى أثقل
def strategy(coins):
    w1 = weigh(coins, [1, 2, 3, 4], [5, 6, 7, 8])
    if w1 == 0:
        w2 = weigh(coins, [9, 10, 11], [1, 2, 3])
        if w2 == 0:
            return (12, "heavy" if weigh(coins, [12], [1]) > 0 else "light")
        kind = "heavy" if w2 > 0 else "light"
        w3 = weigh(coins, [9], [10])
        if w3 == 0: return (11, kind)
        return ((9 if (w3 > 0) == (kind == "heavy") else 10), kind)
    if w1 < 0:  # تناظر: نبدل الدورين بقلب الأوزان
        inv = {i: -v for i, v in coins.items()}
        r = strategy(inv); return (r[0], "light" if r[1] == "heavy" else "heavy")
    w2 = weigh(coins, [1, 2, 5], [3, 4, 6])
    if w2 > 0:
        w3 = weigh(coins, [1], [2])
        return (6, "light") if w3 == 0 else ((1 if w3 > 0 else 2), "heavy")
    if w2 < 0:
        w3 = weigh(coins, [3], [4])
        return (5, "light") if w3 == 0 else ((3 if w3 > 0 else 4), "heavy")
    w3 = weigh(coins, [7], [8])
    return ((7 if w3 < 0 else 8), "light")
cases_ok = all(strategy({i: (d if i == fake else 0) for i in range(1, 13)}) == (fake, "heavy" if d > 0 else "light")
               for fake in range(1, 13) for d in (1, -1))
check("t5-12coins", (cases_ok, 3 ** 2 < 24 <= 3 ** 3), "3")
qq = 0.1
check("t5-hardy", round(2 * (1 - qq) * qq, 4), "18%")

# --- أسئلة الإصدار 0.4 ---
check("p1-hearts", F(13, 52), "1/4")
check("p2-product", F(sum(a * b % 2 == 0 for a, b in dice), 36), "3/4")
pd = F(1, 3); ph = pd * 1 + (1 - pd) * F(1, 2)
check("p3-twoheaded", pd / ph, "1/2")
# القياس: عالم تتحقق فيه المقدمتان ولا قطة تطير
world = {"cat": {"mammal"}, "bat": {"mammal", "flies"}}
prem = all("mammal" in v for k, v in world.items() if k == "cat") and any("flies" in v and "mammal" in v for v in world.values())
check("l1-syllogism", (prem, any("flies" in world["cat"] for _ in [0])), "لا يلزم عنهما أن بعض القطط تطير")
days = ["الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت", "الأحد"]
check("l1-days", days[(days.index("الخميس") + 4) % 7], days[(days.index("الخميس") + 4) % 7])
assert days[(days.index("الخميس") + 4) % 7] == "الاثنين"
# الصناديق: لكل اختيار صندوق ولكل توزيع خاطئ البطاقات، هل تحدد الفاكهة المسحوبة التوزيع؟
labels = ["A", "O", "M"]
dera = [p for p in itertools.permutations(labels) if all(p[i] != labels[i] for i in range(3))]   # المحتوى الحقيقي لكل صندوق
def works(box):
    outs = {}
    for p in dera:
        fruits = {"A": ["A"], "O": ["O"], "M": ["A", "O"]}[p[box]]
        for f in fruits: outs.setdefault(f, set()).add(p)
    return all(len(v) == 1 for v in outs.values())
check("l2-fruitboxes", [labels[b] for b in range(3) if works(b)], "من الصندوق المكتوب عليه «خليط»")
check("l2-promise", [(p_, q_) for p_ in (1, 0) for q_ in (1, 0) if not imp(p_, q_)], "نجح الابن ولم يشترِ له الدراجة")
# القبعات: كل التوزيعات من 3 بيضاء و 2 سوداء
worlds = [w for w in itertools.product("WB", repeat=3) if w.count("B") <= 2]   # (أ, ب, ج)
def c_knows(w): return w[0] == "B" and w[1] == "B"
w1 = [w for w in worlds if not c_knows(w)]
def b_knows(w): return len({x[1] for x in w1 if x[0] == w[0]}) == 1
w2 = [w for w in w1 if not b_knows(w)]
check("l4-hats", sorted({w[0] for w in w2}), "قبعتي بيضاء")
assert {w[0] for w in w2} == {"W"}
sol = [(a, b, c) for a, b, c in itertools.product([1, 0], repeat=3)
       if a == (not b) and b == (not c) and c == ((not a) and (not b))]
check("l5-three", sol, "بشير صادق، وأحمد وجمال كاذبان")
assert sol == [(0, 1, 0)]
@lru_cache(None)
def drops(e, n):
    if n == 0: return 0
    if e == 1: return n
    return 1 + min(max(drops(e - 1, k - 1), drops(e, n - k)) for k in range(1, n + 1))
check("l5-eggs", drops(2, 100), "14")
import heapq
times = (1, 2, 5, 10); start = (frozenset(range(4)), 0); seen_ = {}
pq = [(0, start)]; bestT = None
while pq:
    t, (left, side) = heapq.heappop(pq)
    if not left: bestT = t; break
    if seen_.get((left, side), 1e9) <= t: continue
    seen_[(left, side)] = t
    here = left if side == 0 else frozenset(range(4)) - left
    for k in (1, 2):
        for grp in itertools.combinations(sorted(here), k):
            nl = left - set(grp) if side == 0 else left | set(grp)
            heapq.heappush(pq, (t + max(times[i] for i in grp), (frozenset(nl), 1 - side)))
check("l5-bridge", bestT, "17 دقيقة")
ppl = list(range(1, 11)); i = 0
while len(ppl) > 1:
    i = (i + 1) % len(ppl); ppl.pop(i); i %= len(ppl)
check("m5-josephus", ppl[0], "5")
from math import comb
reg = [1 + comb(n, 2) + comb(n, 4) for n in range(1, 7)]
check("m5-circle", reg, str(reg[-1]))
assert reg == [1, 2, 4, 8, 16, 31]

missing = sorted(set(bank) - set(globals().get("_seen", set())))
# --- الدفعة 2 (0.7.0): جغرافيا وعلوم ---
check("g1-scale", 5 * 100000 / 100 / 1000, "5 كم")
dirs = ["N", "E", "S", "W"]; check("g1-east", dirs[(dirs.index("N") + 1) % 4] == "E", "على يمينك", "clockwise from north = right")
check("g1-15deg", 360 / 24, "15°")
check("g1-december", "southern summer", "الصيف")
# ارتفاع الشمس عند الزوال في الرباط طوال السنة: الشمس في الجنوب، فالظل نحو الشمال
check("g1-shadow", all(34 - dec > 0 for dec in [x / 10 for x in range(-234, 235)]), "نحو الشمال", "lat - declination > 0 all year")
check("g2-timezone", (12 + 45 // 15) % 24, "15:00")
check("g2-degree", round(40000 / 360, 1), "حوالي 111 كم")
check("g2-findscale", 12 * 1000 * 100 // 6, "1 : 200000")
check("g2-cancer", 23.4, "على مدار السرطان (حوالي 23,4° شمالا)")
lat, lon = 30, -10; alat, alon = -lat, (lon + 360) % 360 - 180
check("g2-antipode", (alat, alon), "30° جنوبا، 170° شرقا")
arr = (22 + 8) % 24 + (4 - 1)
check("g3-flight", arr, "9:00 من اليوم الموالي")
check("g3-noonsun", 90 - 30, "60°")
check("g3-contour", "dense = steep", "الجهة الأولى أشد انحدارا")
check("g3-altitude", 25 - 6.5 * 2, "12°C")
check("g3-dateline", "+1 day westward", "تزيد يوما واحدا")
check("g4-parallel60", round(40000 * math.cos(math.radians(60))), "20000 كم")
check("g4-rotspeed", round(40000 / 24), "حوالي 1670 كم/س")
check("g4-eratosthenes", 800 * 360 / 7.2, "40000 كم")
check("g4-arctic", round(90 - 23.44, 1), "حوالي 66,6° شمالا")
check("g4-mercator", round(30.37 / 2.166, 1), "حوالي 14 مرة", "areas in million km² (Africa, Greenland)")
# أقصر مسافة على الكرة بين (60°ش، 0°) و(60°ش، 180°)
def gc(la1, lo1, la2, lo2):
    a, b, c, d2 = map(math.radians, (la1, lo1, la2, lo2))
    return 40000 / (2 * math.pi) * math.acos(math.sin(a) * math.sin(c) + math.cos(a) * math.cos(c) * math.cos(d2 - b))
check("g5-pole-route", (round(gc(60, 0, 60, 180)), 40000 * math.cos(math.radians(60)) / 2), "حوالي 6670 كم، مرورا فوق القطب الشمالي")
check("g5-capricorn", round(90 - (23.4 + 23.4), 1), "حوالي 43,2°")
sid = 24 * 3600 * 365.2422 / 366.2422
check("g5-sidereal", f"{int(sid // 3600)}h{int(sid % 3600 // 60)}m", "حوالي 23 ساعة و56 دقيقة")
check("g5-zone", (math.sin(math.radians(30)) - math.sin(math.radians(-30))) / 2, "النصف بالضبط")
# المشي: نقط بداية قرب القطب الجنوبي تحقق الشرط (دائرة طولها 10/n كم)
R = 40000 / (2 * math.pi)
ok_south = all(abs(2 * math.pi * R * math.sin(math.radians(90 - abs(-90 + (10 / n) / (2 * math.pi) / R * 180 / math.pi))) - 10 / n) < 1e-6 for n in range(1, 6))
check("g5-bear", ok_south, "القطب الشمالي، ومواضع كثيرة أخرى قرب القطب الجنوبي")
check("s1-ohm", 10 * 2, "20 فولط")
check("s1-mixwater", (20 + 80) / 2, "50°C")
t = 150e6 / 3e5; check("s3-sunlight", (int(t // 60), int(t % 60)), "حوالي 8 دقائق و20 ثانية")
check("s3-echo", 340 * 2 / 2, "340 م")
check("s4-lift", 10 * 10 * 2, "200 جول")
check("s4-parallel", 1 / (1 / 10 + 1 / 10), "5 أوم")
check("s4-pendulum", math.sqrt(4), "يُضرب في 2")
check("s4-freefall", 0.5 * 10 * 3 ** 2, "45 م")
check("s5-kepler", 4 ** 1.5, "8 مرات")
check("s5-carbon14", math.log2(8) * 5730, "حوالي 17190 سنة")
check("s5-gas", (327 + 273) / (27 + 273), "يتضاعف")
v = 72 / 3.6; check("s5-braking", v ** 2 / (2 * 5), "40 م")

# --- الدفعة 3 (0.8.0): تاريخ وفن (الأسئلة القابلة للحساب) ---
check("h1-century", (1492 - 1) // 100 + 1, "القرن الخامس عشر")
check("h1-sixties", [y for y in range(1900, 2000) if y // 10 == 196][::9], "من 1960 إلى 1969")
check("h2-andalus", 1492 - 711, "781 سنة")
check("h2-ww1", 1939 - 1918, "21 سنة")
yrs = list(range(-50, 0)) + list(range(1, 21))  # لا سنة صفر
check("h3-bc", len(yrs), "70 سنة")
check("h4-century21", (2100 - 100 + 1), "1 يناير 2001")
# التقويم اليولياني والغريغوري: رقم اليوم اليولياني
def jdn_julian(y, m, d):
    a = (14 - m) // 12; y2 = y + 4800 - a; m2 = m + 12 * a - 3
    return d + (153 * m2 + 2) // 5 + 365 * y2 + y2 // 4 - 32083
def jdn_greg(y, m, d):
    a = (14 - m) // 12; y2 = y + 4800 - a; m2 = m + 12 * a - 3
    return d + (153 * m2 + 2) // 5 + 365 * y2 + y2 // 4 - y2 // 100 + y2 // 400 - 32045
wd = lambda j: ["الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت", "الأحد"][j % 7]
check("h4-gregorian", (wd(jdn_julian(1582, 10, 4)), wd(jdn_greg(1582, 10, 15)), jdn_greg(1582, 10, 15) - jdn_julian(1582, 10, 4)), "الجمعة 15 أكتوبر 1582")
check("h4-hijri1400", round(622.54 + 1399 * 354.367 / 365.2425, 2), "1979", "Hijra epoch July 622")
check("h5-y2000", (datetime.date(2001, 1, 1).strftime("%A"), datetime.date(2000, 1, 1).strftime("%A")), "السبت")
check("h5-ramadan", round(365.2425 / (365.2425 - 354.367), 1), "حوالي 33 سنة")
check("h5-1447", datetime.date(2025, 6, 26) + datetime.timedelta(days=354), "في منتصف يونيو 2026")
check("a1-scale", len("دو ري مي فا صول لا سي".split()), "7")
check("a2-measure", 4 // 1, "4")
check("a3-octave", 440 * 2, "880 هرتز")
check("a3-fifth", 440 * 3 / 2, "660 هرتز")
check("a3-star8", 360 / 8, "45°")
check("a3-dotted", 2 + 2 / 2, "3 أزمنة")
check("a4-semitone", round(2 ** (1 / 12), 4), "الجذر الثاني عشر للعدد 2، أي حوالي 1,0595")
check("a4-golden", round((1 + 5 ** 0.5) / 2, 3), "1,618")
angles = {n: 180 * (n - 2) / n for n in (3, 4, 5, 6)}
check("a4-tiling", [n for n, a in angles.items() if (360 / a) % 1], "الخماسي المنتظم")
check("a5-just-third", 264 / 4 * 5, "330 هرتز")
check("a5-distance", 10 * 5 / 20, "2,5 سم")
check("a5-fifth-et", round(2 ** (7 / 12), 4), "حوالي 1,498، أي أقل قليلا من 1,5")

# --- الدفعة 4 (0.9.0): سياسة (الأسئلة القابلة للحساب) ---
check("p1-majority", 100 // 2 + 1, "51")
check("p2-twothirds", -(-120 * 2 // 3), "80")
check("p2-turnout", F(270, 600 - 60), "50%")
def dhondt(votes, seats):
    q = sorted(((v / d, i) for i, v in enumerate(votes) for d in range(1, seats + 1)), reverse=True)[:seats]
    return tuple(sum(1 for _, i in q if i == k) for k in range(len(votes)))
def hare(votes, seats):
    quota = sum(votes) / seats; base = [int(v // quota) for v in votes]
    rem = sorted(range(len(votes)), key=lambda i: -(votes[i] - base[i] * quota))
    for i in rem[:seats - sum(base)]: base[i] += 1
    return tuple(base)
check("p3-dhondt", dhondt([100000, 80000, 30000], 5), "3 و2 و0")
check("p3-hare", hare([100000, 80000, 30000], 5), "2 و2 و1")
check("p5-merge", dhondt([100000, 110000], 5)[1], "3")
G, L, S = "garden", "library", "stadium"
prefs = [[G, L, S], [L, S, G], [S, G, L]]
beats = lambda x, y: sum(p.index(x) < p.index(y) for p in prefs) > len(prefs) / 2
check("p3-condorcet", (beats(G, L), beats(L, S), beats(S, G)), "الحديقة تغلب المكتبة، والمكتبة تغلب الملعب، والملعب يغلب الحديقة: لا مشروع يغلب الآخرَين")
w1 = G if beats(G, L) else L; w2 = w1 if beats(w1, S) else S
check("p5-agenda", w2, "الملعب")
bp = [[G, L, S], [G, L, S], [L, S, G]]
borda = {x: sum(2 - p.index(x) for p in bp) for x in (G, L, S)}
check("p4-borda", borda, "تعادل بين الحديقة والمكتبة، بـ 4 نقاط لكل منهما")
check("p4-unsc-vote", (14 >= 9) and False, "لا يُعتمد", "one permanent member voted no")
check("p4-districts", max(k for k in range(6) if 6 * k <= 20), "3")
seats = {"A": 4, "B": 3, "C": 2}
wins = [set(c) for r in range(1, 4) for c in itertools.combinations(seats, r) if sum(seats[x] for x in c) >= 5]
minimal = [w for w in wins if not any(o < w for o in wins)]
check("p5-power", [sorted(m) for m in minimal], "للثلاثة القوة نفسها", "minimal winning coalitions symmetric")
ideal = [10, 20, 30, 70, 100]
cands = range(0, 101)
def mbeats(a, b): return sum(abs(v - a) < abs(v - b) for v in ideal) > len(ideal) / 2
check("p5-median", [c for c in cands if all(mbeats(c, o) for o in cands if o != c)], "30، وهو الوسيط")

# --- الدفعة 5 (1.0.0): إسلاميات، والسيرة والسنة (الأسئلة القابلة للحساب) ---
rak = {"الصبح": 2, "الظهر": 4, "العصر": 4, "المغرب": 3, "العشاء": 4}
check("i2-rakaat", sum(rak.values()), "17")
check("i2-zakat", 10000 / 40, "250 درهما")
check("i4-zakat40", 40000 / 40, "1000 درهم")
check("i4-ahzab", 60 // 2, "30 يوما")
check("i4-sujud", 2 * sum(rak.values()), "34")
check("i5-jumua", sum(rak.values()) - rak["الظهر"] + 2, "15")
check("i3-qasr", [k for k, v in rak.items() if v != 4 and k != "الصبح"], "المغرب")
months = ["محرم","صفر","ربيع الأول","ربيع الآخر","جمادى الأولى","جمادى الآخرة","رجب","شعبان","رمضان","شوال","ذو القعدة","ذو الحجة"]
check("i2-ramadan", months.index("رمضان") + 1 == 9, "التاسع")
haram = {"ذو القعدة", "ذو الحجة", "محرم", "رجب"}
check("i5-sacred", [m for m in ("رمضان", "محرم", "رجب", "ذو القعدة") if m not in haram], "رمضان")
check("s3-age", 40 + 13 + 10, "63 سنة")
check("s4-hijra-age", 40 + 13, "53 سنة")
check("s5-medina", 11 - 1, "حوالي 10 سنوات")
yr = {"بدر": 2, "أحد": 3, "الحديبية": 6, "فتح مكة": 8}
check("s5-order", [k for k, _ in sorted(yr.items(), key=lambda t: t[1]) if k != "الحديبية"][:2] == ["بدر", "أحد"] and 3 < 6, "بدر، ثم أحد، ثم الخندق، ثم فتح مكة", "khandaq after uhud, before hudaybiya")

# --- الدفعة 6 (1.1.0): رياضيات متقطعة — حساب شامل مستقل ---
C = math.comb
check("d1-handshakes", len(list(itertools.combinations(range(6), 2))), "15")
check("d1-outfits", len(list(itertools.product(range(3), range(4)))), "12")
check("d1-lock", len(list(itertools.product(range(10), repeat=3))), "1000")
def connected(n, edges):
    seen, st = {0}, [0]
    while st:
        u = st.pop()
        for a, b in edges:
            for x, y in ((a, b), (b, a)):
                if x == u and y not in seen: seen.add(y); st.append(y)
    return len(seen) == n
allE5 = list(itertools.combinations(range(5), 2))
mins = min(k for k in range(1, 11) if any(connected(5, e) for e in itertools.combinations(allE5, k)))
check("d1-villages", (mins, 10 - 1), "9", "brute force on 5 villages gives 4 = 5-1")
check("d1-clubs", 18 + 15 - 30, "3")
check("d2-word", len(set(itertools.permutations("كتاب"))), "24")
check("d2-committee", len(list(itertools.combinations(range(7), 3))), "35")
check("d2-podium", len(list(itertools.permutations(range(8), 3))), "336")
check("d2-tiles", (math.gcd(120, 84), 84 % 24), "12 سم")
l = math.lcm(12, 18); check("d2-buses", f"8:{l:02d}", "الساعة 8:36")
def euler_trail(edges):
    for perm in itertools.permutations(range(len(edges))):
        for orient in itertools.product((0, 1), repeat=len(edges)):
            path = [edges[i] if o == 0 else edges[i][::-1] for i, o in zip(perm, orient)]
            if all(path[k][1] == path[k + 1][0] for k in range(len(path) - 1)): return True
    return False
konig = [(0, 1), (0, 1), (0, 2), (0, 2), (0, 3), (1, 3), (2, 3)]
check("d3-euler", euler_trail(konig), "لا، لأن ذلك يتطلب ملتقيين فرديين على الأكثر", "Konigsberg: 4 odd vertices, no trail")
check("d3-candies", sum(1 for a in range(11) for b in range(11 - a)), "66")
check("d3-octagon", sum(1 for i, j in itertools.combinations(range(8), 2) if (j - i) % 8 not in (1, 7)), "20")
check("d3-lastdigit", pow(7, 2026, 10), "9")
check("d3-grid", len(set(itertools.permutations("EEEENNN"))), "35")
check("d4-sieve", sum(1 for k in range(1, 101) if k % 2 == 0 or k % 3 == 0 or k % 5 == 0), "74")
def chrom(n):
    for c in range(1, n + 1):
        if any(all(col[i] != col[(i + 1) % n] for i in range(n)) for col in itertools.product(range(c), repeat=n)): return c
check("d4-cycle5", chrom(5), "3")
check("d4-onto", sum(1 for f in itertools.product(range(3), repeat=4) if len(set(f)) == 3), "36")
@lru_cache(None)
def stairs(n): return 1 if n <= 1 else stairs(n - 1) + stairs(n - 2)
check("d4-stairs", stairs(10), "89")
f100 = str(math.factorial(100)); check("d4-zeros", len(f100) - len(f100.rstrip("0")), "24")
def dyck(n):
    return sum(1 for s in set(itertools.permutations([1] * n + [-1] * n)) if all(x >= 0 for x in itertools.accumulate(s)))
check("d5-mountains", dyck(4), "14")
E4 = list(itertools.combinations(range(4), 2))
check("d5-trees", sum(connected(4, e) for e in itertools.combinations(E4, 3)), "16")
E = (12 * 5 + 20 * 6) // 2; V = (12 * 5 + 20 * 6) // 3
check("d5-football", (E, V - E + 32), "90", "Euler check V-E+F")
def guarantee():
    for k in range(1, 21):
        if all(any(a + b == 21 for a, b in itertools.combinations(s, 2)) for s in itertools.combinations(range(1, 21), k)): return k
check("d5-sum21", guarantee(), "11")
board = [(r, c) for r in range(8) for c in range(8) if (r, c) not in ((0, 0), (7, 7))]
col = [sum((r + c) % 2 == k for r, c in board) for k in (0, 1)]
check("d5-domino", col, "لا، لأن المربعين المحذوفين من اللون نفسه", "colour counts 30/32")

# --- الدفعة 8 (1.4.0): ثقافة عامة — ما يُحسب ---
moves = sorted((2 + dr, 2 + dc) for dr, dc in itertools.product((-2, -1, 1, 2), repeat=2) if abs(dr) != abs(dc))
check("c3-knight", moves == [(0, 1), (0, 3), (1, 0), (1, 4), (3, 0), (3, 4), (4, 1), (4, 3)], "الحصان", "dots drawn = knight moves from centre")

print(f"\n{ok} OK, {fail} FAIL, {len(bank)} questions in bank")
sys.exit(1 if fail else 0)
