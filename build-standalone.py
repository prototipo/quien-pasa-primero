from pathlib import Path
p=Path(__file__).resolve().parent
h=(p/'index.html').read_text(encoding='utf-8')
h=h.replace('<link rel="stylesheet" href="style.css">','<style>'+ (p/'style.css').read_text(encoding='utf-8')+'</style>').replace('<link rel="manifest" href="manifest.webmanifest">','').replace('<link rel="icon" href="icon.svg" type="image/svg+xml">','').replace('<script src="engine.js"></script>','<script>'+ (p/'engine.js').read_text(encoding='utf-8')+'</script>').replace('<script src="app.js"></script>','<script>'+ (p/'app.js').read_text(encoding='utf-8')+'</script>')
(p.parent/'quien-pasa-primero.html').write_text(h,encoding='utf-8')
