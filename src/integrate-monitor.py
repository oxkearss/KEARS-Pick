"""Vendor the local MIT build into Pick, keeping the reference project unchanged."""
import json, shutil, sys
from pathlib import Path
base=Path(__file__).resolve().parents[1]/'extension'
source=Path(sys.argv[1]).resolve()
m=json.loads((source/'manifest.json').read_text())
assert m['version']=='1.18.17'
dst=base/'monitor';dst.mkdir(exist_ok=True)
for folder in ['src','lib']:
    shutil.copytree(source/folder,dst/folder,dirs_exist_ok=True,ignore=shutil.ignore_patterns('.DS_Store'))
shutil.copytree(source/'_locales',base/'_locales',dirs_exist_ok=True)
for name in ['LICENSE','background.js','bridge.js','content.js','styles.css','popup.js','popup.html','popup-dashboard.js','bookmark-menu.js','starchart.js']:
    shutil.copy2(source/name,dst/name)
# Keep legacy preferences on this device. Do not copy a profile, auth state or cache.
for name in ['bridge.js','popup.js','popup-dashboard.js','background.js']:
    fp=dst/name;t=fp.read_text()
    t=t.replace('chrome.storage.sync.', 'chrome.storage.local.').replace("area === 'sync'","area === 'local'")
    if name=='bridge.js':
        t=t.replace("      return;\n    }\n\n    if (areaName !== 'sync') return;", "    }\n\n    if (areaName !== 'local') return;")
        assert "areaName !== 'sync'" not in t
    if name=='background.js':
        t=t.replace("importScripts('src/build-channel.js');","importScripts('monitor/src/build-channel.js');\n(()=>{")+'\n})();\n'
        t=t.replace('const syncItems = await chrome.storage.local.get(SYNC_DEFAULTS);',"""const syncItems = await chrome.storage.local.get(SYNC_DEFAULTS);
  if (syncItems.aiProvider !== 'x-grok') {
    const selected = new URL(syncItems.aiBaseUrl);
    const origin = selected.protocol + '//' + selected.hostname + '/*';
    if(!await chrome.permissions.contains({origins:[origin]}))throw Error('请在 Pick 经典模式页单独授权所选服务。');
  }""")
    fp.write_text(t)
fp=dst/'src/premium/license/isolated.js'
t=fp.read_text().replace("    const cached = await safeStorageGet(CONTENT_FILTER_RULES_KEY, null);\n    const cachedValid", "    if (!force) return; // Pick uses bundled rules by default.\n    const cached = await safeStorageGet(CONTENT_FILTER_RULES_KEY, null);\n    const cachedValid")
fp.write_text(t)
fp=dst/'popup.html'
t=fp.read_text().replace('icons/icon_origin.svg','../icons/48.png').replace('KEARS X Monitor','Pick · X Monitor').replace('</head>', '''<style>html{overflow:auto}body{margin:0 auto;min-width:0;width:100%;max-width:520px}body:not([data-theme=dark]){--bg:#f6f7f9;--surface:#fff;--surface-2:#eef1f7;--surface-3:#e4eaff;--border:#d8dfea;--border-hi:#a9b6ca;--text:#131923;--text-2:#404859;--muted:#667286;--accent:#0057ff;--accent-2:#0044cf;--accent-hi:#2373ff}body .app-logo{border-radius:7px}</style></head>''')
fp.write_text(t)
defs=[]
for i,cs in enumerate(m['content_scripts']):
    entry={'id':'pick-classic-'+str(i),'matches':cs['matches'],'js':['monitor/'+v for v in cs['js']],'runAt':'document_start','world':cs.get('world','ISOLATED'),'persistAcrossSessions':True}
    if cs.get('css'):entry['css']=['monitor/'+v for v in cs['css']]
    defs.append(entry)
(base/'classic-config.js').write_text('const CLASSIC_SCRIPTS = '+json.dumps(defs,indent=2)+';\n')
manifest=json.loads((base/'manifest.json').read_text())
manifest.update(default_locale='zh_CN',permissions=['storage','scripting'],host_permissions=['https://pbs.twimg.com/*','https://x.com/*','https://pro.x.com/*'],optional_host_permissions=[v for v in m['host_permissions'] if 'githubusercontent' not in v])
(base/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
(dst/'NOTICE.txt').write_text('KEARS X Monitor 1.18.17 · KEARS Local 1, based on X Viral Monitor by Icy-Cat.\nhttps://github.com/Icy-Cat/x-viral-monitor\nMIT license included in LICENSE. Adaptations for Pick: local-only preferences, relative paths and branding, opt-in registration, bundled rules by default, optional service permissions. Pick uses the same velocity and score calculations.\n')
