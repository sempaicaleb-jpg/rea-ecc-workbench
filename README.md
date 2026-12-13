# REA-ECC Workbench — démo hébergée

Version déployée du **REA-ECC Workbench** : une app web qui orchestre **REA**
(reverse engineering avec Evidence) et **ECC** (harness d'agents Claude Code).

Cette version hébergée est un **aperçu en mode démo** : la console rejoue une vraie
session enregistrée dans le sandbox de développement (où tournent réellement
Ghidra 12.2, Kuna 1.1000, jadx 1.5.7, WABT 1.0.42, mitmproxy 12.3.1, Claude Code
2.1.346, le MCP `rea` et le plugin ECC 2.2.3). Chaque réponse démo porte `demo: true`.

## Structure

```
rea-ecc-workbench/          # app Mistral (capacité FastAPI)
├── mistral.json            # module `api`, servi à /api
├── apps/api/
│   ├── src/api/main.py     # FastAPI + montage du site statique à "/"
│   ├── src/api/routers/api/internal/demo.py   # endpoints démo (/api/demo…)
│   ├── static/             # le site : index.html, style.css, app.js, assets/
│   └── tests/              # 29 tests pytest
└── deploy/docker/Dockerfile.api
```

## En local (version complète)

La version complète (orchestration réelle REA/ECC, zéro dépendance npm) vit dans
le sandbox : `node server.js` → http://127.0.0.1:8619. Voir `PLAYBOOK.md`.

## Déploiement

```bash
cd rea-ecc-workbench
mistral deploy --organization komifatodji
```

## Tests

```bash
bash tools/uv.sh run --all-packages pytest apps/api/tests -q
```
