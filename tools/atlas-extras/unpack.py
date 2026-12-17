"""Unpack extra original-download zips for the independent atlas project.
Original downloads are read-only. One level of nested .zip is expanded.
Usage: python unpack.py [id ...]
"""
import os, sys, zipfile, time

SRC = os.environ.get("ATLAS_EXTRAS_ZIP_DIR", "")  # set to the folder of your original downloaded zips
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "assets-src", "extras")

CANDIDATES = {
    "xiaomi-su7-ultra": "2025-xiaomi-su7-ultra.zip",
    "xiaomi-skynomad": "xiaomi-skynomad-n90-explorer-2026.zip",
    "lamborghini-aventador": "lamborghini-aventador.zip",
    "mercedes-s580": "mercedes-benz-s-580-maybach-w223.zip",
    "amg-w14": "amg-w14-s1-wwwvecarzcom.zip",
    "bmw-m4-widebody": "bmw-m4-widebody-wwwvecarzcom.zip",
    "porsche-992-gt3r": "porsche-992-gt3-r-wwwvecarzcom.zip",
    "amg-gt3-redbull": "mercedes-amg-gt3-red-bull-racing.zip",
    "bmw-m4-gt3": "bmw-m4-gt3-wwwvecarzcom.zip",
    "mclaren-p1": "mclaren-p1-wwwvecarzcom.zip",
    "maybach-s-class-2021": "2021-mercedes-benz-s-class-maybach.zip",
}
if len(sys.argv) > 1:
    CANDIDATES = {k: v for k, v in CANDIDATES.items() if k in sys.argv[1:]}

def safe_members(z):
    for i in z.infolist():
        name = i.filename.replace("\\", "/")
        parts = name.split("/")
        if name.startswith("/") or ".." in parts or ":" in name:
            print("  SKIP unsafe", name); continue
        yield i

os.makedirs(OUT, exist_ok=True)
for slug, zipname in CANDIDATES.items():
    dest = os.path.join(OUT, slug)
    marker = os.path.join(dest, ".extracted")
    if os.path.exists(marker):
        print("skip", slug); continue
    os.makedirs(dest, exist_ok=True)
    outer = os.path.join(SRC, zipname)
    if not os.path.exists(outer):
        print("MISSING", slug, outer); continue
    t0 = time.time()
    try:
        with zipfile.ZipFile(outer) as z:
            z.extractall(dest, members=list(safe_members(z)))
            nested = [i.filename for i in z.infolist() if i.filename.lower().endswith(".zip")]
        for nf in nested:
            p = os.path.join(dest, nf.replace("/", os.sep))
            if not zipfile.is_zipfile(p):
                print("  not a zip:", nf); continue
            sub = os.path.splitext(p)[0]
            os.makedirs(sub, exist_ok=True)
            with zipfile.ZipFile(p) as zz:
                zz.extractall(sub, members=list(safe_members(zz)))
                print("  nested", nf, "->", len(zz.infolist()), "entries")
        open(marker, "w").write("ok %s\n" % time.time())
        print("done", slug, "in %.1fs" % (time.time() - t0))
    except Exception as e:
        print("ERROR", slug, e)
