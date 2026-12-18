# Vérification des exports

Le workflow **Vérification des exports pédagogiques** s'exécute automatiquement
sur les modifications des sources et peut être lancé via Actions > Run workflow
lorsqu'il est présent sur la branche par défaut. Choisir la branche à vérifier.

Trois niveaux de contrôle :
- verify : syntaxe, tests Node et génération de six documents (scénario complet
  et consignes élèves, en HTML, DOCX et XLSX), intégrité XML et contenu.
- browser : Chromium via Playwright, contrôle du texte, couleurs, débordement
  horizontal et PDF A4 ; captures PNG.
- office : import réel des DOCX/XLSX via LibreOffice, vérification des fichiers
  ODT/ODS convertis, des onglets et du texte des PDF Word.

Les fichiers sont des données de test fictives. Les artefacts sont téléchargeables
depuis le détail de chaque exécution, pendant 14 jours.

Pour une vérification locale rapide depuis la racine :
```sh
node --test tests/editor-modules.test.cjs tests/rich-web-exports.test.cjs
node tests/generate-export-fixtures.cjs
python3 tests/verify-export-packages.py
```

Pour la vérification avancée, installer Playwright/Chromium, LibreOffice Writer
et Calc, ainsi que pdftotext, puis :
```sh
node tests/verify-export-browser.cjs
python3 tests/verify-export-packages.py export-verification --pdf
python3 tests/verify-export-office.py
```

Les captures doivent encore être examinées visuellement ; elles ne sont pas
comparées à des images de référence. Le navigateur contrôle les documents
exportés, pas le parcours complet du concepteur dans son interface.
