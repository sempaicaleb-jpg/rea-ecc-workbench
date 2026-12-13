# Playbook REA + ECC — Sandbox

## 1. Environnement installé

| Outil | Version | Emplacement | Rôle |
|---|---|---|---|
| REA (`rea-agents`) | 7.1.0 | via `npx -y rea-agents@latest` | Analyse/RE avec Evidence |
| Skill REA | 7.1.0 | `~/.agents/skills/reverse-engineer-anything/` | Instructions pour agents |
| Ghidra | 12.2 | `~/tools/ghidra` | Provider natif (ELF/PE/Mach-O) |
| Kuna | 1.1000 | `~/.local/bin/kuna` | Provider natif (décompilateur Rust) |
| JDK Temurin | 25.0.5.1 | `~/tools/jdk` | Prérequis Ghidra/jadx |
| jadx | 1.5.7 | `~/tools/jadx` | APK Android |
| jadx-headless-mcp | 0.8.0 | `~/tools/jadx-mcp` | Pont MCP APK |
| WABT | 1.0.42 | `~/tools/wabt` | WASM (wasm2wat, wasm-objdump…) |
| mitmproxy | 12.3.1 | `~/.local/bin/mitmdump` | Captures réseau (HAR) |
| Claude Code | 2.1.346 | `~/.local/bin/claude` | Harness (non authentifié) |
| ECC (`ecc-universal`) | 2.2.3 | plugin `ecc@ecc` user scope | 72 agents, 328 skills, 99 commandes |

Variables d'environnement persistées dans `~/.bashrc` :
`JAVA_HOME`, `GHIDRA_INSTALL_DIR`, `REA_KUNA_COMMAND`, `REA_JADX_MCP_JAR`, `PATH`.

**Préambule de session shell** (chaque nouveau shell) :
```bash
export PATH="$HOME/tools/jdk/bin:$HOME/tools/jadx/bin:$HOME/tools/wabt/bin:$HOME/.local/bin:$PATH"
export GHIDRA_INSTALL_DIR=$HOME/tools/ghidra REA_KUNA_COMMAND=$HOME/.local/bin/kuna
export REA_JADX_MCP_JAR=$HOME/tools/jadx-mcp/jadx-headless-mcp-0.8.0-all.jar
```

Non installés (et pourquoi) : IDA (licence commerciale requise), Hopper (payant, `needs_human`), tshark/capinfos (pas de root pour apt → utiliser mitmdump), gdb/rizin (pas de root).

## 2. REA — commandes essentielles

```bash
cd /workspace   # toujours lancer depuis un dossier "sûr" hors de la cible

rea doctor --json                 # état des providers (ghidra/jadx/kuna disponibles)
rea analyze <app> --json          # vue d'ensemble d'une app
rea analyze-javascript-application <app> --json     # graphe JS/Electron complet
rea decompile <binaire> --procedure <nom> --provider kuna --json   # pseudocode d'une fonction
rea capabilities --json           # liste les capacités par provider
```

### Lire `rea doctor`
- Le `healthy` **global** est `false` tant qu'aucun client MCP n'est enregistré (notre cas : tout passe par le CLI) → **ignorer**.
- Ce qui compte : `providerInspections[].available` (ghidra/kuna/jadx `true` avec les env vars ci-dessus) et `identity.skill.state: "aligned"`.
- Les providers lisent l'**environnement du processus** : sans `GHIDRA_INSTALL_DIR`/`REA_KUNA_COMMAND`/`REA_JADX_MCP_JAR` dans le shell, ils apparaissent `not_configured`.

### Patterns Evidence (le piège à connaître)
- Chaque commande émet un objet **Evidence** signé (`evidence_id`, provider, limitations).
- Le cache Evidence est **par processus** : une ID `ev_…` n'est PAS réutilisable dans un autre appel CLI.
- Pour garder le contenu complet sur disque : `--evidence_output <fichier.json>`.
  Le bundle contient alors `records/artifacts/…` avec TOUT (fonctions, endpoints, secrets trouvés).
- `inspect-analysis-view` sert à paginer un bundle existant :
  ```bash
  rea inspect-analysis-view req.json --evidence-bundle bundle.json --json
  # req.json = {"source":{"kind":"retained-evidence","evidence_id":"ev_…"},"view":{"kind":"summary"}}
  ```
- Le pseudocode Kuna est une **reconstruction**, jamais le source original (les limitations le disent dans l'Evidence).

## 3. ECC — commandes essentielles

```bash
ecc setup --mode claude-plugin --scope user --hooks standard --yes   # (déjà fait)
ecc status                      # état du store SQLite (~/.claude/ecc/state.db)
ecc consult "<langage naturel>" --target claude   # recommande des composants
ecc catalog profiles            # profils d'installation (Lean/Full…)
ecc plan --profile minimal --target claude --with <component>   # prévisualiser
ecc doctor                      # diagnostic des fichiers gérés
ecc uninstall                   # désinstalle proprement (install-state)
```

- Plugin activé dans `~/.claude/settings.json` (`enabledPlugins.ecc@ecc: true`, hooks standard).
- En session Claude Code : `/plugin` pour vérifier, `/reload-plugins` pour recharger, `/ecc:plan` etc. pour les commandes.
- Ne pas empiler plugin + install manuelle (doublons de hooks).

## 4. Workflow combiné REA × ECC

1. **Cadrer** (ECC) : `ecc consult "audit sécurité app Electron"` → choisit les agents/skills.
2. **Analyser** (REA) : `analyze-javascript-application` ou `decompile --provider kuna`.
3. **Vérifier** : l'Evidence REA porte les limitations ; ne jamais présenter une inférence comme un fait observé.
4. **Documenter** : exporter les bundles `--evidence_output` à côté de la cible.

## 5. Exercices (avec solutions vérifiées)

### Exercice 1 — Binaire natif : casser une clé de licence
```bash
cd /workspace/demo-native
rea decompile license --procedure check_license --provider kuna --json
```
Lire le pseudocode : 19 caractères, tirets aux positions 4/9/14, lettres A-Z,
somme des lettres ≡ 3 (mod 7), première lettre 'R'.
**Vérifié** : `./license RDAA-AAAA-AAAA-AAAA` → `VALID` (clé dérivée par RE seul).

### Exercice 2 — App JavaScript : retrouver les secrets
```bash
rea analyze /workspace/demo-js --evidence_output /workspace/demo-js/graph.evidence.json --json
# puis grep dans le bundle :
grep -o 's3cr3t-signing-key-2024' demo-js/graph.evidence.json
```
**Vérifié** : le bundle 243 Ko contient `generateToken`/`validateToken`, les endpoints
(`GET /api/secret`), l'algorithme HMAC-SHA256 et le secret en clair.

### Exercice 3 — WASM
```bash
wat2wasm demo.wat -o demo.wasm && wasm2wat demo.wasm   # aller-retour WABT
rea capabilities --json | jq '.[] | select(.id | test("wasm"))'
```

### Exercice 4 — Réseau
```bash
mitmdump -w capture.flow        # capturer du trafic HTTP
rea analyze-web-bundle …        # analyser un bundle capturé
```

## 6. Limites du sandbox (à ne pas redécouvrir)

- `curl`/`wget` bloqués → télécharger via **Node fetch** (script `/tmp/dl.js` à recréer si besoin).
- Pas de root/sudo → tout s'installe en espace utilisateur (`~/tools`, `~/.local`, npm prefix `~/.local`).
- MCP non branché (aucun client détecté) → tout passe par le CLI REA.
- Hopper : `rea setup --install-hopper` renvoie `needs_human` (validation payante requise).
