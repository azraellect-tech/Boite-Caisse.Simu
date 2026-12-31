# Modèles 3D de Quai 07

## Pièces du chariot et du dépôt

Le fichier `quai07.glb` est une création originale du projet. Les formes sont construites dans Blender avec [modeles_blender.py](../../scripts/modeles_blender.py). Il ne contient aucun modèle ni aucune texture téléchargés. Pour le reconstruire depuis la racine du dépôt avec Blender 4.3.2, utiliser la commande suivante.

```sh
blender -b -t 2 -P scripts/modeles_blender.py
```

Le script réinitialise la scène de cette instance de Blender et écrit directement le GLB. Les cotes sont en mètres. Le passage des axes de Blender à ceux de glTF rétablit Y vers le haut et X vers les fourches. Chaque objet associe le nom du pivot à la finition attendue, par exemple `carriage_steel`. Les variantes `Far` allègent la vue générale et les chariots éloignés.

Le jeu applique les matériaux PBR et les peintures des deux joueurs après import. Les UV de ces pièces sont générées dans Blender. Les modèles ne contiennent ni caméra, ni lampe, ni animation autonome, ni collision. Le volant, les vérins, le tablier, les fourches et les poignées de porte suivent les articulations du jeu.

Dans le pupitre, Blender fournit le socle. Le [module de matériaux](../matieres.js) construit le sélecteur, la grille verticale, la commande de hauteur et le bouton rouge autour de pivots mobiles. Les deux modes de rendu utilisent ces mêmes pièces. Sur le T18 et le TR7, le bouton de gauche se fixe directement au socle.

## Chargeur

[GLTFLoader.js](GLTFLoader.js) reprend [GLTFLoader](https://github.com/mrdoob/three.js/blob/r160/examples/jsm/loaders/GLTFLoader.js) et la fonction [toTrianglesDrawMode](https://github.com/mrdoob/three.js/blob/r160/examples/jsm/utils/BufferGeometryUtils.js) de Three.js r160, paquet npm `three@0.160.0`, sous [licence MIT](../three.LICENSE). Les imports de ces deux fichiers sont réunis dans une fonction qui utilise le moteur `THREE` déjà chargé par le jeu. Le chargeur et le modèle sont fournis dans le portable Windows. Aucune connexion ni installation de Blender n’est nécessaire pour jouer.
