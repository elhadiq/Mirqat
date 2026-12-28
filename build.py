#!/usr/bin/env python3
"""يبني ملفا واحدا dist/index.html يعمل دون أنترنيت، وينسخه إلى تطبيق أندرويد.
الاستعمال: python3 build.py"""
import json, base64, pathlib, shutil
R = pathlib.Path(__file__).resolve().parent
src = R / "src"
html = (src / "index.html").read_text(encoding="utf-8")
css = (src / "style.css").read_text(encoding="utf-8")
fonts = ""
for w, f in ((400, "noto-naskh-arabic-arabic-400-normal.woff2"), (700, "noto-naskh-arabic-arabic-700-normal.woff2")):
    b = base64.b64encode((src / "fonts" / f).read_bytes()).decode()
    fonts += f'@font-face{{font-family:"Noto Naskh";font-weight:{w};font-display:swap;src:url(data:font/woff2;base64,{b}) format("woff2")}}\n'
css = css.replace("/*FONTS*/", fonts)
bank = json.loads((R / "questions.json").read_text(encoding="utf-8"))
qjs = "window.QUESTIONS=" + json.dumps(bank, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") + ";"
js = (src / "app.js").read_text(encoding="utf-8")
calc = (src / "calc.js").read_text(encoding="utf-8")
# ملفات صوتية اختيارية تعوض الأصوات المولدة: src/sounds/<الاسم>.mp3 (انظر README)
snd_dir = src / "sounds"
snd_files = sorted(f.name for f in snd_dir.iterdir() if f.suffix.lower() in (".mp3", ".ogg", ".wav", ".m4a")) if snd_dir.exists() else []
sound = "window.SOUND_FILES=" + json.dumps(snd_files) + ";\n" + (src / "sound.js").read_text(encoding="utf-8")
out = html.replace("/*STYLE*/", css).replace("/*SOUND*/", sound).replace("/*QUESTIONS*/", qjs).replace("/*CALC*/", calc).replace("/*SCRIPT*/", js)
# نسخة الويب (claude.ai) تحمل التطبيق مضغوطا لزر «تحميل التطبيق»؛ نسخة التطبيق لا تحمله
import sys, zipfile, io
apk = R / "android" / "build" / "mirqat.apk"
web = out.replace("/*APK*/", "")
if "--with-apk" in sys.argv and apk.exists():
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_STORED) as z: z.write(apk, "mirqat.apk")
    web = out.replace("/*APK*/", "window.APK_ZIP='" + base64.b64encode(buf.getvalue()).decode() + "';")
    (R / "dist").mkdir(exist_ok=True)
    (R / "dist" / "web.html").write_text(web, encoding="utf-8")
    print("dist/web.html", len(web) // 1024, "KB (with APK zip)")
out = out.replace("/*APK*/", "")
(R / "dist").mkdir(exist_ok=True)
(R / "dist" / "index.html").write_text(out, encoding="utf-8")
www = R / "android" / "app" / "src" / "main" / "assets" / "www"
if www.parent.exists():
    www.mkdir(exist_ok=True); shutil.copy(R / "dist" / "index.html", www / "index.html")
for target in ([R / "dist" / "sounds"] + ([www / "sounds"] if www.parent.exists() else [])):
    if target.exists(): shutil.rmtree(target)
    if snd_files:
        target.mkdir(parents=True)
        for f in snd_files: shutil.copy(snd_dir / f, target / f)
print("dist/index.html", len(out) // 1024, "KB,", len(bank["questions"]), "questions")
