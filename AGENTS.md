# Quai 07

Lire `CONCEPT.md` et `ROADMAP.md` avant de reprendre le projet. À chaque mise à jour, y compris une correction ou un réglage, actualiser les sections concernées et l’historique de `CONCEPT.md`, puis consigner l’avancement dans `ROADMAP.md`. Inclure les deux fichiers dans le même commit que la modification.

Présenter les changements et les vérifications en français. Attendre la validation du créateur avant tout push Git. Une demande explicite de push vaut validation.

Pour chaque mise à jour jouable, compiler et vérifier l’exécutable portable Windows. Après le push validé, vérifier le lien de téléchargement direct de la publication GitHub. Suivre la section « Télécharger l’exécutable » de `CONCEPT.md`.

## Noms des exécutables Windows

Sur **toutes les branches, y compris `main`**, chaque portable Windows doit porter le numéro complet du jeu issu de `package.json` dans le nom du fichier. Le client et le serveur dédié utilisent la même version. Conserver ces noms de la compilation locale jusqu’au téléchargement, y compris dans les artefacts GitHub Actions et les pièces jointes de GitHub Releases.

- Jeu · `Quai-07-Client-v<version>-Windows-x64.exe`
- Serveur dédié · `Quai-07-Serveur-v<version>-Windows-x64.exe`

Ne jamais distribuer de copie sans numéro de version. À chaque changement de version, actualiser les liens directs de la documentation. Avant publication, contrôler les deux noms et la concordance avec les versions embarquées. Après publication, télécharger les deux fichiers et vérifier leurs empreintes SHA-256. Donner les liens directs de la publication et utiliser la page `releases/latest` comme favori permanent.
