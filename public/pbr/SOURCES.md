# Matériaux photographiques de Quai 07

Les six JPEG sont distribués avec le jeu sous [CC0 1.0](CC0.txt). Les liens servent à documenter la provenance. Aucune connexion au jeu n'est nécessaire.

- [Concrete Floor 02](https://polyhaven.com/a/concrete_floor_02), Rob Tuytel, Poly Haven. [Copie source](https://github.com/zuujis-cc0/polyhaven-textures-concrete/tree/aec5170acc4bcfe672a09f5103e2bb5f016db73d/concrete_floor_02). Préfixe `concrete_floor_02`, diffuse 2K, sol des trois zones.
- [Coated Pine](https://polyhaven.com/a/coated_pine), Charlotte Baglioni et Rico Cilliers, Poly Haven. [Copie source](https://github.com/zuujis-cc0/polyhaven-textures-wood/tree/f05c7edfe1f7c7a88ede052ad82093f87498b760/coated_pine). Préfixe `coated_pine`, diffuse 1K, planches des palettes.

Pour chaque série, `diff` porte la couleur sRGB, `nor_gl_1k` les normales OpenGL et `arm_1k` les canaux linéaires d'occlusion, de rugosité et de métallicité. Le jeu mélange ces données avec ses finitions procédurales au chargement du rendu détaillé.

## Sondes du dépôt

`hangar-pmrem.png` provient du décor de Quai 07. Pour le régénérer après une modification du bâtiment, lancer `python3 scripts/sonder_hangar.py` avec Playwright et Chromium. Le script capture le dépôt vide, sans chariot ni palettes, depuis l’allée, le quai et l’annexe, d’abord sous tension puis en coupure. Three.js r160 filtre chaque cube HDR de 128 pixels par face en une carte PMREM de 384 × 512 pixels.

Le PNG transporte les octets faibles et forts des composantes RVB linéaires sur 16 bits flottants, côte à côte, sans appliquer de rendu filmique. Les six cartes se décodent hors ligne. Conserver les valeurs des pixels à l’identique lors du conditionnement du jeu.
