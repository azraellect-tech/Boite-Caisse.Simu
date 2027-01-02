# Quai 07 — Concept du jeu et guide de reprise

**Jeu et serveur · v0.9.16** · Windows x64 · `main` · LAN 37

**[Télécharger le jeu](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/latest/download/Quai-07-Client-v0.9.16-Windows-x64.exe)** · **[Télécharger le serveur dédié](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/latest/download/Quai-07-Serveur-v0.9.16-Windows-x64.exe)** · [Révision et empreintes SHA-256](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/latest)

[Historique des versions](docs/VERSIONS.md) · [Jouer en réseau](docs/MULTI-4.md) · [Comparer les performances avec F10](docs/BENCH-SERVEUR.md)

La **0.9.16** correspond à la seizième mise à jour du multijoueur à quatre. La numérotation est commune au jeu, au serveur, à la page web et aux exports de mesures. Les sauvegardes, les identifiants des applications et le protocole restent ceux de l’essai du pointage `6ed8e16`.

[Compilation](#lancer-et-compiler-depuis-le-dépôt) · [Téléchargement et vérification](#télécharger-lexécutable)

**Affichage du jeu de bureau.** À chaque lancement, le jeu s’ouvre en plein écran. Appuyez sur **F11** pour passer en mode fenêtré, puis de nouveau sur **F11** pour revenir au plein écran. La console du serveur dédié reste en fenêtre.

En carrière, suivez le chemin violet jusqu’à la porte du personnel du garage sud. Appuyez sur **E** devant la pointeuse à gauche de la porte. Au dernier pointage des joueurs présents, l’horloge démarre à 8 h et **Tab** ouvre la tablette.

Le personnage sort son badge **Quai 07** de sa poche, le présente au lecteur et le range. Le pointage compte au contact. La borne affiche le pseudo et le portrait en tenue, une coche verte et « Au boulot Feignasse !!! ». Le message reste quatre secondes. Le joueur suivant peut pointer tout de suite et sa confirmation remplace la précédente.

**Fin de service.** Dès **17 h 30**, revenez à pied à la pointeuse du garage sud et appuyez sur **E**. La borne confirme la sortie au contact du badge. Le service se termine à **18 h** pour toute l’équipe. Si vous oubliez de pointer, le patron vous appelle sur la tablette. Sa réplique reste lisible même si vous coupez le son. Cliquez sur **Valider et voir le bilan** ou appuyez sur **Entrée** ou **Espace** pour interrompre la voix et ouvrir le bilan sans pénalité.

En solo, personnalisez le nom dans **Vestiaire → Tête → Visage et cheveux → Pseudo du badge**, puis choisissez **Porter cette tenue**. Par défaut, le badge reprend le dernier pseudo enregistré sur le poste, ou « Cariste 1 ». En réseau, chaque joueur choisit son pseudo dans le salon.

Dans **Commandes**, choisissez **Aujourd’hui** pour livrer dans l’ordre voulu, au quai et selon le mode demandés. **Demain** indique les colis à préparer et les achats à prévoir, déduction faite du stock et des arrivages. Les colis de demain restent en réserve jusqu’au prochain service. La journée se termine à 18 h. Le bouton d’avance et le raccourci T ont été retirés.

Le journal distingue le tarif initial, les retenues par colis et le **net versé** pour la commande. Par exemple, à 56 % d’état, un colis à 180 € subit une décote de 5 % (9 €). Le client verse **171 €**. Les primes figurent à part dans **Finances**.

<details>
<summary>Archives des essais Windows et correspondance des versions</summary>

Les fichiers ci-dessous portent le numéro affiché à leur publication. Le [tableau des versions](docs/VERSIONS.md) rattache chaque essai à sa série et à sa révision. Pour la version actuelle, utilisez les deux téléchargements en haut de page.

**0.9.14 · Doublage français du patron · LAN 37**

**[Client Windows x64 · 0.9.14](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/main/windows/Quai-07-v0.9.14-Client-e92e66b-Windows-x64.exe)** · **[Serveur Windows x64 · 0.9.14](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/main/windows/Quai-07-v0.9.14-Serveur-e92e66b-Windows-x64.exe)** · [Sources `e92e66b`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/e92e66b24c43cf2b1ba0da7754170d031ceb4a4c)

**0.9.13 · Pointage de sortie et appel du patron · LAN 37**

**[Client Windows x64 · 0.9.13](windows/Quai-07-v0.9.13-Client-fc595d6-Windows-x64.exe)** · **[Serveur Windows x64 · 0.9.13](windows/Quai-07-v0.9.13-Serveur-fc595d6-Windows-x64.exe)** · Sources [`fc595d6`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/fc595d60a6f568cbb9de245d229fab88f29cc81b)

**0.9.12 · Façades de l’accueil · LAN 37**

**[Client Windows x64 · 0.9.12](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/main/windows/Quai-07-v0.9.12-Client-df0161f-Windows-x64.exe)** · **[Serveur Windows x64 · 0.9.12](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/main/windows/Quai-07-v0.9.12-Serveur-df0161f-Windows-x64.exe)** · [Sources `df0161f`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/df0161f8429071e8a8cd7566caf91a42f4b2dc8b)

**0.9.11 · Tutoriels du mode libre · LAN 37**

**[Client Windows x64 · 0.9.11](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/Opti-Interface/windows/Quai-07-v0.9.11-Client-77edb4d-Windows-x64.exe)** · **[Serveur Windows x64 · 0.9.11](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/Opti-Interface/windows/Quai-07-v0.9.11-Serveur-77edb4d-Windows-x64.exe)** · [Sources `77edb4d`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/77edb4d32a7fe7b05f5ae6bd95b418449bad6780)

**0.9.10 · Interface de conduite, pause et manuel · LAN 37**

**[Client Windows x64 · 0.9.10](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/Opti-Interface/windows/Quai-07-v0.9.10-Client-7ebd71c-Windows-x64.exe)** · **[Serveur Windows x64 · 0.9.10](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/Opti-Interface/windows/Quai-07-v0.9.10-Serveur-7ebd71c-Windows-x64.exe)** · [Sources `7ebd71c`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/7ebd71c601bc0eb09ba2dde18428509524f01dda)

**0.9.9 · Tablette plein écran et panier modifiable · LAN 37**

**[Client Windows x64 · 0.9.9](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/UP-Tablette/windows/Quai-07-v0.9.9-Client-2199e02-Windows-x64.exe)** · **[Serveur Windows x64 · 0.9.9](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/UP-Tablette/windows/Quai-07-v0.9.9-Serveur-2199e02-Windows-x64.exe)** · [Sources `2199e02`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/2199e02c6baeb527464bb08416c36c132dd3485f)

**0.9.8 · Boutique et menu de la cour · LAN 37**

**[Client Windows x64 · 0.9.8](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/UP-Tablette/windows/Quai-07-v0.9.8-Client-6e40ee8-Windows-x64.exe)** · **[Serveur Windows x64 · 0.9.8](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/UP-Tablette/windows/Quai-07-v0.9.8-Serveur-6e40ee8-Windows-x64.exe)** · [Sources `6e40ee8`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/6e40ee88e55c0435b04dd708d7c8c78990a31dff)

**0.9.7 · Pictogrammes des marchandises · LAN 37**

**[Client Windows x64 · 0.9.7](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/UP-Tablette/windows/Quai-07-v0.9.7-Client-3a7b7f4-Windows-x64.exe)** · **[Serveur Windows x64 · 0.9.7](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/UP-Tablette/windows/Quai-07-v0.9.7-Serveur-3a7b7f4-Windows-x64.exe)** · [Sources `3a7b7f4`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/3a7b7f45935c5a5ef6d2da5480b7eefe1a11f2ad)

**0.9.6 · Journal des commandes · LAN 37**

**[Client Windows x64 · 0.9.6](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/main/windows/Quai-07-v0.9.6-Client-4f212cf-Windows-x64.exe)** · **[Serveur Windows x64 · 0.9.6](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/main/windows/Quai-07-v0.9.6-Serveur-4f212cf-Windows-x64.exe)** · [Sources `4f212cf`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/4f212cf1870f76dcbc38180804490e22904d9416)

**0.9.5 · Badge personnel · LAN 37**

**[Client Windows x64 · 0.9.5](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/multi-3-4-joueurs/windows/Quai-07-v0.9.5-Client-b07e81e-Windows-x64.exe)** · **[Serveur Windows x64 · 0.9.5](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/multi-3-4-joueurs/windows/Quai-07-v0.9.5-Serveur-b07e81e-Windows-x64.exe)** · [Sources `b07e81e`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/b07e81e1c34ef78ff28f44491a093fc87d5efff4)

**0.9.4 · Pointage quotidien · LAN 37**

**[Client Windows x64 · 0.9.4](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/multi-3-4-joueurs/windows/Quai-07-v0.9.4-Client-9df5987-Windows-x64.exe)** · **[Serveur Windows x64 · 0.9.4](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/multi-3-4-joueurs/windows/Quai-07-v0.9.4-Serveur-9df5987-Windows-x64.exe)** · [Sources `9df5987`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/9df59871c8e4163535b184f86e6a1170290b1748)

**0.9.4 · Premier essai du pointage · LAN 37**

**[Client Windows x64 · 6ed8e16](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Client-6ed8e16-Windows-x64.exe)** · **[Serveur Windows x64 · 6ed8e16](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Serveur-6ed8e16-Windows-x64.exe)** · [Sources](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/6ed8e168b4d85cdaad990bbc0ce7b398f8298244)

**0.9.3 · Premier serveur dédié · LAN 36**

**[Client Windows x64 · 25d4270](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Client-25d4270-Windows-x64.exe)** · **[Serveur Windows x64 · 25d4270](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Serveur-25d4270-Windows-x64.exe)** · [Sources](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/25d4270bf4ffd082e34d57b8a55ec6697d4df614)

**Serveur dédié LAN** · `multi-3-4-joueurs` · [Installation](docs/MULTI-4.md) · [Comparatif F10 et mesures](docs/BENCH-SERVEUR.md)

Lancez **Quai 07 Serveur** sur un seul PC, choisissez **Carrière** ou **Libre**, puis **Démarrer le serveur**. Chaque joueur lance le **Client**. Sur le PC du serveur, utilisez **Multijoueur LAN → Rejoindre le serveur de ce PC**. Les autres saisissent l’IPv4 affichée dans la console. L’hébergement classique et le solo restent accessibles depuis le client.

**0.9.2 · Salon LAN**

**[Télécharger le portable Windows x64 · Salon LAN · f02bf28](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Salon-f02bf28-Windows-x64.exe)** · [Fichier sur GitHub](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Salon-f02bf28-Windows-x64.exe) · [Sources](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/f02bf28ece130bf7f899d8b89149f2c01114a38e)

**Salon LAN** · `multi-3-4-joueurs` · protocole 36 · [Mode d’emploi et essais](docs/MULTI-4.md)

Choisissez votre pseudo et votre tenue dans **Mon personnage**. Quand deux à quatre joueurs ont tous cliqué sur **Prêt**, l’hôte peut lancer la partie. Les invités déconnectés peuvent revenir pendant que les autres continuent.

**0.9.1 · LAN à quatre**

**[Télécharger le portable Windows x64 · Multi 4 · a294639](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Multi-4-a294639-Windows-x64.exe)** · [Fichier sur GitHub](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Multi-4-a294639-Windows-x64.exe) · [Sources](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/a294639c04ec7c04fb55c4c832716949e021c834)

**LAN à quatre** · `multi-3-4-joueurs` · protocole 35 · [Mode d’emploi et performances](docs/MULTI-4.md)

L’hôte peut accueillir trois invités. Chacun dispose de son véhicule de départ. Tous les autres modèles sont disponibles à un exemplaire pour toute l’équipe une fois acquis. Utilisez la même révision sur chaque poste.

**0.8.10 · Tenues PBR · LAN 34**

**[Télécharger le portable Windows x64 · Tenues PBR 17.7.41 · 16c2a36](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Tenues-17.7.41-16c2a36-Windows-x64.exe)** · [Fichier de la branche](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Tenues-17.7.41-16c2a36-Windows-x64.exe) · [Vérifier la révision et le SHA-256](#télécharger-lexécutable)

</details>

**Quai 07** est un jeu PC de gestion d’entrepôt en français, jouable au clavier sous Windows. Le joueur conduit un chariot élévateur en 3D, achète et réceptionne des colis, choisit de les stocker ou de les expédier directement et assure le transfert vers le traitement ou les semi-remorques. Une bonne manœuvre se juge au résultat physique. Une palette peut dépasser et tenir, ou basculer au moment précis où les fourches se retirent.

**Essai 17.7.41 · Tenues PBR** — Les 19 ensembles des deux morphologies reçoivent des tissus, des coutures et des accessoires différenciés. [Essayer les tenues](README.md#tenues-pbr--essai-17741) · [Suivi](ROADMAP.md#tenues-pbr-17741).

**Essai 17.7.40 · Cariste féminine** — Visage, silhouette, bikini et textures PBR revus. Cheveux longs ondulés en option et teinte libre. [Essayer au vestiaire](README.md#cariste-féminine--essai-17740) · [Suivi](ROADMAP.md#cariste-féminine-17740) · LAN 34.

**Essai 17.7.39 · Cariste masculin** — Le visage, la peau et la silhouette masculine évoluent. Le maillot Plage garde ses couleurs et sa coupe. [Voir au vestiaire](README.md#cariste-masculin--essai-17739) · [Suivi](ROADMAP.md#cariste-masculin-17739).

**Essai 17.7.38 · Maillot masculin** — Le slip de bain prend un peu de volume à l’avant. [Voir au vestiaire](README.md#maillot-masculin--essai-17738) · [Suivi](ROADMAP.md#maillot-masculin-17738).

**Essai 17.7.37 · Gants de travail** — Les 18 paires reprennent le dessin des mains nues, avec une coupe ajustée à chaque cariste. [Essayer les gants](README.md#gants-de-travail--essai-17737) · [Suivi](ROADMAP.md#gants-de-travail-17737).

**Essai 17.7.36 · Mains nues** — Le pouce se prolonge dans la paume et les ongles suivent la courbure des doigts. [Essayer les prises](README.md#mains-nues--essai-17736) · [Suivi](ROADMAP.md#mains-nues-17736).

**Essai 17.7.35 · Mains au volant et aux leviers** — Le cariste garde la direction de la main gauche et utilise la droite pour changer de rapport ou manœuvrer la charge. [Essayer en cabine](README.md#mains-au-volant-et-aux-leviers--essai-17735) · [Suivi](ROADMAP.md#mains-au-volant-et-aux-leviers-17735).

**Essai 17.7.34 · Guidons du T18 et du G16** — En cabine comme en vue extérieure, les mains tournent le guidon dans le sens demandé. [Essayer les guidons](README.md#guidons-du-t18-et-du-g16--essai-17734) · [Avancement](ROADMAP.md#guidons-du-t18-et-du-g16-17734)

**Essai 17.7.33 · Descente des véhicules** — Sur `correction-visuelle-personnage`, les sept véhicules disposent d’une animation de sortie visible en solo et en LAN. [Essayer la descente](README.md#descente-des-véhicules--essai-17733) · [Avancement](ROADMAP.md#descente-des-véhicules-17733).

**Essai 17.7.32 · Corps en vue subjective** — Branche `correction-visuelle-personnage` issue de `main` à `29b8005`. [Protocole de vérification](README.md#corps-en-vue-subjective--essai-17732) · [Avancement](ROADMAP.md#corps-en-vue-subjective-17732).

**[Publication Windows de `main`](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/latest)** · Comparez le tag `windows-<révision>` au [dernier commit de `main`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commits/main/). GitHub peut afficher une publication antérieure pendant les [contrôles](#télécharger-lexécutable).

**[Archive d’essai 17.7.31 · Voix du cariste · Windows x64](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Voix-17.7.31-53e4f26-Windows-x64.exe)** · [Fichier du dépôt](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-17.7/windows/Quai-07-v0.2.11-Voix-17.7.31-53e4f26-Windows-x64.exe) · [Contrôle du fichier et archives](#télécharger-lexécutable)

Le menu de l’essai 17.7.31 affiche **v0.2.11 · 53e4f26**. L’exécutable a été ajouté dans `windows/` au [commit `b8cc4bc`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/b8cc4bca94574506b885d6ce4a385ad40b672605). En LAN, utilisez le même fichier sur les deux PC, protocole 33.

**Version du jeu · v0.9.16** — Les pilotes peuvent [se pousser et se soulever en LAN](#pousser-et-soulever-un-autre-chariot). Le rendu **Détaillé · PBR** inclut par défaut **Éclairage immersif** sur les PC compatibles. Décochez cette option pour retrouver le PBR de la v0.2.5. **Options → Graphismes → Classique** rétablit le rendu de la v0.2.3. Une nouvelle carrière ou un service libre commence à pied face au casier de l’accueil. L’engin attend dans le garage sud. Au volant, **V** donne accès aux deux vues extérieures. Vérifier la version en bas à droite du menu ou dans **Multijoueur LAN**. Sur les éditions publiées, le menu indique aussi la révision Git.

**Avancement** — Le 31 décembre 2026, `main` a intégré la 17.7 jusqu’à la révision [`12cc596`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/12cc596828dd2cd7dec9910d0bcde4d99cd68846). Elle fait suite au [garage sud](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/main/windows/Quai-07-v0.2.11-Garage-sud-17.6-0509992-Windows-x64.exe) (code `0509992`, archive `8e67411`). La 17.7 réunit la [cour extérieure](#cour-extérieure--essai-177), ses correctifs, les exercices de conduite, les sept véhicules rééquilibrés, les conteneurs, la [carrière en sept paliers](#carrière-en-sept-paliers--17717) et le [départ à l’accueil avec choix du cariste](README.md#accueil-et-caristes--essai-17720). Le plan et la courbe ont été validés. Le [suivi des essais](ROADMAP.md#carrière-17717--sept-paliers-de-progression) distingue les contrôles automatisés des validations en jeu encore attendues.

**Édition graphique** — Martin a validé le correctif 8.1 après contrôle visuel et demandé son intégration sur `main` avec tous les outils de test. Ultra reste le profil initial. Le [bilan Windows](ROADMAP-GRAPHIQUE.md#12-phase-8--validation-finale) distingue les performances mesurées des vérifications en conditions réelles encore ouvertes.

## Reprendre dans un nouveau chat

Joindre ce fichier et donner accès au dépôt, ou joindre une copie des sources. Le texte suivant peut servir de premier message.

> On reprend **Quai 07**. Lis `CONCEPT.md` et `ROADMAP.md`, vérifie la branche, les changements locaux et les commits plus récents que la version documentée. Conserve la conduite fluide, la cabine par défaut, les vues trois-quarts et générale, la liberté de placement et les conséquences physiques des erreurs. Travaille en français. Mets à jour `CONCEPT.md` et `ROADMAP.md` à chaque changement, dans le même commit. Après chaque mise à jour, indique les changements, les vérifications et les limites, puis donne-moi l’exécutable Windows pour essai. Attends ma validation avant tout push Git. Une demande explicite « git push » vaut validation.

Poursuivre la 0.9.16 sur `main`. La fusion de `Opti-Interface` a intégré la 0.9.11 à la révision `0e3fd52`. La branche `multi-3-4-joueurs` conserve le point de comparaison `de26177`. Consulter [la correspondance entre versions et révisions](docs/VERSIONS.md). La branche `main` inclut la cour et les sept paliers. La branche `essai-17.7` conserve le point de comparaison avant le correctif des tests LAN. Les branches `essai-reflets-1.1`, `essai-bruitages` et `essai-chariots-lan` conservent les essais graphiques, sonores et multijoueurs. Vérifier la branche et les révisions avec `git status -sb` et `git log -5 --oneline` avant de reprendre.

## 1. Expérience recherchée

- **Conduire en continu.** Le chariot peut s’arrêter à n’importe quel endroit et tourner librement, y compris sur place. Aucun déplacement par cases ou par quarts de tour.
- **Apprendre à manipuler une charge.** L’angle d’approche, la profondeur des fourches, le poids, la hauteur, la vitesse et le freinage doivent tous compter.
- **Laisser le joueur se tromper.** Une prise sur une seule fourche, une palette de travers ou un dépôt en équilibre sont des situations de jeu. Aucun recentrage automatique, aucune rotation corrective et aucun refus fondé uniquement sur le numéro ou l’occupation de la travée.
- **Conserver les obstacles matériels.** Les pieds, montants, tablettes, autres charges et limites de l’entrepôt résistent aux mouvements. Le joueur peut corriger sa manœuvre, parfois jusqu’au dernier moment.
- **Garder une lecture claire.** Le joueur juge lui-même l’alignement et la stabilité. Les réactions du chariot restent progressives, surtout lors des inversions gauche-droite en hauteur.

## 2. Déroulement d’un service

### Accueil et choix de partie

L’accueil affiche une illustration originale du chariot. Le jeu utilise ses modèles 3D habituels dès le début du service. La simulation reste figée tant que le menu est affiché. Cliquer sur un choix ou utiliser **↑ / ↓** et **Entrée**. **Échap** revient au menu depuis un sous-écran.

Les quatre boutons d’essai ont quitté l’accueil. Les deux tutoriels se trouvent dans le [mode libre](#mode-libre). Les outils techniques restent accessibles au clavier depuis le menu principal avec **G** pour les gags des tapis et **F10** pour le comparateur graphique.

| Choix | Comportement |
|---|---|
| Multijoueur LAN | Héberger ou rejoindre une carrière commune ou un service libre sur le réseau local. |
| Nouvelle carrière | Ouvre le briefing de « Les débuts ». Démarrer le jour 1 à 8 h après confirmation du remplacement si une partie existe déjà. |
| Continuer | Grisé au premier lancement. Si une carrière est disponible, affiche le jour et l’heure de reprise et permet de retrouver la partie, même après fermeture du jeu ou passage en mode libre. |
| Mode libre | Lance le service de six livraisons. **Échap** donne accès aux tutoriels. **Échap → Équipement** ouvre les essais de pièces. Revenir au menu termine cette partie libre et conserve la carrière suspendue. |
| Options | Choisir le niveau de graphismes, la vue auxiliaire des fourches, les ombres dynamiques et la sensibilité du regard en cabine de 25 à 200 %. Le profil du jeu conserve le niveau de graphismes, les gags des tapis, le volume musical, la sourdine et le volume des bruitages. Les autres réglages restent actifs pendant la session. |
| Quitter | Ferme la fenêtre depuis le menu principal. En solo, quitter la partie depuis la pause sauvegarde la carrière et ramène à l’accueil. |

En partie, **Échap → Options** donne accès aux mêmes réglages. Les changements prennent effet sans redémarrage. **Retour à la pause** ou **Échap** revient aux commandes de la pause. **Continuer** reprend la partie et rend le contrôle de la caméra en cabine.

### Pause et aide en jeu

En solo, **Échap** suspend la simulation et ouvre un menu vertical. En LAN, **Échap** ouvre le même menu en mode **AFK**. La simulation et le temps de service continuent pour toute l’équipe. Avant de vous absenter, arrêtez le chariot à l’écart des autres joueurs et des zones de réception.

- **Touches du jeu** regroupe les raccourcis par catégorie. Choisissez la rubrique qui correspond au geste recherché.
- **Manuel du Manutentionnaire** propose une FAQ interactive. Recherchez le nom d’un outil, puis ouvrez une question pour consulter les conseils d’utilisation.
- **Tutoriels** regroupe les deux raccourcis du mode libre. Choisissez **Marchandises spéciales** ou **Missions et travail à pied**. En LAN classique, seul l’hôte accède à ces boutons.
- **Recommencer** se trouve dans la pause solo. En carrière, la relance demande confirmation avant l’archivage et le retour au jour 1.
- **Continuer** rend la main au joueur. Depuis ce bouton, **↑** sélectionne la dernière option pour quitter la partie. En solo, quitter suspend la carrière ou termine le service libre.

### Musique

- **Accueil.** Le morceau « Main Menu » accompagne aussi les options et le briefing. Si le navigateur bloque le démarrage automatique, cliquer sur **Activer la musique** ou appuyer sur une touche. Si le volume mémorisé est nul ou la musique coupée, **Réactiver la musique** restaure le dernier niveau non nul ou 45 % si le curseur était à zéro. Le système doit autoriser le son du jeu.
- **Service.** Le morceau « En jeu » accompagne la carrière et le mode libre. La lecture continue pendant la consultation de la tablette.
- **Pause et AFK.** Une boucle originale de musique d’ascenseur accompagne le menu. Le volume musical et la sourdine du poste s’appliquent aussi à cette boucle. Le thème instrumental de 40 secondes se répète avec un raccord de 1,9 seconde. La musique du service reprend là où elle s’était arrêtée.
- **Bilan.** À 18 h, « Bilan de journée » prend le relais pendant le bilan, les achats de matériel et le relevé financier. Le nouveau service relance la piste de jeu.
- **Options.** Le curseur va de 0 à 100 %, avec 45 % au départ. Cocher « Couper la musique » conserve le niveau choisi. Les deux valeurs sont conservées sous `quai07.music`, indépendamment de la sauvegarde de carrière. Si le stockage est bloqué, le réglage reste actif dans l’onglet.
- **Raccords des quatre MP3.** Le moteur Web Audio superpose la fin de chaque piste à son début sur une durée réglée selon le rythme du morceau. Lors d’un changement, le morceau actuel reste audible pendant le décodage du suivant. Le fondu enchaîné dure 0,55 seconde à l’ouverture et à la fermeture de la pause, et 2,8 secondes entre les autres écrans. En cas de retour immédiat, il repart des volumes courants.
- **Lecture hors ligne.** L’application lit les quatre MP3 embarqués sans accès à Internet. Le décodeur reçoit les trames MP3 sans la pochette ID3. Si Web Audio est indisponible, reste bloqué après une interaction ou refuse le décodage, le lecteur audio du navigateur prend le relais. Il superpose deux lectures pour la reprise du morceau et adapte les volumes pendant les changements d’écran. Le navigateur peut ralentir ces fondus de secours dans un onglet en arrière-plan.

### Bruitages

- **Pas et souffle · 17.7.29.** Les appuis suivent les demi-foulées du cariste en vue subjective et en suivi. Quatre prises de marche et six de course alternent sur le béton. Au-delà de dix secondes de course continue, le souffle augmente puis retombe progressivement dès que le cariste ralentit. Tourner sur place ou pousser contre un obstacle sans avancer ne compte pas. Une chute ou une montée en cabine interrompt ces sons. Les deux postes utilisent les foulées déjà transmises en LAN, sans message supplémentaire à chaque pas.
- **Outils.** Les quatre tractions de la sangle entraînent quatre coups de cliquet distincts. Le frottement du film suit le déplacement autour de la palette et s’arrête quand le rouleau reste immobile. Le bruit de séparation confirme le second tour terminé. Le bip de la scanette est réservé aux relevés acceptés. En duo, l’hôte confirme ces gestes et le jeu place les sons du partenaire dans sa direction.
- **Transpalette manuel · 17.7.30.** Le bruit de contact suit le déploiement des roues. Les galets réagissent au déplacement et au pivot réellement effectués. La masse de la palette influe sur le volume et la tonalité. Les trois coups de pompe accompagnent les trois mouvements du timon en 1,35 s. Pendant les 0,64 s de descente, la soupape s’ouvre puis se referme. Seule une dépose en charge ajoute le choc du bois au sol. En LAN, l’hôte transmet les sons ponctuels avec leur position. Les deux postes reproduisent le roulement à partir du mouvement de chaque cariste.
- **Voix du cariste · 17.7.31.** Le modèle enregistré au vestiaire détermine les trois prises utilisées par chaque joueur. Le gémissement précède le prout à la sortie et au rangement du transpalette. La respiration reste liée à la durée de course effective. Modifier le modèle pendant la récupération remplace le souffle par un fondu. Le cri de chute et les sons mécaniques restent communs.
- **Banque à pied.** Les 28 échantillons de [`public/sons-pieton.js`](public/sons-pieton.js) sont issus de quinze prises originales générées avec Sound. Le gag masculin reprend les deux prises originales en haute définition. Le modèle féminin a ses propres prises d’effort, de prout et de respiration. Les boucles du souffle, de la bobine et des galets utilisent un fondu au raccord. Les données sont embarquées en PCM mono 16 bits à 48 kHz. Utiliser `python3 scripts/sons.py --pieton extraire dossier` et `python3 scripts/sons.py --pieton importer dossier` pour éditer ces WAV. Le bip électronique est synthétisé par Web Audio.

- **Traction.** Le moteur et les roues ont chacun leur boucle. Le ronronnement électrique monte de 110 à 290 Hz selon la vitesse. Il diminue quand le conducteur relâche l’accélérateur. Le roulement suit la vitesse en marche avant, en marche arrière et en pivot. Les deux s’éteignent à l’arrêt. L’avertisseur de recul garde son réglage.
- **Fourches.** La pompe se fait davantage entendre en levant une charge lourde. Le retour hydraulique est plus grave et plus discret à la descente. En LAN, on entend la traction, le roulement et la pompe du second chariot dans sa direction.
- **Contacts.** Le point touché détermine le son, même si les particules sont désactivées. Un pied ou une planche donne un coup de bois mat, le colis produit un bruit de carton et le montant un choc d’acier. Les deux lames frappant ensemble produisent un seul son centré entre elles. La stéréo suit le regard en cabine et la caméra en vue extérieure.
- **Force des chocs.** Le bois et l’acier disposent chacun de trois intensités avec deux prises alternées par intensité. La vitesse relative est pondérée par la racine carrée de la masse rapportée à 740 kg. Les seuils de vitesse équivalente sont 1,6 et 4,2 m/s. Le volume varie aussi à l’intérieur de chaque plage. Un choc important prolonge la vibration de l’acier. Le bois reste bref. La dépose au sol, la pose sur un rayon et la chute d’une palette ont des sons distincts.
- **Camions E03 et E04.** Les diesels restent au ralenti pendant la manutention à quai. On entend la montée en régime puis l’éloignement du tracteur au départ. En carrière, la semi de collecte des commandes E03 recule jusqu’à la porte à chaque appel.
- **Écoute depuis le chariot.** La source sonore suit la cabine du camion. En s’éloignant, on entend moins le claquement des injecteurs et le volume baisse. La vitesse relative du chariot et du camion modifie légèrement la hauteur du son par effet Doppler. La direction stéréo suit la vue du joueur.
- **Mécanismes des quais.** À E01 et E02, le tapis accompagne le transfert. Les bruitages du gag viennent du fond du couloir et se déclenchent seulement si le conducteur regarde la scène. À E03 et E04, le bruit des rouleaux accompagne le transfert des camions équipés. Les tapis restent silencieux quand les fourches bloquent leur départ ou pendant une coupure de courant.
- **Tablette.** Un clic accompagne les onglets, les changements de jour et les quantités. Le pointage, les achats et les livraisons conformes ont un signal de confirmation. Un son annonce l’ouverture du service.
- **Appel du patron.** À 18 h, la voix grave du patron accompagne sa bulle « Eh oh, va pointer, je ne veux pas payer les heures supplémentaires ». Le client lit une fois le fichier local `patron.mp3` et baisse la musique pendant la réplique. La voix fictive a été créée avec Sound. Les deux prises ont été montées et égalisées pour ce personnage. Le réglage **Options → Volume des bruitages** commande sa voix. La validation coupe la lecture et ouvre le bilan.
- **Options.** Le volume des bruitages démarre à 65 %. À 0 %, ils sont coupés. La préférence `quai07.effects` est indépendante de la musique et de la sauvegarde. Les sons fonctionnent hors ligne après une interaction. Les boucles d’entrepôt s’estompent à la pause et au bilan.
- **Banque sonore.** Les 21 échantillons de [`public/sons.js`](public/sons.js) proviennent de sons originaux générés avec Sound, découpés, filtrés et mixés pour le jeu. Le cri de douleur part du point d’impact et se règle avec les bruitages. Les signaux de commande, les mécanismes des quais et les autres effets courts restent synthétisés par Web Audio. Utiliser `python3 scripts/sons.py extraire dossier` pour ouvrir les prises en WAV mono PCM 16 bits à 24 kHz. Après édition, `python3 scripts/sons.py importer dossier` reconstruit la banque. Préserver le raccord des cinq boucles et le silence en fin d’impact.

#### Répartition des 23 échantillons

| Sons | Nombre | Identifiants dans la banque |
|---|---:|---|
| Moteur électrique, pneus et pompe | 3 | `engine`, `rolling`, `lift` |
| Chocs sur l’acier | 6 | `steel0` à `steel5` |
| Chocs sur le bois | 6 | `wood0` à `wood5` |
| Dépose au sol, pose sur un rayon et chute | 3 | `floor`, `rack`, `drop` |
| Diesel au ralenti et en charge | 2 | `dieselIdle`, `dieselPull` |
| Effort et gag du transpalette | 2 | `jackEffort`, `jackPuff` |
| Cri du cariste | 1 | `pain` |

Le bruit du carton, l’avertisseur de recul et les signaux de la tablette sont synthétisés en jeu. Ils s’ajoutent aux 23 échantillons.

### Journées de carrière

- **Prise de service.** Chaque matin, partez de l’accueil et pointez avec **E** à la porte piétonne du garage sud. La flèche mène au lecteur, puis au chariot. Le vestiaire reste accessible. L’horloge, les arrivages, les mouvements des quais et la tablette attendent le dernier badge. Une minute de service dure 1,2 seconde réelle, soit douze minutes pour la journée de 8 h à 18 h.
- **Réception.** Le joueur commande ses marchandises dans **Tab → Boutique**. Chaque colis acheté occupe une palette. Les lots arrivent dix minutes de jeu après validation, soit douze secondes réelles hors pause. Une commande à 17 h 55 arrive donc le lendemain à 8 h 05. Les quais D01 et D02 alternent quand ils sont disponibles. Si les deux sont occupés, **En attente** compte les palettes en file. Libérer les tapis pour recevoir la suite du panier. Le groupage de Transit du Port est fourni par le client.
- **Sorties.** Toutes les demandes de la journée sont disponibles au pointage. Chaque commande conserve son mode d’expédition et son quai. Jusqu’à la fermeture, l’ordre des départs et l’heure de livraison sont libres. Les véritables reports des journées précédentes restent à traiter avec une remise de 20 % et sans prime de ponctualité.
- **Préparation.** Les demandes de J+1 sont visibles pour anticiper les achats et le rangement. Le niveau du lendemain et les contrats peuvent ajuster cette prévision. Il faut attendre le pointage du jour concerné pour les expédier. La commande d’avance rapide a été retirée, y compris côté serveur.
- **Ralentissements.** Les quais, la conduite et l’horloge traitent la même durée par image, plafonnée à 250 ms. Un gel prolongé ralentit ainsi tout le service. Seules les expéditions effectivement transmises sont réglées.
- **Sortie du personnel.** Dès 17 h 30, chaque joueur peut repasser son badge à la pointeuse du garage sud. La sortie ne clôture pas la journée.
- **18 h.** Le jeu fige la scène et enregistre la clôture. Seuls les joueurs qui ont oublié le pointage de sortie reçoivent l’appel du patron avant le bilan. L’écran **Bilan de la journée** affiche les commandes, les incidents, les reports et les résultats financiers. Le bouton **Détail financier** ou **Tab** ouvre le relevé après déduction des frais. On peut enchaîner sur le jour suivant ou revenir au menu. La reprise d’une sauvegarde à 18 h affiche directement le bilan sans rejouer la réplique.
- **Le lendemain.** Le bilan ouvre une nouvelle matinée à l’accueil. Les véhicules restent sur place à l’arrêt. Les fourches, les charges et les files en cours sont conservées. Si une charge, un attelage, le mât ou un obstacle empêche de quitter le poste normalement, le conducteur le retrouve après le pointage. Le transpalette manuel est rangé et son éventuelle palette reste sur place.

### Carrière en sept paliers · 17.7.17

**Créer une partie.** Les paliers sont cochés par défaut pour une nouvelle carrière. Un trajet simple comprend la prise, le déplacement, la dépose et le retour. Le réglage de 30 à 75 secondes, par pas de 5 secondes, fixe la charge de travail à la création. Il ne modifie ni la vitesse des engins ni le temps de jeu. En solo comme en LAN, **Continuer** recharge le choix d’origine. Les sauvegardes sans parcours gardent le calendrier historique. En mode libre, les tutoriels **F1** et **F2** restent disponibles, ainsi que les exercices véhicules de **Y** en solo.

**Lire la tablette.** Ouvrez **Tab → Commandes** pour connaître le détail du jour, les reports, les engagements récurrents et la marge estimée. Les trois jours à venir sont indicatifs. **Tab → Campagne** permet de consulter les sept objectifs. Les jours ci-dessous supposent un service terminé sans report et chaque engin acheté à temps dans **P**. Le décompte inclut les charges techniques, même lorsque celles-ci appartiennent au client.

| Palier et jours indicatifs | Programme à 45 s, hors reports et contrats | Geste à valider pendant le palier |
|---|---|---|
| 1 · T18 · J1–2 | 5 puis 6 colis au sol. Réceptions D01 et D02, départs E01 et E02. | Terminer une commande. |
| 2 · G16 · J3–5 | 7, 8 puis 6 colis. Préparation avant ouverture et reprise en rayon. | Ranger une palette au premier étage avec le gerbeur. |
| 3 · E25 · J6–9 | 6, 9, 6 puis 7 colis. E04 motorisée, E03 manuelle et premier groupage. | Achever un chargement ou un déchargement en semi. |
| 4 · R20 · J10–13 | 7, 10, 6 puis 8 colis. Double profondeur, premier conteneur C01 et réserve haute. | Déposer une palette au troisième étage de A avec le mât rétractable. |
| 5 · D50 · J14–17 | 6, 10, 7 puis 8 colis. Fonte en C03, tuyaux à L1 puis échange en E04. | Déposer un bloc de 1 850 kg avec le diesel. |
| 6 · P24 · J18–21 | 6, 10, 8 puis 11 colis. C02, groupage, verrerie et expédition prioritaire. | Déposer une charge avec le chariot à pinces. |
| 7 · TR7 · J22–28 | 5, 10, 7, 8, 12, 6 puis 9 colis. Navette, deux tournées, C01 et semi motorisée. | Terminer la navette vers le hall 02. |

Le palier suivant s’ouvre le matin après la dernière journée du palier, si le geste a été réalisé et l’engin suivant acquis. Si le geste manque, le programme du palier revient pour permettre un nouvel essai. Si seul l’achat manque, sa dernière journée reste disponible. La dernière semaine revient après J28, avec des assortiments variables. La campagne économique, ses contrats, l’ouverture commerciale d’E03 et le rachat du dépôt restent indépendants des objectifs de conduite.

**Temps et reports.** Le programme vise au plus 540 secondes de travail sur 720. Il compte d’abord les colis restant à livrer et les contrats du jour, puis les opérations techniques et enfin les trajets simples. Un travail commencé la veille réserve son forfait. Si les engagements dépassent à eux seuls la capacité estimée, les nouvelles demandes s’arrêtent et le surplus est indiqué. Une incompatibilité de quai ou un manque de temps reporte la leçon. Les signatures gardent au moins une journée libre de tournées récurrentes par cycle de quatre jours, avec au plus cinq colis sous contrat par jour. Une offre reportée peut être signée un autre jour.

**Exemple.** À 45 secondes, la navette de J22 réserve 6 minutes. Les quatre trajets restants prennent 3 minutes, pour une marge estimée de 3 minutes. À 75 secondes, la double tournée de J24 prend à elle seule 8 min 35 s. Les missions supplémentaires proposées dans la tablette remplacent un appel compatible et respectent le budget. Les activités libres lancées à l’initiative du joueur dans les contrats de cour peuvent prendre davantage de temps.

**Missions.** Acceptez les semi dans la tablette. Le transporteur définit le quai et le tapis embarqué. En J28, la semi motorisée traite les trois palettes de sa mission, puis six trajets ordinaires complètent les neuf colis à 45 s. Les raccourcis des conteneurs ouvrent le manifeste sur un lot proposé, modifiable avant l’achat. Le camion livre le conteneur. Ouvrez les battants à pied et sortez les marchandises. Les commandes clients correspondent aux lots proposés, dont les deux blocs de C03 pour E02. Une autre source d’approvisionnement reste possible.

**Primes.** La première commande des journées de rangement rapporte 40 € supplémentaires par colis déjà en rayon lors de son affectation, ou 65 € en réserve haute. Chaque colis issu du conteneur indiqué rapporte 65 € de plus. Dans les deux cas, il faut livrer à temps. Ces montants figurent dans le détail financier. Les semi, L1 et la navette conservent leurs forfaits.

### Journées variées · Essai 17.1

Cette section décrit le calendrier historique, accessible en décochant les paliers lors de la création.

Dans **Tab → Commandes**, choisissez un des quatre jours visibles. Dès J2, le calendrier d’une nouvelle carrière donne accès à l’offre de J5. Au bilan, **Voir les commandes** permet de consulter le lendemain. Le service reste fermé jusqu’au prochain jour.

| Profil | Demandes de base | Palettes de base | Particularité |
|---|---:|---:|---|
| Calme | 4 | 10 à 12 | Des créneaux plus espacés pour ranger les réserves. |
| Régulière | 5 | 14 à 15 | Une offre facultative sur le troisième lot ordinaire. |
| Soutenue | 6 | 16 à 18 | Une offre facultative et davantage de départs. |
| Groupage | 6 | 19 à 21 | Six palettes fournies par Transit du Port, comprises dans le total. |

Une nouvelle carrière commence la série par une journée régulière ou soutenue en J5, un groupage en J6 puis une journée calme en J7. Chaque bloc de quatre comporte une fois chaque profil. L’ordre varie ensuite sans répéter le profil de la veille. Les produits et les quantités varient aussi. Les contrats, une urgence ou une annulation peuvent modifier les totaux affichés.

**Mission facultative.** En service, choisissez **Accepter** ou **Refuser** pour aujourd’hui ou demain tant que la ligne peut encore être remplacée. Le premier choix est définitif. Le refus ou l’expiration maintient la demande habituelle sans pénalité. L’acceptation conserve le produit, le volume, la référence et le tarif de base. Vérifiez le nouveau client, le quai et le délai. Si l’offre est encore ouverte, **T** prévoit un arrêt 45 minutes de jeu avant la décision.

| Clients | Condition en plus du bon quai et du départ à temps | Prime par palette |
|---|---|---:|
| Festival Lumen, Clinique du Lac | Départ le jour prévu | 40 € |
| Hôtel des Rives, Archives du Canal | Palette rangée en rayon avant le départ | 35 € |
| Musée du Port | Verrerie intacte au départ | 55 € |
| Salon Pixel | Informatique intacte au départ | 45 € |

**Groupage.** À 8 h 10, les six palettes rejoignent la file de réception sans débit. Avec deux tapis libres, deux arrivent aussitôt et quatre attendent. Le budget de la veille et le calcul **À acheter** du jour tiennent déjà compte du lot. Les références sont attribuées par ordre de réception, reports compris. Transit du Port attend six départs à 45 € la palette avant la fin de la minute de 14 h 10, au quai indiqué.

### Marchandises spéciales · Essai 17.2

**En mode libre**, appuyez sur **F1** ou ouvrez **Échap → Tutoriels → Marchandises spéciales**. Choisissez une carte pour recevoir une unité sur **D01**. La fiche **I** rappelle la masse et la précaution à prendre. Après la dépose, reculez pour libérer le tapis. Le jeu indique si le quai était le bon. **F1** permet de choisir une autre charge ou de recommencer. **Échap** ferme le sélecteur. Choisir une carte réinitialise le service libre en cours pour toute l’équipe. La carrière reste intacte.

**Carrière.** Dans **Tab → Commandes**, sélectionnez la journée en cours puis **Choisir ce lot** avant d’engager les colis de la commande concernée. Le choix définitif remplace une seule ligne par une unité spéciale. Le code et le jour de livraison sont conservés. Une offre ponctuelle de la 17.1 peut être acceptée en parallèle. Sans intervention, les commandes habituelles restent en place. Le choix n’effectue aucun achat. Consultez **Boutique → Marchandises spéciales** et vérifiez la quantité à acheter. Un produit acheté à l’avance attend en réserve jusqu’à son affectation.

**Avec les sept paliers**, les offres de substitution commencent au palier 3 les jours ordinaires, selon le temps disponible. Seule la journée en cours peut être modifiée. Les journées techniques et les journées de consolidation gardent leur programme.

**Calendrier historique.** La rotation suit l’ordre du tableau et se répète toutes les huit journées. Sur une partie neuve, la première date est J5, visible dès J2. Pour une ancienne carrière, la rotation commence au premier jour du calendrier varié. Les prix et recettes sont par unité livrée dans les temps.

| Code | Marchandise | Masse | Achat | Recette | Quai | Manœuvre |
|---|---|---:|---:|---:|---|---|
| TU | Tuyaux longs | 890 kg | 70 € | 275 € | E01 | Les extrémités débordent sur 2,52 m au total. Visez le plateau en bois, puis surveillez les montants en virage. |
| BO | Bobine de câble | 1 080 kg | 110 € | 340 € | E02 | Freinez en douceur. La bobine roule entre ses cales. |
| FU | Fûts cerclés | 960 kg | 85 € | 285 € | E01 | Évitez les changements d’appui rapides. Les fûts oscillent ensemble. |
| CI | Citerne | 1 230 kg | 125 € | 395 € | E02 | Après un freinage, attendez que le liquide se stabilise avant de tourner. |
| VI | Vitrage vertical | 780 kg | 140 € | 445 € | E01 | Gardez le mât bas. Le centre de gravité est haut et les à-coups fragilisent la charge. |
| MA | Machine décentrée | 1 290 kg | 150 € | 440 € | E02 | Le moteur décale la masse de 20 cm. Visez le repère jaune entre les lames. |
| PD | Palette double | 1 340 kg | 130 € | 460 € | E01 | Largeur de 2,34 m. Prenez au centre en solo ou utilisez les deux repères pour le tandem. |
| SA | Sacs de vrac | 830 kg | 55 € | 225 € | E02 | Les rangs du haut glissent davantage lors d’une accélération. |

**Palette double à deux.** Ouvrez **Multijoueur LAN → Héberger un service libre**. Une fois le deuxième pilote connecté, l’hôte choisit **F1 → Palette double**. Les deux chariots sont alignés face à D01. Avancez droit en vitesse lente, lames à plat et au sol. En carrière, placez-vous côte à côte du même côté de la charge, chaque pilote en face d’un repère jaune. Remettez les réglages latéraux et l’inclinaison au neutre si nécessaire. Engagez complètement les lames, puis appuyez chacun sur **Espace**. Le premier pilote peut attendre le second.

L’hôte conduit les deux chariots à vitesse réduite et la charge reste basse. Un seul **Espace** de l’un ou l’autre pilote suffit pour déposer les deux côtés. Reculez tous les deux pour dégager le tapis. À la déconnexion de l’invité, la charge est reposée sans déclencher le transfert. Une sauvegarde de carrière en cours de tandem reprend également au sol, sans séparer la palette double en deux références.

**Simulation.** La bobine reste sur son berceau. Un mouvement amorti déplace le centre de masse et anime le chargement pour les fûts, la bobine, les sacs et le liquide. Le ballottement est une approximation physique. Les volumes de collision suivent l’encombrement extérieur de chaque famille, avec des appuis distincts sous le plateau. Les charges spéciales gardent leur silhouette en rayon. Les anciens journaux d’achats conservent les sept premiers indices.

### Missions de manutention · Essai 17.3

**En mode libre**, appuyez sur **F2** ou ouvrez **Échap → Tutoriels → Missions et travail à pied**. Cliquez sur une mission ou parcourez la liste avec ↑ et ↓, consultez le plan puis cliquez sur **Démarrer la mission**. En LAN classique, l’hôte lance la mission pour toute l’équipe. Le service libre redémarre alors sur tous les postes. L’essai laisse la carrière intacte.

**En carrière.** Ouvrez **Tab → Commandes** le matin. Les missions internes deviennent disponibles au palier 3 quand une commande ordinaire peut être remplacée dans le temps prévu. Avec le calendrier historique, elles commencent à J5. La tablette présente la prévision du lendemain. **Prendre la mission** est disponible le jour même avant d’engager les colis de la commande concernée. Le client fournit les charges et les reprend à la validation. Le calendrier alterne les sept activités dans l’ordre du tableau et change les emplacements à chaque cycle. Les départs, missions ponctuelles et contrats des autres clients sont conservés. Une mission peut continuer le lendemain, y compris après le rachat du dépôt.

**Choix du créneau.** Conservez la commande prévue en laissant passer l’offre ou choisissez **Prendre la mission** ou **Choisir ce lot**. Ces deux choix sont exclusifs et définitifs pour ce créneau. Un lot spécial réservé à l’avance est prioritaire. Une seule mission de manutention peut rester ouverte. Si les emplacements de départ sont tous occupés, le dépôt conserve les commandes prévues. Dégagez les accès avant de réessayer.

| Activité | Travail à réaliser | Forfait |
|---|---|---:|
| Libérer une rangée | Ranger M01 et M02 entièrement en B. Vider toute la rangée A, y compris les autres palettes et les étages. | 205 € |
| Réorganiser le dépôt | Ranger M01 au premier étage et M02 au sol dans les travées signalées. | 245 € |
| Sauver un chargement | Reprendre la verrerie de travers avec 48 % de sangles, pivoter fourches basses puis la déposer dans le cadre « Contrôle ». | 145 € |
| Reconstituer une palette | Réunir les deux demi-lots de 540 kg sur leurs repères. Appuyer sur E pour les regrouper puis ranger les 1 080 kg en rayon. | 285 € |
| Déplacer une machine | Prendre la machine décentrée et aligner l’axe avec les flèches du socle, à environ 15° près. | 185 € |
| Faire un inventaire | À vide et à l’arrêt, faire face à chaque référence à moins de 5 m et appuyer sur E. Chaque pilote peut faire ses propres relevés. | 115 € |
| Préparer une commande mixte | Réunir informatique et textile dans la zone de préparation en respectant les emplacements de M01 et M02. | 225 € |

**En conduite.** La flèche donne la direction et la distance du prochain point. Les cadres jaunes indiquent les déposes et passent au vert quand elles sont conformes. Après avoir déposé les charges, dégagez les lames des deux chariots, immobilisez-vous à vide puis appuyez sur **E**. La validation verse le forfait et 10 XP une seule fois à l’entreprise. La ligne apparaît dans **Finances**, parmi les primes. Un relevé peut être fait par chaque joueur et ne compte qu’une fois. Après une casse, dégagez les fourches et la position d’origine, attendez la disparition des débris puis appuyez sur **E** pour obtenir une charge de remplacement.

Les références **M01 à M04** identifient les charges confiées pour les missions. Elles ne déclenchent aucun départ automatique à E01, E02 ou E03 et restent hors des achats, des ventes, des réservations et des succès de rangement. Le champ facultatif `shift.jobs` conserve les dates, les emplacements, les relevés, les casses, le regroupement et la fin du travail. Le forfait est recalculé à la lecture. Exportez votre partie avant l’essai pour la conserver sur une ancienne version.

**Sauver un chargement.** Vous pouvez pivoter sur place, corriger la direction et tourner en roulant. Gardez les lames basses et ralentissez avant un virage serré. **Maj** permet de rouler au pas. La tension accumulée se résorbe en conduite douce, jusqu’aux 48 % de sangles d’origine. À chaque choc, surveillez les points de la verrerie. Une inclinaison prolongée peut aussi rompre les sangles.

### Semi-remorques · Essai 17.4

**E01 et E02 · Traitement.** Au fond du dépôt, deux tapis conduisent les colis vers le traitement dans des couloirs de 19 m. Vous déposez la palette sur le marquage vert et reculez pour libérer le tapis. En cabine, gardez un œil sur le [fond du couloir](#gags-des-tapis). Aucun camion ne dessert ces lignes.

**E03 et E04 · Transport routier.** Les semi-remorques de 13,5 m accostent à l’est près de la recharge (E03) et à l’ouest entre les rayonnages A et B (E04). À E04, alignez le centre du chariot sur les deux traits jaunes avant de pivoter à pleine charge. Chaque porte reste en place après le départ de son camion.

**Le transporteur choisit l’équipement.** Consultez **Tab → Commandes** avant de réserver. La mission et les boutons de réservation indiquent le quai et le matériel. Dans **I**, la fiche de la palette précise la manœuvre. L’équipement alterne chaque journée de carrière. Une mission entamée conserve ses camions jusqu’à la fin, même le lendemain.

- **Au chariot** — Le plancher est plat. Franchissez le pont, chargez ou déchargez vous-même et ressortez en marche arrière.
- **Tapis embarqué** — Le convoyeur relie le seuil au plancher motorisé. Restez dans le dépôt. Au chargement, déposez la référence demandée au centre du tapis, retirez les fourches puis reculez. Le camion place la palette. Au déchargement, il présente chaque palette au seuil. Reprenez-la, rangez-la sur son repère et dégagez le passage pour la suivante. Le tapis attend que les deux chariots aient libéré la zone. Une coupure suspend le transfert.

**En mode libre**, ouvrez **F2**. Pour les exercices 08 à 10, choisissez le quai et l’équipement du camion. Dans **11 · Deux tournées**, vous pouvez équiper les deux camions, un seul ou aucun. En solo, traitez les quais dans l’ordre qui vous convient. En LAN libre, l’hôte commence face à E03 et l’invité face à E04 si la place est libre.

| F2 | Manœuvre | Forfait en carrière |
|---|---|---|
| 08 · Décharger la semi | Sortez M01 côté porte puis M02 au fond. Posez-les sur Réception 1 et Réception 2. | 280 € |
| 09 · Charger une tournée | Placez M01 au fond, M02 au centre et M03 à la porte. La palette du premier arrêt doit pouvoir sortir en premier. | 360 € |
| 10 · Échanger les lots | Sortez M01 jusqu’à Réception 1. Chargez M02 au fond puis M03 à la porte. | 405 € |
| 11 · Deux tournées | À E03, placez M01 au fond et M02 à la porte. À E04, placez M03 au fond et M04 à la porte. | 480 € au total |

**Ouvrir.** À l’arrêt et à vide, à moins de 16 m du quai, appuyez sur **E**. Reculez si les lames dépassent sur le seuil. Attendez le feu vert. Sur un camion à plancher plat, alignez-vous avant de monter, fourches au sol. **Espace** permet la prise et la dépose dans la semi. Le levage en étage est bloqué sous le toit. Utilisez **Maj** pour rouler au pas et sortez en marche arrière. **V** permet de voir le chargement en coupe.

**Répartir la charge.** L’étiquette et la fiche **I** indiquent l’arrêt ou la réception. Le compteur à bord suit les palettes à expédier une fois posées. Sur la jauge, la porte est à gauche et le fond à droite. Chaque palette déplace le curseur selon son poids et sa position réelle. La zone verte s’étend de 5,95 à 7,55 m depuis le seuil de la remorque. Visez cette zone une fois le chargement complet. Un centrage imparfait pendant le chargement est normal.

**Autoriser le départ.** Les cadres du camion concerné doivent être verts, le premier arrêt accessible et le chargement équilibré. Dégagez le passage, les lames et toute palette étrangère à ce camion. Appuyez sur **E** à proximité, à vide et à l’arrêt. Le pont ou le tapis se rétracte et les volets se ferment. Si une réception est déplacée entre-temps, le quai se rouvre. Avec deux tournées, chaque quai a son propre pont, ses feux, son diesel et sa jauge de charge. L’autre pilote peut continuer à travailler dans sa remorque. Le second départ valide la mission et verse le forfait unique de 480 € et les 10 XP.

**Carrière et LAN.** Dans **Tab → Commandes**, le parcours propose E04 motorisée à l’étape 6, E03 manuelle à l’étape 8, un échange à E04 à l’étape 17, une double tournée à l’étape 24 puis E04 motorisée à l’étape 28. Ces missions ont déjà leur place dans le programme. Les accepter ne retire aucune autre commande. Un conflit avec une collecte sous contrat à E03 reporte la leçon concernée.

Les missions facultatives sur les journées ordinaires remplacent une demande et excluent le lot spécial et la manutention interne du même créneau. Le calendrier historique les propose dès J5. Réservez avant d’engager les colis de la demande à remplacer. Le client fournit les charges. En LAN, l’hôte choisit le parcours libre. En carrière, les deux pilotes peuvent réserver la mission et commander leur quai. L’hôte synchronise les deux transferts. Les sauvegardes de l’essai S01 conservent leur semi à plancher plat à l’est. Exportez votre carrière avant de revenir à une ancienne version.

**Contrats E03.** L’expansion donne accès aux collectes automatiques des commandes de Galerie Vermeil et Maison Aubépine. Leurs camions ont toujours un tapis embarqué. Une mission de semi et une collecte de commande utilisent la même porte à E03. Terminez l’opération en cours avant d’entamer la suivante. E04 reste indépendant.

### Cour extérieure · Essai 17.7

En **campagne**, une fois le service commencé, ouvrez **Tab → Contrats → Contrats de cour**. Sélectionnez une mission ou consultez la cible, le temps écoulé, l’état de la charge et la prime estimée. Le repère au sol reste visible pendant le trajet. **Retour aux contrats** ou **Échap** vous ramène à la tablette. Accepter une mission rend directement la main au joueur. En solo comme en LAN, le bouton central est absent et la touche **Y** est inactive.

En **service libre**, appuyez sur **Y** pour ouvrir la cour. Sélectionnez un contrat et suivez la flèche. La cible au sol ou sur le plateau indique le point de prise ou de dépose. Le bandeau affiche la distance, le temps écoulé et l’état du colis. **Y** permet aussi de provoquer la pluie, la nuit ou une panne de porte. Ces trois réglages sont indépendants. En carrière, les conditions dépendent de la journée et de l’heure.

**Pavillon d’accueil.** Dans [casier.js](public/casier.js), la plinthe, le mur clair, l’appui de fenêtre et le bandeau occupent des hauteurs distinctes. Sur chaque angle, le côté couvre toute l’épaisseur de son profil et la traverse vient en butée. Un montant carré ferme les deux vitrages. Ces raccords utilisent les mêmes matériaux et lots de rendu que le reste de la façade.

**De l’accueil au dépôt.** Suivez la passerelle violette à pied. La porte du personnel coulisse à l’approche d’un des deux caristes et laisse 1,41 m de passage. Elle se referme quand tous deux se sont éloignés. Depuis le garage, l’allée de 6,40 m sous le panneau **DÉPÔT** mène au hall. Ces deux passages conservent leurs dimensions dans la [17.7.24](README.md#portes--essai-17724).

**Passer la porte est.** Entre A et B, tournez vers les hachures jaunes. Laissez passer le collègue qui remonte vers E02 et attendez le feu vert. L’ouverture mesure 6,40 m sur 4,50 m. Gardez le mât et le chargement bas. Une fois le seuil franchi, gardez libres les 12 premiers mètres de l’allée. À 60,85 m du premier seuil, la porte du hall 02 se trouve dans l’axe. Les quais E03 et E04 gardent leurs propres voies en contrebas.

**Porte en mouvement.** Le bord inférieur du joint détermine la hauteur libre, à la montée comme à la descente. À pied, vous pouvez passer avant un chariot. Les pointes basses peuvent déjà passer sous la porte alors que le mât reste bloqué. Pour le chariot standard vide, le feu passe au vert à 2,32 m de hauteur libre si vous avez la priorité. Une palette levée ou une remorque chargée peut demander davantage de place. Le linteau reste à 4,50 m. En cas de panne, la commande de secours ouvre la porte plus lentement et conserve ces mêmes seuils.

En fonctionnement automatique, les capteurs font remonter le tablier si le passage est occupé. La fermeture reprend après dégagement. En réseau, le feu du côté opposé reste rouge tant que votre collègue a la priorité.

**Contrôle visuel de la porte est.** En cabine, arrêtez-vous à quelques mètres du seuil ouvert. Tournez lentement la tête de gauche à droite. Les deux montants bleus doivent garder une teinte continue, sans bande grise scintillante. Depuis la cour, vérifiez que les feux sont fixés aux montants.

En cas de panne, garez-vous, descendez avec **X**, rejoignez le boîtier rouge **Secours** du côté sud de l’ouverture, puis appuyez sur **E**. La porte monte plus lentement. Dans le garage sud, la porte **Personnel** près de la place 07 donne sur le chemin violet du parking. Seul un cariste à pied peut y passer. L’accueil, le bassin et les réserves du [plan validé](docs/Quai-07-Site-17.7.pdf) servent de décor.

| Contrat | Manœuvre | Temps cible | Prime maximale |
|---|---|---:|---:|
| Sortie de conteneur | Attendez la dépose en C01, C02 ou C03. Le chrono démarre à la pose. Ouvrez les portes au sud, sortez la bobine en marche arrière et déposez-la au hall 02. | 3 min 30 | 120 € |
| Sous le rideau | Prenez les tuyaux au stock extérieur. Attendez l’ouverture complète de la bâche de L1. Chargez par le flanc sud au premier niveau, puis dégagez les hachures. | 3 min | 155 € |
| Navette inter-halls | Avec le tracteur disponible dans **P**, chargez sa remorque au premier niveau avec un chariot dans le hall 01 ou le garage. Prenez le tracteur, attelez avec **Espace**, rejoignez T01 à T05 et dételez à l’arrêt. | 6 min | 235 € |

**Sortir de B06.** Lorsque les fourches sont engagées dans le rayonnage, suivez la consigne de retrait. Reculez avec **S** avant de descendre la charge. L’indication de hauteur à la porte est reprend une fois les fourches dégagées.

**Poser sur L1.** Une fois la bâche ouverte, présentez la charge de côté au premier niveau. Avancez assez pour que la palette repose sur le plateau, arrêtez-vous et appuyez sur **Espace**. Reculez avec **S** avant de changer d’étage. Les fourches restent entre le plancher et le toit tant qu’elles sont engagées. Le repère de livraison suit la légère inclinaison de la remorque.

**Reprendre un colis.** Une palette de stock ou une autre marchandise hors commande peut rester sur une place libre de L1. Elle conserve sa destination, son état et sa référence, y compris en carrière et en réseau. La semi attend et le bandeau indique quelle palette reprendre. Revenez en mode Déposer au premier niveau, engagez les fourches et appuyez sur **Espace**. Aucune prime ne s’applique à cette manœuvre. Pour livrer TU1, visez le repère du contrat « Sous le rideau ». Après arrimage, TU1 sur L1 et IN1 sur la navette restent solidaires de leur remorque. Les lames peuvent ressortir mais la charge ne peut plus être soulevée.

**Autres quais.** Sur E03 et E04, une palette étrangère au manifeste empêche le départ du camion concerné. Si un chariot, une remorque ou un transpalette occupe le tapis, dégagez-le pour que le transfert reprenne. Sur E01 et E02, le tapis recentre les charges larges avant leur entrée dans le tunnel.

**Trafic et conduite.** Une semi dessert L1, l’autre emprunte la voie de contournement. Les conducteurs ralentissent devant un obstacle. Dégagez le flanc de L1 après la livraison pour que le rideau se referme. Sur le béton mouillé, anticipez les freinages et ralentissez avant de braquer. Les halls et l’intérieur des conteneurs restent abrités. Les premiers mètres du seuil ouvert peuvent être mouillés.

**Paiement et reprise.** Les entraînements sont gratuits. En carrière, l’équipe réalise un contrat de cour à la fois et peut toucher chaque prime une fois par jour. La prime dépend du pourcentage d’état restant. Passé le temps cible, la part liée au délai diminue progressivement jusqu’à 40 % de réduction au double du temps cible. Un contrat terminé à 90 % d’état en 3 minutes sur L1 rapporte 140 €. Les écritures apparaissent au bilan. La sauvegarde contient la mission, la porte, le trafic, la météo et les règlements. Les parties antérieures sans champ `cour` commencent avec une cour libre.

**Essai sur deux postes.** Lancez la même révision sur les deux PC. L’hôte attribue le passage, calcule le trafic et règle la prime commune. L’invité peut choisir un contrat dans **Tab → Contrats → Contrats de cour** en carrière ou avec **Y** en service libre. Pour vérifier le passage unique, sortez avec le tracteur et sa remorque lorsque l’autre pilote revient du hall 02. Le second attend hors du dégagement, puis entre après le passage du dernier essieu.

**Contrôler les saccades.** Au menu principal, ouvrez **F10 → Cour · Transitions et saccades · 45 s**. Pour le premier essai, conservez Ultra, 1 920 × 1 080, jour sec, 2 palettes, LED allumées et solo. Le chargement et la préparation graphique sont mesurés séparément. Le trajet démarre dans le hall sans boucle de chauffe. Le jeu passe deux fois la commande d’ouverture, franchit le seuil, prend et repose TU1 à L1, reprend la charge et la lève. À 31 s, la caméra des fourches s’allume pendant 1,5 s. Elle s’éteint une seconde, puis se rallume à 33,5 s pendant 1,5 s. Le chariot et la charge restent dans la même position. Le panorama commence à 35 s. Cet essai scénarisé laisse la carrière et les préférences intactes.

**Comparaisons des ouvertures et de la caméra.** Le rapport compare le pic de la première seconde pour chacune des ouvertures et la durée de la première image pour chaque activation de la caméra. Le CSV contient 17 actions. Sur les lignes « Réouverture est » et « Caméra réactivée », les écarts sont calculés en soustrayant la valeur du premier passage à celle du second. Un écart négatif indique un deuxième passage plus rapide. Pour repérer un blocage unique, regarder aussi « Max ms » et les images au-delà de 50 ms même si le P99 est bon.

**Diagnostic 17.7.10.** Pour reproduire le cas le plus chargé, choisir 1 920 × 1 080, nuit pluvieuse, 144 palettes, LED allumées et duo simulé. Le bilan affiche la moyenne sur le temps mesuré et le nombre d’images dépassant 50 ms. Cliquer sur une action pour examiner la première image et la plus lente. Le panneau indique l’instant du pic et l’étape ayant pris le plus de temps en JavaScript sur cette image. La première image du hall reste comptabilisée après la préparation.

Le CSV conserve les 59 premières colonnes de la 17.7.9 et ajoute le rang de l’image, le délai depuis le début de l’action, les écarts et les détails des deux images. Les temps JS couvrent l’animation, la mise à jour de la cour et de la météo, le stock, les rétroviseurs, les cartes d’ombres, le reflet du sol, la vue principale, le post-traitement, les fourches et le reste du rendu. Une ombre produite pendant une rétrovision est comptée une seule fois. La mesure inclut les éventuelles attentes du pilote. Le temps GPU reste une médiane échantillonnée par action, qui ne permet pas à elle seule d’attribuer un pic.

Un lot recalculé correspond à une travée dont les instances changent. Un atlas redessiné correspond à une planche d’étiquettes modifiée. Les tampons stockent notamment les géométries et les matrices, les VAO décrivent leur disposition pour le rendu. Les créations WebGL sont relevées pendant la préparation, par action et sur les images détaillées. Le chargement et la préparation répétés sur chaque ligne sont communs au trajet entier. Le duo simulé ne mesure pas le réseau, qui se contrôle sur deux postes.

**Mesurer le rendu.** Au menu principal, choisissez **F10 → Cour · Jour sec / Nuit pluvieuse**, 1 920 × 1 080, 144 palettes, LED avec, 15 s et 1 passage. Avec la chauffe, comptez 40 secondes hors chargement. Le CSV compare les deux parcours en cabine en Ultra. Les variantes individuelles figurent aussi dans **Parcours au choix**. Le test représente le coût de la scène et de la météo. Il ne mesure ni les délais réseau ni le freinage.

### Importations par conteneur · 17.7.16

**Commander.** Ouvrez **Tab → Boutique → Conteneurs** en carrière, ou **Y → Conteneurs** en mode libre. Composez le lot avec les touches + et −. Vérifiez le total après remise, le solde et l’engin nécessaire, puis confirmez. Chaque emplacement accepte une réservation à la fois. L’entreprise règle le lot à la commande. En mode libre, tous les essais sont gratuits.

| Emplacement | Contenu | Quantité | Engin requis | Remise |
|---|---|---:|---|---:|
| C01 · 40 pieds | Fournitures, papeterie, informatique, imprimés et textiles | 4 à 6 | T18 de départ | 20 % |
| C02 · 40 pieds | Électroménager sur cales, verrerie et vitrage | 3 à 5 | P24 à pinces | 25 % |
| C03 · 20 pieds | Blocs de fonte de 1 850 kg | 2 à 3 | D50 diesel | 30 % |

**Revenir à la boutique.** **Conteneurs** ouvre le manifeste. Depuis **Tab → Boutique → Conteneurs**, le bouton **Retour boutique** et **Échap** rouvrent la boutique avec son panier, son filtre et son tri. La réservation d’un conteneur et la validation du panier sont deux achats distincts. Depuis **Y → Conteneurs**, la fermeture du menu rend la main au joueur.

**Observer l’arrivée.** Le [plan animé de la cour](docs/Quai-07-17.7.16-Manoeuvres.html) reprend les trajectoires de la révision `1999f86`. En solo, fermez le menu de la cour pour reprendre la simulation. Si vous retrouvez la boutique, appuyez sur **Tab** pour la quitter. Le Side Loader traite une demande à la fois, dans l’ordre des réservations et des retours. Il traverse le portail nord-est, suit la voie de contournement et se range à l’ouest de la place. Comptez environ une à deux minutes de simulation à partir de son départ, hors attente. Gardez libres la voie, le volume de levage et les zones d’appui. Le camion attend si une personne, un engin ou une charge gêne le passage. Il se stabilise, soulève la caisse fermée et la dépose latéralement avec ses deux bras. Il se dégage en marche arrière, puis repart par le portail nord-ouest.

**Réceptionner.** Les articles du manifeste passent de la commande en attente au stock lors de la dépose. Le jeu leur attribue alors des références individuelles et les rapproche des commandes clients. Les arrivées D01 et D02 gardent leur calendrier. Descendez avec **X**, attendez le repli des appuis et restez à deux mètres devant le battant gauche. Appuyez sur **E**, décalez-vous à droite et répétez. Un obstacle arrête la porte. Écartez-vous pour la laisser finir ou appuyez à nouveau sur **E** pour inverser son mouvement. Choisissez la scanette à la molette et faites un clic droit sur le colis pour vérifier la référence, l’emplacement et la prise. Les appareils sur cales exigent les pinces. Entrez dans l’axe, levez avec **Espace** et reculez avec **S** avant de tourner. Consultez le manifeste dans **Conteneurs** pour suivre ce qui reste à sortir.

**Rendre le vide.** Sortez tous les colis et les engins, vérifiez que votre collègue est sorti puis refermez chaque porte à pied avec **E**. Dans **Conteneurs**, choisissez **Demander l’enlèvement** et confirmez. Le camion revient à vide et reprend la caisse. La place redevient disponible après sa sortie. En carrière, un conteneur acheté et déposé le jour 1 coûte 15 € au matin du jour 3, puis 15 € les jours 4 et 5 au maximum. Demander l’enlèvement arrête les frais, même si le camion est encore occupé. Les conteneurs des contrats de cour et ceux des anciennes parties sont exempts.

**Contrat BC1.** La bobine réserve la première place disponible à partir de celle du jour. Le camion la livre dans un conteneur fermé. Le joueur peut annuler la demande en file avant le départ du camion. La prime dépend du délai à partir de la dépose et de l’état de la bobine. Faites aussi reprendre ce conteneur après usage.

**Continuer une partie.** Les nouvelles parties démarrent avec trois emplacements libres. Une ancienne cour conserve ses trois conteneurs ouverts, y compris les charges déjà entreposées. Videz et faites reprendre celui que vous voulez réutiliser. La sauvegarde enregistre les commandes, les battants, la progression du camion et les frais. En LAN, l’hôte vérifie les actions des deux joueurs et tient la comptabilité commune.

### Atelier de conduite · 17.7.15

Choisissez **Mode libre** en solo, puis **Y → Exercices véhicules**. **Lancer le relais** propose les sept engins dans l’ordre d’acquisition. Chaque carte permet aussi un départ indépendant. Le démarrage remplace le service libre et ses contrats après confirmation. En carrière, le menu de la cour masque l’onglet **Exercices véhicules** et le jeu bloque le lancement d’un exercice. L’atelier reste réservé au mode libre en solo. Les contrats, la météo et la panne de porte restent disponibles dans l’onglet **Contrats de cour** hors atelier.

Le véhicule, la palette et la zone de travail sont prêts dès le départ. Le bandeau Y donne le geste attendu. Suivez la flèche et le cercle. Maintenez **Maj** pour les manœuvres lentes. Après la pose, dégagez les lames sans endommager la charge. L’atelier vérifie les prises, les refus, la stabilité et la position finale. Une charge perdue ou abîmée impose de reprendre l’étape.

| Étape | Véhicule | Manœuvre à réussir |
|---|---|---|
| 1 · 03 | Transpalette électrique | Soulevez L001 à D01 avec **Espace**, essayez **↑** puis reculez tout droit jusqu’au cercle devant A04. Posez au sol. |
| 2 · 04 | Gerbeur | Reprenez L001. Levez au premier étage et appuyez à nouveau sur **↑** pour vérifier la butée. Posez en A04. |
| 3 · 01 | Électrique classique | Reprenez L001 au premier étage, sortez du rayon, levez au deuxième étage et déposez la palette. |
| 4 · 05 | Mât rétractable | Reprenez L001 au deuxième étage et reculez. Montez au troisième, déployez le mât avec **M** à l’arrêt. Posez au fond, rentrez le mât et retirez les lames. |
| 5 · 06 | Gros diesel | Essayez de prendre le bloc de fonte de 1 850 kg avec le T18. Après le refus, libérez D01 et quittez le transpalette à vide avec **X**. Rejoignez à pied le diesel proche de D01, montez avec **X** et déposez le bloc dans le cercle. |
| 6 · 07 | Chariot à pinces | Testez avec **Espace** la prise décalée. Après le refus, maintenez **H** pour recentrer le tablier. Serrez avec **Espace**, reculez de 6 m et relâchez la palette dans le cercle. |
| 7 · 08 | Tracteur | Attelez avec **Espace** à l’arrêt. Virez, reculez d’au moins 60 cm, dételez hors cible et réattelez. Arrêtez le centre de la remorque à 2 m ou moins du centre du cercle avant de dételer. |
| Bonus | Porte est en mouvement | En diesel, reculez vers la cour. Attendez le début de la fermeture puis revenez dans le hall. Prenez la citerne et refaites l’aller-retour à faible hauteur. |

Le relais reprend la position de L001 entre les quatre premières étapes. À chaque réussite, ouvrez **Y** et choisissez **Exercice suivant**. **Recommencer** dans le menu de l’exercice replace l’engin au départ. **Quitter l’exercice** ouvre un nouveau service libre. Les validations restent affichées pendant la session du jeu. Lancer un nouveau relais remet le compteur à zéro. Le bonus est indépendant du bilan des sept engins. Les défis de **P** sont séparés et ne rapportent aucune prime dans l’atelier.

### Parc de véhicules · Progression 17.7.15

**Nouvelle carrière.** Chaque conducteur commence avec son transpalette électrique T18. Les premières commandes se traitent au sol. Ouvrez **P** pour consulter la prochaine acquisition. Les flèches **↑ ↓** sélectionnent un véhicule et **← →** font tourner son aperçu. L’achat confirmé débite la caisse commune. Le classique équipe les deux postes en un achat. Le gerbeur, le rétractable, le diesel, les pinces et le tracteur sont partagés. En mode libre, le classique et les six engins du garage sont disponibles immédiatement.

**Changer d’engin.** Choisissez l’engin dans **P** et suivez la flèche. Descendez avec **X** à l’arrêt, fourches basses, à vide et hors de la semi. Débranchez le câble avant de changer de véhicule. La fiche arrachée bloque le changement jusqu’au lendemain. À pied, approchez d’un flanc libre et appuyez à nouveau sur **X**. Chaque engin reste là où vous le laissez. Si sa place de livraison est occupée, dégagez-la et sélectionnez-le à nouveau pour le recevoir sans frais.

| Ordre et véhicule | Achat | Charge | 1re / 2e à vide | Châssis L × l | Levée maxi | Rayon lent | Défi du garage et prime |
|---|---:|---:|---:|---:|---:|---:|---|
| 1 · T18 Transpalette électrique | Offert | 1 600 kg | 10 / 15 km/h | 1,65 × 1,02 m | 0,20 m | 1,05 m | Déplacer une palette de 5 m au sol · 35 € |
| 2 · G16 Gerbeur | 235 € | 1 150 kg | 11 / 16 km/h | 1,90 × 1,12 m | 2,10 m | 1,25 m | Ranger au premier étage · 55 € |
| 3 · E25 Électrique classique | 350 € | 1 350 kg | 18,09 / 24 km/h | 2,32 × 1,42 m | 4 m | 1,79 m | Desservir deux étages, sans défi rémunéré |
| 4 · R20 Mât rétractable | 460 € | 1 350 kg | 14 / 19 km/h | 2,04 × 1,26 m | 5,90 m | 1,35 m | Ranger en hauteur mât sorti · 85 € |
| 5 · D50 Gros diesel | 530 € | 2 500 kg | 21 / 27 km/h | 2,85 × 1,68 m | 4 m | 2,65 m | Déplacer au moins 1 000 kg sur 4 m · 95 € |
| 6 · P24 Chariot à pinces | 385 € | 1 350 kg | 13 / 18 km/h | 2,42 × 1,46 m | 4 m | 2,15 m | Déplacer une palette simple de 4 m entre les mâchoires · 70 € |
| 7 · TR7 Tracteur | 610 € | Remorque chargée de 1 900 kg | 16 / 22 km/h | 2,35 × 1,42 m | Aucune | 2,40 m | Dételer dans les 2 m du centre de la cible · 110 € |

Les rayons sont ceux du pivot en manœuvre lente à vide avec **Maj**. Les vitesses correspondent aux engins en bon état avant améliorations. La longueur du châssis exclut les fourches et la remorque. Les numéros des places du garage sud restent indépendants des rangs d’achat. Les places 01 et 02 accueillent les classiques, la 03 le transpalette, la 03B le second T18 en carrière, la 04 le gerbeur, la 05 le rétractable, la 06 le diesel, la 07 les pinces et la 08 le tracteur aligné avec sa remorque.

**Rapports de marche avant · 17.7.28.** Chaque engin démarre en première. Tournez la molette vers le haut pour la deuxième, vers le bas pour la première. Un cran supplémentaire ne change rien au rapport en butée. La seconde augmente la vitesse de pointe sur les trajets dégagés. La masse de la charge, les améliorations, l’usure et les limites de manœuvre continuent à s’appliquer. Rétrograder fait ralentir l’engin progressivement. Avec **Maj**, les deux rapports conservent la même vitesse de précision.

**Marche arrière.** Maintenez **S** pour reculer sur le rapport court. Le sélecteur indique **R**, puis revient au rapport avant choisi quand le recul prend fin. En cabine, le pommeau et le tableau de bord indiquent le rapport. Changer d’engin ramène en première. Reprendre une carrière restaure le rapport de conduite de chaque joueur, avec la première par défaut pour les anciennes sauvegardes.

**Essai sur le T18.** À vide, les deux rapports atteignent 10 et 15 km/h. Avec les 740 kg de L001 dans l’exercice du menu **Y**, les vitesses de pointe en ligne droite sont de 6,19 et 9,28 km/h.

**Levée et stockage.** **Espace** lève ou pose. Les flèches changent de niveau dans les limites du mât. Seul le R20 dessert le troisième étage de A01 à A06. Chaque travée offre deux places de front et deux en profondeur à cet étage. Remplissez le fond en premier. À l’arrêt, **M** déploie le mât sur 65 cm puis avance le tablier de 95 cm. Une obstruction arrête le mouvement. Une nouvelle pression inverse la course. Rentrez le mât avant de repartir. L’inventaire distingue l’avant et le fond.

**Manutention spéciale.** Avec le D50, le joueur peut choisir le bloc de fonte de 1 850 kg sur une offre spéciale à partir du jour 5. Il coûte 180 € et part sur E02 pour 580 € avant ajustements. Avec les pinces, alignez les deux lames sous une palette simple. La fermeture accompagne la prise et stabilise la charge latéralement. Les tuyaux longs et palettes doubles dépassent l’ouverture.

**Tracteur** — La première livraison place la flèche de la remorque derrière le crochet. À l’arrêt, **Espace** attelle ou dételle. Pour reprendre la remorque, alignez le crochet à moins de 72 cm de la flèche. L’essieu suit le virage et la remorque peut se mettre en travers en marche arrière. Avancez pour la réaligner. Le repère de dépose vise le centre de la remorque. Cette remorque de parc est distincte des semi-remorques des missions E03 et E04.

**Défis et frais** — Lancez le défi avant la prise. La distance correspond à l’écart entre prise et dépose. Le colis doit être stable et n’avoir subi aucun nouveau dégât. On peut abandonner sans frais. Une seule mission de parc est active pour l’équipe. En carrière chaque défi paie une seule fois par journée, même si les deux joueurs interviennent. Les achats, les révisions, les pleins de gazole et les primes figurent dans les finances. Les engins spécialisés s’usent en roulant et en levant, plus vite en charge. La perte de performance commence au-delà de 60 % d’usure. La révision rétablit les performances et, pour le D50 et le TR7, comprend le plein du véhicule révisé. À la pompe, le plein seul coûte 0,62 € par point de réserve manquant, avec un arrondi du total à l’euro supérieur. Il laisse l’usure intacte. Les électriques utilisent la borne et retrouvent leur autonomie le lendemain.

**Sauvegarde et LAN** — Les anciennes carrières conservent le classique, les achats et les frais historiques. Le T18 y reste partagé. Les nouvelles portent le marqueur `yard.progression = 1`. Une sauvegarde antérieure avec le mât sorti de 65 cm reprend à cette distance. Le champ facultatif `yard` conserve les achats, les frais et primes, les véhicules garés, l’affectation des engins, l’état des accessoires et le défi. L’hôte décide des opérations et envoie les mouvements intermédiaires séparément. Si un invité part avec un engin partagé, celui-ci retourne en réserve. L’hôte peut le rappeler. Le véhicule personnel reste lié au poste.

### Travail à pied · Essai 17.5.1

Le créateur a validé la marche en solo, première des [huit étapes du travail à pied](ROADMAP.md#étape-175--travail-à-pied). Les commandes du solo s’appliquent aussi au [jeu en LAN depuis la 17.5.2](#marche-en-lan--essai-1752).

**Descendre.** Garez le chariot hors de la semi, à proximité de l’endroit à examiner. Déposez la charge, dégagez les lames, puis sélectionnez **Déposer** au niveau **Sol**. Attendez l’arrêt du chariot et la fin de la descente des fourches. Appuyez sur **X** depuis la cabine, la vue de suivi ou la vue générale. Le jeu cherche une place libre à côté de la cabine. Si les deux côtés sont bloqués, déplacez le chariot avant de réessayer.

**Sortir de la cabine.** Pendant 1,05 seconde, la caméra se place du côté libre et cherche un autre angle si un obstacle limite son recul. Le cariste se lève, prend appui sur le véhicule, pose un pied au sol, fléchit les genoux puis ramène le second pied. La tenue reste celle du vestiaire. La vue à pied prend le relais à la fin du geste. Une partie sauvegardée pendant la descente reprend directement au sol.

**Regarder sa tenue.** En première personne, baisser les yeux pour voir le haut, la ceinture, le pantalon et les chaussures choisis au vestiaire. Les jambes suivent la foulée, y compris en course. Le regard avance légèrement quand on baisse la tête. Près d’un obstacle, cette avancée se réduit pour rester du bon côté de la paroi. Les mains et les outils de proximité remplacent les bras du modèle complet pour cette seule vue.

**Faire le tour d’une palette.** En quittant la cabine avec **X**, vous passez en première personne (FPS). Depuis les deux vues extérieures du chariot, vous passez en vue de suivi (TPS). Marchez avec **ZQSD** ou **WASD** et maintenez **Maj** pour presser le pas. La souris oriente le regard. Les flèches **← / →** permettent aussi de tourner. Depuis la vue de suivi, approchez de la travée par le côté puis appuyez sur **V** pour observer les appuis à hauteur des yeux. **C** rétablit l’inclinaison de départ de la caméra. Une seconde pression sur **V** retrouve la vue de suivi.

**Reprendre le volant.** Le chariot reste immobilisé pendant votre déplacement. La flèche et la distance indiquent où le retrouver. Revenez à moins d’un mètre du marchepied, d’un côté dégagé de votre cabine, et appuyez sur **X** pour remonter. Les commandes de conduite et de levage redeviennent disponibles.

**En carrière**, **Tab** ouvre la tablette à pied. En solo, si vous sauvegardez au milieu d’une allée, **Continuer** vous y ramène à pied. Le chariot reste à sa place.

### Marche en LAN · Essai 17.5.2

**Lancez la même révision sur les deux PC.** La 17.5.2 utilise le protocole 16. La version avec recharge manuelle utilise le [protocole 22](#multijoueur-lan). L’hôte et l’invité peuvent quitter leur chariot en service libre comme en carrière, avec les [mêmes commandes et conditions de sortie](#travail-à-pied--essai-1751) qu’en solo.

**Se retrouver dans l’allée.** Si vous portez une palette à deux ou si un chariot soulève l’autre, terminez la manœuvre avant de descendre. Garez les chariots en laissant de la place entre les cabines. Chacun appuie sur **X** quand il est prêt et attend que son personnage pose les pieds au sol. Vous pouvez marcher ensemble ou laisser le partenaire faire une manœuvre pendant que vous observez la palette depuis le côté. L’hôte porte un casque jaune et un gilet jaune fluo. L’invité porte un casque bleu et un gilet turquoise.

**Observer le partenaire.** Quand il descend, vous le voyez sortir du côté choisi par l’hôte en fonction du passage libre. Votre caméra reste sous votre contrôle. Quand il accélère le pas, ses foulées s’allongent et ses bras accompagnent le mouvement. Quand il remonte, vous le voyez prendre appui sur la cabine, s’asseoir et poser les mains sur le volant.

**Se croiser.** Laissez le passage libre devant le chariot et ses fourches. Les deux caristes doivent se contourner. Le jeu tient compte du châssis, de la position des fourches et de la hauteur de la charge. Si un accès est encombré, passez de l’autre côté de votre cabine. **X** permet uniquement de remonter dans votre chariot.

**Synchronisation.** L’hôte arbitre les déplacements et les contacts. Chaque PC anime les personnages localement et lisse leurs mouvements entre les positions reçues. Chaque joueur garde le contrôle de son regard et de sa caméra.

**Reprise en carrière.** Si l’invité revient avec le même profil, il retrouve son chariot et sa position à pied. Une sauvegarde prise pendant la montée ou la descente reprend au sol. Si un obstacle occupe la position enregistrée, le jeu cherche une place libre à côté de la cabine. Si les deux côtés sont bloqués, le cariste reprend le volant.

### Chutes sur les quais

**Traverser les quais.** Les marquages et les rouleaux de D01, D02, E01 et E02 sont accessibles à pied. À E03 et E04, attendez que le pont soit abaissé pour entrer dans la semi, y compris si elle est équipée d’un tapis. Le départ attend la sortie des deux caristes. Les parois, les portes fermées, les montants et les palettes entreposées restent des obstacles.

**Se faire renverser.** Une palette en mouvement ou un chariot peut vous envoyer au sol. Le sens et la vitesse du choc déterminent la projection. Le cariste pousse un seul cri, tombe de tout son poids, puis prend appui sur les mains et un genou. Le geste en cours s’interrompt. La caméra montre la chute de côté, même en vue subjective. Le jeu vous rend la main au bout de 4,2 secondes avec votre vue initiale. Si un chariot stationne sur le point de chute, le cariste se dégage avant de se relever.

**Essayer sans toucher à la carrière.** Ouvrez **F2 → Travail à pied → 07 · Chute au quai D01**. Restez sur place à la première livraison. Relancez cet exercice et déplacez-vous sur le côté avec **Q** ou **D** pour esquiver la palette. En LAN, un joueur peut aussi traverser devant le chariot de l’autre. L’hôte calcule le contact et la trajectoire, puis chaque poste anime les articulations et joue le cri à la position du choc.

### Atelier à pied · Essai groupé 17.5

En mode libre, ouvrez **F2 → Travail à pied**. En LAN classique, rejoignez d’abord le service libre. L’hôte choisit ensuite l’exercice. La carrière suspendue reste intacte. L’hôte commence à pied. L’invité appuie sur **X** pour descendre. Les deux joueurs partagent une seule liste de gestes. Les exercices 01 à 06 reprennent chaque poste séparément. Les exercices **07 · Chute au quai D01** et **08 · Recharger le chariot** sont indépendants du parcours des 17 gestes. Démarrer un autre exercice réinitialise la scène pour toute l’équipe.

**08 · Recharger le chariot.** Vous démarrez à pied devant une borne avec le chariot garé à 32 %. Les quatre gestes sont la prise de la fiche, le branchement, le débranchement et le rangement. Pour essayer l’arrachement, remontez avec **X** après le branchement puis avancez. **F2** permet de relancer l’exercice. En duo, le partenaire peut observer la scène ou garer ensuite son propre chariot sur la zone verte.

**Prise de service · 17.7.20.** Le briefing rappelle les touches du vestiaire, de la cabine et des premières commandes. Le joueur arrive à pied en vue subjective devant la penderie. **E** ou un **clic droit** ouvre le vestiaire. Pour rejoindre le garage sud, faites demi-tour et suivez le chemin violet. La flèche indique d’abord la sortie puis le passage **Personnel**. Dans le garage elle pointe vers l’engin. Appuyez sur **X** à son côté. En carrière, le T18 de l’hôte attend en **03**, celui de l’invité en **03B**. En libre, les E25 occupent **01** et **02** et le T18 commun reste en **03**. Une arrivée tardive en LAN utilise un emplacement dégagé si la place est occupée. **Continuer** préserve les positions sauvegardées. Les exercices et les mesures F10 conservent leur mise en scène.

**Tenues et accessoires · 17.7.41.** Dans le vestiaire, le tissu dépend de la pièce choisie. Le gilet de quai superpose maille perforée, bandes et bordures à la chemise. Les vestes fermées ont une glissière qui suit le buste. Les poches cargo portent des pressions et les genoux renforcés ont des nervures en caoutchouc. Cuir, paille, textile, caoutchouc et métal réagissent à l’éclairage du jeu. Les accessoires restent solidaires de leur articulation. La ceinture et les prises de main conservent leurs points de fixation. Aucun nouveau champ dans les favoris, la carrière ou les messages LAN.

**Cariste féminine · 17.7.40.** Les trois vues de référence guident le profil du visage, les épaules, le buste, la taille et la transition entre les hanches et les jambes. Le bikini Plage reprend les courbes du corps pour la coupe, les bretelles et les liserés. Le nœud est conservé et les deux couleurs restent personnalisables. La cariste utilise une paire de textures de 1 024 × 1 024 partagée entre les tenues. La couleur, le relief et la rugosité distinguent le grain de peau, le tissu du maillot et les fibres capillaires. Le studio module la lumière du portrait sans toucher à l’éclairage du site.

Dans **Tête → Visage et cheveux**, le modèle féminin propose la coiffure classique ou les cheveux longs ondulés. Les racines suivent la tête et les longueurs restent dans le dos. Onze couvre-chefs permettent de les afficher. Les huit autres masquent les longueurs et conservent le choix. Le blond `#F6CE88` est la teinte initiale du modèle féminin. Les deux modèles proposent aussi une couleur libre, en plus des six nuances existantes. Les anciens favoris conservent leur teinte.

**Cariste masculin · 17.7.39.** La référence de face, de trois quarts et de profil guide les volumes des épaules, des bras, des pectoraux, du dos, de la taille et des cuisses. Les jonctions à la ceinture et au bord des jambes suivent la coupe Plage de la 17.7.38. Le tissu, les liserés, les couleurs personnalisées et les points d’attache sont conservés. Le visage gagne une mâchoire, des pommettes, des paupières, un nez et des oreilles plus dessinés. La barbe naissante complète les styles existants.

Deux textures de 1 024 × 1 024 sont calculées une fois au premier modèle masculin, puis partagées entre le vestiaire, le joueur et son collègue. La première module le teint et dessine la pilosité selon la zone. La seconde associe relief, rugosité et métal. La peau reste non métallique. Les coordonnées sont fixées au maillage au repos, puis suivent les mouvements. Dans le grand aperçu masculin du vestiaire, la lumière principale est plus marquée et le contre-jour détache les contours. L’entrepôt conserve son éclairage. Les sauvegardes, le protocole LAN 33 et le modèle féminin restent inchangés.

**Maillot masculin · 17.7.38.** La coupe du slip de bain s’arrondit au centre du devant. Le volume diminue progressivement jusqu’aux côtés, à la taille et au liseré des cuisses. Les deux pans conservent leur couture commune. La retouche suit le bas choisi, quel que soit le haut porté. Le bikini et les pantalons conservent leur coupe.

**Silhouettes · 17.7.23.** Les deux modèles conservent leurs vêtements et leurs accessoires. Le bas du maillot épouse chaque cuisse et les deux pans se rejoignent sous le bassin. La taille reste en place quand le personnage se penche. La coupe du pantalon de travail suit aussi le bas du ventre. Le buste, les épaules, les hanches et les jambes ont des proportions propres à chaque modèle. Le vestiaire, le jeu et le partenaire en LAN utilisent la même géométrie. Les favoris et le protocole LAN 31 restent compatibles.

**Plage · 17.7.22.** Le dix-neuvième ensemble habille le cariste d’un slip de bain et d’une casquette. La cariste porte un bikini et un chapeau de paille. Les deux portent des tongs et une scanette en forme de seau avec une pelle. Les pièces peuvent être associées aux vêtements de travail. La coupe féminine reprend les proportions validées avec la référence Twelve. Le bassin et la taille remontent, les épaules se resserrent et les attaches des outils suivent la taille. Les commandes et les collisions restent communes aux deux modèles.

Dans **Gants**, le choix **Mains nues** reprend le teint du visage. La main s’ouvre pour l’essayage. Pour la cariste, **Vernis** propose le nuancier, les valeurs RVB et la saisie hexadécimale. **Naturels** désactive le vernis sans perdre la couleur choisie. Le noir reste une couleur utilisable. Les mains suivent la prise de chaque outil, en vue subjective comme en vue extérieure.

**Silhouette · 17.7.21.** La cariste a les épaules plus étroites. Le gilet épouse la poitrine et se cintre à la taille. Le pantalon suit une même courbe du bassin au haut des cuisses. Les mains passent sur les côtés de la ceinture. Les pommettes plus hautes rejoignent une mâchoire affinée. Le nez, la bouche, les yeux et les mèches suivent ce nouvel ovale. Les deux modèles gardent leurs points de prise, leurs collisions et les mêmes choix de couleurs. La tenue portée et les favoris déjà enregistrés suffisent à restituer cette apparence, y compris chez le partenaire.

**Caristes · 17.7.20.** Le sélecteur **Masculin / Féminin** est disponible sous l’aperçu. Les deux coupes adaptent les manches, le buste et le pantalon à la silhouette sans changer la portée des outils. Le visage, les coiffures et les options de finition changent avec le modèle. Le choix accompagne la tenue portée et chaque favori. Les tenues de 17.7.19 restent utilisables et reprennent le modèle masculin d’origine.

**Vestiaire du personnel · 17.7.19.** Depuis le garage sud, le passage **Personnel** et le chemin violet mènent à l’accueil. Les engins restent dans le dépôt. À pied, devant les vestes, ouvrir avec **E** ou le **clic droit** une fois les manipulations terminées. Le bâtiment abrite deux casiers latéraux, une penderie avec des cintres, un banc, un comptoir et des sièges. Le mobilier arrête le piéton et la caméra. Le toit abrite de la pluie.

La cabine d’essayage présente le cariste et ses outils en 3D. Les six catégories sont la tête, le buste, le bas, les pieds, les gants et la scanette. Chacune comporte 19 modèles. Les 19 ensembles couvrent les métiers, le sport et les déguisements. Les modèles se combinent librement. Le visage conserve ses réglages si on change d’ensemble. Glisser sur le personnage le fait tourner et la molette règle le zoom. Les flèches croisées mélangent les pièces.

Le nuancier contient 48 teintes et accepte les valeurs RVB et les codes hexadécimaux. Les vêtements et outils ont une teinte et une finition. Dans **Tenues → Couleurs**, les modifications épargnent le teint et le vernis. Dans une catégorie, **Assortir la tenue** étend les deux couleurs de la pièce aux autres. **Couleurs d’origine** restaure les couleurs du modèle. **Réinitialiser** reprend la tenue portée à l’entrée.

Le cœur mémorise immédiatement jusqu’à 18 favoris sur ce poste, visage compris. On les retrouve dans **Tenues → Favoris**. **Porter cette tenue** enregistre l’apparence locale. **Annuler** ou **Échap** laisse la tenue portée inchangée. Les favoris et la tenue sont indépendants des sauvegardes de carrière. Une valeur illisible rétablit une tenue de travail. Aucun achat ni avantage en jeu n’est associé à ces choix.

En solo, le service est suspendu pendant l’essayage. En LAN, la partie continue. Chaque poste communique son apparence validée à la connexion et aux changements. L’hôte la renvoie également lors d’une synchronisation complète. Le message contient six identifiants, douze champs de personnalisation, trois indices de visage et le modèle sur 88 caractères contrôlés. Pour les mains nues, les deux champs des gants codent la couleur du vernis et son activation (0 ou 1). Les essais et favoris restent privés. Une déconnexion efface l’apparence distante.

**Gants de travail · 17.7.37.** Le pouce prolonge la paume et suit l’ouverture des doigts selon l’objet saisi. Le tissu ajoute de l’épaisseur sur les phalanges et au poignet. Les deux coupes utilisent les mêmes motifs, couleurs, manchettes et matériaux PBR qu’auparavant. Les mains nues conservent leurs ongles naturels ou vernis. La vue à pied, la cabine, le vestiaire et le partenaire en LAN utilisent les mêmes formes pour une morphologie et une prise données.

**Mains nues · 17.7.36.** Dans le vestiaire, **Gants → Mains nues** convient à toutes les tenues. Le pouce partage son contour de base avec la paume. L’ouverture entre le pouce et l’index s’adapte à la pince, au diamètre des poignées et à la main au repos. Chaque ongle suit la dernière phalange, avec ou sans vernis. Les deux caristes conservent leurs teints et leurs réglages. La vue subjective et le personnage vu de l’extérieur réutilisent les mêmes formes.

**Gants de travail · 17.7.18.** En vue subjective, les deux mains au repos suivent le pas du cariste et dégagent le centre de l’image. À la troisième personne, les bras restent le long du corps au repos. Chaque gant a une paume profilée, quatre doigts de longueurs différentes, un pouce opposable et une manchette côtelée. Les coutures, le tricot et le caoutchouc ont chacun un relief et une rugosité propres.

La prise dépend du geste. L’index rejoint la gâchette de la scanette. Le rouleau tourne sans entraîner le poignet. La sangle et le film partent du point de contact entre les doigts de la main gauche. Les deux mains se referment sur le timon du transpalette. La droite suit la poignée inclinée de la fiche de recharge et la gauche soutient le corps de la fiche. Chaque poste déduit la posture de l’action déjà transmise. Les commandes, les collisions et les sauvegardes restent inchangées.

**17.5.3 · Choisir son outil.** La **molette** fait défiler les mains libres, la scanette, le rouleau de film noir et le transpalette. La scanette se range à droite de la ceinture et le rouleau à gauche. En vue extérieure, vous voyez l’outil quitter son support quand vous le prenez. En bas à droite, le cadre jaune identifie l’outil sélectionné. Le voyant sous chaque icône est vert si une action est disponible, rouge sinon. À gauche, le carnet des livraisons reste lisible. Le partenaire voit l’outil tenu.

Avec **R**, choisissez entre les gestes d’un même outil. Un **clic droit** lance le geste indiqué pour les mains libres, la scanette ou le rouleau. Au transpalette, utilisez **E** et **Espace**. Pour les gestes sur place, attendez la fin de la barre avant de repartir. L’hôte vérifie la portée et l’état de la cible. Un seul cariste travaille sur un colis à la fois.

**17.5.4 · Lire une étiquette et inspecter.** Avec la scanette, faites un **clic droit** pour lire l’étiquette. **R** permet de choisir l’inspection. Le scanner identifie le colis, sa commande et sa destination. Une référence accessible au premier étage peut être lue depuis l’allée. La lecture compte aussi pour la mission d’inventaire. Pour l’inspection détaillée, descendez le lot au sol. Le rapport donne l’état de la charge, les protections en place et un conseil pour la prochaine prise. **I** ferme le relevé personnel.

**Écran de la scanette · 17.7.29.** Le dos de l’appareil indique le mode, la disponibilité de la cible et le pourcentage de lecture. La coche verte confirme la lecture de la référence. En mode Scan, elle accompagne la destination et, si le libellé est court, la masse. En mode Inspection, elle accompagne les points d’état. La fiche personnelle reste disponible pendant 9,5 secondes ou jusqu’à sa fermeture avec I. Un scan interrompu ne valide rien. La dernière lecture d’un inventaire reste lisible même si le jeu libère la palette. Un nouveau colis sur le même support ne reprend pas sa validation. En LAN, le retour de l’hôte fait foi.

**17.5.5 · Protéger la marchandise.** Choisissez les mains libres et faites un **clic droit** près d’une palette au sol. Le cariste tend les sangles à deux mains. Le sanglage réduit les contraintes dues à l’inclinaison.

Pour filmer, prenez le rouleau noir à la molette. Près d’une palette compatible, faites un **clic droit** pour fixer le film. Marchez deux fois autour de la même charge, dans l’un ou l’autre sens. Le repère central de la jauge marque la fin du premier tour. La rotation de la caméra seule ne compte pas. Revenir en arrière déroule le film. Un nouveau **clic droit**, un changement d’outil, un éloignement excessif ou le déplacement de la palette interrompt le travail. La protection est acquise à la fin du deuxième tour.

Le film réduit les dégâts des chocs de 35 % avant arrondi. Les deux renforcements peuvent se cumuler sur une palette de cartons. Les liquides continuent de balloter, les charges peuvent toujours basculer et les dommages déjà subis restent acquis. L’outil précise pourquoi il faut laisser certaines marchandises découvertes.

**Reconnaître les renforts.** Les sangles supplémentaires sont orange et le film est noir. Ils restent visibles à distance, y compris en vue générale et sur les palettes regroupées dans une travée. Les étiquettes des cartons restent à l’extérieur du film. Pour vérifier le résultat, choisissez **F2 → Travail à pied → 02 · Sangler et filmer**, protégez L001, puis reculez dans l’allée en gardant la palette en vue.

**17.5.6 · Transpalette manuel.** Choisissez le transpalette à la molette, regardez dans le sens des fourches et appuyez sur **E**. Laissez 2,45 m de dégagement devant vous et de la place à droite pour le geste, ou alignez les fourches sous la palette. Le cariste se penche et sort un transpalette miniature de son pantalon. L’engin prend sa taille normale quand le cariste le ramène devant lui. Pour observer le geste, lancez **F2 → Travail à pied → 03** en vue extérieure. **Z / S** poussent ou tirent, **Q / D** font pivoter l’engin et **Maj** accélère le pas. Centrez les deux lames sous la palette. À l’arrêt, **Espace** lève ou abaisse les bras, à vide comme en charge. La capacité est de 1 500 kg et la levée de 9,5 cm. La masse ralentit la marche et le braquage.

Dans le parcours, avancez d’au moins 1,5 m, arrêtez-vous et déposez la palette avec **Espace**. À vide et à l’arrêt, **E** range le transpalette avec le geste inverse, accompagné du même duo de bruitages. Rangez-le avant de changer d’outil ou de remonter en cabine.

En LAN, chaque cariste possède son propre transpalette. Les deux peuvent manœuvrer en même temps. L’hôte contrôle la place disponible, les charges et la distance parcourue par chacun. Si l’invité se déconnecte, sa palette est reposée au sol. À la reprise d’une ancienne carrière, l’engin tenu reste à son conducteur. Si l’ancien engin était garé, la charge reste au sol à sa position enregistrée.

**17.5.7 · Intervenir sur une panne.** À pied, mains libres, placez-vous derrière votre engin de levage à moins de 1,45 m du [boîtier POMPE](README.md#pompe--essai-17726). Faites face au manomètre et utilisez le **clic droit** pour le diagnostic. Les six engins de levage permettent cette intervention. Le tracteur TR7 n’a pas de pompe de levage. En cas de défaut, purgez puis vérifiez la pression. En prévention, nettoyez le filtre. L’entretien ou le dépannage terminé donne 5 % de vitesse de levage supplémentaire sur ce chariot pour le service. Pour rétablir l’alimentation commune, ouvrez l’armoire Énergie 07 sur le mur sud, testez les circuits, réarmez le relais et refermez. En carrière, le retour automatique du courant reste possible. Le bouton côté gauche du quai E04 manœuvre le rideau à vide. La barrière reste fermée et une réservation de semi prend la priorité.

**17.5.8 · Mission facultative.** Dans **Tab → Commandes**, consultez la mission du jour. Chaque prime apparaît une seule fois dans le bilan commun, même si les joueurs se partagent les gestes. La rotation reprend tous les trois jours. Les missions ne retirent aucune commande et ne prolongent pas le service.

| Jours | Objectif | Prime |
|---|---|---|
| 1, 4, 7… | Scanner, inspecter et sangler ou filmer une même palette | 35 € et 5 XP |
| 2, 5, 8… | Terminer un entretien ou un dépannage de pompe | 25 € et 4 XP |
| 3, 6, 9… | Déplacer une charge d’au moins 1,5 m au transpalette et la déposer | 45 € et 6 XP |

### Étiquettes et fiche du colis

Chacune des **16 marchandises** possède un pictogramme. Il figure en haut de l’étiquette, sur le bandeau coloré qui indique aussi la destination et la masse. Sur les sept produits en carton, l’étiquette couvre les quatre côtés et le dessus. Les neuf charges spéciales portent quatre plaques latérales. Les étiquettes du touret suivent sa rotation. Une marge sous la référence sépare le Q du code-barres.

Le pictogramme identifie le produit. La **référence** permet de choisir le bon colis parmi plusieurs exemplaires. Les sangles d’origine reprennent la couleur du bandeau. Les renforts posés à la main sont orange. L’étiquette affiche la masse, la référence et **STOCK**, puis le numéro de commande et le quai prévu dès la réservation. Les références commencent par **Q001** en carrière et **L001** en mode libre. Les rangées A, B et C ont le même marquage neutre. Tous les produits peuvent occuper toutes les travées.

**I** ouvre ou ferme la fiche sans arrêter la simulation. La fiche indique la référence, le client, le type de marchandise, la masse physique, la valeur déclarée, la fragilité, la destination, le jour et l’heure limites et la position actuelle. **N** passe au colis suivant dans la vue. La référence du colis consulté s’affiche aussi au-dessus du carton lorsqu’il est visible et que le chariot ne le porte pas.

- **Vue extérieure.** Cliquer sur un carton pour le sélectionner. Un clic ailleurs dans la scène referme la fiche. Sans sélection explicite, la fiche privilégie la charge portée puis le carton proche des fourches. En approche, la fiche et le guide des fourches se placent sur des côtés opposés. S’il manque de la hauteur, le rappel des livraisons occupe la place libre entre les deux.
- **Cabine.** Viser le carton avec le réticule et ouvrir la fiche avec **I**. La sélection automatique suit le regard. **N** permet de choisir un voisin si le mât gêne la lecture. Fermer puis rouvrir la fiche pour retrouver la sélection automatique. Les clics continuent à commander la hauteur des fourches.

| Code interne | Produit | Couleur | Achat par colis | Client actuel | Valeur déclarée | Fragilité |
|---|---|---|---:|---|---:|---|
| FO | Fournitures | Orange | 20 € | Ateliers Marceau | 1 250 € | Standard |
| PA | Papeterie | Bleu | 15 € | Papeterie Dumas | 1 250 € | Standard |
| IN | Informatique | Violet | 60 € | Technova | 4 800 € | Élevée |
| IM | Imprimés | Rose | 25 € | Studio Rivage | 1 250 € | Standard |
| TE | Textiles | Vert | 30 € | Maison Lenoir | 1 250 € | Standard |
| EL | Électroménager | Jaune | 45 € | Centrale Ménager | 3 000 € | Standard |
| VE | Verrerie | Bleu glacier | 90 € | Verrerie du Canal | 6 500 € | Très élevée |

La valeur déclarée représente la marchandise. L’électroménager pèse 1 300 kg par palette, ralentit l’accélération et la levée, et allonge le freinage à vitesse égale. La verrerie pèse 740 kg. La fragilité détermine combien de points le contenu peut perdre avant de casser.

### État des colis

| Fragilité | Points au départ | Exemples |
|---|---:|---|
| Très élevée | 100 | Verrerie, vitrage vertical |
| Élevée | 140 | Informatique, bobine, citerne, machine |
| Standard | 180 | Fournitures, textiles, électroménager, tuyaux |

**En conduite.** Une jauge accompagne la charge portée et les colis proches à surveiller. La fiche **I** donne les points restants et la tenue des sangles. Le stock de la tablette et la scanette permettent aussi de contrôler la marchandise. La jauge d’état passe du vert à l’orange sous 70 %, puis au rouge sous 35 %.

**En cas de choc.** À moins de 1 m/s de vitesse d’impact, le colis garde tous ses points. Au-delà, la perte augmente avec la vitesse et se limite à 38 points par coup. Deux fourches qui touchent ensemble, ou plusieurs contacts à moins de 0,35 s d’intervalle, comptent pour le plus fort choc sur ce colis. Une palette peut être heurtée au sol ou cogner un obstacle, une autre charge, un chariot ou un piéton pendant son transport. Un coup sur le contrepoids seul épargne le colis porté à l’avant.

**Après le choc.** Les dégâts restent acquis. Renforcer les sangles ou filmer le colis le protège pour la suite. À zéro point, la marchandise casse une seule fois. Si la palette reste sur les fourches, appuyez sur **Espace** pour la libérer. Le regroupement de deux demi-lots conserve l’état du plus abîmé.

### Tablette des commandes

**Tab** ou le bouton **Commandes** ouvre la tablette, sauvegarde la partie et libère la souris en cabine. La tablette occupe tout l’écran. Ses dimensions restent identiques quand on change d’onglet ou que le nombre de lignes varie. **Le service continue pendant la consultation.** L’horloge, les arrivages, les départs, les échéances et la sauvegarde automatique restent actifs. Les onglets se mettent à jour sur place, en conservant le jour affiché et la position de défilement. À 18 h, la tablette se ferme pour afficher le bilan. Consulter le relevé depuis le bilan laisse la journée clôturée.

Pendant la consultation, le clavier et la souris commandent la tablette. Le chariot ralentit sur son élan, les fourches terminent la manœuvre engagée et une charge peut toujours basculer. **Tab**, **Échap** ou **Fermer** rend la main au conducteur. Pour mettre le jeu en pause, fermer la tablette puis appuyer sur **Échap**. La fiche du colis reste consultable en roulant avec **I**.

- **Repérage des marchandises.** Les commandes, les contrats, le stock et la boutique reprennent les pictogrammes des étiquettes. Le budget du lendemain et le manifeste des conteneurs utilisent les mêmes dessins.
- **Commandes.** Les deux cartes **Aujourd’hui** et **Demain** se parcourent au clic ou avec **← / →**. Le rappel en jeu se limite aux demandes à expédier et aux reports. La prévision sépare les besoins du lendemain et renvoie vers la boutique. Les finances restent consultables pour les jours passés.
- **Boutique.** Les sous-onglets **Cartons** et **Marchandises spéciales** regroupent les produits par famille. Dans chaque liste, filtrer par produit et trier de A à Z ou de Z à A. Le bloc de fonte de 1 850 kg nécessite toujours le diesel D50.
- **Panier.** Ce troisième sous-onglet rassemble les articles des deux familles, indépendamment du filtre affiché. Modifier une quantité pour ajuster le montant de la ligne et le total de la commande. Le jour et l’heure d’arrivée estimés suivent l’horloge du jeu. Si les dix minutes de trajet dépassent la fermeture, le décompte reprend au prochain service. Une validation à 17 h 55 donne une arrivée prévue le lendemain à 8 h 05. Un quai occupé peut retarder le déchargement.
- **Confirmation.** Valider la commande depuis le panier pour débiter la trésorerie et enregistrer les lots. Un panier vide, invalide ou trop cher est refusé. À 18 h, la boutique de marchandises ferme. Le bilan conserve sa boutique d’équipement du chariot.
- **À acheter.** Les besoins de chaque produit tiennent compte des commandes du jour, des reports, du stock disponible et des lots en route. La prévision de demain ne décompte jamais une deuxième fois le stock nécessaire aujourd’hui.
- **Stock.** L’inventaire regroupe les colis présents par produit et indique le jour du lot, la référence, la position, la travée et le niveau éventuels, ainsi que l’affectation ou la mention « En réserve ». Un colis n’est disponible qu’après son déchargement. Les tapis bloqués conservent leur file.
- **Réservation.** Le client obtient les plus anciennes références disponibles du produit demandé, quelle que soit la travée. Une palette au sol ou sur les fourches peut être réservée. Si une palette réservée casse ou part au mauvais quai, la commande récupère automatiquement une autre référence disponible du même produit. À défaut, le besoin réapparaît dans la boutique et reste ouvert jusqu’au réapprovisionnement. L’incident, la pénalité et l’échéance initiale restent enregistrés. **Traiter** acquitte seulement l’alerte.
- **Conduite.** Le rappel suit la charge portée. À vide, il privilégie la référence réservée la plus urgente, puis les arrivages à ranger. Le rappel affiche le pictogramme du produit. La référence et le numéro de commande permettent de trier deux articles du même client. Aucun emplacement n’est imposé.
- **Départs.** Chaque cycle traite une palette. Le joueur peut fractionner une commande. Seul un transfert effectif de la bonne référence au quai prévu valide sa ligne. Les palettes déjà rangées en rayon puis livrées le bon jour donnent droit à la prime de rangement de 25 €.
- **Incidents.** Une réserve destinée à demain reste au quai sans débit si elle y est déposée en avance. Pour une référence sans demande sur les deux jours, un départ sans commande reste possible. Il retire le colis, coûte 50 € et ne valide aucune demande. L’onglet **Incidents** précise l’heure, le client, la référence et le motif. **Traiter** est disponible dans ce journal et sur la ligne de commande concernée. L’alerte sort du compteur du jour et la ligne affiche **Traité**. Le journal garde le motif, et l’expédition, les pénalités et le bilan conservent leur résultat. **↑ / ↓** change d’onglet, **← / →** change de jour et **Page précédente / suivante** fait défiler le contenu. La consultation des jours futurs est réservée au calendrier.

| Demande du jour 1 | Ouverture | Produit à fournir | Départ au plus tard | Tarif |
|---|---|---|---|---:|
| 0041 · Ateliers Marceau | 9 h 35 | 1 × FO | E01 · 15 h 10 | 50 € |
| 0042 · Papeterie Dumas | 10 h 25 | 1 × PA | E02 · 12 h 45 | 50 € |
| 0043 · Technova | 11 h 34 | 1 × IN | E02 · 15 h 45 | 180 € |
| 0044 · Studio Rivage | 12 h 42 | 1 × IM | E01 · 17 h 20 | 50 € |
| 0045 · Technova | 16 h 10 | 1 × IN | E02 · jour 2 à 10 h 15 | 180 € |

**Exemple sur quatre jours.** À 8 h le premier jour, acheter 1 FO, 1 PA, 2 IN et 1 IM coûte 180 €. Les deux premiers colis arrivent sur les tapis à 8 h 10. Les trois suivants attendent de la place. Dans le calendrier historique, le joueur peut ensuite préparer trois textiles pour Maison Lenoir avant sa demande du jour 4 à 8 h 35. S’il en a quatre en réserve, le plus récent reste disponible.

**Calendrier historique.** Au jour 5, Centrale Ménager demande de l’électroménager à 120 € par palette. Au jour 6, Verrerie du Canal demande de la verrerie à 250 € par palette. Le groupage occupe le premier créneau quand il est prévu. La tablette affiche la masse, les précautions et la rémunération avant l’achat.

### Campagne et récompenses

Les sept paliers de conduite et les cinq chapitres économiques avancent séparément. Terminer la navette au TR7 valide le geste du dernier palier. Le rachat du dépôt reste soumis aux conditions financières de la campagne.

L’onglet **Campagne** de la tablette et le bilan de 18 h montrent l’objectif en cours et les sept succès. Les chapitres avancent dans l’ordre et restent acquis. Le mode libre utilise son propre dépôt et son service court.

| Chapitre | Objectif | Récompense |
|---|---|---|
| Les débuts | Terminer une commande et clôturer une journée. | Débloquer l’achat du moteur de traction rapide. |
| L’indépendance | Atteindre 10 000 € de trésorerie. | Réduction de 1 000 € sur l’extension nord D disponible au catalogue. Une extension déjà installée conserve son prix. |
| L’expansion | Avoir signé les cinq contrats et terminer une nouvelle commande sous contrat pendant le chapitre. | Accès aux contrats de transport à E03. Les demandes de Galerie Vermeil et Maison Aubépine ouvertes dès le lendemain utilisent E03. Les commandes précédentes gardent leur quai. |
| La croissance | Livrer à E03 et atteindre 5 étoiles de réputation. | Offre de rachat du dépôt. |
| L’empire | Payer 50 000 € à 18 h depuis **Campagne et succès**. | Fin de campagne, bilan de carrière et poursuite dans le dépôt acquis. Le loyer s’arrête le lendemain. |

Au bilan, ouvrir **Campagne et succès**. Le joueur solo ou l’hôte LAN peut régler le prix en une fois ou verser jusqu’à deux acomptes de 15 000 €. Chaque acompte réduit d’autant le solde de rachat et diminue le loyer de 50 € par jour dès le lendemain. Après les deux acomptes, il reste 20 000 € à payer. Choisir **Racheter le dépôt** et confirmer. **Continuer dans mon dépôt** ouvre le jour suivant avec les palettes, les équipements et les contrats en place. Les anciens propriétaires gardent leur dépôt et leur prix d’achat historique.

Les succès comptent une journée clôturée avec une livraison conforme, dix rangements directs de palettes distinctes sans choc significatif, vingt palettes fragiles livrées intactes, 90 % de rangement simultané, 500 palettes livrées au bon quai, un million d’euros de recettes de livraison et la première casse. Les anciens journaux permettent de retrouver les résultats de livraison. Les anciens rangements et l’intégrité des palettes avant introduction du suivi restent sans mesure.

#### Temps de service

Dans **Tab → Campagne**, au bilan de 18 h dans **Campagne et succès** ou après la signature dans **Comparer les temps de carrière**, le joueur retrouve quatre jalons. Chaque ligne garde le jour, l’heure du jeu et la durée cumulée au premier franchissement.

| Jalon | Moment retenu |
|---|---|
| Première amélioration | Première installation payée pour le dépôt ou le chariot de l’un des pilotes. |
| 10 000 € en caisse | Premier solde de trésorerie atteignant ce montant, même si le joueur dépense ensuite une partie de la somme. |
| Contrats de transport à E03 | Accès aux collectes au passage au chapitre 4. Les premières commandes concernées arrivent le lendemain. |
| Rachat du dépôt | Paiement du solde final, après zéro, un ou deux acomptes. |

Le temps de service suit les secondes de simulation pendant la journée, y compris dans la tablette. L’attente du pointage, la pause solo, le temps hors jeu et les bilans sont exclus. L’entreprise LAN continue de tourner pendant une pause individuelle. L’hôte compte le temps une seule fois et distingue les secondes avec un second pilote connecté.

Pour comparer, commencer une carrière solo et héberger une carrière LAN sur le même PC. Chaque poste lit sa propre sauvegarde solo. En réseau, les pilotes voient les mêmes temps d’entreprise. La colonne **Écart LAN** soustrait la durée totale solo de la durée totale LAN pour chaque jalon comparable. Une valeur négative indique un jalon atteint plus tôt en LAN. Sans partenaire avant ce jalon, sans mesure dans l’un des modes ou avec un suivi partiel, la colonne affiche un tiret.

**Exporter en CSV** enregistre les jalons des modes disponibles, leur état, le jour, l’heure et les durées en secondes. Le fichier indique la version et la révision du jeu qui réalise l’export. La colonne **À deux (s)** permet de repérer une carrière LAN jouée en partie seul. Le tableau est disponible dès le premier service.

### Rappel des livraisons

Le panneau **Livraisons** montre les trois prochaines échéances avec le quai, l’heure, le statut et les quantités restantes. En présence de retards, les deux prochaines échéances passent en premier. Une seule demande en retard reste détaillée. Plusieurs retards partagent une ligne avec leur nombre. Quand la place manque, le nombre apparaît dans l’en-tête. **Tab → Commandes** donne la liste complète. Elle se met à jour au changement d’heure de jeu et au départ des camions. **L** replie ou affiche la liste en conduite extérieure ou en cabine. Le choix reste mémorisé. **B** ouvre la caméra de fourches équipée en cabine. La liste lui laisse le coin inférieur gauche, se compacte si nécessaire et retrouve sa place à la fermeture. En cabine, la fiche colis ouverte avec **I** reste à droite. Si la zone de jeu mesure moins de 680 px de haut, le guide des fourches passe à gauche entre le bouton Commandes et la caméra. Sous 740 px de large, la fiche occupe au plus 30 % de la largeur quand le guide est visible. Sous 310 px de haut, la fiche compacte laisse les jauges et les boutons accessibles.

### Contrats récurrents

En sept paliers, le jeu réserve au moins un service sans contrat récurrent par cycle de quatre jours. Il accepte au maximum cinq colis sous contrat par jour. Si la tablette indique **Créneau complet**, réessayez le lendemain. Cette attente conserve les contrats signés.

L’onglet **Contrats** de la tablette affiche les offres à partir du deuxième jour de la carrière. Le seuil dépend de la réputation. Une offre signée crée une première demande pour le lendemain, puis une tous les quatre jours. Il faut acheter et réceptionner les produits comme pour les autres commandes. Le jeu réserve les palettes disponibles lorsque la demande s’ouvre. Une offre refusée revient quatre jours plus tard.

Chaque fiche indique le produit et le nombre de palettes à préparer, le quai de départ, l’heure limite et la recette si toute la commande est expédiée à temps. La date d’ouverture indique quand les palettes pourront être réservées. **Voir la prévision** ouvre la demande prévue au calendrier. Une fois la commande ouverte, la fiche suit les quantités livrées ou encore à réserver. **Voir la commande** mène aux références et à l’emplacement des palettes. Le paiement se fait au départ du camion, au bon quai. Les signatures contribuent à l’ouverture du quai E03 au chapitre **L’expansion**.

| Client | Réputation | Palettes par demande | Quai et échéance | Recette à l’heure |
|---|---:|---|---|---:|
| Relais Sillage | 3,00 ★ | 2 fournitures | E01 · 14 h 30 | 170 € |
| Bureau Orme | 3,20 ★ | 1 papeterie | E02 · 13 h 35 | 80 € |
| Atelier Ferrand | 3,40 ★ | 2 électroménager | E02 · 16 h 10 | 310 € |
| Galerie Vermeil | 3,85 ★ | 1 verrerie | E01 · 16 h 50 | 305 € |
| Maison Aubépine | 4,20 ★ | 3 textiles | E01 · 15 h 55 | 375 € |

### Imprévus pendant le service

Avec les sept paliers, les étapes 11, 15 et 23 peuvent accueillir un imprévu si le programme prévu ne dépasse pas 8 min 10 s et que la journée reste ordinaire. Le jeu peut retarder le tapis, réduire la pression hydraulique, couper le courant, livrer une charge abîmée ou inspecter E01.

Dans le calendrier historique, à partir du jour 7, les sept imprévus sont tirés dans un ordre différent à chaque série de 21 jours. Un événement survient au premier ou au deuxième jour de chaque tranche de trois jours. Il y a toujours au moins une journée libre entre deux événements. Le calendrier et le bilan indiquent l’horaire. Les anciennes prévisions restent valables pendant la transition.

| Ancien calendrier | Événement | Effet |
|---|---|---|
| 7 | Commande urgente | Une palette de papeterie à expédier à E02 avant 12 h 35. |
| 8 | Traitement retardé | Dépôts acceptés à E02, traitement suspendu de 9 h 40 à 11 h 10. |
| 9 | Annulation | La dernière demande prévue de la journée est retirée du planning. Les achats restent dans le dépôt. |
| 10 | Panne hydraulique | Levage ralenti entre 11 h 15 et 12 h 15. |
| 11 | Coupure électrique | Portes, tapis et recharge suspendus de 12 h 30 à 13 h 15. |
| 12 | Arrivage endommagé | Le premier colis réceptionné a des sangles fragilisées. Le planning affiche sa référence. |
| 13 | Contrôle de sécurité | Chargement suspendu à E01 de 9 h 05 à 10 h 05. |

### Finances de la carrière

La carrière commence avec **200 €**, une réputation de **3 étoiles sur 5** et **0 point d’expérience (XP)**. Le solde apparaît à côté du bouton **Commandes** quand la largeur de la vue le permet. Appuyer sur **Tab**, puis sélectionner **Finances** ou appuyer sur **↑**. Chaque opération précise son heure, son motif et ses effets sur la trésorerie, la réputation et l’expérience. Le mode libre reste indépendant.

| Événement | Trésorerie | Réputation | Expérience |
|---|---:|---:|---:|
| Colis standard à l’heure | +50 € | +0,05 étoile | +10 XP |
| Informatique à l’heure | +180 € | +0,05 étoile | +10 XP |
| Transit du Port à l’heure | +45 € | +0,05 étoile | +10 XP |
| Prime de mission par palette conforme | +35 à +55 € | 0 | 0 XP |
| Retard au bon quai | 80 % du tarif de base | −0,10 étoile | +5 XP |
| Erreur de quai ou départ sans commande | −50 € | −0,20 étoile | 0 XP |
| Casse | −100 € | −0,30 étoile | 0 XP |

Le transfert au traitement ou le départ du camion déclenche le paiement ou la pénalité de quai. La casse est enregistrée dès la rupture. Chaque référence produit un seul de ces résultats. La réputation est limitée à l’intervalle de 0 à 5 étoiles. Les charges peuvent rendre la trésorerie négative. Le joueur peut encore livrer ses réserves, mais il doit disposer du montant de ses achats pour se réapprovisionner. Si la trésorerie ne suffit plus à acheter le produit le moins cher et qu’il ne reste aucune palette en stock, en route ou à expédier, le bilan signale l’arrêt de l’entreprise. **Redresser l’entreprise** permet une fois par carrière de ramener le solde à 200 € après confirmation, en solo ou par l’hôte LAN. Les équipements et les contrats sont conservés. Une sauvegarde antérieure ou une nouvelle carrière restent possibles depuis le menu.

- **État à la livraison.** À partir de 70 % d’état, le client paie le plein tarif. En dessous, la décote augmente jusqu’à 25 % du montant dû après un éventuel retard. Le calcul se fait par colis au bon quai, contrats compris. Le jeu arrondit à l’euro avec au moins 1 € de réduction dès que le seuil est franchi, en respectant le plafond. Exemple à 50 % d’état, une prestation à 50 € rapporte 46 €. Les primes et les forfaits de manutention restent séparés. Une mission qui exige une livraison intacte conserve sa condition sans choc. Une perte pour casse entraîne la pénalité habituelle sans décote supplémentaire.
- **Journal des commandes.** La colonne du prix conserve le tarif initial lorsqu’une retenue s’applique. Le détail du colis donne la perte liée au retard et la décote liée à son état. **Déjà versé** additionne les livraisons conformes pendant le traitement d’une commande groupée. **Net versé** donne le total hors primes à la dernière livraison. Les remplacements restent rattachés à la commande. La casse et les erreurs de quai sont des pénalités distinctes.
- **Rangement.** Chaque colis qui compte en stock dans une travée au moment de la réservation rapporte **25 €** de plus si l’expédition a lieu à temps au bon quai. Les trois niveaux conviennent. Un colis gardé au sol peut être livré au tarif normal après réservation.
- **Ponctualité.** Chaque commande prioritaire d’informatique livrée entièrement à temps au quai demandé rapporte **100 €** au dernier départ, même si les départs ont lieu sur deux jours. Les primes de mission se cumulent avec les primes habituelles.
- **Sans casse.** À 18 h, le joueur reçoit **150 €** s’il a livré au moins un colis au bon quai et n’a rien cassé ce jour-là. Une journée sans activité ne donne aucune prime.
- **Charges.** À 18 h, même sans expédition, le jeu déduit 60 € d’électricité, 50 € d’entretien et un loyer initial de 150 €. Il passe à 100 € puis à 50 € après les acomptes et cesse après le rachat. Le résultat du jour inclut les gains, les primes, les achats de marchandises, les frais et les pénalités. Les achats de matériel apparaissent séparément.
- **Exemple.** Le premier jour, cinq départs à temps, cinq rangements primés et aucune casse rapportent 510 € de recettes, 475 € de primes et 50 XP. Après les 180 € de marchandises et les 260 € de charges, le bénéfice est de 545 €. Avec les 200 € de départ, le lendemain commence avec **745 € et 3,25 étoiles**.

### Bilan de la journée

À 18 h, le dépôt se fige et le jeu enregistre le bilan. Chaque sortie est attachée au profil qui a badgé, y compris après reconnexion. La sauvegarde du jour et le serveur conservent les identifiants. Les clients reçoivent uniquement les voyants de sortie. Le serveur dédié reste disponible pendant que les retardataires valident le message sur leur tablette. La reprise d’un bilan déjà clos donne directement accès aux résultats.

Le bilan affiche le résultat net, la trésorerie et son montant à l’ouverture, la réputation et les XP avec leur variation du jour. Les recettes proviennent des livraisons après remise pour retard. Les achats de marchandises, primes, pénalités de casse ou de quai et frais fixes apparaissent séparément. **Détail financier** ouvre chaque opération dans la tablette. **Échap** revient au bilan.

- **Commandes.** Le bilan liste les commandes prévues ce jour, celles des jours précédents encore à traiter et celles qui ont connu un départ ou une casse aujourd’hui. Les commandes antérieures entièrement en attente de réception sont regroupées. Toutes les références expédiées au bon quai terminent la commande, même en cas de retard.
- **Incidents.** Le total reprend les événements du journal du jour, même après traitement dans la tablette. La casse d’une palette en réserve compte pour une seule casse et coûte 100 €. Seul un départ après l’échéance au bon quai compte comme un retard.
- **Reports.** Les références encore à recevoir, sur les tapis, au sol, en stock, sur les fourches ou dans une remorque avant son départ sont reportées. En cas de casse ou d’erreur de quai, le bilan garde la référence perdue dans l’historique et reporte la quantité restant à servir. Seuls les incidents survenus aujourd’hui entrent dans les compteurs du jour.
- **Consultation.** En cas de longue liste ou sur un petit écran, utiliser la molette ou **Page précédente / Page suivante**. Les actions du bas restent visibles. **Boutique** affiche les équipements disponibles avec leur prix et le montant éventuellement manquant. Le joueur peut conserver sa trésorerie en quittant la boutique avec **Échap** ou **Retour au bilan**.
- **Reprise.** Choisir **Jour suivant** avec la date proposée ou appuyer sur **Entrée** à l’ouverture du bilan. Le changement de jour conserve la position des camions et des charges sur tapis. Le départ d’une remorque chargée avant 18 h qui repart le lendemain est comptabilisé une fois ce lendemain. Recharger le bilan ne déclenche aucun nouveau mouvement d’argent.

### Boutique des équipements

À 18 h, ouvrir **Boutique**, puis **Acheter** sur l’équipement souhaité. Les flèches **↑ / ↓** et **Entrée** permettent aussi de choisir un bouton. L’écran de confirmation indique le solde avant et après achat. **Annuler**, sélectionné par défaut, ou **Échap** permet de revenir au catalogue sans dépense. Avec des fonds insuffisants, le jeu affiche le montant manquant.

La carte **Marchandises** du lendemain rapproche le solde après installation du coût des palettes manquantes à l’ouverture. Le même calcul sert à la boutique de la tablette. Il inclut les reports, les commandes prévues, les contrats signés et les remplacements après casse ou erreur de quai. Les palettes déjà réservées couvrent leur commande. Les palettes libres, sur les tapis, en attente ou encore en route sont déduites une seule fois.

Si la trésorerie ne suffit pas pour tout commander à 8 h, la carte indique le manque et suggère un premier lot abordable, en donnant priorité aux reports. Par exemple, dans le calendrier historique, après l’achat des pneus avec 745 € en caisse, il reste 245 € sur les 340 € de marchandises du jour 2. Les deux palettes d’imprimés de Studio Rivage coûtent 50 €. L’achat de l’équipement reste possible et le joueur compose lui-même le panier du lendemain. En LAN, le jeu actualise la prévision après une dépense du partenaire et retire la confirmation si l’équipement est devenu inaccessible.

| Pièce | Prix | Effet de conduite | Repère sur le chariot |
|---|---:|---|---|
| Pneus renforcés | 500 € | Accélération longitudinale accrue de 20 % et arrêt de la rotation plus rapide au relâchement du braquage | Flancs renforcés et liserés turquoise |
| Freins améliorés | 800 € | Décélération accrue de 35 % au relâchement, à l’inversion de marche ou au passage en vitesse réduite | Disques métalliques et étriers rouges |
| Pompe hydraulique | 1 200 € | Débit maximal de montée accru de 30 %, à vide ou en charge. La descente garde sa vitesse | Vérins bleus et bagues métalliques sur le mât |
| Moteur de traction rapide | 1 800 € | Achat débloqué à la fin du chapitre 1. Vitesse maximale en marche avant accrue de 25 %. À vide, le chariot standard passe de 18,1 à 22,6 km/h. | Grille de refroidissement métallique à l’arrière |

Une confirmation installe la pièce et sauvegarde immédiatement l’achat. Le coût réduit la trésorerie. Le résultat d’exploitation reste lisible séparément dans le bilan et le détail financier. Dans l’exemple du premier jour, il manque encore 55 € pour les freins à 800 €.

Les équipements sont cumulables et chaque amélioration s’achète une seule fois par carrière. Reprendre le jeu ou passer au lendemain conserve les achats. Recommencer ou remplacer la carrière efface ses équipements.

Les pneus agissent sur les accélérations dans le modèle de conduite existant. La pompe conserve les phases d’accélération et de ralentissement. En essai avec 740 kg, à 4 m/s, la distance d’arrêt passe de 1,67 m à 1,23 m. La montée du niveau de transport au deuxième étage passe de 2,68 s à 2,12 s. Le moteur de traction conserve la réduction de vitesse due au poids des palettes et s’applique aussi au H30. Les limites de marche arrière, du mode précision et du roulage batterie vide restent celles du chariot équipé.

À partir du bilan du jour 3, le catalogue propose aussi ces équipements.

| Équipement | Prix | Effet |
|---|---:|---|
| Contrepoids renforcé | 1 500 € | Contrepoids visible et réduction du tangage et du roulis. |
| Déport latéral des fourches | 950 € | **J** et **K** déplacent le tablier de 15 cm de chaque côté, avec sa charge. **H** le recentre. |
| Mât inclinable | 1 350 € | **U** incline le mât vers l’arrière jusqu’à 5° en charge. **O** le remet à plat. |
| Caméra de fourches | 750 € | **B** affiche ou masque la vue au ras des fourches en cabine. |
| Freinage régénératif | 1 250 € | Le freinage commandé restitue une partie de l’énergie à la batterie. |
| Chariot haute capacité H30 | 8 000 € | Carrosserie bleue, accélération et capacité hydraulique accrues. |
| Agrandissement nord · Rayonnage C | 1 600 € | Douze mètres au nord et 36 places. Les quais E01 et E02 suivent le mur du fond. |
| Deuxième extension nord · Rayonnage D | 3 200 € | Après C, douze mètres au nord et 36 places supplémentaires. La remise de campagne s’applique à cet achat. |
| Portes et tapis motorisés | 1 800 € | Cycles de quai accélérés de 25 %. |
| Éclairage LED | 950 € | Rampes lumineuses dans l’entrepôt. |
| Inventaire assisté | 450 € | Recherche et filtres dans l’onglet **Stock**. |
| Batterie haute capacité | 2 000 € | 50 % d’autonomie supplémentaire. |

### Inventaire et autonomie

L’inventaire assisté recherche les colis par référence, produit, client, travée ou niveau. Le filtre permet d’isoler les colis réservés ou disponibles. Un compteur indique le nombre de colis rangés et la capacité du dépôt. Les règles de réservation sont communes à toutes les commandes.

En carrière, la conduite, la rotation et le levage consomment de la batterie ou, pour le D50 et le TR7, du gazole. À 0 %, le chariot roule au pas et peut encore descendre les fourches. Si la batterie se vide pendant une montée, utilisez **↓** et revenez au mode **Déposer** pour redescendre. Les électriques commencent chaque nouvelle journée chargés. Les diesels conservent le niveau de la veille. En mode libre solo, l’autonomie est illimitée par défaut.

Le déport et le mât se règlent en maintenant les touches. Leur mouvement tient compte des montants et des palettes voisines. Le mode **Déposer** remet le mât à plat avant de faire descendre les fourches. La caméra suit le tablier pendant le déport, le levage et l’inclinaison. Le freinage régénératif calcule l’énergie récupérée avec la décélération commandée, avant les collisions.

#### Brancher le chariot

1. Stationnez sur la zone verte **RECHARGE** près du mur droit. Laissez de la place à gauche, déposez la charge et abaissez les fourches. Descendez avec **X**.
2. Choisissez les **mains libres** à la molette. Faites un **clic droit** près de la fiche sur le côté de la borne. Le câble vous suit dans un rayon de six mètres.
3. Rejoignez le flanc gauche de votre chariot, au-dessus de la roue arrière. Faites un **clic droit** pour brancher. L’écran de la borne identifie le chariot et indique le pourcentage et les secondes restantes. La batterie standard vide demande environ 30 secondes et la haute capacité 45 secondes. Une coupure de courant suspend la charge. Elle reprend au retour du courant si la fiche est toujours branchée.
4. Vous pouvez interrompre la charge. Faites un **clic droit** près de la trappe pour débrancher puis un autre sur le support pour raccrocher la fiche avant de remonter. **R** change le geste si plusieurs commandes sont à portée.

Remonter à bord laisse le câble intact. **Repartir encore branché**, même à 100 %, provoque un claquement électrique et une petite explosion. La borne affiche **ERREUR** en rouge. Une partie du câble reste sur la fiche coincée dans le chariot. Le conducteur conserve sa réserve, sans récupération au freinage. La borne commune reste inutilisable jusqu’au lendemain. La nouvelle journée remet la fiche et le câble en état. En service libre, relancez le service pour les rétablir.

#### Faire le plein du D50 ou du tracteur TR7

La pompe orange **GAZOLE B7** se trouve à droite de la borne électrique. Les deux utilisent la même zone de stationnement.

1. Garez le véhicule en laissant le flanc gauche accessible. Déposez la charge et abaissez les fourches du D50, ou dételez la remorque du TR7. Descendez avec **X** et sélectionnez les **mains libres** à la molette.
2. Faites un **clic droit** près du pistolet. Le flexible a une portée de six mètres. Rejoignez la trappe arrière gauche du véhicule, vérifiez le prix puis faites un **clic droit**.
3. Restez sur place pendant le remplissage. La pompe indique le niveau et le temps restant. Comptez jusqu’à sept secondes à vide. Le jeu valide le plein et le paiement ensemble à la fin. Un déplacement ou une coupure de courant interrompt le geste sans frais.
4. Rapportez le pistolet à son support et faites un **clic droit** pour le raccrocher avant de remonter. Si plusieurs actions sont possibles, **R** change le geste.

En LAN, l’hôte contrôle la disponibilité du pistolet, la position du véhicule et le solde de l’équipe. Le plein concerne uniquement l’engin du joueur à la pompe. Une chute ou une déconnexion libère le pistolet. Une sauvegarde avec le pistolet en main restitue cette prise. Un remplissage interrompu doit être relancé.

### Sauvegarde automatique de la carrière

L’essai utilise les emplacements habituels. **Exporter la partie avant l’essai** pour pouvoir la reprendre dans l’édition publiée. Le champ `shift.planning` conserve la graine du calendrier, le premier jour du nouveau programme et les choix des missions. Dans le calendrier historique, une ancienne partie garde le jour de reprise et les trois dates suivantes. La nouvelle série commence quatre jours après la reprise, au plus tôt après les quatre jours d’apprentissage. Recharger une partie conserve les mêmes prévisions, les lots fournis et les décisions.

La carrière solo et la carrière LAN de l’hôte disposent chacune de leur propre emplacement local. Le jeu enregistre la carrière au démarrage, toutes les deux secondes pendant la partie, à la pause, au retour au menu et lorsque la page devient invisible ou se ferme. **Échap** permet de vérifier la mention « Carrière sauvegardée ». En LAN, le service et les sauvegardes continuent pendant la pause individuelle de l’hôte. Le menu indique l’heure de jeu de la dernière sauvegarde réussie. **Continuer** restitue la scène sans faire avancer le temps écoulé hors jeu.

Le champ facultatif `campaign.pace` conserve le temps de service et les premiers franchissements. Lors de la reprise d’une ancienne carrière, les jalons déjà acquis portent la mention **Acquis avant le suivi**. Les durées suivantes commencent à la reprise et restent signalées comme partielles.

- **Chariot et charges.** La position, le cap, les vitesses, la vue, les fourches, les points d’appui et la charge portée sont conservés. Les palettes gardent leur identité, leurs coordonnées, leur angle, leur travée, leur niveau, l’état des sangles et les points perdus par le contenu. Les anciennes sauvegardes sans points démarrent avec le contenu à plein état et conservent les montants déjà versés. Une chute ou une levée peut reprendre en cours de mouvement. À la reprise, le jeu recalcule la travée des palettes posées selon le niveau et la position, même pour les anciennes sauvegardes. Les positions, le passage antérieur en stock et les primes déjà attribuées sont conservés.
- **Quais.** Chaque tapis ou camion reprend son cycle avec la même palette. Le départ d’un camion déjà compté ne déclenche aucune nouvelle livraison. L’enregistrement à 18 h conserve aussi les livraisons déjà comptées dont le camion est encore visible.
- **Remplacement.** Le briefing signale la présence d’une sauvegarde et sélectionne **Retour** par défaut. Choisir **Remplacer et démarrer** pour archiver la partie lisible et commencer une nouvelle carrière avec 200 € au jour 1. **Échap → Recommencer** en carrière solo demande aussi de confirmer l’archivage avant le nouveau départ. L’archive, les réglages et la peinture sont conservés. Le mode libre ne sauvegarde rien.
- **Sauvegardes.** Depuis le menu principal, choisir **Options → Sauvegardes** pour le solo ou **Multijoueur LAN → Sauvegardes et nouvelle carrière LAN** pour la partie hébergée. Chaque écriture est vérifiée. Le jeu garde la copie précédente, les deux derniers bilans distincts de l’entreprise et la dernière carrière archivée. Un nouveau départ confirmé archive la partie lisible puis réinitialise ses bilans de secours. Dès la restauration, les mentions **Autre carrière** et **Origine inconnue** distinguent les anciens bilans de ceux de la partie active. Choisir **Exporter** pour conserver un fichier JSON daté du jour de jeu. **Restaurer** ou importer un fichier valide du même mode demande confirmation. La reprise LAN vérifie le profil de l’hôte. Les achats restent associés à chaque pilote.
- **Avant restauration.** Avant de remplacer une partie lisible, le jeu en conserve une copie séparée, par mode. Elle reste disponible après **Continuer**, les sauvegardes automatiques, les bilans et un redémarrage. Pour annuler un import, cliquer sur **Restaurer** sur cette ligne. La partie remplacée devient à son tour la copie de secours. Exporter la copie avant une autre restauration si l’on veut la garder plus longtemps.
- **Positions.** Un import avec une palette active ou un chariot hors du bâtiment est refusé avec la référence ou le véhicule concerné. Le contrôle utilise les agrandissements de la sauvegarde. Il accepte les débords d’étagère et les empilements. Les tapis de réception et les remorques reprennent leur mouvement, y compris au-delà du mur.
- **Campagne.** Les chapitres, les acomptes, l’aide éventuelle, le rachat, les colis rangés sans choc et le pic d’occupation sont conservés. Une ancienne partie reprend ses contrats et sa progression financière pour recalculer les objectifs déjà atteints.
- **Emplacement.** La carrière et les préférences audio résident dans le profil Windows, sous `%APPDATA%\Quai 07`. Elles restent accessibles après remplacement, renommage ou déplacement de l’exécutable. Une ancienne partie ouverte en HTML réside dans le profil du navigateur et ne se transfère pas automatiquement. Si l’écriture échoue, la pause signale que la reprise se limite à la session. Une sauvegarde incompatible ou illisible reste intacte tant que le joueur ne confirme pas son remplacement.

### Mode libre

L’objectif est de **livrer six colis**. Une livraison directe depuis D01 ou D02 compte autant qu’une livraison après stockage. Les étapes 4 et 5 sont facultatives. Le service libre utilise le dépôt de départ à 72 places. Le prototype utilise six charges pour un service.

**Tutoriels.** Ouvrez la pause avec **Échap**. Les deux boutons de la rubrique **Tutoriels** ouvrent les mêmes sélecteurs que les touches directes en jeu.

- **F1 · Marchandises spéciales** permet de [prendre en charge une des huit marchandises](#marchandises-spéciales--essai-172) à D01.
- **F2 · Missions et travail à pied** donne accès aux [missions de manutention](#missions-de-manutention--essai-173), aux [semi-remorques](#semi-remorques--essai-174) et aux [exercices à pied](#atelier-à-pied--essai-groupé-175).

Vous pouvez consulter les choix et fermer le sélecteur avec **Échap**. Choisir une marchandise ou démarrer une mission remplace le service libre en cours. La sauvegarde de carrière reste intacte. En LAN classique, seul l’hôte peut lancer un tutoriel pour tout le groupe. Les sessions sur serveur dédié conservent le service libre ordinaire.

En mode libre solo, **Échap → Équipement** permet d’installer ou de retirer gratuitement toutes les pièces du chariot dès le début. Reprendre l’essai permet de comparer la conduite sur le même service. Recentrer les fourches avec **H** avant de retirer le déport, ou redresser le mât avec **O** avant de le retirer. Revenir au menu termine l’essai. La carrière conserve ses propres achats.

**Simuler la batterie et le gazole** active la consommation et les deux bornes près du mur droit. Le plein est gratuit en mode libre. Équiper la batterie haute capacité ou le freinage régénératif active automatiquement la simulation si elle est désactivée. Le menu indique la réserve maximale et l’énergie récupérée. Relancer le service remet la batterie à plein et remet le compteur de récupération à zéro.

1. **Réceptionner.** Les quais D01 et D02, l’un sous l’autre à gauche, fonctionnent indépendamment. La porte se lève, un convoyeur avance, apporte une palette, se rétracte et la porte se referme. Le cycle dure environ 4,9 secondes. Le quai attend que sa zone soit libre et qu’une charge soit disponible pour recommencer.
2. **Prendre.** Approcher à faible vitesse. Glisser les deux fourches dans les ouvertures de la palette. Appuyer sur **Espace** pour décoller les pieds du sol d’environ 10 cm.
3. **Transporter.** Reculer pour dégager le quai. Garder la charge basse dans les déplacements rapides, ralentir avant de tourner et choisir une travée ou un quai de départ.
4. **Ranger.** Sélectionner la hauteur dans l’allée, avancer dans la travée, appuyer sur **Espace**, puis reculer. Observer ce qui reste en appui lorsque les fourches se dégagent.
5. **Reprendre.** Régler les fourches vides au niveau de la palette, les engager et soulever avec **Espace**. Dans les vues extérieures, la vue arrière revient dès que les fourches reprennent le poids de la palette. Maintenir **S** pour sortir avec le colis. Une fois la palette et les lames dans l’allée, utiliser **↓** pour redescendre en position de transport.
6. **Expédier.** Suivre une des deux allées latérales jusqu’au fond du hangar. Centrer la palette sur le marquage vert **TRAITEMENT** de **E01** ou **E02**, en position **Sol**, puis appuyer sur **Espace**. Reculer avec **S** pour laisser passer le tapis. La livraison compte une seule fois pendant le transfert vers le traitement.
7. À six livraisons, l’interface affiche **« Service terminé ! »**. Les casses sont comptabilisées séparément. Une charge cassée redevient disponible après nettoyage.

**Après une dépose en rayon**, si les fourches sont encore sous la palette, **S** seul les retire à vide. Pour ressortir avec la palette, appuyer une fois sur **Espace** pour la reprendre, puis reculer avec **S**. Le jeu indique alors « Palette soulevée. Reculez avec S pour la sortir. » Une pression prématurée sur **↓** laisse la charge levée. Réappuyer sur **↓** une fois dégagé. **Espace** permet de la reposer volontairement sur la tablette.

### Multijoueur LAN

**Version 0.9.16 · protocole 37.** Le salon classique accueille deux à quatre joueurs en comptant l’hôte. Un serveur dédié peut lancer une session avec un à quatre joueurs et n’occupe aucune place. Chaque invité entre sur la première place libre. Une cinquième connexion, un profil déjà présent ou un protocole incompatible sont refusés. Installez la même révision partout. La carrière hébergée conserve les profils et leurs équipements même si les invités reviennent dans un autre ordre.

**Pointage LAN.** Le joueur hôte ou le serveur vérifie la date, le profil, la présence à pied et la proximité du lecteur. Chaque profil peut pointer une fois à l’arrivée et une fois à la sortie par journée. Seuls les joueurs prêts et en jeu comptent pour le départ. Une arrivée après l’ouverture laisse l’équipe travailler et nécessite un pointage personnel. La sauvegarde associe les badges aux profils. Aux quatre indicateurs de présence s’ajoutent, pendant le geste et la confirmation, la place, le pseudo, la tenue et la progression. Chaque client produit le portrait et lit la voix du patron en local. Le serveur transmet les états de pointage sans envoyer de son. Une coupure avant lecture annule le geste. Après lecture, le pointage reste acquis au profil, y compris si le joueur change de place. Une ancienne partie en cours se poursuit jusqu’au prochain matin.

**Garage.** Une nouvelle carrière réserve un T18 par pilote. Le service libre et les anciennes carrières commencées sur E25 gardent le classique comme véhicule personnel. L’achat de chaque autre engin ajoute un seul exemplaire au parc. Pour le céder, arrêtez-le à vide, fourches basses, sans attelage ni branchement. Descendez avec **X**. Le collègue monte avec **X** au marchepied. L’hôte traite chaque prise à son tour. En cas de départ d’un invité, le véhicule commun est remis à disposition avec son énergie restante. [Places et vérifications](docs/MULTI-4.md).

**Synchronisation.** L’hôte traite les six paires de chariots, la marche, les actions et les décisions de gestion. Chaque invité acquitte ses propres états. L’hôte regroupe les lignes de stock modifiées pour un destinataire ralenti et lui transmet un état complet s’il a manqué une transaction. Les autres continuent de recevoir les déplacements.

#### Compatibilité des archives

Le premier essai du pointage `6ed8e16` utilise le protocole 37. Le serveur `25d4270` et le salon `f02bf28` utilisent le 36, et le premier essai à quatre `a294639` utilise le 35. Ces anciens portables affichent tous 0.2.11. Le numéro de protocole et la révision permettent de les distinguer.

**Les versions 17.7.40 et 17.7.41 utilisent le protocole LAN 34.** Les deux PC doivent utiliser la même version. Les codes locaux de 87 ou 88 caractères restent lisibles. Un code transmis comprend le modèle, puis éventuellement `w` pour les cheveux longs féminins et `#rrggbb` pour la teinte libre, soit 88 à 96 caractères. Le choix reste propre à chaque joueur, même après reconnexion.

**L’essai 17.7.31 conserve le protocole LAN 33.** Installez cette version sur les deux postes. L’hôte traite les changements de rapport de l’invité indépendamment de ses propres commandes. Les sauvegardes antérieures restent lisibles.

**L’essai 17.7.27 utilise le protocole LAN 32.** Installez le même portable sur les deux postes. Le pistolet et la fiche électrique ont chacun leur propriétaire. Les anciennes sauvegardes sans pistolet restent lisibles.

**Les essais 17.7.22 à 17.7.26 utilisent le protocole LAN 31** pour le nouvel ensemble, les mains nues et le vernis. Les essais 17.7.20 et 17.7.21 utilisent le protocole LAN 30 pour le second modèle, les positions de départ et la place 03B. Le vestiaire 17.7.19 utilisait le protocole LAN 29 pour partager les apparences avec les mêmes collisions dans le hall. Les essais 17.7.17 et 17.7.18 utilisaient le protocole 28. Les conteneurs 17.7.16 utilisaient le 27. Le parc 17.7.15 utilisait le 26. Les essais précédents de la cour utilisaient le 25. Le garage sud seul utilisait le 24. Le premier essai du parc utilisait le 23 et la recharge manuelle le 22. Sur les deux PC du même réseau, lancez la même révision de **Quai 07**. Comparez les sept caractères affichés après la version. L’hôte calcule les dégâts, les paiements et la charge. Les caristes partagent une borne et une seule fiche. Chacun branche son propre chariot et garde sa batterie. Au départ de l’invité, une fiche intacte qu’il utilisait retourne sur son support. Après une rupture, l’erreur persiste. La fiche coincée suit le profil concerné à son retour, y compris si un autre invité joue entre-temps.

Les versions précédentes utilisent les protocoles 21 (état des colis et renforts), 20 (chutes), 19 (transpalette de poche), 18 (outils), 17 (premier essai groupé), 16 (marche en LAN), 15 (quatre quais et 17.5.1), 14 (premier essai à un seul quai), 13 (17.3), 12 (17.2), 11 (17.1) et 10 (version de `main`).

#### Hébergement dédié · extension 1 du protocole 37

Le serveur occupe un processus séparé. Il conserve l’autorité sur les quatre chariots, les collisions, le stock, le calendrier, les transactions et la sauvegarde. Il réutilise le moteur du dépôt sans contexte WebGL, musique ni rendu de scène. Les clients gardent leur caméra, leurs sons et leurs réglages. L’horloge vise 60 mises à jour par seconde avec des pas physiques de 1/120 s en mouvement. Le réseau vise 30 états par seconde en mouvement avec des envois supplémentaires lors des actions. Chaque connexion a sa propre file d’accusés de réception.

Le chef est le joueur présent au numéro le plus bas, parmi les joueurs en jeu une fois le service lancé. Le serveur ne prend aucune place. Le groupe peut commencer avec un seul joueur prêt. Les collègues peuvent arriver ensuite. Si le chef quitte, le suivant récupère les décisions de fin de journée. L’horloge s’arrête quand plus personne ne joue. En service libre, l’arrêt du serveur termine la partie.

**Carrières dédiées.** Trois emplacements indépendants résident dans `%APPDATA%\Quai 07 Serveur\carrieres`. Le serveur valide une carrière avant de l’enregistrer et peut relire sa copie de secours. Les sauvegardes solo et LAN classiques restent sur le PC de leur hôte. Voir le [guide LAN](docs/MULTI-4.md) et la [méthode de mesure](docs/BENCH-SERVEUR.md).

#### Jouer ensemble en hébergement classique

Tous les postes reçoivent les positions des caristes, des chariots et des charges ainsi que les états des quais E03 et E04. Les pilotes partagent le même calendrier et chacun peut répondre à une offre. L’hôte contrôle la date, l’heure et la disponibilité de l’offre puis enregistre le premier choix valide.

L’invité transmet immédiatement les changements de direction, l’accélération, les commandes des fourches et le relâchement des touches. Chaque poste garde sa propre caméra. L’hôte calcule les contacts, les charges et les résultats. Sur le poste invité, les déplacements sont lissés entre deux positions confirmées, y compris pendant le portage. En cas d’interruption, l’affichage s’arrête à la dernière position reçue. Après une demi-seconde sans nouvelles de l’invité, l’hôte relâche ses commandes. Le chariot conserve son inertie.

1. Le premier joueur choisit **Multijoueur LAN → Héberger une carrière** ou **Héberger un service libre**. L’adresse IPv4 à communiquer s’affiche dans le salon, avec un bouton pour la copier. Si Windows demande d’autoriser le port TCP **47007**, permettre les connexions sur le réseau privé.
2. Chaque invité choisit **Multijoueur LAN**, saisit l’adresse affichée et clique sur **Rejoindre**.
3. Dans le salon, saisissez un pseudo unique de 1 à 16 caractères. Ouvrez **Mon personnage** pour retrouver le vestiaire solo, ses modèles et ses couleurs. Enregistrez votre tenue et vérifiez le portrait qui apparaît pour vos collègues.
4. Cliquez sur **Prêt** pour verrouiller votre fiche ou **Annuler « Prêt »** pour la modifier. Dès que tout le groupe est prêt, hôte compris, l’hôte choisit **Lancer la partie**. Le service ne commence pas pendant la préparation.
5. Chaque joueur peut conduire son chariot ou [marcher dans le dépôt](#marche-en-lan--essai-1752). Les véhicules se heurtent entre eux, déplacent les mêmes palettes et partagent les mêmes convoyeurs. Les chocs sont spatialisés et leur volume suit le réglage de chaque joueur.

**Retour en jeu.** Une coupure côté invité déclenche jusqu’à cinq tentatives de reconnexion. **Multijoueur LAN → Se reconnecter** reprend la dernière adresse. Si l’hôte est toujours en jeu et qu’une place est disponible, un profil déjà admis retrouve son pseudo sans nouvelle validation s’il reste libre. Un nouvel arrivant prépare sa fiche puis choisit **Prêt · Rejoindre**. Les autres poursuivent leur service. Les places ne sont pas réservées et la fermeture du jeu de l’hôte termine la session.

**Repérage.** À pied en vue subjective et en cabine, le pseudo suit la tête du collègue. Il s’estompe entre 14 et 24 m. Les obstacles sont évalués avec des volumes simplifiés. Si deux étiquettes se superposent, celle du collègue le plus proche reste affichée.

En service libre comme en carrière LAN, **Échap → Peinture** permet à chacun de choisir les couleurs de sa carrosserie, de son châssis, de son toit et ses garnitures, du cabochon du gyrophare et de son faisceau avec halo. Tous les postes voient les changements en direct. Les réglages sont gratuits et suivent le profil Windows d’une session à l’autre. **Réinitialiser** rétablit la peinture du poste (jaune, bleu, vert ou violet) et le gyrophare orange.

En carrière, les joueurs ouvrent la même tablette avec **Tab**, chacun à son rythme. Les décisions de contrat, les commandes, les références en stock, les incidents et la trésorerie sont communs. Les quantités du panier restent privées jusqu’à la confirmation. Le calendrier déjà ouvert se met à jour lorsqu’un des joueurs commande ou signe un contrat. Chaque poste reçoit les sons d’ouverture, de retard et de réussite selon le résultat réel, avec son propre réglage de volume. L’hôte vérifie le prix courant et le solde de l’entreprise à chaque demande, même si plusieurs joueurs achètent au même moment. Chaque commande valide est débitée si le solde restant suffit. Une demande répétée avec le même numéro dans la session ne débite rien de plus. Si la journée a changé entre la confirmation et la réception, l’hôte refuse la demande.

Les données de progression partagées suivent le journal de l’hôte. Entre deux mises à jour du journal, l’invité utilise l’heure du service déjà transmise. Les jalons actualisent le journal. Aucune sauvegarde solo n’est transmise au partenaire.

L’onglet **Améliorations** de la tablette permet à chacun d’équiper son chariot lorsque le bilan de 18 h est ouvert. Les pièces de conduite, les accessoires des fourches et la batterie s’appliquent à un seul véhicule. Les rayonnages C et D, les convoyeurs, l’éclairage et l’inventaire assisté équipent le dépôt entier. Tous les postes voient le même bâtiment et chaque dépense est comptabilisée sur le solde de l’entreprise.

Le mode **AFK** est individuel. Quand un joueur consulte le menu, la simulation se poursuit. Dans une partie hébergée par un joueur, l’hôte ouvre le jour suivant. Quitter côté hôte ferme la session. Si un invité quitte, sa palette est déposée à sa position sur le support disponible sous elle. Le jeu conserve sa référence, son orientation et sa réservation. Les appuis instables restent soumis à la physique. Une reprise sans invité applique la même règle à une ancienne sauvegarde en pleine levée. Même au-dessus d’une zone verte, cette dépose automatique ne lance aucune expédition et ne crée aucune demande en attente. Reprendre la palette puis la déposer volontairement avec **Espace** pour déclencher le chargement. Un transfert déjà demandé poursuit son cycle. Le chariot absent libère le passage. Si sa place est occupée au retour du pilote, le jeu cherche un autre point de départ. Le passage au jour suivant conserve la charge des pilotes connectés sur les fourches. La carrière hébergée se sauvegarde automatiquement sur le PC de l’hôte et se reprend par **Héberger une carrière**. Elle conserve les progrès de l’entreprise et les améliorations de chaque joueur sous `quai07.lanCareer`. La carrière solo reste dans `quai07.career`. Depuis **Multijoueur LAN → Sauvegardes et nouvelle carrière LAN**, l’hôte peut confirmer un nouveau départ au jour 1. Le jeu conserve une archive de la dernière carrière LAN lisible et garde les identifiants des pilotes. Le service libre LAN reste temporaire.

Au premier usage du LAN, le jeu crée un identifiant invisible dans le profil Windows, sous `%APPDATA%\Quai 07\lan-player-id`. Il reste le même après fermeture, mise à jour ou déplacement de l’exécutable sur ce profil. L’invité qui rejoint à nouveau la même carrière retrouve ses pièces. Un autre profil commence avec son propre chariot, tandis que les dépenses des invités précédents restent dans les comptes. Une ancienne sauvegarde LAN qui ne connaissait qu’un chariot invité conserve celui-ci pour le premier invité qui revient.

#### Pousser et soulever un autre chariot

Ces manœuvres sont disponibles en service libre et en carrière LAN. Utilisez le même exécutable sur tous les PC. Tous les postes affichent la hauteur et l’orientation du véhicule soulevé ainsi que la position de son colis.

- **Pousser.** Roulez contre l’autre chariot. Plus la vitesse de rapprochement est élevée, plus le choc déplace le partenaire. Une touche de biais peut le faire pivoter. Gardez **Z** enfoncé pour le pousser dans la limite de l’espace libre.
- **Croiser les fourches.** Laissez une paire au sol et levez légèrement l’autre avec **Espace**. Les lames passent les unes au-dessus des autres. À hauteur égale, les deux paires peuvent s’intercaler si elles sont décalées. Deux lames en contact se bloquent verticalement.
- **Soulever.** Pour un premier essai, appuyez sur **V** et placez les chariots à angle droit. Visez le milieu du flanc entre les deux essieux, roues droites. Avancez avec **Maj + Z**, fourches vides au sol en mode **Déposer**. Quand le guide indique que les deux lames sont centrées sous le châssis, appuyez sur **Espace**. Utilisez **↑** pour lever plus haut. La vitesse de conduite et la vitesse du mât diminuent sous le poids du chariot.
- **Soulever un chariot chargé.** Le porteur doit avoir les fourches libres. L’autre pilote peut garder sa palette. Approchez de côté, entre les roues, et avancez jusqu’à ce que les deux lames dépassent le milieu du châssis. Attendez l’indication **Chariot chargé** avant d’appuyer sur **Espace**. Le poids de la palette s’ajoute à celui du chariot pour la conduite du porteur. Roulez doucement, surtout en virage et quand le colis est haut.
- **À bord du chariot soulevé.** **Z** et **S** font tourner les roues à vide. **Q** et **D** braquent les roues arrière. **Espace**, **↑** et **↓** commandent toujours votre propre tablier. Seul le porteur déplace votre châssis. Une palette déjà prise reste sur vos fourches pendant la descente du mât en l’air.
- **Reposer.** Revenez au niveau **Sol** avec **↓**, puis passez en mode **Déposer** avec **Espace**. Si un colis bloque la descente, dégagez-vous avec **S**. Une fois les roues au sol, reculez pour retirer les lames.

La v0.2.10 ajoute une aide à l’équilibre pour le chariot chargé. Elle compense progressivement le poids en porte-à-faux devant l’essieu avant quand les deux lames passent sous le centre du châssis. C’est la lame la moins engagée qui détermine cette aide. Le pilote soulevé garde sa palette en revenant sur ses roues s’il laisse son tablier en mode **Porter**.

Une seule lame engagée, une prise trop courte ou une manœuvre brusque peuvent faire basculer le véhicule. Le jeu calcule le déséquilibre autour des appuis réels avec le même calcul de couple que pour une palette. Après la perte d’appui, la chute et la rotation sont libres. Si le chariot transportait une palette, elle tombe séparément. Le redressement automatique cherche une place au sol avec assez de recul ou d’avance pour repartir. Il vérifie une seconde fois le dégagement à la fin de la manœuvre.

L’avance rapide reste bloquée pendant le portage, la chute et le redressement. Une sauvegarde prise pendant ces phases place le véhicule sur ses roues dans la copie et laisse la partie en cours se poursuivre. Si le partenaire quitte, le jeu remet d’abord les deux chariots au sol.

### Expédition des commandes

Les sorties de traitement **E01** à gauche et **E02** à droite possèdent chacune une zone de 3,06 × 2,68 m. Elles fonctionnent en parallèle. Le cycle normal dure environ 12,35 s, hors attente.

1. Déposez la palette au sol, son centre sur la zone verte. Le quai la réserve.
2. Reculez. Le tapis attend le dégagement des deux chariots, de leurs fourches et des autres palettes.
3. Le tapis s’étend sous la charge, la recentre sans la faire pivoter et l’entraîne dans le couloir. Le passage est protégé pendant le mouvement.
4. Le transfert au traitement compte une seule fois à 9 s sur l’horloge du tapis, quel que soit le gag. Une seconde palette déposée après le retrait du tapis attend le cycle suivant.

Pour une commande de transport à **E03**, la dépose appelle une semi à tapis embarqué. Le camion recule, attend le dégagement de la zone, charge la palette, ferme son volet et repart. Les [missions de semi-remorques](#semi-remorques--essai-174) à E03 et E04 exigent une validation du chargement complet.

En vue de suivi, la caméra s’oriente vers le portail depuis le côté extérieur de l’allée et élargit le cadre pendant le transfert. Le joueur conserve les commandes. La consigne en bas de l’écran indique l’étape en cours à proximité du quai.

### Gags des tapis

Les deux couloirs se terminent par une paroi bleue nervurée avec des bandes lumineuses. Elle reste en place quand le tapis est vide, pendant le transfert et après le départ du colis, même si les gags sont désactivés.

En cabine, reculez dans l’axe d’**E01** ou d’**E02** et visez le fond du couloir. À **8,30 s** du cycle, un gag de **4 s** prend le relais. Il n’y a ni alerte ni changement de caméra. Si vous détournez le regard, le transfert continue. Les vues extérieures, les rétroviseurs et la caméra des fourches ne montrent pas les personnages ni leurs accessoires.

**Options → Gags des tapis** active ou masque ces scènes et leurs bruitages sur votre PC. Le réglage est actif par défaut. Pour les examiner hors partie, appuyez sur **G à l’accueil**. Chacun des dix boutons lance une scène en boucle avec une palette d’essai, deux pour le duel. Utilisez **Pause**, **Lecture** et **Rejouer** ou déplacez le curseur pour examiner un geste au centième de seconde. **Échap** ou **G** ferme le menu. La carrière reste intacte.

À chaque départ, le jeu tire un gag indépendamment des commandes et des incidents.

| Gag | Probabilité | Ce qui arrive au colis |
|---|---:|---|
| La main géante | 25 % | Une main gantée s’y reprend à deux fois. Un pouce levé approuve la prise. |
| Le tube pneumatique | 20 % | Le colis coince dans l’embout avant de filer dans le coude transparent. |
| Manipulation délicate | 15 % | Un gant de boxe expédie le colis. Le panneau confirme la délicatesse du geste. |
| Le canard cariste | 12 % | Un canard casqué tente de garder son petit chariot en équilibre. |
| Enlèvement extraterrestre | 10 % | Un rayon soulève la palette et l’aspire dans une soucoupe. |
| Le colis livreur | 8 % | Un carton en uniforme consulte sa montre et repart au pas de course avec son diable. |
| Curling sur palette | 5 % | Des manchots balaient la glace devant la palette sous l’œil de l’arbitre. |
| Le magicien | 4 % | Le colis disparaît dans un chapeau. Un lapin en sort et emporte le chapeau. |
| Livraison express | 1 % | Un escargot déploie les deux turbines de sa coquille. |

**Duo ultra rare · Pierre, feuille, café.** Si les deux palettes arrivent au fond d’E01 et d’E02 à un pas de physique près (1/120 s, soit environ 8,3 ms), le duel remplace les deux tirages. Les gants se disputent la pause café. Le perdant récupère les deux palettes. Chaque quai conserve sa livraison et son échéance.

La sauvegarde conserve le gag et le temps écoulé sur chaque tapis. En LAN, l’hôte transmet ces deux valeurs. Chaque pilote choisit où regarder et peut masquer les scènes indépendamment. Le gag ne change ni la durée du cycle, ni les dégâts, ni le montant versé.

### Exemple de manœuvre au 2e étage

| Étape | Action | Résultat attendu |
|---|---|---|
| Prise au sol | Engager les fourches, puis Espace | La palette décolle légèrement à son angle de prise |
| Montée | ↑ puis ↑ dans l’allée | La palette passe juste au-dessus de la tablette haute |
| Dépose | Avancer, puis Espace | Les pieds prennent appui et les fourches redescendent dans les ouvertures |
| Sortie | S doucement | La palette reste en place si elle tient en équilibre |
| Reprise | Avancer au même niveau, Espace, puis S | Le chariot ressort avec la palette |
| Descente | ↓ puis ↓ une fois dégagé | Retour à la hauteur de transport |

## 3. Commandes et interface

| Commande | Effet |
|---|---|
| **Y** | Mode libre uniquement · Cour et conteneurs, exercices véhicules en solo |
| **P** | Ouvrir ou fermer le garage du parc |
| **M** | Sortir ou rentrer le mât rétractable |
| **F1** en mode libre | Ouvrir le tutoriel **Marchandises spéciales** |
| **G** | À l’accueil, examiner les dix [gags des tapis](#gags-des-tapis) hors partie |
| **Maj + F2** | Changer l’occlusion graphique pendant la conduite |
| **E** au volant | Commander le pont ou le tapis de mission à E03 ou E04, autoriser le départ, relever une référence, regrouper, remplacer ou valider |
| **Molette** à pied | Choisir les mains libres, la scanette, le rouleau de film ou le transpalette |
| **Clic droit** à pied | Utiliser l’outil sélectionné, intervenir à mains libres ou annuler le filmage en cours |
| **E** à pied | Sortir le transpalette sélectionné ou le ranger à vide, à l’arrêt |
| **R** et **I** à pied | Choisir le geste suivant et fermer le relevé du scanner |
| **F2** en mode libre | Choisir une mission ou ouvrir le [parcours à pied](#atelier-à-pied--essai-groupé-175). En LAN classique, l’hôte lance la scène |
| **X** | En solo et en LAN, [descendre à l’arrêt ou remonter à côté de sa propre cabine](#travail-à-pied--essai-1751) |
| **Z / S** | Avancer / reculer. S commande automatiquement R |
| **Molette ↑ / ↓** au volant | Passer en deuxième / revenir en première, en cabine ou en vue extérieure |
| **Q / D** | Braquer au volant ou se déplacer latéralement à pied |
| **Maj maintenue** | Au volant, ralentir pour manœuvrer avec précision. À pied, accélérer le pas |
| **Espace** | Au volant, basculer entre **Porter** et **Déposer** au niveau sélectionné. Au transpalette, lever ou baisser les bras |
| **↑ / ↓** | Changer d’un niveau par pression en conservant le mode choisi |
| **V** | Au volant, alterner **cabine → suivi trois-quarts → vue générale → cabine**. À pied, alterner **suivi ↔ première personne** |
| **Clic gauche / droit** | En cabine, monter / descendre d’un niveau en conservant le mode |
| **Déplacement de la souris** | Orienter le regard en cabine et à pied |
| **C** ou **clic molette** | À pied, rétablir l’inclinaison de départ de la caméra. En cabine, recentrer le regard vers les fourches |
| **← / →** | En cabine, se pencher à gauche ou à droite. À pied, tourner |
| **Tab** | En carrière, ouvrir ou fermer la tablette des commandes sans interrompre le service |
| **E** devant la pointeuse | Pointer à pied à la porte du personnel du garage sud à l’arrivée puis au départ, dès 17 h 30 |
| **L** | Replier ou afficher le rappel des livraisons en carrière |
| **I** au volant | Afficher ou masquer la fiche du colis |
| **R** dans la fiche | Demander le dégagement d’une palette coincée près d’une étagère. **R** confirme et **I** annule |
| **N** | Passer au colis suivant dans la vue, ou ouvrir la fiche si elle est fermée |
| **Clic gauche sur un carton** | En vue extérieure, consulter directement sa fiche |
| **F** | Activer ou masquer la vue auxiliaire des fourches |
| **F11** | Alterner entre le plein écran et le mode fenêtré dans le jeu de bureau |
| **Échap** | Ouvrir la pause en solo ou le menu AFK en LAN, revenir des options ou reprendre |

Sur un clavier QWERTY, **W** et **A** remplacent **Z** et **Q** au volant et à pied. Dans les vues extérieures, **←** et **→** permettent aussi de tourner. Maintenir une flèche verticale ne doit pas faire sauter plusieurs étages.

### Deux commandes indépendantes

La partie commence en **Déposer** au **Sol**. **Espace** bascule le mode à vide ou en charge, y compris pendant une montée ou une descente. Les flèches changent uniquement le niveau. Par exemple, depuis **Porter** au 2e étage, Espace passe en **Déposer** au 2e étage. Puis ↓ sélectionne **Déposer** au 1er étage.

| Niveau choisi | Déposer | Porter |
|---|---|---|
| Sol | Glisser les lames dans la palette ou la poser au sol | Décoller les pieds du sol d’environ 10 cm |
| 1er étage | Insérer les lames ou poser à 1,90 m | Transporter juste au-dessus de la première tablette |
| 2e étage | Insérer les lames ou poser à 3,80 m | Transporter juste au-dessus de la deuxième tablette |

En mode **Déposer**, les lames descendent de 19,5 cm par rapport à la position **Porter** du même niveau. La palette se libère lorsqu’elle trouve un appui. En hauteur dans une allée vide, elle reste sur les lames. Pour rejoindre le sol, utiliser ↓ une ou deux fois. Pour l’engager à nouveau au-dessus de la tablette, repasser en **Porter**. Il faut dégager les fourches avant de changer d’étage dans un rayonnage.

### Tableau de bord

En cabine comme en vue extérieure, la main gauche suit la boule du volant jusqu’en butée. La droite accompagne la jante puis la laisse glisser pour éviter de croiser les bras. Sur le T18 et le G16, chaque main suit sa poignée de guidon. Pour changer de rapport, reculer, lever ou déposer, la droite rejoint la commande, accompagne son mouvement puis reprend la direction. Le T18 et le tracteur ont un poussoir fixe à la place du levier de hauteur. Si le conducteur change de rapport pendant une levée, sa main passe d’une commande à l’autre sans interrompre la levée. L’animation est calculée séparément pour chaque conducteur à partir des états de conduite existants, sans retarder les commandes ni ajouter de messages LAN.

Sur le pupitre de droite, le sélecteur noir comporte une grille verticale **2 / 1 / R**. Il est droit en première, poussé vers l’avant en deuxième et tiré en arrière pour reculer. À sa gauche, le levier hydraulique suit la montée et la descente réelles des fourches, puis se recentre. Son bouton rouge s’enfonce en mode **Porter**. Le transpalette T18 et le tracteur TR7 ont un poussoir fixe à la place du levier de hauteur. Il indique la prise courte pour le premier et le verrouillage de l’attelage pour le second.

Sur les sept engins, le bas de l’écran de conduite affiche le pictogramme de batterie ou de pompe, la réserve en segments et le pourcentage restant. La réserve passe à l’orange sous 20 % puis au rouge sous 10 %. Le symbole **∞** indique l’autonomie illimitée. La charge en cours, une coupure ou une fiche coincée se lisent sur le même écran. La jauge du bandeau supérieur est supprimée.

Deux petits écrans restent visibles en bas à gauche. **Mode** affiche en ambre la position choisie avec Espace. **Niveau** indique en bleu le niveau visé avec ↑ et ↓. Une flèche signale le mouvement jusqu’à l’arrêt. Sur les écrans assez larges, un pictogramme montre la position des lames et trois barres suivent le niveau le plus proche de la hauteur réelle. Lors d’un empilement, la mention **Sur colis** signale un appui intermédiaire.

Le haut de l’écran est dégagé au centre. La vitesse, le rapport, les nombres de colis expédiés, en stock et cassés ainsi que la charge portée ne sont plus affichés à cet endroit. La consigne contextuelle reste en bas. Le bouton **Recommencer** a quitté le coin inférieur droit pour le menu de pause solo. Le choix du mode reste indépendant de la présence d’une charge. Le [menu de pause](#pause-et-aide-en-jeu) contient les raccourcis et les conseils.

## 4. Entrepôt, caméra et repères

| Élément | Configuration |
|---|---|
| Rayonnages | A et B au départ. C et D prolongent tour à tour le hall vers le nord. |
| Travées | Six par rangée, numérotées de 01 à 06 |
| Niveaux | Sol, 1er étage à 1,90 m, 2e étage à 3,80 m et 3e étage à 5,70 m sur A |
| Dimensions | 3,85 m d’axe à axe, 3,70 m utiles entre protections, 2,10 m de profondeur, 3,60 m au troisième étage de A |
| Capacité | 36 places par rangée, soit **72**, **108**, puis **144 places**. Avec le R20, ajouter 24 places, soit **96**, **132** puis **168 places** |
| Marges | Deux palettes de 1,40 m laissent 30 cm entre elles et 30 cm de chaque côté si elles sont bien réparties |

**Plan de référence.** Le dépôt de départ mesure 28 m de profondeur et conserve la réception, la rangée A à −6,60 m et la rangée B à −18,60 m. Avec C à −30,60 m, il retrouve le plan d’origine de 40 m, sur le même sol de −32 à +8 m. Avec D à −42,60 m, le hall mesure 52 m de profondeur, de −44 à +8 m. La largeur reste de 34,30 m. Les zones de départ E01 et E02 accompagnent le mur du fond. À 18 h, chaque palette conserve sa progression sur le tapis. Les palettes en attente sur l’ancien marquage restent en place, prêtes à être reprises. La réception et les deux quais latéraux gardent leurs coordonnées.

**Au sud**, le garage de 14,80 × 20 m ajoute 296 m² dès le départ. Il va de −12,20 à +2,60 m sur X et de +8 à +28 m sur Z. L’allée de 6,40 m se prolonge sans marche dans le hall, entre X = −8 et −1,60 m. Les huit places latérales mesurent 4,20 × 2,90 m. La place 03B prolonge la rangée est au-delà de la 04 et laisse le passage du tracteur en 08. Le garage, la borne et l’armoire Énergie 07 restent fixes quand le dépôt grandit.

**À l’est**, la porte sectionnelle « Accès cour » de 6,40 × 4,50 m fait face à E04, dans l’axe de l’allée A–B à Z = −12,60 m. Le feu du sens autorisé passe au vert dès que le joint dégage le gabarit du piéton ou du convoi. Les hachures réservent le croisement avec l’allée vers E02. E03 continue de recevoir les semi-remorques.

**Reprise des carrières.** Le chargement reconnaît l’ancienne annexe sud et déplace son stock, ses engins et les deux caristes dans l’extension nord. Les départs en cours sur les tapis suivent leur nouveau mur. Une sauvegarde issue du nouveau plan porte le repère `depotLayout: 2` pour éviter une seconde conversion.

**Rangement aux trois niveaux.** Dès qu’une palette déposée touche le rectangle de stockage de 3,70 × 2,10 m à son niveau, elle compte en stock. Un seul coin sur la limite suffit, même si le reste dépasse dans l’allée. Au sol, le bord extérieur de la bande colorée marque cette limite. Aux étages, la palette peut encore glisser, basculer ou tomber.

**Deux zones touchées.** Le jeu compare les surfaces réellement couvertes par la palette dans chaque travée, en tenant compte de son orientation. Il affiche la travée la plus couverte. En cas d’égalité, les deux références apparaissent ensemble, par exemple **A01 / A02 · 1er étage**. Le jeu compte une seule palette et accorde au maximum une prime de rangement. Les montants continuent de gêner une pose à cheval dans l’entrepôt actuel. Les essais reproduisent cette situation en plaçant une palette à la frontière entre deux travées.

Le compteur, la fiche, les consignes, la tablette et le contrôle de rangement pour la prime appliquent ces règles. Le joueur garde le choix de la position et de l’orientation. Une poussée peut changer la travée retenue. La palette quitte le stock si elle perd le contact, tombe ou est reprise sur les fourches. Un colis hors zone reste disponible pour une commande.

Les petits traits clairs indiquent les centres conseillés. Le placement reste continu sur toute la largeur. Les allées latérales permettent d’atteindre le fond. Garder libre le couloir devant la première rangée, où se trouvaient les anciennes zones bleues **S01, S02 et S03**.

Au départ de l’accueil, le joueur marche en vue subjective. **X** à côté de son engin permet de monter en cabine. Une pression sur **V** passe au **suivi trois-quarts** et une deuxième montre le dépôt en **vue générale**. La troisième ramène en cabine. Les deux vues extérieures utilisent une projection orthographique. Le cadrage évolue près des étagères et avec la hauteur de levée. Les rayonnages au premier plan s’effacent avec leur stock pour laisser voir le chariot derrière eux. Leurs bases et leurs collisions subsistent.

### Aspect visuel

**Options → Profil** à l’accueil ou en pause permet de changer de profil sans redémarrage. Le même sélecteur est présent dans **Rendu +**. Le jeu démarre en **Ultra** au premier lancement depuis la 7.2 et reprend ensuite le dernier profil choisi sur ce PC. Les préférences antérieures sont récupérables en choisissant **Personnalisé**. Le choix reste indépendant de la carrière et du partenaire LAN.

| Profil | Matériaux et éclairage | MSAA demandé | Occlusion | Poussières et brume | Ombres des gyrophares |
|---|---|---|---|---|---|
| Ultra | Enrichis et localisé | ×4 | GTAO | Oui | Oui |
| Équilibré | Enrichis et localisé | ×2 | SSAO | Oui | Non |
| Économique | Standard et uniforme | Sans | Sans | Non | Non |
| Personnalisé | Au choix | Au choix | Au choix | Au choix | Au choix |

Les trois profils fixes utilisent Détaillé · PBR, AgX, GLB, éclairage immersif, diffusion à 20 pas, halos normaux, ombres dynamiques, contacts détaillés, impacts et usure. Si le MSAA demandé est indisponible, le jeu choisit le niveau pris en charge immédiatement inférieur, jusqu’à Sans. Le panneau Rendu + et F10 signalent cette adaptation.

**Personnalisé** rappelle les derniers réglages manuels, même après un détour par un profil fixe. Sans réglage antérieur il prend pour point de départ le profil en cours. Modifier une option graphique ou changer le rendu avec Maj + F2, F3 à F6 ou F8 enregistre la combinaison comme Personnalisé. La comparaison F7 reste temporaire.

**Options → Graphismes** s’applique aux trois caméras, en mode libre et en carrière. En LAN, chacun choisit le rendu des deux chariots sur son PC. Ce choix reste indépendant de la sauvegarde et du réglage des ombres.

**Options → Rendu +** reste disponible à l’accueil et en pause, y compris pour la version finale. Chaque PC conserve ses choix dans `quai07.display`. Les ombres dynamiques et les contacts détaillés se règlent séparément. Désactiver les contacts détaillés rétablit le cadrage et les ombres de contact de la phase 1.4. Les réglages HDR demandent le mode Détaillé · PBR avec éclairage immersif.

**Groupe d’effets de la 7.1** — Dans le panneau de droite de Rendu +, le préréglage Phase 6 rétablit les volumes en 20 pas sans les effets avancés. « Tout · GTAO » active les cinq options et GTAO à 20 pas. Les méthodes SSAO et GTAO sont mutuellement exclusives. Une combinaison manuelle devient « Personnalisé ». Chaque effet demande le rendu immersif. Le test F10 utilise ses propres choix et laisse les réglages de conduite intacts.

- **Maj + F2** fait défiler Sans, SSAO et GTAO. Les deux occlusions s’appuient sur la profondeur de la vue principale, les normales reconstruites et un filtre qui suit les contours. Elles s’effacent pendant la transparence de dépose. Le tableau de bord, les références et les fourches doivent rester lisibles.
- **F3** compare la phase 6 à la dernière combinaison d’effets choisie dans la session. À défaut F3 utilise « Tout · GTAO ». Les quatre réglages de base, les ombres et le MSAA restent inchangés.
- **Poussières** anime des grains sous les lampes et le long de la lumière des baies. Une coupure laisse les grains éclairés par le jour. Les bruitages peuvent être coupés sans désactiver les effets visuels.
- **Particules d’impact** utilise le premier contact du mouvement tenté, avant que le chariot soit arrêté. Chaque lame peut toucher par sa pointe ou son flanc. Deux contacts simultanés peuvent produire deux salves. Au levage, le choc vient du dessus ou du dessous de la tablette. Une insertion libre entre les pieds de la palette reste sans effet.
- La matière dépend de la pièce physique touchée. Les pieds et planches projettent de la sciure et des éclats veinés, le colis des morceaux de carton kraft, les montants et tablettes métalliques des étincelles, le béton de la poussière grise. Les textures procédurales partagent un lot de 128 particules. Les contacts suivent les volumes de collision, indépendamment du modèle GLB, du niveau de détail et des finitions. En LAN, l’hôte envoie le point, la normale et la matière à l’invité. Chacun conserve ses options.
- **Diffusion** ajuste les faisceaux de 20 à 12 pas. **Brume aux quais** concentre la diffusion près des portes, y compris E03 ouverte. **Ombres des gyrophares** utilise une carte locale par faisceau actif et demande les ombres dynamiques. **Usure** varie les frottements sur les protections basses des rayonnages.

- **Modèles 3D** propose Origine (phase 5) et Détaillés GLB (phase 6, par défaut en Ultra). En conduite, **F4** alterne et mémorise les deux versions à position identique. Ce réglage fonctionne en mode Détaillé · PBR avec ou sans éclairage immersif. Le mode Classique garde les modèles d’origine. Chacun choisit les modèles affichés sur son PC en LAN.
- **Matériaux PBR** propose Standard (phase 3) et Enrichis (phase 4, par défaut en Ultra). **F6** alterne et mémorise ces deux choix en conduite, même sans éclairage immersif. Le béton et les planches utilisent des [textures locales CC0](public/pbr/SOURCES.md). Les trois dalles partagent les mêmes coordonnées au sol. Les finitions sont calculées au premier usage et ne modifient ni les dimensions ni les collisions.
- **Éclairage indirect** propose Uniforme (phase 4) et Localisé (phase 5, par défaut en mode immersif). En conduite, **F5** alterne et mémorise les deux versions. Observer le pied des racks, les nappes sous les luminaires, le chrome et la peinture de la cabine. Dans le mode localisé, les rampes LED achetées éclairent l’allée correspondante. Une coupure éteint les nappes électriques et conserve le jour des baies hautes.
- **Rendu HDR** propose AgX pour les trois profils fixes. Personnalisé conserve le choix entre Actuel, ACES et AgX. ACES et AgX modifient la présentation des couleurs, à exposition fixe 1. La courbe choisie s’applique une seule fois après la composition HDR et avant le passage en sRGB. Les textes HTML et la caméra des fourches restent indépendants. Les rétroviseurs gardent leur flux direct et leur surface participe au rendu final de la cabine.
- **Anticrénelage MSAA** propose Sans, ×2 ou ×4 si les tampons HDR et de profondeur les acceptent. Auto préfère ×2, puis ×4, puis Sans. Pour alléger le rendu, sélectionner Sans.
- **Halos lumineux** propose Normaux, Discrets (intensité divisée par deux) ou Désactivés (les trois passes de bloom sont évitées).

- **Classique** conserve les textures et les formes de la v0.2.3. Choisir ce niveau si la conduite manque de fluidité.
- **Détaillé · PBR** utilise un rendu à base physique. Le relief et la rugosité font varier les reflets selon la lumière et le point de vue. Les dimensions des appuis et des collisions restent identiques. Les ouvertures des palettes, les repères de prise, les couleurs des produits et les peintures personnalisées restent lisibles.

| Matière | Finition en mode Détaillé · PBR |
|---|---|
| Métal | Acier brossé et rayé sur les lames, vérins chromés et vernis sur la peinture de la carrosserie. Les pointes des fourches sont plus polies que leur base. Les dépôts dans les rayures atténuent les reflets métalliques. |
| Béton | En mode Enrichis, les deux allées latérales sont légèrement polies au passage des pneus. L’écartement correspond à celui du chariot. Le béton reste continu dans les extensions. |
| Bois | Planches de pin veinées avec nœuds, arêtes adoucies, têtes de clous et pieds en bois pressé plus sombre. |
| Plastique et caoutchouc | Grain fin des commandes, soufflets noirs des leviers, relief des pneus et des sangles teintées selon le produit. |
| Verre | Les reflets des baies hautes et des hublots changent avec l’angle de vue. Une couche translucide couvre les rétroviseurs et l’écran de bord en fonctionnement. |
| Carton | Kraft brun, cannelures, plis aux arêtes et ruban adhésif satiné sous l’étiquette. |

En mode Enrichis, le plafond est en panneaux mats. Les éclats de peinture sont réservés aux protections basses des rayonnages et aux butoirs de quai. Les fourches portent de fines stries longitudinales, la poussière suit la bande de roulement et les empreintes des sangles sur le couvercle sont alignées sur leur position.

Les murs latéraux conservent leur bardage autour des portes de 3,54 m de large. À E03, la porte des missions et celle des collectes occupent la même ouverture à tour de rôle. Les panneaux partagent les mêmes repères de texture dans tous les modes.

Les deux niveaux conservent les repères de circulation, les codes-barres et le sens de manutention. Les portes, les convoyeurs et les camions reprennent les finitions métalliques des quais.

La lumière chaude et la lumière d’appoint froide font ressortir les volumes. Les ombres portées suivent les mouvements des véhicules, des fourches et des charges. Une ombre de contact sous le chariot et au pied des palettes aide à apprécier le décollement de la charge. La vue de dépose conserve ses transparences et les lames restent visibles. En phase 2, le cadrage solaire couvre le dépôt agrandi jusqu’en haut des racks. Les empreintes suivent le braquage des pneus et la position des neuf pieds de chaque palette. Elles s’atténuent à la levée et s’arrêtent au bord des tablettes.

#### Benchmark automatique

Au menu principal, appuyer sur **F10** pour ouvrir le comparateur graphique. Le test proposé est **Prise et levée · Caméra initiale / optimisée**. Laisser **1 920 × 1 080**, **144 palettes seules**, rampes **Sans puis avec**, **15 s** et **1 fois** pour quatre mesures en 1 min 20 hors chargements. Pour chaque état des LED, la caméra initiale de la 8.0 passe en premier, suivie de la caméra optimisée de la 8.1. Les deux utilisent Ultra et la caméra est active à chaque image. La trajectoire, les hauteurs, le cadrage et la taille de l’incrustation sont identiques. Pour confirmer sur trois passages de 60 s, compter 13 min hors chargements.

Le tableau donne les FPS moyens, le P95, les FPS du 1 % le plus lent et les compteurs du retour vidéo. Le CSV ajoute **Rendu fourches**, **Appels fourches**, **Triangles fourches**, **JS fourches ms** et leurs trois écarts relatifs à la caméra initiale de la même paire. Ces médianes de la passe caméra sont comprises dans les totaux de l’image. La préparation commune avec la cabine est comptée une seule fois dans le total. La durée GPU couvre l’image entière. **Images > 20 ms %** est la proportion d’intervalles qui dépassent 20 ms. Les champs propres aux fourches restent vides hors levée.

Pour reproduire le bilan Windows de la phase 8, sélectionner **Bilan complet**, **1 920 × 1 080**, **2, 72 et 144 palettes**, rampes **Avec**, **15 s** et **1 fois**. Les 27 mesures prennent 9 min hors chargements, avec 5 s de chauffe par mesure. Laisser la fenêtre visible jusqu’à l’export CSV. La réduction de la fenêtre interrompt le test. Le bilan et les parcours au choix utilisent la caméra optimisée.

| Test de phase 8 | Comparaison par stock, résolution, état des rampes et passage | Mesures |
|---|---|---:|
| Prise et levée · 8.1 | Caméra 8.0 puis 8.1 en Ultra, même trajet en cabine | 2 |
| Bilan complet | Phase 0 puis Ultra en vue générale et en cabine, puis les cinq parcours en Ultra | 9 |
| Avant / après | Les deux vues fixes avec chacun des deux moteurs | 4 |
| Parcours au choix | Une scène ou les sept, en Ultra seul, avec les trois profils fixes ou avec les quatre profils | 1 à 28 |

La phase 0 utilise le moteur de `9e77418` avec son MSAA automatique. Ultra demande ×4. Les deux moteurs utilisent le même stock et le même cadrage dans le dépôt complet. Les écarts sur ces vues mesurent l’ensemble des changements graphiques. Pour isoler le coût d’un effet, utiliser les tests des phases précédentes. Les cinq parcours de rendu suivent une horloge de 15 s, répétée quatre fois pour une mesure de 60 s.

- En cabine, insertion puis levée d’une palette de A01 jusqu’au troisième niveau avec caméra des fourches.
- En suivi, retour de cette charge et dépose avec vue arrière automatique.
- En suivi, demi-tour entre les rangées C et D au nord.
- En cabine face à E03, mouvement de tête et coupure de la 4ᵉ à la 11ᵉ seconde.
- En suivi, deux chariots chargés avec gyrophares. Le second utilise le modèle LAN sans ouvrir de connexion. Il reste à tester le réseau entre deux PC.

F10 accepte 720p, 1080p ou **1080p puis 720p**, 2/72/144 palettes ou 144 seules, les rampes éteintes, allumées ou les deux à la suite, et un ou trois passages. Un seul CSV réunit la série. En mode Parcours, chaque profil est comparé à Ultra dans les mêmes conditions. Une mesure isolée laisse la référence et les écarts vides. Les tests qui incluent Personnalisé nécessitent d’abord un réglage personnel dans Options sur ce PC.

Les comparaisons de profils traversent le stock puis le quai avec gyrophare en vue générale et en cabine. Chaque groupe reprend Ultra comme référence, à scène, vue, nombre de palettes et état des rampes identiques. En 1080p avec 144 palettes seules, « Sans puis avec » et 15 s, les trois profils fixes prennent 8 min pour 24 mesures. Les quatre profils prennent 10 min 40 s pour 32 mesures.

| Test de phase 7 | 2, 72 et 144 palettes · 15 s · un état LED | 144 seules · 15 s · un état LED |
|---|---|---|
| Ultra / Équilibré / Économique | 36 mesures · 12 min | 12 mesures · 4 min |
| Les quatre profils | 48 mesures · 16 min | 16 mesures · 5 min 20 s |
| Ultra / Personnalisé | 24 mesures · 8 min | 8 mesures · 2 min 40 s |
| Phase 6 / SSAO / GTAO | 18 mesures · 6 min | 6 mesures · 2 min |
| Un effet isolé ou tous les effets réunis face à la phase 6 | 12 mesures · 4 min | 4 mesures · 1 min 20 s |
| Série complète | 72 mesures · 24 min | 24 mesures · 8 min |

Les durées affichées excluent les chargements. La série complète des effets de la 7.1 partage la référence entre les variantes d’une même scène. Sur le stock de référence, elle compare SSAO, GTAO, poussières, impacts, 12 pas, usure et tous les effets. La seconde scène active un gyrophare en rotation dans chaque variante et cadre le départ E02 en cabine. Elle compare la brume, l’ombre du gyrophare et tous les effets. Pour mesurer le coût des impacts, F10 simule toutes les 1,5 s une salve à la pointe d’une lame. La séquence alterne les deux lames et fait défiler bois, carton et métal. Elle ne modifie ni la physique ni les commandes.

Les cinq comparaisons antérieures sont conservées sans les effets expérimentaux. Modèles 5 / 6 compare Origine et GLB. Éclairage 4 / 5 compare Uniforme et Localisé avec les matériaux enrichis. Matériaux 3 / 4 conserve l’éclairage uniforme. Ces deux derniers protocoles utilisent les modèles d’origine. Actuel / ACES / AgX utilise le MSAA du PC. MSAA compare les niveaux disponibles au rendu sélectionné, en commençant par Sans. Ces cinq comparaisons imposent l’éclairage immersif, les ombres, les contacts de phase 2 et les halos normaux.

Garder le jeu visible. Échap annule. Masquer la fenêtre interrompt la série. Le tableau final et le CSV indiquent les FPS, les temps d’image médian, P95 et P99, les appels de dessin, les triangles et le temps JS de rendu, animation du parcours comprise. Le CSV inclut la version, la révision, la résolution et les effectifs par niveau de détail. La colonne Regroupées compte les palettes dessinées par instanciation. Vue, Mode, Modèles, Matériaux, Éclairage, Rampes LED et MSAA identifient chaque passage. Les colonnes Effet, Scène, Occlusion, Pas volumétriques, Poussières, Impacts, Brume quais, Ombres gyrophares, Usure protections et Gyrophare actif précisent la configuration mesurée. Le CSV indique la durée et les variations des FPS, du temps JS, des appels de dessin et des triangles en pourcentage par rapport au premier mode de chaque scène. Une baisse du temps JS ou GPU indique un gain.

À partir de la 7.2, **Profil** et **Référence** distinguent le passage et sa base de comparaison. **MSAA demandé** et **MSAA** distinguent la demande et le niveau effectif. Le CSV précise aussi le mode graphique, l’éclairage immersif, les ombres dynamiques, les contacts, les halos et les variations du P95 et du P99. Sans HDR, l’anticrénelage dépend du contexte WebGL. Un pourcentage négatif sur les temps indique une amélioration.

En phase 8, **Passage** numérote les répétitions. **Révision moteur** distingue le rendu d’origine de la révision du portable. **Images** compte les intervalles chronométrés, avec deux compteurs au-delà de 20 ms et de 1/30 s. **FPS du 1 % le plus lent** est l’inverse du temps moyen des 1 % d’intervalles les plus longs. **Préparation ms** couvre la mise en place jusqu’au premier dessin avant chauffe, chargement du moteur inclus quand il change. **Ouverture du menu ms** part du démarrage du processus Electron, hors extraction du portable, jusqu’au chargement du document principal. Mesurer séparément le démarrage à froid au chronomètre. Le CSV identifie les chariots, la caméra des fourches, la séquence de coupure et le matériel disponible localement (CPU, RAM, GPU, pilote et système). Ces informations restent sur ce PC jusqu’au partage du CSV.

Si le pilote propose `EXT_disjoint_timer_query_webgl2`, le test chronomètre le rendu GPU au plus une image sur six. La lecture est asynchrone. Les résultats perturbés ou encore en attente en fin de passage sont écartés. Le CSV donne la médiane en ms, son écart relatif et le nombre de mesures GPU. Sans mesure valide, le tableau affiche un tiret et le CSV laisse les temps et écarts GPU vides.

Les appels des ombres sont comptés séparément des appels des deux rétroviseurs. Ces deux sous-totaux sont inclus dans les appels de dessin. Les séries de phase 8 donnent la médiane des compteurs de passes et des effectifs par niveau de détail. Les anciennes séries conservent la dernière image. Les compteurs de passes et de contacts absents du moteur d’origine restent vides. La couverture compte les travées dont les huit coins du volume utile sont dans la carte solaire, avec un décompte séparé pour D. Les deux colonnes de contacts comptent les empreintes individuelles préparées avant visibilité caméra.

La scène s’exécute dans un document séparé qui ne charge aucune carrière. La simulation, les entrées de conduite et le réseau restent inactifs. La fermeture détruit le stock temporaire. Les poses des parcours sont prescrites. Vérifier séparément la physique, les collisions et la conduite. Les réglages de la partie restent intacts.

#### Comparateur interactif et essai manuel de la phase 3

En conduite avec éclairage immersif, **F7** partage la vue en trois bandes verticales (Actuel, ACES, AgX). Une nouvelle pression rétablit le rendu choisi. **F8** passe au choix suivant en plein écran et le mémorise sur le PC. **F9** mesure 60 secondes en plein écran, même à l’arrêt. Une nouvelle pression annule ou ferme le résultat. Garder la même vue et la même taille de fenêtre, sans ouvrir la pause ni la tablette.

Le panneau indique la résolution du canevas, les charges actives en fin de parcours, les FPS moyens, les temps d’image médian, P95 et P99, ainsi que les médianes des appels, des triangles et de la durée JavaScript de `draw()`. Cette dernière peut inclure des attentes du pilote. Le temps GPU isolé reste à relever séparément.

#### Éclairage immersif

L’option apparaît sous **Graphismes** dans les options de l’accueil et de la pause. Elle s’applique aux trois vues principales. Chaque PC mémorise son choix. En mode Classique, le réglage est grisé et reprend sa valeur précédente au retour en PBR.

- Les plafonniers, les feux de quai et les gyrophares produisent un halo progressif de **bloom émissif**. Une coupure électrique atténue l’éclairage du dépôt.
- Le **reflet planaire** suit le mouvement du chariot, des palettes et du décor sur le béton. L’angle de vue, le grain et l’usure du sol modifient sa netteté. Les lignes de circulation et les numéros restent au premier plan.
- La **lumière volumétrique** rend visibles les rayons qui traversent les vitres hautes. Quand un chariot porte une charge, le faisceau de son gyrophare tourne avec lui et prend la couleur choisie par le joueur. La structure des fenêtres découpe les taches de soleil au sol. Avec les ombres dynamiques, les rayonnages et les charges peuvent intercepter la lumière du jour.

Les rétroviseurs et la caméra des fourches gardent leurs propres images en direct. En cabine, **B** active ou masque la caméra si le chariot en est équipé. La 8.1 dessine la vignette à chaque image avant de retirer les lots de palettes et les groupes de rayonnages de la cabine. Elle réutilise les transformations et les niveaux de détail déjà calculés. Sa projection, le champ de vision de 76° et la résolution de 30 % de la largeur sur 27 % de la hauteur sont conservés. La charge portée et les palettes à moins de 3,5 m du chariot gardent leur géométrie complète. Les affichages de conduite et la tablette restent à l’écart du traitement de l’image.

### Gyrophare

Dès que les fourches prennent le poids d’un colis, le gyrophare du toit s’allume et effectue un tour en 1,2 seconde. Son faisceau éclaire successivement les surfaces proches. En vue extérieure, le halo s’intensifie lorsque le réflecteur passe face à la caméra. En cabine, la lumière réfléchie du propre chariot est atténuée et son halo est masqué pour préserver la visibilité. En LAN, le coéquipier voit le faisceau et le halo du chariot qui transporte le colis, dans les couleurs choisies par son conducteur.

La rotation continue à l’arrêt et aux trois hauteurs. Elle se fige pendant la pause en solo. Sélectionner **Porter** à vide laisse la lampe éteinte. Sélectionner **Déposer** en hauteur dans une allée la laisse allumée tant que les fourches soutiennent le colis. Elle s’éteint au transfert du poids sur un appui ou quand le carton se détache, même si la palette vide reste sur les fourches.

### Poste de conduite à la première personne

Une partie libre et une nouvelle carrière commencent à pied à l’accueil. **X** près de l’engin au garage fait monter en cabine. **Continuer** reprend en cabine si vous étiez au volant, ou à pied si vous aviez quitté le chariot en solo. Le joueur conserve sa vue après une pause et au passage au jour suivant. En LAN, chaque joueur choisit sa vue indépendamment du partenaire, en cabine comme à pied.

**Corps en cabine · 17.7.32.** Le personnage assis porte la même tenue qu’à pied. Les semelles reposent sur le plancher à 52 cm dans le repère du véhicule. Les deux mains se posent sur la jante ou suivent les poignées du timon pendant le braquage des deux engins compacts. Le combiné est relevé pour garder la jauge lisible. Le champ vertical de base passe de 72° à 80°. La caméra pivote autour du col et réduit le déport latéral quand le regard revient vers l’épaule opposée. La physique du chariot et la portée des commandes restent inchangées.

Le casque, la tête et les éléments remplacés par des prises de proximité gardent un calque distinct pour les ombres, les rétroviseurs et le reflet du sol. Le modèle complet revient en vue extérieure et pendant la chute. En LAN le partenaire conserve sa tenue indépendante. Aucun nouveau champ dans les sauvegardes ni dans le protocole 33.

En cabine, le siège, le volant, les montants, la grille de toit, le mât et les lames donnent des repères de conduite. Le volant suit les virages. L’écran de bord affiche la vitesse, le sens de marche, le mode et le niveau des fourches. Chaque rétroviseur montre en direct son côté de l’allée derrière le chariot.

Le regard suit progressivement la levée, l’accélération et les virages. Le déplacement de la souris oriente la caméra. Le réticule blanc reste au centre de la vue 3D, y compris si la fenêtre change de taille. Le recentrage se fait avec **C** ou le bouton central de la souris. Maintenir **←** ou **→** pour voir sur le côté du mât. **Q** et **D** restent les commandes de direction.

Le clic gauche reprend la commande **↑**, le clic droit reprend **↓**. Pour prendre une palette, engager les fourches et appuyer sur **Espace** avant de monter. Les clics de levée fonctionnent uniquement dans la scène en cabine, hors pause. Le jeu annule le menu contextuel du navigateur dans son interface. En cabine, utiliser **Échap** pour ouvrir la pause et libérer la souris. **Continuer** réactive la commande du regard. **V** rend le curseur en vue extérieure.

Le jeu demande le verrouillage du pointeur à l’entrée en cabine et à la reprise. La souris peut ainsi piloter le regard sans buter contre le bord de l’écran. La tablette et les vues extérieures rendent le curseur sans déclencher de pause, même lors d’un aller-retour rapide. Une perte imprévue du verrouillage en cabine met le jeu en pause. Si le navigateur refuse le verrouillage, le réticule reste centré et les mouvements sont lus dans les limites de la vue. Un clic dans la scène retente le verrouillage et conserve sa fonction de conduite.

Les étagères et la cabine restent visibles à la première personne, y compris au moment d’une dépose ou d’une expédition. Le joueur peut garder l’aide de visée **F**. Appuyer sur **V** pour revenir au suivi extérieur et retrouver les transitions automatiques.

### Vue arrière automatique à la dépose et à la reprise

Dans les vues extérieures, quand le chariot porte un colis face à une étagère, la caméra se place derrière lui en 0,48 s dès que le bord avant de la palette arrive à moins de 2 m de la façade. **Reprendre une palette sur une étagère avec Espace réactive cette vue**, même si le joueur recule déjà. Elle accompagne les petites corrections dans les deux sens et se déclenche à chaque nouvelle approche, aux trois niveaux.

La caméra suit l’axe des fourches en légère plongée. Elle élargit le cadre à mesure que la charge monte pour garder les roues et le carton dans l’image. Le carton porté apparaît à 28 % d’opacité avec un contour fin. Le chariot reste visible en transparence, plus discrètement au sol où la cabine se superpose à la palette. Les lames, les pieds de la palette, les repères et les colis voisins restent opaques. La jauge des sangles se décale vers le haut. Cette aide visuelle conserve les collisions, l’équilibre et la liberté de placement.

La vue précédente revient progressivement après la dépose, la perte du carton ou un changement de direction qui éloigne les fourches de la travée. En reculant avec le colis, elle revient quand le bord de la palette s’éloigne de plus de 2,55 m de la façade. Ce seuil distinct évite les changements répétés pendant les ajustements.

Depuis la vue de suivi, **V** pendant la manœuvre permet de voir l’entrepôt entier. Appuyer à nouveau pour entrer en cabine. Une pression supplémentaire retrouve le suivi et réactive l’aide si le chariot est toujours en position. Si on reste en vue générale, la prochaine approche chargée réactive la vue arrière. En cabine, le joueur conserve la première personne tant qu’il ne change pas de vue.

### Vue auxiliaire de prise

Lorsque le chariot masque la prise, une petite vue en plan orientée dans le sens de conduite montre la palette, ses pieds, les deux fourches et leur prolongement en pointillés. Elle apparaît à proximité d’une palette accessible et disparaît pendant le transport. **Ne pas ajouter de voyant rouge ou vert, d’alerte de contact avec un pied, de marqueur du centre de gravité ou de confirmation d’alignement.** La jauge de sangles au-dessus du carton a une fonction distincte.

## 5. Conduite et physique des charges

### Chariot et palettes

**Roues et direction.** Appuyer une fois sur **V** au démarrage pour observer le chariot de l’extérieur. Les rainures des pneus, les écrous des jantes et les deux traits de peinture sur chaque flanc permettent de suivre le roulement, y compris au ralenti. Les quatre roues tournent selon la distance réellement parcourue, inversent leur rotation en marche arrière et s’immobilisent en butée. En virage, les côtés gauche et droit parcourent des distances différentes. Pendant un pivot sur place, les deux côtés roulent en sens opposés.

Sur le transpalette électrique T18 et le gerbeur G16, **Q** tourne le guidon à gauche et **D** à droite. Les mains suivent les poignées jusqu’à 25° de chaque côté en cabine et en vue extérieure. Le partenaire voit le même geste en LAN. Les cinq autres véhicules gardent leur volant et le transpalette manuel son timon.

Seul l’essieu arrière est directeur. En avançant, pour tourner à droite, les roues arrière s’orientent vers la gauche. La roue intérieure braque davantage. Au relâchement, les roues et le guidon ou le volant reviennent progressivement au centre. En reculant, **Q** fait pivoter l’avant du chariot vers la droite et **D** vers la gauche. La commande de direction et les roues gardent le même braquage qu’en marche avant. Le sens de rotation suit la vitesse réelle, y compris pendant le freinage. En réaccélérant avec Z alors que le chariot recule encore, la rotation demandée en recul diminue progressivement à l’approche de zéro. L’inertie angulaire continue de décroître après l’inversion. Lors de l’essai à vide à 3,5 m/s en reculant, avec contre-braquage complet, le pivot résiduel après l’inversion passe d’environ 17° à 1,5°. À l’arrêt, le pivot libre conserve son sens habituel.

Le chariot accélère et freine progressivement. La charge réduit sa vitesse et sa capacité à tourner. Le mode précision facilite l’insertion. Le joueur doit pouvoir aller assez vite pour qu’un virage ou un freinage brusque mette une charge en danger.

| Paramètre | Valeur de référence |
|---|---|
| Masse du chariot | 2 800 kg |
| Vitesse maximale à vide | 5,025 m/s, soit environ 18,1 km/h |
| Mode précision | 0,75 m/s, soit 2,7 km/h |
| Vitesse angulaire maximale à vide | 1,75 rad/s, réduite à 0,42 rad/s en précision |
| Gravité | 9,81 m/s² |
| Masses des six modèles de charge | 740, 940, 650, 850, 1 020 et 780 kg |
| Hauteur du centre de gravité | De 0,69 à 0,92 m au-dessus de la base, avec des décalages horizontaux propres à chaque charge |
| Palette chargée | Empreinte de 1,40 × 1,40 m, hauteur totale de 1,38 m |
| Fourches | Deux lames de 1,36 m, espacées de 61 cm d’axe à axe |
| Levée | Force hydraulique de référence de 14 500 N, montée ralentie par la masse |
| Simulation | Pas fixe de 1/120 s, deux mises à jour de la levée par pas pour doubler sa cadence dans les deux sens |

La palette repose sur **neuf pieds disposés en carré de 3 × 3**. Chaque face présente deux grandes ouvertures entre trois pieds. L’approche est possible des quatre côtés. Un choc avec un pied ou le châssis transmet une impulsion, ralentit le chariot et peut déplacer un peu la palette. Le frottement freine ensuite le glissement. Une poussée prolongée reste lente. Pour déplacer efficacement une charge, il faut la porter.

Une palette immobile conserve son orientation quand le chariot tourne à proximité. Seul un contact physique ou son transport peut l’entraîner. Au levage, le jeu conserve la profondeur d’insertion, le décalage latéral et l’angle de la palette par rapport au chariot. À la dépose, elle reste là où le joueur l’a amenée.

### Dégager une palette près d’une étagère

Les montants, les butées de fond, les extrémités des rangées et les palettes voisines occupent les mêmes volumes de sécurité pendant la simulation libre et la reprise. En cas de chevauchement déjà présent, notamment dans une ancienne sauvegarde, le chariot peut glisser le long de la face de contact ou s’en écarter. Une collision de face reste bloquante.

Si la reprise est impossible, poser la charge, immobiliser le chariot à vide et sélectionner le carton par un clic ou avec **I** puis **N**. Choisir **Dégager** ou appuyer sur **R**. Vérifier la référence puis confirmer avec **R** ou annuler avec **I**. La commande est proposée pour les palettes stables proches des rayons. Une palette correctement rangée avec une approche droite libre se reprend normalement aux fourches.

Après confirmation, le jeu replace la palette au sol dans l’allée voisine en conservant son orientation, sa référence, sa commande, son état et son historique. Il cherche une place libre avec assez de recul pour enfiler les fourches par au moins une face. Le dégagement et la glissade tiennent compte des châssis, des fourches et des charges des deux joueurs. Si l’allée est encombrée, la palette reste en place et un message invite à libérer de l’espace. Le dépannage ne déclenche aucune livraison ni prime. Les chutes, les colis cassés et les convoyeurs restent hors de cette commande.

### Équilibre, chute et casse

- **Sur les fourches.** Le jeu mesure quelles portions des lames soutiennent le plateau. Une prise trop courte ou sur une seule lame peut faire pivoter la palette autour de son appui. La masse, le centre de gravité, la direction, le freinage et la hauteur influencent la réaction. La flexion des fourches est limitée et l’inclinaison du chariot est amortie pour éviter les oscillations brusques.
- **Sur une tablette.** La dépose reste possible même si un coin dépasse. Toute palette qui dépasse passe en simulation de corps rigide, même si elle est déjà comptée en stock. Les pieds, le plateau, le carton, les montants, les autres charges et les lames peuvent entrer en contact. Les fourches peuvent encore retenir l’ensemble jusqu’au retrait du chariot.
- **Au bord.** Un faible porte-à-faux peut rester stable. Deux charges au même endroit peuvent se comporter différemment selon leur centre de gravité. Une palette presque droite et accessible peut être reprise. Le jeu suit la zone touchée pendant le mouvement. Une palette droite et calme au niveau de la tablette pendant plus de 0,45 s sans appui des fourches revient au régime de collision normal, à sa position réelle.
- **Sur une autre charge.** Dans l’allée, descendre avec ↓ au-dessus du carton au sol. En mode Porter, les fourches s’arrêtent juste au-dessus de lui. Espace permet de poser la deuxième palette puis de la reprendre à cette hauteur. Après plus de 0,45 s de contact stable sans appui des fourches, **T** redevient disponible. La palette du dessus reste un corps physique et peut tomber si son support bouge. Le jeu revérifie l’appui après une reprise. Cet empilement n’est pas à lui seul un passage en stock. L’empilement arbitraire sur plusieurs hauteurs reste hors du périmètre testé.
- **Sangles.** La jauge indique le pourcentage restant. Le seuil est d’environ 17° pour tous les produits. Au-delà, la tension augmente avec l’angle et la durée. Le poids module cette usure de −8 % à +8 % autour de 900 kg. Les appuis et le centre de gravité influencent toujours l’équilibre. Redresser la charge à temps permet de récupérer de la marge. À zéro, le carton se détache. Un pied coincé sur le rebord peut ainsi laisser le carton suspendu jusqu’à la rupture.
- **Casse.** Une charge libre tombée d’un niveau supérieur peut aussi casser au contact du sol. Le compteur augmente une fois. Une bulle de BD avec un visage furieux 😡 apparaît et le colis cassé disparaît après environ 3,5 s. Si la palette vide reste sur les fourches après une rupture, **Espace** la libère.

### Points à préserver lors des essais

| Situation | Comportement attendu |
|---|---|
| Rotation sans contact près d’une palette au sol | La palette ne suit pas le chariot |
| Fourche qui touche un pied | Le chariot ralentit et la palette peut céder légèrement |
| Prise excentrée, puis dépose | Le décalage et l’angle restent visibles |
| Gauche-droite rapide au 2e étage | Le chariot s’incline progressivement, sans saut latéral |
| Espace en hauteur dans une allée | Le mode change, le niveau reste le même et la charge reste soutenue |
| Reprise sur étagère puis marche arrière en vue extérieure | La caméra suit le retrait, avec le chariot et le carton translucides, puis revient à la vue précédente dans l’allée |
| Reprise puis ↓ avant de sortir | La palette reste sur les fourches et la marche arrière reste disponible |
| Coin de palette qui frôle un montant en reculant | La charge et le chariot peuvent glisser ensemble le long de la face de contact sans modifier la prise |
| Palette bloquée de face contre un montant | Le chariot s’arrête et le message indique comment ouvrir la fiche pour demander un dégagement |
| Deux palettes dans une travée | On peut reprendre l’une sans déplacer sa voisine |
| Dépose au sol | Un coin qui touche la limite suffit. Une poussée qui laisse un écart retire le colis du stock |
| Dépose à la limite d’une tablette | Une palette en équilibre sur le bord compte en stock tant qu’elle reste en contact |
| Deux zones à égalité | Les deux numéros sont visibles dans la fiche et la tablette. Un léger décalage donne priorité à la zone la plus couverte |
| Dépose trop avancée | La palette peut tenir sur les lames, puis tomber au retrait |
| Dépose dans un emplacement déjà utilisé | Les volumes réels déterminent la place restante |
| Tablette ouverte en cours de service | La levée se poursuit, les quais fonctionnent et les échéances passent. À 18 h, le bilan suit le rappel du patron si la sortie a été oubliée |
| Pause pendant une levée en solo | La simulation reste figée jusqu’à la reprise |
| Menu AFK en LAN | La simulation continue pour les joueurs connectés |

## 6. Organisation du code et limites

Le jeu est distribué sous forme d’application Electron portable pour Windows. Son interface et sa simulation sont écrites en HTML et JavaScript. Le moteur d’affichage, les ressources et leurs licences sont livrés dans l’exécutable. Jouer ne demande aucune installation ni connexion Internet.

| Fichier ou fonction | Rôle |
|---|---|
| `public/musique/` | MP3 originaux fournis par le créateur du jeu, renommés `menu.mp3`, `jeu.mp3` et `bilan.mp3`, et boucle instrumentale originale `pause.mp3` créée avec Sound |
| `musicLoops`, `prepareLoop`, `setupMusic` | Points de boucle en secondes à recalibrer si les pistes changent, raccord stéréo, fondus et préférences |
| `public/sons.js` et [`scripts/sons.py`](scripts/sons.py) | Banque PCM intégrée au jeu et conversion des échantillons vers et depuis le format WAV |
| [`public/patron.js`](public/patron.js) | Appel de 18 h sur la tablette, lecture de la réplique et arrêt à la validation |
| `setupEffects`, `mixWarehouse`, `addTruckSound` | Lecture et mixage des sons de l’entrepôt, stéréo, distance et régime des moteurs |
| `public/index.html` | Interface, styles adaptatifs, canevas 3D, aide et menu |
| `desktop/main.cjs` | Ouverture en plein écran, raccourci F11, origine locale `quai07://jeu/` et profil de sauvegarde stable |
| `desktop/lan.cjs` et `desktop/preload.cjs` | Connexion TCP IPv4 et passerelle entre le réseau et la fenêtre du jeu |
| `public/manutention.js` et `public/missions.js` | Règles des missions, choix du créneau, charges internes, sélecteur F2, plan et guidage |
| `public/remorques.js` | Missions E03 et E04, tapis embarqués, répartition des charges, limites des remorques, ponts, éclairage, sons et plans de chargement |
| `public/gags.js` | Tirage à E01 et E02, coïncidence des arrivées, visibilité en cabine, matériaux PBR, tube pneumatique, bruitages et aperçu hors partie |
| `public/gags-gants.js`, `public/gags-animaux.js` et `public/gags-fantaisie.js` | Modèles articulés et animations des neuf autres scènes de traitement |
| `public/marchandises.js`, `public/charges-3d.js`, `public/essais-charges.js` et `public/tandem.js` | Charges spéciales, modèles, essais F1 et portage à deux |
| `public/planning.js` | Journées, missions et conditions de prime, groupage, calendrier des imprévus et contrôle des décisions |
| `public/paliers.js` | Programme sur 28 étapes, budget, engagements, primes et passage de palier |
| `public/paliers-ui.js` | Programme de la tablette, marge estimée, accès aux missions et suivi des sept objectifs |
| `public/carriere.js` | Besoins communs au bilan et à la boutique, prévision du lendemain, temps de carrière, comparaison locale et export CSV |
| `public/chariots.js` | Contacts entre chariots, impulsions, appuis sur les lames, chute libre, redressement et stationnement en LAN |
| `public/recharge.js` et `public/borne.js` | Branchement à pied, réserve, câble et trappe en 3D, affichage de la borne, rupture et réparation |
| `public/atelier.js` | Exercices à pied, outils, gestes, tours de film, missions, primes et échanges LAN |
| `public/controle.js` | Lecture, inspection et protections par référence |
| `public/transpalette.js` | Timon, roulement, collision, portage et dépose au sol |
| `public/interventions.js` | Armoire, volet E04, diagnostic et entretien des pompes |
| `public/casier.js` | Pavillon d’accueil, casiers, passage, mobilier et portée de l’interaction |
| `public/vestiaire.js` et `public/tenues.js` | Essayage 3D, nuancier, favoris, préférences et validation des apparences |
| `public/coupe.js`, `public/visages.js` et `public/scanettes.js` | Modèles des vêtements, chaussures, visages, coiffures et lecteurs |
| `public/cariste.js` | Modèles des caristes, animation corporelle et position des poignets |
| `public/gants.js` | Forme des mains, prises et textures PBR partagées entre les deux joueurs et les deux vues |
| `public/pieton.js` et `public/passages.js` | Descente et remontée, marche, caméras à pied et dégagement autour des obstacles |
| `desktop/server.cjs` et `desktop/admin.*` | Console, profils, fichiers, sécurité des fenêtres, zone de notification et pilotage du service |
| `public/dedie.js` | Horloge autonome, commandes du premier poste réseau, chef, reprise et pause |
| `public/bench-lan.js` | Mesure locale des deux modes, comparaison et export F10 |
| `public/salon.js` | Pseudos, portraits, état de préparation et admission par l’hôte |
| `public/lan.js` | Déplacements à deux, trois ou quatre, états partagés, étiquettes et gestion des reconnexions |
| `package.json` et `package-lock.json` | Version des outils et recette de compilation de l’exécutable |
| `.github/workflows/windows.yml` | Compilation, test et publication Windows après mise à jour de `main` |
| `public/accueil.webp` | Illustration du menu embarquée |
| `showScreen`, `navigateMenu`, `launch` | Navigation au clavier et à la souris, démarrage et reprise |
| `advanceClock`, `updateClock`, `closeDay` | Horloge de carrière, arrivages, affichage, clôture et passage au lendemain |
| `addPallet`, `replenish` | Création ou réemploi des modèles et affectation des colis aux quais libres |
| `products`, `renderSupply`, `basketTotals`, `arrivalOf` | Catalogue, achat et heure prévue de réception |
| `dayPlan`, `calls`, `reserveStock` | Calendrier et attribution des références disponibles par produit |
| `dispatchList`, `renderCalendar`, `renderStock` | Priorités par échéance, prévisions et inventaire |
| `shipment`, `issuedCount`, `assignShipment`, `attachTickets` | Identité des arrivages et impression des étiquettes sur les cartons |
| `setInspection`, `updateInspection`, `hitCarton`, `cycleTicket` | Fiche en jeu, sélection par clic ou au réticule, passage d’un colis au suivant |
| `captureCareer`, `restoreCareer`, `savePallet`, `restorePallet` | État du chariot et des marchandises, reconstruction des corps physiques et des liens entre palettes et quais |
| `readCareer`, `validCareer`, `saveCareer`, `writeCareer` | Lecture et vérification du format, écriture locale et reprise en mémoire si nécessaire |
| `public/jeu.js` | Scène, événements clavier, état du service, simulation et rendu |
| `public/matieres.js` | Matériaux PBR, génération des textures, éclairage indirect, géométries partagées et changement de niveau graphique |
| `public/modeles.js` et [public/modeles](public/modeles/SOURCES.md) | Chargement local du GLB, pivots, finitions, choix des modèles et niveaux de détail |
| `scripts/modeles_blender.py` | Construction des pièces et export reproductible du GLB dans Blender |
| `public/validation.js` | Plan des sept scènes de validation, poses des chariots, des charges et des caméras |
| `scripts/reference.cjs` | Extraction du moteur d’origine depuis le dépôt local avant compilation |
| `public/mesures.js` | Mesure F9, séries F10, requêtes GPU et export CSV |
| `public/transitions.js` | Parcours court et attribution des ralentissements à l’action d’origine |
| `public/preparation.js` | Préparation de la cour et des variantes de rendu sur le contexte WebGL du joueur |
| `public/impacts.js` | Localisation des contacts, matières et textures des éclats |
| `public/effets.js` | Profils graphiques, choix du MSAA, préréglages des effets, occlusion ambiante, usure par instance et particules |
| `public/eclairage.js` | Éclairage localisé, sondes HDR, reflet du sol, bloom, diffusion volumétrique et composition de la vue principale |
| `public/three.min.js` et `public/three.LICENSE` | Rendu WebGL, projection orthographique et caméras en perspective |
| `public/cannon.min.js` et `public/cannon.LICENSE` | Version locale de cannon-es 0.20.0 pour les charges libres |
| `buildFinishes`, `material`, `panelBox`, `contactPatch` | Textures locales, matériaux, arêtes arrondies et ombres de contact |
| `animateBeacon`, `lightBeacon`, `drawHalo` | Rotation solidaire du toit au pas de simulation, éclairage selon la charge et la caméra, halo extérieur |
| `roadWheel`, `animateWheels` | Roulement des quatre pneus, braquage arrière et volant partagé entre les vues |
| `buildRow`, `receivingDock`, `replenish`, `unload` | Géométrie des rangées, quais de réception et cycle des convoyeurs |
| `shippingDock`, `processingLine`, `semiTrailer`, `startShipment`, `dispatch`, `resetExit` | Portails, couloirs de traitement, camions et cycle indépendant de chaque expédition |
| `orderInfo`, `recordOutcome`, `renderOrders`, `incidentsFor` | Commandes, départs et casses par référence, affichage de la tablette et journal |
| `closingOrders`, `renderReport` | Décompte des reports et des commandes, présentation du bilan |
| `equipment`, `showCatalog`, `reviewPurchase`, `canBuy` | Catalogue, prix, vérification du budget et confirmation |
| `purchases`, `syncEquipment`, `multiplier` | Pièces achetées, affichage des éléments 3D et réglages de conduite |
| `statement`, `updateCash`, `renderFinance` | Reconstitution des comptes par jour, solde en conduite et relevé de la tablette |
| `recoveryRow`, `recoverySpot`, `recoverPallet` | Dépannage sur confirmation, recherche d’une zone accessible dans l’allée |
| `drive`, `move`, `obstructs`, `hits`, `slide`, `slideAlongPost` | Conduite, collisions, impulsions et frottement |
| `coverage`, `baysFor`, `locateStock`, `bayLabel` | Contact aux trois niveaux, comparaison des surfaces, double affichage en cas d’égalité et historique de rangement |
| `handle`, `advanceLift`, `support`, `lower` | Commandes de hauteur, appuis, prise et dépose |
| `balance`, `tip`, `settle`, `pose` | Équilibre sur les fourches et mouvements amortis |
| `freePallet`, `stepLoose`, `splitLoad` | Simulation des charges en équilibre précaire et séparation du carton |
| `strain`, `rupture`, `fall`, `recycle` | Sangles, chute en transport et remise en circulation |
| `trackPlacement`, `placeCamera`, `resetPlacementView` | Vue arrière en approche et au retrait, transparence du chariot et du carton, retour à la vue précédente |
| `renderDriver`, `moveHead`, `updateDial`, `buildHall` | Caméra au siège, mouvements du regard, instruments, rétroviseurs et intérieur du hangar |
| `frame`, `simulate`, `update`, `draw`, `drawGuide` | Temps, logique, interface, caméra et vue des fourches |

**Repères techniques.** X et Z forment le sol, Y est la verticale. Les distances sont en mètres et les angles en radians. Les rayonnages A, B et C sont centrés en Z à −6,60, −18,60 et −30,60 m. Pour changer la largeur des travées, conserver le lien entre `spacing`, `rowHalfWidth`, `aisleX`, `sideWall`, `dockX`, les obstacles physiques et le cadrage.

**Rendu.** Les textures de base sont générées au démarrage avec une graine fixe. Le premier passage en **Détaillé · PBR** construit une bibliothèque locale de matières. La carte de couleur est en sRGB. Les normales et les trois canaux de la texture ORM sont en espace linéaire. Le rouge code l’occlusion des creux, le vert la rugosité, le bleu la métallicité. Le béton associe un grain fin répété à une carte d’usure couvrant toute la dalle.

Les surfaces du décor et des véhicules utilisent `MeshStandardMaterial`. Le verre et la peinture vernie utilisent `MeshPhysicalMaterial` pour l’indice de réfraction du verre et la couche de vernis. Le mode Uniforme filtre une représentation fixe du hangar avec `PMREMGenerator`. En mode Localisé, les surfaces réfléchissantes passent progressivement entre trois sondes HDR du dépôt vide (allées, quais, annexe), filtrées à l’avance pour les différents degrés de rugosité. Le [fichier embarqué](public/pbr/SOURCES.md) inclut les états avec et sans courant. Ces reflets statiques ne suivent pas les charges mobiles. Le béton conserve son reflet planaire optimisé.

Une carte de 256 × 416 texels commune aux modules sépare le jour, les plafonniers, les rampes LED et l’abri des rayonnages. Elle est précalculée à la première utilisation de chaque plan à deux, trois ou quatre rangées. Des UV dédiées raccordent les trois dalles. Les objets mobiles et le stock instancié échantillonnent la carte à leur position dans le dépôt. Les changements de courant et d’équipement ne demandent aucun recalcul de cette carte. Les rétroviseurs gardent leurs propres vues en direct. Les étiquettes, les écrans et les repères restent lisibles indépendamment de l’éclairage.

Les petites pièces sont regroupées par matière et les palettes réutilisent les mêmes géométries. Chaque matériau PBR partage les couleurs éditables du matériau Classique. Les changements de rendu conservent la transparence de dépose et l’état du gyrophare. Le retour au mode Classique libère les textures, les géométries et l’environnement filtré propres au mode Détaillé sur la carte graphique. Le premier reflet du sol peut aussi charger des éléments permanents du décor hors du champ principal, dont l’armoire Énergie 07. Ces géométries restent disponibles pour les vues suivantes. Les modèles et les textures sources restent en mémoire centrale pour le prochain changement. La préférence locale `quai07.graphics` conserve les valeurs `classic` et `detailed` de la v0.2.4.

**Modèles 3D en essai.** Le [chargeur local](public/modeles/SOURCES.md) utilise le même Three.js r160 que le jeu. Les pièces GLB remplacent les pièces d’origine sur les pivots du volant, du mât, des glissières et des fourches. La course des vérins suit l’étage intermédiaire. Les tiges chromées, les flexibles et les chaînes dégagent l’axe de visée. L’écran du tableau de bord et les deux miroirs restent animés en direct. Les deux lames mesurent toujours 1,36 × 0,08 × 0,115 m, avec un dessus horizontal et une pointe affinée par-dessous. La cabine peut s’effacer à la dépose et les lames restent opaques.

La vue générale et le chariot LAN situé à plus de huit mètres utilisent les variantes simplifiées. Les sabots des rayonnages, agrafes et habillages de luminaires sont instanciés à proximité. Les poignées suivent les portes de départ. Le reflet du béton et les rétroviseurs omettent les petites pièces. Si le GLB est illisible, la version d’origine reste jouable. Aucun fichier de carrière ni message réseau ne contient ces maillages.

**Niveaux de détail du stock en essai.** La vue principale estime la largeur en pixels à partir de la projection et de la profondeur en cabine ou du zoom en vue orthographique. Les seuils de retour sont distincts (42/54 et 122/150 pixels). Les neuf pieds, les passages de fourches, les étiquettes et les sangles sont conservés. Le niveau intermédiaire suggère les clous par texture sur sept planches. À distance, le dessus devient un plateau. Une charge sélectionnée ou en dépose, un colis en mouvement ou un chariot à moins de 3,5 m imposent le détail complet. Les formes temporaires sont retirées après le rendu, y compris sur erreur. Le réseau, les collisions, les sauvegardes et les caméras secondaires ne changent pas.

**Renforts à distance.** À partir de 7 m et en vue générale, les protections au repos partagent un maillage par forme de charge et par protection. Les bandes suivent les points d’ancrage du produit. Le film conserve sa silhouette avec des angles simplifiés. Le rapprochement rétablit les plis et le relief du textile, puis les tendeurs à moins de 5 m. Le geste de pose et les oscillations de la charge conservent leur animation. La pose du film actualise aussi la position des étiquettes dans les lots de la travée. [Le test de visibilité](tests/renforts.py) couvre les changements de distance, le réemploi des supports et un entrepôt de 144 cartons.

**Reflet du stock validé.** Pendant la passe du béton seulement, `prepareStockMirror` remplace chaque charge stable en travée par deux volumes réutilisés, avec les matériaux courants du bois et du carton. Le modèle complet reste visible à moins de 3,5 m de chaque chariot, en manipulation, en chute ou en transparence. La passe restaure la scène même en cas d’exception. La physique et le format des sauvegardes restent inchangés.

**Éclairage immersif.** Le réglage local `quai07.immersive` conserve `on` ou `off`. Le rendu demande WebGL 2 et `EXT_color_buffer_float`. Une caméra symétrique par rapport à la surface du béton rend les silhouettes opaques avec leurs couleurs et leur émission, sans calculer une seconde fois les matériaux PBR. La texture du reflet est limitée à 640 × 480. Le matériau du béton utilise sa normale et sa rugosité pour la filtrer. La peinture au sol conserve son propre matériau.

La vue principale est calculée en HDR linéaire. Les zones très lumineuses alimentent trois niveaux de flou. La diffusion dans l’air est évaluée au tiers de la largeur et de la hauteur, le long de chaque rayon jusqu’à la première surface visible. Elle tient compte des extensions du hangar, de la direction du soleil, de la carte d’ombres si elle est active et des deux gyrophares en LAN. La composition tient compte de la profondeur pour préserver les contours du mât. La désactivation de l’option libère les cibles de rendu et les programmes associés.

Les pictogrammes de la tablette et de la scène partagent le même dessin vectoriel. Chaque colis réutilise une texture de 384 × 256 pixels sur toutes ses étiquettes. À chaque affectation, y compris après réemploi du modèle ou reprise de la carrière, le jeu réimprime le bandeau et les données du colis. Le changement de version de cette texture actualise aussi les étiquettes regroupées des travées éloignées. Les codes internes restent les clés du catalogue, des achats et des sauvegardes.

La carte d’ombres de 2 048 × 2 048 est calculée une fois par image et partagée avec les deux rétroviseurs. Le moteur utilise WebGL avec accélération graphique pour la fluidité. Les étiquettes des rayonnages gardent leur transparence indépendamment des textures opaques des structures.

**Gags des tapis.** Chaque couloir possède sa propre paroi PBR fixe. Le menu G utilise une copie indépendante du même décor. Les panneaux et les bandes lumineuses identiques sont regroupés par géométrie et matériau. Les textures procédurales de couleur, de normales et de rugosité sont partagées par finition. Seul le rendu principal en cabine applique la pose animée au modèle du colis, puis rétablit sa transformation. La physique conserve la trajectoire du tapis. Le champ facultatif `exits[].gag` contient l’identifiant de la scène en cours. Lors de la reprise d’une ancienne sauvegarde, le jeu tire un gag pour chaque palette déjà en transit sur E01 ou E02. La préférence locale `quai07.tunnelGags` reste indépendante de la carrière.

**Animation du train roulant.** À chaque pas de simulation, `drive` mesure la translation longitudinale et la variation du cap après résolution des contacts. `animateWheels` en déduit la rotation de chaque roue avec un rayon de 33 cm et une voie de 1,14 m. L’empattement de 1,42 m sert à différencier les angles de braquage. Cette représentation visuelle ne simule pas le glissement individuel de chaque pneu.

**Commandes des fourches.** `fork.base` indique la hauteur du niveau choisi, `fork.carry` le mode, `fork.target` leur combinaison et `lift` la position physique en cours. `updateForkMeters` actualise les deux afficheurs.

**États à distinguer.** `cargo` désigne la palette portée. Après une reprise, `cargo.withdrawing` conserve le guidage de sortie jusqu’au dégagement de la palette et des lames, indépendamment de la caméra. `p.bay` identifie la première travée retenue et `p.tiedBay` la seconde en cas d’égalité. À la reprise, le jeu recalcule les deux à partir de la pose sans changer le format de sauvegarde. `p.tier` désigne le niveau et `p.stored` le fait d’avoir déjà été rangé. La pose en rayon reste facultative. Une demande client est requise pour le paiement en carrière. `p.destination` désigne un départ en attente, `p.outbound` le quai qui a réservé la palette et `p.shipped` la livraison comptabilisée pendant le transfert ou au départ du camion. `p.loose` désigne une charge confiée à la simulation physique libre et `p.fall` la chute du carton détaché pendant le transport.

**Format de sauvegarde.** Une entrée JSON par mode dans `localStorage` sous `quai07.career` ou `quai07.lanCareer` (formats 10 et 11), avec copies `.previous`, `.beforeRestore`, `.closing`, `.yesterday` et `.archive`. Les champs facultatifs de campagne conservent le nombre de commandes sous contrat à livrer, les acomptes, le solde payé et le redressement. Les réservations gardent toutes les références attribuées, y compris les échecs. Seules les références encore utilisables ou livrées au bon quai comptent pour la quantité. `shift` conserve le jour, le temps de jeu écoulé depuis 8 h en millisecondes et le nombre de colis en attente. La reprise d’une ancienne partie de version 1 la place au jour 1 à 9 h avec les deux colis de la mission initiale et le troisième en attente. Pour les versions 1 et 2, le jeu attribue des références distinctes aux colis déjà présents. Leur ordre historique exact ne figurait pas dans ces anciennes données. La version 4 ajoute `outcomes`, qui conserve pour chaque référence expédiée ou cassée le jour, l’heure et le quai réel (absent en cas de casse). À la conversion, `legacyThrough` retient le dernier numéro déjà attribué. Les références dont le sort ne peut pas être reconstitué affichent « Historique indisponible ». Les colis encore présents restent suivis. La version 5 ajoute `economyStart`, le premier jour comptabilisé. Pour une ancienne sauvegarde, le calcul commence au jour en cours avec ses événements connus, ou le lendemain si le dépôt est déjà fermé. Les journées antérieures restent consultables sans frais rétroactifs. La version 6 ajoute `purchases`, avec identifiant, prix et jour de chaque installation. Les anciennes sauvegardes démarrent sans équipement supplémentaire. La version 7 ajoute `shift.flowDay`, le premier jour du planning horaire. Les anciennes commandes, y compris les références en attente, gardent leurs tarifs et leur échéance. Le champ `sorted` mémorise le contrôle de rangement sur la palette, puis sur l’événement final.

La version 8 ajoute `shift.stockDay`, premier jour avec réserve, et `reservations`, les références effectivement réservées pour chaque demande ouverte, y compris les demandes non satisfaites. Une ancienne journée entamée se termine selon ses horaires. Le nouveau calendrier commence à l’ouverture suivante ou immédiatement à 8 h. Les anciens lots de trois et les paires horaires restent identifiables, y compris dans la file. La conversion est enregistrée à la reprise. Sauvegarder les données de simulation et les identifiants des objets. Reconstruire les références après `reset()`. Pour chaque nouvelle mécanique, étendre la capture, la validation et la restauration. Prévoir des valeurs par défaut ou une migration pour les anciennes parties et compléter le test de reprise.

La version 9 ajoute `shift.supply`. Le champ `base` conserve les références dues avant conversion, y compris les palettes en file. Chaque entrée de `lots` associe première référence, produit, quantité, prix, jour et heure d’achat. Les anciens lots restent gratuits et les futures entrées automatiques de la version 8 sont annulées. Les contrats plus anciens gardent leur calendrier jusqu’au passage au stock. La reprise recalcule les arrivées et les soldes à partir du journal. Un panier non validé n’est pas enregistré. Le champ facultatif `handledIncidents` conserve les références d’incidents traités, y compris depuis le bilan. Les sauvegardes dépourvues de ce champ reprennent avec tous leurs incidents à traiter.

Les champs facultatifs `sideShift` et `mastTilt` conservent le déport et l’inclinaison de chaque chariot, y compris pour un invité LAN. Leur valeur par défaut est zéro dans les sauvegardes antérieures.

**Clôture.** Le bilan est reconstruit avec les données de sauvegarde existantes, sans changement de format. Les catégories des écritures permettent de totaliser les opérations sans analyser leurs libellés. Si une seule mise à jour de l’horloge traverse plusieurs arrivages, `advanceClock` met tous les lots en attente avant que `replenish` attribue les premières références. Les colis en cours de déchargement ont déjà une référence, même avant d’être actifs au sol.

**Comptabilité.** `statement(day)` reconstitue le solde et les deux indicateurs à partir des événements, des journées clôturées et des achats effectués jusqu’au jour consulté. Le résultat du jour est dans `net`, le montant investi dans `spent` et la variation de trésorerie vaut `net - spent`. Aucun versement à répéter lors d’une reprise. Les montants sont en euros entiers et la réputation en centièmes d’étoile. Avant de modifier les tarifs, prévoir un barème versionné ou figer les anciens montants pour éviter de modifier les résultats passés.

**Synchronisation LAN · étape 16.** L’hôte résout les mouvements des deux pilotes à 120 Hz et transmet les positions à une cadence cible de 30 envois par seconde en mouvement. Il envoie aussi la hauteur et l’orientation du châssis par quaternion. Si le navigateur tarde à demander une image, l’hôte continue à calculer la simulation et les échanges, sans demander un rendu supplémentaire. Il regroupe les mises à jour de la scène et du tableau de bord lors du rattrapage. Les sauvegardes périodiques utilisent les temps libres, avec une attente maximale de 250 ms avant de lancer l’écriture. Les achats, les déconnexions et la clôture gardent une sauvegarde immédiate.

**Protocole 10.** À la connexion, au changement de jour ou après une rupture de séquence, l’hôte envoie le stock et le journal complets. Ensuite il transmet les changements numérotés des palettes, des achats, des réservations, des résultats et des incidents traités. Le numéro de modèle sert à retrouver une palette même si sa référence change. Les colis détachés gardent leur propre position et leur orientation. Les sons ont leur propre numéro. L’invité confirme le dernier état appliqué. Après trois états courants en attente de confirmation, l’hôte poursuit le jeu et reprend les envois à la position la plus récente dès que l’invité répond.

**Affichage de l’invité.** L’interpolation utilise les horodatages de l’hôte, avec environ 37 ms de recul et cinq états au maximum. Les roues, le mât, les deux véhicules et les charges utilisent la même horloge. Les changements de prise, les grandes corrections de position et les reprises après interruption réinitialisent ce calcul. Les contacts et le règlement des commandes restent sur l’hôte.

**Identité des colis.** `p.id` est le numéro du modèle 3D réutilisable. `p.bill.ref` est la référence unique du colis pendant une carrière. `issuedCount` compte les arrivages planifiés depuis le jour 1 et en déduit les colis encore en attente. Le numéro donne le produit et le jour du lot. En réserve, `p.bill.client`, `dock`, `code` et `due` sont nuls. La réservation ajoute la destination et l’échéance. Le jour du lot est `received`, celui de la demande `day` et celui de l’échéance `dueDay`. `p.destination` et `p.outbound` restent liés à la manœuvre réelle. Les données de la fiche sont sauvegardées et vérifiées avant de reconstruire les étiquettes.

Le champ facultatif `recharge` conserve la fiche en main, la position du chariot au branchement ou la rupture. La référence du profil invité reste dans la sauvegarde de l’hôte en cas d’arrachement. Les deux postes reçoivent uniquement l’état de la borne et l’indication de présence du véhicule concerné. Sans ce champ, une ancienne partie reprend avec la fiche rangée.

Le champ facultatif `shift.paliers` identifie une carrière progressive. Il conserve le rythme (`seconds`) et le journal quotidien (`days`). Chaque ligne mémorise l’étape et les reports. Selon la situation, elle conserve aussi le geste acquis, la consolidation et le temps réservé à une mission en cours. Les projections n’ajoutent aucune ligne au journal. Une sauvegarde sans ce champ garde son calendrier historique. L’hôte transmet le programme aux deux joueurs.

Les champs facultatifs `shift.contracts`, `shift.energy`, `shift.operationsDay` et `shift.damagedReceipt` conservent les décisions, la charge et la position dans le cycle des imprévus. La version 10 distingue la rangée C héritée des achats de C et D. Les anciennes carrières conservent C sans mouvement de trésorerie et retrouvent D si elle avait été achetée. La reprise rouvre les rangées et replace les quais avant de restaurer les palettes.

**Intégrité et durée des sauvegardes en v0.2.2.** Le champ facultatif `companyId` identifie une entreprise, indépendamment des identifiants des pilotes. Les anciennes parties reçoivent un identifiant dès l’import ou la restauration, ou à la première reprise pour une partie locale. Pour chaque référence émise après `legacyThrough`, le jeu doit retrouver une palette présente ou en cours de réception, ou un résultat unique de livraison ou de casse. Une remorque encore visible après le paiement et un carton cassé en train de disparaître restent liés à leur résultat. Une copie incohérente est refusée avant le remplacement de la partie.

Les lectures et les imports vérifient tout le journal. Pendant le service, le jeu réutilise les correspondances déjà vérifiées lorsque le calendrier, les références émises, les commandes ouvertes, les réservations, les résultats et les incidents traités sont inchangés. Chaque écriture contrôle encore la scène, les charges et le stock. Les numéros de lot et les dernières arrivées sont retrouvés par recherche dichotomique. Un achat en transit est contrôlé à l’écriture. Il ne modifie les correspondances avec les livraisons qu’à la réception. Le calcul du solde conserve les revenus, la réputation, l’expérience et les primes en cours des jours clos à partir de 256 résultats. Les achats, les équipements, le loyer et les mouvements du jour sont calculés séparément. La liste des reports et les compteurs de campagne sont recalculés après les mouvements qui les modifient. Une reprise ou une nouvelle synchronisation LAN reconstruit ces calculs. Le jeu contrôle que la copie locale n’a pas changé avant de la remplacer.

Dès que le journal atteint 256 lots achetés ou 256 résultats, le format local 11 remplace les noms répétés des champs par des colonnes ordonnées dans chaque ligne du journal. Chaque copie contient tout le nécessaire pour la reprendre. Le jeu rétablit les champs avant de vérifier les données. Le bouton **Exporter** crée un fichier JSON au format 10 avec ses champs nommés. Pour revenir à la v0.2.0, exporter la carrière depuis la v0.2.2 puis importer ce fichier dans la v0.2.0, qui ne lit pas le format compact.

**Portée du prototype.** La simulation combine une conduite et des appuis calculés par le jeu avec des corps rigides pour les dépôts instables. Le renversement complet concerne le chariot qui perd son appui sur les fourches du partenaire en LAN. Les contacts entre véhicules utilisent des volumes distincts aux dimensions du châssis, des roues, du mât et des deux lames. Les petits accessoires et les arrondis décoratifs restent approximatifs. Le jeu propose un service libre et des journées de carrière successives. Les modèles des palettes sont réutilisés après expédition. Le jeu peut gérer jusqu’à 176 palettes simultanées, avec 72 places en rayon au départ et 144 après les deux agrandissements. Au-delà de la capacité physique, les arrivages restent dans la file. Ce guide détaille aussi la [campagne et ses récompenses](#campagne-et-récompenses) et le [multijoueur LAN](#multijoueur-lan).

## 7. Lancer, vérifier et partager

### Lancer et compiler depuis le dépôt

Installer Node.js 24 et Git. Utiliser un clone contenant la révision `9e77418`. Le lancement, les tests npm du jeu et du bureau et la compilation préparent `public/phase0` avec `node scripts/reference.cjs`. Pour lancer directement les scripts Python de phase 8, préparer d’abord ce dossier. Le portable contient déjà les deux moteurs et fonctionne hors ligne sans Git.

```sh
npm ci
npm start
```

Les deux compilations Windows utilisent la version de `package.json`. Les fichiers sont portables et non signés.

| Commande | Exécutable local |
|---|---|
| `npm run build:windows` | `dist/Quai-07-Client-v0.9.16-Windows-x64.exe` |
| `npm run build:server` | `dist/serveur/Quai-07-Serveur-v0.9.16-Windows-x64.exe` |

Pour la prochaine mise à jour jouable, choisir le numéro dans [l’historique](docs/VERSIONS.md), puis mettre à jour `package.json`, les deux entrées de version du projet dans `package-lock.json` et la balise `quai-version` de `public/index.html`. La préparation des deux compilations s’arrête si les valeurs diffèrent. Exécuter `npm run test:desktop` et `npm run test:server` pour contrôler l’affichage dans le client et la console. Mettre à jour le guide et les feuilles de route. Actualiser les liens directs et les exemples de noms de fichiers du client et du serveur dans le guide, le README et la feuille de route.

Le serveur charge directement `scripts/build-serveur.cjs` comme fichier de configuration. Ce fichier reprend déjà les réglages du client. Une seconde fusion avec `package.json` demanderait deux copies simultanées de `quai-07.ico` sous Windows. Vérifiez la présence de cette icône à côté de `app.asar` dans les deux dossiers `win-unpacked/resources`.

### Vérifier une modification

Pour la 0.9.16, tester les deux accès depuis la tablette en campagne solo et LAN. Vérifier l’absence du bandeau et l’inactivité de **Y** et de **Maj + Y** pendant le jeu, puis de **Y** dans le dialogue de cour. Repasser en mode libre pour vérifier le bouton en vue extérieure, le raccourci et l’atelier. Lancer `python3 scripts/test_game.py exercices_ui boutique_tri importations paliers_ui paliers_activites contrats_cour plateaux_cour pause_interface progression exercices_vehicules` et `node tests/lan.cjs --cour`.

Pour le plein écran de la 0.9.15, lancer le jeu et vérifier que le menu principal occupe tout l’écran. Passer en mode fenêtré avec **F11**, puis revenir au plein écran. Fermer le jeu en mode fenêtré et le relancer. Il doit de nouveau occuper tout l’écran. Sur le même poste, vérifier que la console du serveur reste en fenêtre.

Pour contrôler le doublage de la 0.9.14, lancer `python3 scripts/test_game.py patron doublage musique son_hors_ligne pointage bilan journees`. Vérifier une fermeture avec et sans sortie, la dernière image à 18 h, le retour au bilan, la reprise et J+1. En réseau, un seul des deux joueurs badge à 17 h 30. Vérifier que seul l’autre reçoit l’appel et que le responsable peut lancer J+1. Écouter la phrase jusqu’au bout, puis tester une validation pendant la réplique. Refaire le test avec les bruitages à 0 % pour vérifier que la bulle reste lisible et le bilan accessible.

Pour la 0.9.12, lancer `python3 scripts/test_game.py angles_accueil accueil garage cour hitbox_cour pieton porte_mobile vestiaire`. Les [252 sondes](tests/angles_accueil.py) vérifient la position et la couleur des surfaces aux quatre angles, ainsi que l’absence de faces superposées. À pied, longer la façade en regardant les plinthes de biais, puis contrôler les appuis et les bandeaux depuis le parking et le vestiaire.

Pour la 0.9.11, vérifier que les boutons de droite ont disparu de l’accueil, que **F1** et **F2** y sont inactifs et que **G** et **F10** restent utilisables. Ouvrir **Mode libre → Échap** et choisir chaque tutoriel. Essayer aussi les deux touches en jeu. Fermer sans démarrer, puis lancer un exercice. Vérifier la sauvegarde de carrière et l’accès réservé à l’hôte en LAN classique. En carrière, vérifier que les commandes passent toujours par la tablette.

Pour la 0.9.10, vérifier l’absence des compteurs au centre en haut de l’écran et du bouton **Recommencer** en bas à droite. Ouvrir **Échap** en solo, consulter une catégorie de touches, puis rechercher un outil dans le manuel. Vérifier la navigation de **Continuer** à la dernière option avec **↑**. En carrière, choisir **Recommencer** et annuler la confirmation d’archivage. Vérifier que la simulation reste arrêtée jusqu’à la reprise. Modifier le volume musical et activer la sourdine pendant la boucle. En LAN, vérifier sur le poste d’un collègue que l’horloge et les mouvements continuent pendant l’absence du joueur.

Pour la tablette 0.9.9, comparer les dimensions des onglets à une même résolution, y compris avec un panier vide puis rempli. Ajouter des cartons et une charge spéciale. Filtrer un produit et essayer les deux sens de tri. Dans **Panier**, changer une quantité et comparer chaque montant au prix unitaire multiplié par la quantité, puis vérifier leur somme. Contrôler le jour et l’heure annoncés avant et après le passage au lendemain, puis confirmer depuis le panier.

Vérifier la disponibilité du bloc de fonte avant et après acquisition du D50. Depuis la boutique, ouvrir **Conteneurs** puis faire un aller-retour avec **Retour boutique** puis **Échap**. Vérifier les quantités, le filtre et le tri. Passer en service libre, ouvrir la cour avec **Y** et vérifier le retour au jeu. Comparer les onglets disponibles en carrière et en mode libre solo.

Pour les pictogrammes de la 0.9.7, relever le dessin et la référence dans **Commandes**. Comparer le stock, le rappel en conduite et l’étiquette du même colis. Vérifier un carton filmé, un demi-lot et une bobine en mouvement. Contrôler le bandeau après réservation d’un colis en stock, à distance dans une travée, puis après reprise de la sauvegarde. Sur une même palette réutilisée, vérifier que le dessin précédent a disparu.

Pour le journal 0.9.6, lancer `python3 scripts/test_game.py commandes_jour etat_prix`. Comparer la commande 0045 à la vente de 171 € et à la prime de ponctualité dans **Finances**. Vérifier également les versements partiels, les retenues pour retard et la reprise d’une ancienne carrière.

Pour lancer les contrôles de publication de la 0.9.16, lancez `node scripts/reference.cjs` puis `python3 scripts/test_game.py`. En carrière, faites pointer chaque opérateur présent avant de tester les livraisons. Une commande du jour est disponible au pointage. Le rangement en rayon passe par `locateStock` pour enregistrer la prime. Dans les tests de rendu, déclarez le chariot distant dans le créneau du joueur concerné avant de vérifier son éclairage ou sa géométrie.

Pour les vitesses 17.7.28, lancer `python3 scripts/test_game.py vitesses energie roues atelier parc_ui pause fourches`. [Le test de conduite](tests/vitesses.py) mesure les sept vitesses de pointe en première et en seconde, le recul, la précision, les butées et les animations. Avec `node tests/lan.cjs . --parc`, contrôler l’indépendance des rapports, la vitesse de l’invité et le retour au rapport avant après le recul.

Pour l’énergie 17.7.27, lancer `python3 scripts/test_game.py energie gazole recharge gabarits atelier parc`. Contrôler [les sept écrans](tests/energie.py) et [le plein à pied des deux diesels](tests/gazole.py). Vérifier le pistolet avec `node tests/lan.cjs . --parc` et la borne électrique avec `node tests/lan.cjs . --recharge`.

Pour la pompe 17.7.26, lancer `python3 scripts/test_game.py pompe atelier interventions chariots exercices_vehicules gabarits garage parc pieton recharge roues reflets`. Le test [pompe.py](tests/pompe.py) mesure le contact avec les triangles des pare-chocs et compare les empreintes des roues à leurs centres. Il simule également les deux rôles LAN. Pour contrôler le parc sur deux instances, lancer `node tests/lan.cjs . --parc`.

Pour les encadrements 17.7.24, lancer `python3 scripts/test_game.py garage accueil cour hitbox_cour parc pieton porte_mobile ressources_cour`. Dans [garage.py](tests/garage.py), chaque rayon lancé depuis le passage doit toucher une seule face à la largeur attendue. Le test vise 98 points du garage, 84 de la porte du personnel et 40 de la porte est. Il vérifie aussi le linteau, le garde-corps et les deux faces de la cloison à l’ouverture et à la fermeture.

Pour la 17.7.41, lancer `node tests/cariste.cjs` puis `python3 scripts/test_game.py vestiaire descente corps vitesses gabarits`. Le contrôle des tenues lit les coordonnées de texture et les canaux de relief, de rugosité et de métal. Compléter par les [essais sous Windows](README.md#tenues-pbr--essai-17741).

Pour la 17.7.40, lancer `node tests/cariste.cjs` et `python3 scripts/test_game.py vestiaire descente corps vitesses gabarits`. Comparer les deux coiffures avec le chapeau de paille, puis passer à un casque couvrant et revenir. Vérifier la teinte en favori et sur le second poste avec les scénarios LAN `--walk` et `--parc`. En vue subjective, vérifier que les cheveux ne recouvrent jamais la caméra.

Pour la 17.7.39, lancer `node tests/cariste.cjs` pour vérifier le partage du matériau, le relief, la rugosité, les pigments et l’absence de teinte de peau sur l’élastique. Lancer `python3 scripts/test_game.py vestiaire descente corps vitesses gabarits`. Au vestiaire, comparer les deux modèles sous les trois angles, puis contrôler le maillot, les poignets et les genoux en mouvement et en cabine.

Pour la 17.7.38, lancer `node tests/cariste.cjs` pour contrôler le profil du slip de bain, le raccord des deux pans et la taille dans six poses. Compléter par les essais du vestiaire et du passage en cabine. [Contrôle visuel](README.md#maillot-masculin--essai-17738).

Pour les silhouettes 17.7.23, lancer `node tests/cariste.cjs`. Le test vérifie les articulations des 38 combinaisons de base. Avec l’ensemble Plage, il mesure aussi le profil du bassin, la jonction des deux jambes, le raccord de l’élastique et la position du bas du buste au repos, en course, à la montée en cabine, assis, avec la scanette et pendant une chute. Un second passage contrôle la continuité du bassin, des genoux et des coudes sur 25 positions par mouvement et par modèle. Comparer les [trois angles au vestiaire](README.md#silhouettes--essai-17723) et observer les transitions en vue extérieure. Contrôler les gestes en solo avec `python3 scripts/test_game.py vestiaire accueil chutes atelier controle pieton` et l’apparence du partenaire avec `node tests/lan.cjs --walk`.

Pour la 17.7.37, lancer `node tests/cariste.cjs`. Vérifier les 18 tissus, les deux coupes, la continuité de la base du pouce et de son éclairage, la symétrie des neuf prises et le retour aux mains nues. Compléter avec `python3 scripts/test_game.py vestiaire descente vitesses corps gabarits` et les [contrôles en jeu](README.md#gants-de-travail--essai-17737).

Pour la 17.7.36, lancer `node tests/cariste.cjs` pour contrôler la continuité du pouce, la position des cinq ongles, la symétrie et le budget de triangles dans neuf positions et sur les deux modèles. Compléter avec `python3 scripts/test_game.py vestiaire corps vitesses gabarits descente`. Vérifier visuellement les deux côtés du poignet au repos, sur la scanette, le film et le volant.

Pour la 17.7.35, lancer `python3 scripts/test_game.py vitesses gabarits corps roues descente`. [Le scénario des vitesses](tests/vitesses.py) contrôle les points de contact des deux caristes sur les sept véhicules pendant les mouvements, y compris le passage d’un levier à l’autre et le retour à la direction. En LAN, faire braquer les deux joueurs en sens opposés, changer de rapport pendant une levée et vérifier la reprise du volant depuis l’autre poste.

Pour la 17.7.34, lancer `python3 scripts/test_game.py gabarits roues`. [Le test des gabarits](tests/gabarits.py) vérifie les deux mains sur le guidon, les deux vues, cinq positions de braquage et un partenaire simulé qui tourne en sens inverse. Il contrôle aussi les cinq volants et le sens des roues arrière.

Pour la 17.7.33, lancer `python3 scripts/test_game.py descente corps pieton` et `node tests/lan.cjs . --walk`. [Le contrôle de descente](tests/descente.py) parcourt les sept engins, les deux côtés et les trois vues de conduite. Il vérifie le cadrage, l’ordre des appuis, le pied au sol, le repli de la caméra en allée et la reprise de sauvegarde. Le test LAN vérifie la descente de chaque cariste depuis les deux postes.

Pour la 17.7.32, lancer `node tests/cariste.cjs` pour contrôler les semelles des 38 combinaisons au sol et en cabine. Lancer `python3 scripts/test_game.py corps pieton cabine gabarits retros_cour` pour contrôler les lignes de vue, les instruments, les transitions et les rétroviseurs. Avec `node tests/lan.cjs . --walk`, vérifier les deux tenues et le modèle complet du partenaire.

Pour la plage 17.7.22, lancer `node tests/cariste.cjs`, `python3 scripts/test_game.py vestiaire accueil` et `node tests/lan.cjs --walk`. Vérifier les 38 combinaisons de base, les six teints, le passage des gants aux mains nues, les prises en vue subjective, le vernis noir et la restauration des anciens favoris. Sur deux postes, équiper un joueur de gants et l’autre du seau avec des mains nues vernies. Contrôler le retour à la ceinture, la conduite, la marche et la reconnexion.

Pour la silhouette 17.7.21, lancer `node tests/cariste.cjs` puis `python3 scripts/test_game.py vestiaire accueil`. Le contrôle de géométrie compare le gilet, le bassin et le menton dans la même tenue. Faire tourner les deux modèles dans le vestiaire, puis observer en particulier les poches de la veste de pompier, les bandes du gilet et le boîtier de la combinaison spatiale. En LAN, comparer le modèle porté avec celui que voit le partenaire.

Pour la prise de service 17.7.20, exécuter `python3 scripts/test_game.py accueil vestiaire` et `node tests/cariste.cjs`. Valider le trajet à pied, la montée en cabine, les reprises à pied et au volant, les raccords du vêtement sur les deux modèles et les anciens favoris. Refaire le trajet à deux avec `node tests/lan.cjs . --walk` et vérifier les emplacements des engins. Sur Windows, observer la course et les gestes de travail en vue extérieure.

Pour le vestiaire 17.7.19, lancer `node tests/cariste.cjs`, `python3 scripts/test_game.py vestiaire cour ressources_cour atelier chutes controle pieton recharge transpalette` puis `node tests/lan.cjs --walk`. Vérifier la réouverture au casier, la tenue après rechargement, les couleurs et les favoris. En duo, vérifier la reconnexion sans échange des préférences locales. Tester sur deux PC avec la même révision.

Pour les gants 17.7.18, exécuter `node tests/cariste.cjs` puis `python3 scripts/test_game.py atelier chutes controle pieton recharge transpalette`. Vérifier que le changement de caméra masque les mains de la vue précédente et que la sangle suit le pincement des doigts. Pour le duo, lancer `node tests/lan.cjs --walk`. En jeu, utiliser **F2 → Travail à pied** et examiner la prise en tournant autour du second cariste.

Pour la 17.7.17, exécuter `python3 scripts/test_game.py paliers paliers_ui paliers_activites`, puis `node tests/lan.cjs --paliers`. Le premier groupe couvre les 28 étapes, dix rythmes de 30 à 75 secondes, les écrans de la tablette et les missions. Le second contrôle le choix de l’hôte, les reports et la reprise après redémarrage. Pour le calendrier historique et les anciennes sauvegardes, exécuter `python3 scripts/test_game.py planning plateaux_cour`. Les trajets simulés servent à vérifier les règles et les comptes. La marge de conduite réelle reste à mesurer sur Windows.

Le scénario `python3 scripts/test_game.py recharge` vérifie le parcours 08, les deux capacités, la reprise et la réparation le lendemain. `node tests/lan.cjs --recharge` permet de rejouer le test de la borne avec deux instances et un changement d’invité.

`npm run test:game` lance les scénarios Python du dossier `tests/`. Pour en isoler un, utiliser par exemple `python3 scripts/test_game.py consolidation`. Le scénario de consolidation compare les départs à 5, 30 et 60 images/s et après un gel simulé de trois secondes. Il couvre les avertissements de l’horloge, la recharge, les remplacements, le redressement, les sauvegardes et la caméra sur cinq tailles de fenêtre. Le scénario `fiabilite` reproduit le saut vers 12 h 42, contrôle le refus d’une palette manquante, la casse en réserve, la séparation des bilans, la réutilisation et la vérification du journal, la lecture et l’export des copies compactes, la stabilité d’une pile et la visibilité en cabine sur huit formats de 640 × 420 à 1 920 × 1 080, sans recouvrement des panneaux ni défilement dans la fiche colis. Le scénario `reprise` vérifie les imports, l’annulation après redémarrage, la saturation du stockage, les bilans, la remise à zéro du panier, les retards, les deux vues extérieures sur douze formats et les calculs du journal.

Les onze scénarios sur page autonome utilisent le [chargeur commun](tests/standalone/__init__.py). Il intègre les scripts locaux dans l’ordre de `public/index.html`, dont `planning.js` et `carriere.js` avant `jeu.js`. Seul le catalogue de modèles GLB et son chargeur sont écartés pour ces essais sans accès aux ressources externes.

Pour le test groupé, utiliser `python3 scripts/test_game.py atelier controle interventions transpalette pieton`. Le scénario `node tests/lan.cjs --walk` ouvre deux instances Electron sur le même poste. Il vérifie la marche simultanée, les changements d’outil, le scanner individuel, la progression des deux tours, le transfert au transpalette, le retour au volant et la reprise de carrière après déconnexion.

Sur deux PC Windows, lancer la même révision en service libre, puis en carrière LAN. Essayer de descendre ensemble, marcher à des allures différentes et se croiser. À pied, vérifier que **X** refuse la remontée dans le chariot de l’autre joueur. Remonter chacun son tour et observer le partenaire depuis la cabine. Contrôler les collisions à petite vitesse dans les deux rôles.

Pour la 17.5.1, lancer `python3 scripts/test_game.py pieton cabine pause sauvegarde`. Sur le portable, vérifier la descente depuis chacune des trois vues, les deux caméras à pied et la remontée. En carrière solo, ouvrir la tablette à pied puis sauvegarder et reprendre pour contrôler la position du personnage et celle du chariot.

Pour la 17.4, `python3 scripts/test_game.py remorques planning quais bruitages` vérifie les deux couloirs, les trois parcours sur chaque quai avec et sans tapis, les blocages, la reprise en plein transfert ou entre deux départs et le forfait unique. `node tests/lan.cjs` couvre les commandes de l’invité, les deux ponts, le départ pendant que le partenaire reste dans l’autre camion et les deux tournées avec un quai motorisé.

Pour la 17.3, `python3 scripts/test_game.py manutention planning` vérifie les sept missions, la reconstitution, les erreurs de placement, l’inventaire, la reprise et le versement unique. Le sauvetage est conduit du départ jusqu’au retrait des lames, avec des essais complémentaires de virages en marche avant, en marche arrière et par l’invité, puis un choc frontal suivi du remplacement. `npm run test:lan` ajoute les relevés partagés, l’assemblage par l’invité et une mission de carrière avec reconnexion.

Pour la 17.2, `python3 scripts/test_game.py marchandises planning produits investissements` vérifie les huit charges, les mouvements, les prix, les substitutions, les prévisions financières et la reprise. `npm run test:lan` ajoute l’essai F1 avec deux applications, le pilotage commun, la dépose par l’invité et le choix d’un lot spécial avant reconnexion.

Pour la 17.1, `python3 scripts/test_game.py planning rythme` contrôle le tirage sur 1 008 journées, la migration, les décisions, le versement, les files et la progression jusqu’au rachat. Le test LAN vérifie aussi qu’une mission acceptée par l’invité reste identique après reconnexion.

Pour les étapes 14 et 15, utiliser `python3 scripts/test_game.py investissements rythme`. Le [premier scénario](tests/investissements.py) contrôle deux achats de pneus au jour 1, les livraisons jusqu’au jour 4 et la cohérence du budget après une reprise. Le [second](tests/rythme.py) simule deux carrières jusqu’au rachat et vérifie les quatre temps, les pauses, les sauts, l’export, la comparaison et les anciennes sauvegardes. Les tests Electron vérifient le téléchargement CSV dans l’application et, sur deux instances, la mise à jour des confirmations et la conservation du premier achat après reconnexion.

Le [scénario de synchronisation](tests/synchro.py) mesure les octets de 180 messages JSON par taille de stock, hors premier envoi et en-têtes réseau. Il simule une file bloquée, une rupture de séquence et douze minutes de déplacements à 30 envois par seconde, avec 0 à 12 ms de retard supplémentaire variable et 60 images calculées par seconde. Le test vérifie les positions sans activer le rendu GPU. Il contrôle aussi le relâchement des touches et la perte de focus.

`npm run test:lan` lance deux fenêtres Electron indépendantes reliées par une vraie connexion TCP locale. Il vérifie la vue de départ de chaque joueur et l’indépendance des caméras, le portage dans les deux sens à vide et avec une palette de 940 kg, le braquage et le levage en l’air, la dépose, la chute et le redressement sur les deux écrans, une prise et une expédition communes, les chocs audibles à distance, deux achats concurrents de 140 € sur 200 €, le refus d’un double débit et d’une demande hors journée, la lecture du stock, une décision de contrat, un achat individuel, la reprise après redémarrage des deux applications et la conservation des pièces quand un autre invité joue entre-temps. Il couvre aussi la recharge à l’arrêt, la resynchronisation du journal après une mise à jour manquée, les lots reçus à chaque achat, le calendrier, les collisions en glissade et au dégagement, les alertes sonores, l’archivage et le redressement. Il vérifie aussi le mode Porter à vide, la sauvegarde en pause, la sortie de l’hôte en premier et la récupération de la charge aux trois niveaux avant le retour de l’invité. Le test place aussi Q001 au-dessus d’E02, ferme la session dans les deux ordres, puis vérifie la reprise de la palette et son envoi volontaire à E01. Il coupe aussi la liaison après la demande de chargement à E01 et vérifie que la livraison est comptabilisée une seule fois après reconnexion.

Pour comparer la cadence sur le même poste, lancer `npm run test:lan -- --cadence` sur cet essai puis `npm run test:lan -- --cadence chemin/vers/ancien/app.asar` avec une version antérieure. Le test ouvre deux profils temporaires, garde les sauvegardes automatiques et commande cinq accélérations simultanées. Sur le poste invité, il relève les délais entre deux positions différentes sur les 1,5 premières secondes de chaque accélération, ainsi que le délai avant le premier mouvement. La ligne **Paquets** décrit les positions reçues. La ligne **Positions** décrit les positions fournies au rendu. L’interface et le rendu GPU sont désactivés pendant cette mesure. Aucun de ces délais ne mesure le ping entre deux PC.

Le test `npm run test:desktop` vérifie la fenêtre Electron, le numéro de version, le chargement des quatre MP3, l’export JSON, la reprise de partie, les réglages audio et la fermeture. Pour tester une version compilée sous Windows, exécuter `npm run test:desktop -- "dist/win-unpacked/Quai 07.exe"`. Les tests de simulation ci-dessous nécessitent Python 3, le module Python `playwright` et un exécutable `chromium` accessible dans le PATH.

```sh
python3 tests/menu.py
python3 tests/bruitages.py
python3 tests/sons_pieton.py
python3 tests/sons_transpalette.py
python3 tests/sons_voix.py
python3 tests/scanette.py
python3 tests/musique.py
python3 tests/son_hors_ligne.py
python3 tests/sauvegarde.py
python3 tests/journees.py
python3 tests/flux.py
python3 tests/produits.py
python3 tests/stock.py
python3 tests/colis.py
python3 tests/commandes.py
python3 tests/economie.py
python3 tests/bilan.py
python3 tests/boutique.py
python3 tests/boutique_tri.py
python3 tests/panier_lan.py
python3 tests/investissements.py
python3 tests/rythme.py
python3 tests/planning.py
python3 tests/progression.py
python3 tests/campagne.py
python3 tests/consolidation.py
python3 tests/fiabilite.py
python3 tests/gyrophare.py
python3 tests/accessoires.py
python3 tests/roues.py
python3 tests/chariots.py
python3 tests/pieton.py
python3 tests/physique.py
python3 tests/rayonnages.py
python3 tests/degagement.py
python3 tests/quais.py
python3 tests/gags.py
python3 tests/pause.py
python3 tests/camera.py
python3 tests/cabine.py
python3 tests/fourches.py
python3 tests/modeles.py
python3 tests/benchmark.py
python3 tests/effets.py
python3 tests/serie_effets.py
python3 tests/validation.py
python3 tests/camera_fourches.py
python3 scripts/comparer_fourches.py /tmp/vues-fourches
python3 scripts/comparer_validation.py /tmp/vues-validation
python3 scripts/comparer_effets.py /tmp/vues-effets
```

- **Modèles** vérifie le chargement local, les six hauteurs, le déport, l’inclinaison, le changement de modèle, le partage des pivots, la prise et la dépose, la peinture LAN et le repli en cas de fichier illisible.
- **Effets** vérifie les deux algorithmes à demi-résolution, les réglages persistants, la dépose transparente, le budget de particules et le gyrophare LAN. **Impacts** vérifie les contacts de chaque lame, le braquage, les chocs latéraux et verticaux, les trois niveaux, la charge libre, les origines des particules et la transmission LAN. **Série effets** contrôle les choix F10 et l’export avec deux références distinctes.
- **Caméra des fourches** vérifie que les deux modes utilisent la même trajectoire, que les lots sont partagés en 8.1 et que les écarts exportés correspondent aux compteurs. Le scénario des accessoires contrôle aussi la restauration de la zone de dessin en cas d’interruption de la vignette.
- **Validation** contrôle les deux moteurs, le parcours de chaque caméra, les répétitions, le changement de résolution, les valeurs et références du CSV et l’isolation des sauvegardes. L’horloge est accélérée. Le script de captures contrôle aussi les poses, la levée, la vue arrière, le courant à E03 et les deux gyrophares.
- **Profils** vérifie le premier démarrage, la récupération des réglages précédents, les choix manuels, les niveaux MSAA disponibles, les quatre profils, les références Ultra et l’export sans écriture sur la carrière. Le test LAN vérifie aussi qu’un changement chez l’hôte laisse le profil de l’invité intact.
- **Benchmark** vérifie les douze passages, les écarts exportés, l’annulation et l’isolation des réglages et sauvegardes. Son horloge accélérée ne fournit aucune mesure de performances réelle.
- **Son hors ligne** bloque les requêtes de chargement, exige un geste au démarrage et teste aussi le lecteur de secours. Passer le chemin du ZIP en argument pour vérifier son HTML embarqué.
- **Bruitages** mesure dans Chromium la fréquence et le niveau du moteur à trois vitesses, puis vérifie la pompe, les douze variantes d’impact, les contacts légers sans particules, la stéréo, les dépôts, les chutes, les actions de la tablette, les alertes et la mémorisation du volume. Les couloirs E01 et E02 sont testés sans diesel. Sur les camions E03 et E04, le test contrôle le ralenti, la distance, l’effet Doppler et le départ. Le test accepte aussi le chemin du ZIP autonome.
- **Musique** vérifie les raccords stéréo des quatre MP3, la continuité pendant la consultation de la tablette, les fondus y compris un retour rapide depuis le bilan, la sourdine et la reprise du volume.
- **Menu** vérifie les cinq choix, les options, le clavier, huit formats d’écran, la reprise avec une palette portée, le passage par le mode libre, les chargements en cours et le changement de journée.
- **Sauvegarde** ferme et relance Chromium avec le même profil. Vérifie la restitution d’une palette de travers, d’une levée, des chutes et des tapis, l’unicité des livraisons, la protection des données et la reprise en mémoire lorsque le stockage est bloqué.
- **État des colis.** `python3 scripts/test_game.py etat_chocs etat_ui etat_prix etat_reprise` vérifie les contacts, les jauges, les versements et la reprise. `node tests/lan.cjs --etat` vérifie le partage des points et des comptes après reconnexion avec deux instances Electron.
- **Produits** vérifie le panier sur huit formats, les prix, les quantités, le budget, les quais bloqués, les réservations, le passage de nuit, la migration des versions 8 et 9, le freinage et la levée de l’électroménager et le comportement des sangles de la verrerie.
- **Stock** vérifie la tablette en direct jusqu’à la clôture, la conservation du défilement, la sauvegarde automatique, huit jours de mouvements, puis six jours avec 77 colis achetés et livrés à partir du budget initial, les demandes croisées, la quantité réservée par produit, les prévisions, les sorties prématurées, les ruptures de stock, la migration depuis la version 7 et huit formats de tablette.
- **Flux** vérifie rétroactivement les dix horaires, les cinq commandes, la tablette sur huit formats, le rangement avec les fourches, les départs directs, le retard, la prime unique et le report de la file.
- **Journées** vérifie l’horloge sur huit formats, les deux anciens arrivages, le passage au calendrier de stock, la pause à 17 h 59, les sauvegardes avant et après 18 h, le stock conservé, les livraisons à cheval sur deux jours, la poursuite après six départs, le mode libre et la migration du format précédent.
- **Colis** vérifie les cinq étiquettes, la sélection de deux cartons de la même travée au clic et en cabine, la fiche sur huit tailles d’écran, la persistance des références, le réemploi des modèles, le report des arrivages et la migration du format 2.
- **Commandes** vérifie la tablette sur huit formats, l’horloge et la validation d’un départ pendant la consultation, la reprise du regard après une fermeture rapide, les départs directs ou après stockage, la reprise pendant le chargement, l’échéance, les incidents et l’historique des jours précédents.
- **Économie** contrôle le solde de 880 € de l’ancien scénario, les primes uniques, les pénalités, la réputation, les XP, la consultation à 18 h sur huit formats, le report des soldes, la migration du format 4 et le découvert.
- **Bilan** vérifie le report des convoyeurs et des départs à cheval sur deux jours, les paiements et frais uniques, la reprise à 18 h, sept journées de file d’attente, une erreur de quai et l’affichage du bilan et du catalogue sur huit formats.
- **Boutique** contrôle l’achat ou l’annulation, les fonds insuffisants, les trois installations, le débit unique, la reprise à 18 h puis le lendemain, les comptes précédents, les performances avec la même charge, le mode libre, le remplacement de carrière et huit formats de fenêtre.
- **Gyrophare** vérifie la prise réelle, le quart de tour et la durée du balayage, la pause, la cabine, la charge suspendue, la dépose, la reprise, la rupture et la remise à zéro.
- **Roues** contrôle le roulement, la rotation résiduelle en contre-braquage à trois vitesses, les virages dans les deux sens de marche, le freinage, l’arrêt, le braquage progressif des seules roues arrière, le volant, les différences de trajectoire, le pivot, la butée contre le mur et la remise à zéro.
- **Chariots** vérifie la poussée à trois vitesses, la symétrie du choc, les contacts de biais, les lames superposées ou intercalées, le transport avec et sans palette, les obstacles, la chute contre un rayon ou un mur, le redressement, la sauvegarde et la déconnexion.
- **Physique** couvre les quatre côtés de la palette, le guidage, les chocs, la levée, la conduite, la casse et les livraisons.
- **Dégagement** vérifie le retrait près des montants aux trois niveaux, la séparation des palettes, le retrait à vide, le choix du sol libre, l’annulation, la confirmation et la reprise de carrière.
- **Rayonnages** couvre le contact par un bord ou un coin aux trois niveaux, le départage des surfaces, les angles à 45°, les poses à cheval, les poussées, les 108 cycles de rangement et de reprise, les contacts obliques et frontaux avec les montants, la descente prématurée, les deux palettes voisines, le porte-à-faux, le centre de gravité, les chutes et l’empilement.
- **Gags** contrôle les dix boutons, les textures PBR des objets, la pause au curseur et le redémarrage. Il vérifie les intervalles du tirage et le déclenchement du duo avec zéro, un ou deux pas d’écart. Le scénario reprend une carrière avant et après le paiement et vérifie que chaque livraison compte une seule fois. Il contrôle aussi l’angle de vue, la désactivation locale et la restitution de chaque palette après le rendu.
- **Quais** vérifie la réception, la circulation, la suppression de l’ancien départ, les deux portails, la livraison directe, le retrait des fourches, les mouvements des tapis et des camions, les cycles simultanés ou successifs, la pause et la remise à zéro.
- **Caméra** vérifie le cadrage du chariot et de la charge aux trois niveaux, la transparence, le retour de la vue arrière à la reprise, le recul, une nouvelle approche, la priorité temporaire de la vue générale et la réinitialisation.
- **Cabine** vérifie le démarrage au volant, le cycle des trois vues avec **V**, les clics à vide et en charge, l’annulation du menu contextuel, les deux rétroviseurs, le regard, le volant, le centrage du réticule sur six tailles de fenêtre, le verrouillage du pointeur, son refus, la pause, la sortie et la remise à zéro. Avant de simuler la perte du pointeur, le test attend que Chromium et le jeu aient tous deux confirmé la capture.
- **Parc** et **Parc UI** vérifient les engins, la circulation, le retour à pied, les défis, la comptabilité, les sauvegardes et le garage. `node tests/lan.cjs --parc` contrôle les deux postes avec deux instances Electron.

- **Matières** vérifie les deux menus, la mémorisation locale, les modèles PBR, les espaces de couleur, les canaux ORM, les reflets, le vernis et les nouvelles palettes. Trois allers-retours sur une scène fixe vérifient la restauration des matériaux et géométries d’origine, les textures, les triangles et les données de jeu dès le premier retour. Après le premier reflet, les compteurs WebGL de chaque mode doivent rester identiques sur les deux répétitions. Le test LAN vérifie que les deux PC peuvent afficher des niveaux différents tout en partageant les couleurs des chariots.
- **Éclairage** lit les pixels des trois effets, vérifie la position de la caméra réfléchie, la résolution des images et le retour au PBR seul. Il couvre les deux menus, le changement de taille de la fenêtre et le rendu avec et sans ombres dynamiques. Un second chariot créé avec le code du LAN permet de vérifier la couleur de son faisceau puis son extinction au départ du partenaire.
- **Fourches** vérifie au clavier les six positions à vide et en charge, les changements en mouvement, la conservation de la charge en hauteur et le tableau de bord sur huit tailles de fenêtre.
- **Pause** vérifie le gel du jeu pendant les réglages, les volumes partagés et sauvegardés, le clavier, la reprise, la sortie et neuf dimensions d’écran.

Après une modification visuelle, contrôler aussi une capture en approche, en hauteur et derrière une rangée. Après une modification physique, tester une bonne prise et une mauvaise prise avec les mêmes commandes.

### Icône Windows du chariot électrique

Depuis l’[essai 17.7.25](README.md#icône--essai-17725), l’E25 jaune porte le numéro 07 et un gyrophare orange. Windows peut choisir parmi dix définitions de 16 à 256 pixels. La fenêtre utilise le même [fichier ICO](desktop/quai-07.ico) que les deux exécutables. Il est livré dans le répertoire `resources` hors de l’archive ASAR. Pour épingler le jeu, la barre des tâches reçoit l’identité `tech.azraellect.quai07` et le chemin du portable lancé par le joueur. Conserver ce fichier à son emplacement après épinglage.

Le fichier ICO est versionné. Si l’[illustration originale](docs/Quai-07-E25.png) change, `node scripts/icone.cjs` le régénère avec ImageMagick 7. La compilation habituelle reste indépendante d’ImageMagick. Après `npm run build:windows`, exécuter `node tests/icone.cjs "dist/Quai-07-Client-v0.9.16-Windows-x64.exe" "dist/win-unpacked/Quai 07.exe"` pour comparer chaque taille aux ressources des deux exécutables. Sur Windows, le test de bureau vérifie aussi que l’icône de la fenêtre est lisible.

### Télécharger l’exécutable

**[Télécharger le jeu](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/latest/download/Quai-07-Client-v0.9.16-Windows-x64.exe)** · **[Télécharger le serveur dédié](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/latest/download/Quai-07-Serveur-v0.9.16-Windows-x64.exe)**

Pour contrôler une publication de `main`, attendez le succès du [workflow Windows](https://github.com/azraellect-tech/Boite-Caisse.Simu/actions/workflows/windows.yml?query=branch%3Amain). Vérifiez que le tag de la [dernière publication](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/latest) correspond à `windows-` suivi des sept premiers caractères du commit. Conservez cette page en favori. Les noms des deux fichiers incluent le numéro complet du jeu. Pour retrouver une révision précise, utilisez les liens directs de ses notes de publication.

Dans le dossier de téléchargement, exécutez cette commande PowerShell et comparez chaque empreinte SHA-256 à celle des notes de publication.

```powershell
Get-FileHash -Algorithm SHA256 -Path ".\Quai-07-Client-v0.9.16-Windows-x64.exe", ".\Quai-07-Serveur-v0.9.16-Windows-x64.exe"
```

Avant de rejoindre une partie, comparez la version et la révision dans le menu **Multijoueur LAN** et en bas de la console du serveur. En cas d’écart, reprenez les deux fichiers sous le même tag.

**Archive Git LFS de la version 0.9.15 · LAN 37**

Les empreintes suivantes concernent uniquement les fichiers archivés dans `windows/` pour la révision `4de0107`.

Portables non signés · [Sources `4de0107`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/4de010714dff23f99b30283496925d5b321e4110) · Protocole LAN 37

**[Client Windows x64 · 0.9.15](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/main/windows/Quai-07-v0.9.15-Client-4de0107-Windows-x64.exe)** · 154 441 628 octets · [Fichier sur GitHub](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/main/windows/Quai-07-v0.9.15-Client-4de0107-Windows-x64.exe)

SHA-256 `095f7bd9c4952ad2ba9473d393612fc248eddbf4f74f9200fd066e11a097f46b`

**[Serveur Windows x64 · 0.9.15](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/main/windows/Quai-07-v0.9.15-Serveur-4de0107-Windows-x64.exe)** · 131 722 488 octets · [Fichier sur GitHub](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/main/windows/Quai-07-v0.9.15-Serveur-4de0107-Windows-x64.exe)

SHA-256 `44360a5cddadb5c36c176ac1934eb915068b75d7ff396cd7827feea669398f65`

Avec Git LFS, récupérez les deux fichiers depuis la branche `main`. Sous PowerShell, comparez les deux empreintes aux valeurs ci-dessus.

```powershell
git lfs pull --include="windows/Quai-07-v0.9.15-*-4de0107-Windows-x64.exe"
Get-FileHash -Algorithm SHA256 -Path ".\windows\Quai-07-v0.9.15-*-4de0107-Windows-x64.exe"
```

Utilisez les deux portables de cette archive ensemble. Installez le client sur chaque PC de jeu. Pour héberger sur un serveur dédié, lancez le portable Serveur sur une seule machine. Comparez les sept caractères de la révision affichée avant de vous connecter.

**Archive de la version 0.9.14 · LAN 37**

Portables non signés · [Sources `e92e66b`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/e92e66b24c43cf2b1ba0da7754170d031ceb4a4c) · Protocole LAN 37

**[Client Windows x64 · 0.9.14](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/main/windows/Quai-07-v0.9.14-Client-e92e66b-Windows-x64.exe)** · 154 441 412 octets · [Fichier sur GitHub](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/main/windows/Quai-07-v0.9.14-Client-e92e66b-Windows-x64.exe)

SHA-256 `ddee55932746b47dace58ae1ee262b8d775dd1632ef3b41331b3405ba2677e61`

**[Serveur Windows x64 · 0.9.14](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/main/windows/Quai-07-v0.9.14-Serveur-e92e66b-Windows-x64.exe)** · 131 722 132 octets · [Fichier sur GitHub](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/main/windows/Quai-07-v0.9.14-Serveur-e92e66b-Windows-x64.exe)

SHA-256 `a9df99965aed22990c65314c48cf4c93eef23c9612bea2b3162784d7155d5b9d`

Avec Git LFS, récupérez les deux fichiers depuis la branche `main`. Sous PowerShell, comparez les deux empreintes aux valeurs ci-dessus.

```powershell
git lfs pull --include="windows/Quai-07-v0.9.14-*-e92e66b-Windows-x64.exe"
Get-FileHash -Algorithm SHA256 -Path ".\windows\Quai-07-v0.9.14-*-e92e66b-Windows-x64.exe"
```

**Archive de la version 0.9.13 · LAN 37**

| Portable Windows x64 | Taille | SHA-256 |
|---|---:|---|
| **[Client · v0.9.13](windows/Quai-07-v0.9.13-Client-fc595d6-Windows-x64.exe)** | 154,4 Mo | `f6736d1b5a2f5807c41a3f6bd88290eff1b3ab3d99689511b6018b224a416729` |
| **[Serveur · v0.9.13](windows/Quai-07-v0.9.13-Serveur-fc595d6-Windows-x64.exe)** | 131,7 Mo | `59e8134d42fe571203cb99709ac1aa8e16df62ceacd97310853d42cb524dccfd` |

Portables non signés · Révision `fc595d6` · Protocole LAN 37

Après récupération avec Git LFS, comparez les empreintes des fichiers avec celles du tableau. Sous PowerShell, utilisez la commande suivante.

```powershell
Get-FileHash -Algorithm SHA256 -Path ".\windows\Quai-07-v0.9.13-*-fc595d6-Windows-x64.exe"
```

**Archive de la version 0.9.12 · LAN 37**

Portables non signés · [Sources `df0161f`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/df0161f8429071e8a8cd7566caf91a42f4b2dc8b) · Protocole LAN 37

**[Client Windows x64 · 0.9.12](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/main/windows/Quai-07-v0.9.12-Client-df0161f-Windows-x64.exe)** · 154 365 423 octets · [Fichier sur GitHub](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/main/windows/Quai-07-v0.9.12-Client-df0161f-Windows-x64.exe)

SHA-256 `40c0876040a4929eaf0cc044958979105b56a57afa2f562e04d1f845c925d0e2`

**[Serveur Windows x64 · 0.9.12](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/main/windows/Quai-07-v0.9.12-Serveur-df0161f-Windows-x64.exe)** · 131 714 618 octets · [Fichier sur GitHub](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/main/windows/Quai-07-v0.9.12-Serveur-df0161f-Windows-x64.exe)

SHA-256 `e05c36130ea87d8139c505fdb304eba6cdff27ac5650524a5951f10d538f7a57`

Avec Git LFS, récupérez les deux fichiers depuis la branche `main`. Sous PowerShell, comparez les deux empreintes aux valeurs ci-dessus.

```powershell
git lfs pull --include="windows/Quai-07-v0.9.12-*-df0161f-Windows-x64.exe"
Get-FileHash -Algorithm SHA256 -Path ".\windows\Quai-07-v0.9.12-*-df0161f-Windows-x64.exe"
```

**Archive de la version 0.9.11 · LAN 37**

Portables non signés · [Sources `77edb4d`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/77edb4d32a7fe7b05f5ae6bd95b418449bad6780) · Protocole LAN 37

**[Client Windows x64 · 0.9.11](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/Opti-Interface/windows/Quai-07-v0.9.11-Client-77edb4d-Windows-x64.exe)** · 154 365 406 octets · [Fichier sur GitHub](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/Opti-Interface/windows/Quai-07-v0.9.11-Client-77edb4d-Windows-x64.exe)

SHA-256 `d6075ed52856672e185fff6c535658080dee37ade5cdeb9123124d80ac870edf`

**[Serveur Windows x64 · 0.9.11](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/Opti-Interface/windows/Quai-07-v0.9.11-Serveur-77edb4d-Windows-x64.exe)** · 131 714 141 octets · [Fichier sur GitHub](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/Opti-Interface/windows/Quai-07-v0.9.11-Serveur-77edb4d-Windows-x64.exe)

SHA-256 `da242b573eba823facfc3d60033fb2d77d4227f0e9936ce18e19a8fc87dc4e56`

Avec Git LFS, récupérez les deux fichiers depuis la branche `Opti-Interface`. Sous PowerShell, comparez les deux empreintes aux valeurs ci-dessus.

```powershell
git lfs pull --include="windows/Quai-07-v0.9.11-*-77edb4d-Windows-x64.exe"
Get-FileHash -Algorithm SHA256 -Path ".\windows\Quai-07-v0.9.11-*-77edb4d-Windows-x64.exe"
```

**Archive de la version 0.9.10 · LAN 37**

Portables non signés · [Sources `7ebd71c`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/7ebd71c601bc0eb09ba2dde18428509524f01dda) · Protocole LAN 37

**[Client Windows x64 · 0.9.10](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/Opti-Interface/windows/Quai-07-v0.9.10-Client-7ebd71c-Windows-x64.exe)** · 154 365 167 octets · [Fichier sur GitHub](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/Opti-Interface/windows/Quai-07-v0.9.10-Client-7ebd71c-Windows-x64.exe)

SHA-256 `a9008a59eeae96257729cc88a0ba212cbffbf852c49dd9f1a527e59a6aa4c4d5`

**[Serveur Windows x64 · 0.9.10](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/Opti-Interface/windows/Quai-07-v0.9.10-Serveur-7ebd71c-Windows-x64.exe)** · 131 713 836 octets · [Fichier sur GitHub](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/Opti-Interface/windows/Quai-07-v0.9.10-Serveur-7ebd71c-Windows-x64.exe)

SHA-256 `aadea5cceb4059dd9b0f03b031dfa6ae07eff99a9192018964d58b2cfc8c36cf`

Avec Git LFS, récupérez les deux fichiers depuis la branche `Opti-Interface`. Sous PowerShell, comparez les deux empreintes aux valeurs ci-dessus.

```powershell
git lfs pull --include="windows/Quai-07-v0.9.10-*-7ebd71c-Windows-x64.exe"
Get-FileHash -Algorithm SHA256 -Path ".\windows\Quai-07-v0.9.10-*-7ebd71c-Windows-x64.exe"
```

**Archive de la version 0.9.9 · LAN 37**

Portables non signés · [Sources `2199e02`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/2199e02c6baeb527464bb08416c36c132dd3485f) · Protocole LAN 37

**[Client Windows x64 · 0.9.9](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/UP-Tablette/windows/Quai-07-v0.9.9-Client-2199e02-Windows-x64.exe)** · 153 364 740 octets · [Fichier sur GitHub](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/UP-Tablette/windows/Quai-07-v0.9.9-Client-2199e02-Windows-x64.exe)

SHA-256 `707a7cbd04665f178aac4828b04679dcc84b0516544016d1967bb6c403b9f587`

**[Serveur Windows x64 · 0.9.9](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/UP-Tablette/windows/Quai-07-v0.9.9-Serveur-2199e02-Windows-x64.exe)** · 131 703 505 octets · [Fichier sur GitHub](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/UP-Tablette/windows/Quai-07-v0.9.9-Serveur-2199e02-Windows-x64.exe)

SHA-256 `34cd9294df162fc577fc6ff7f47fa7468b240e9f116383f02656da53d7d8a24a`

Avec Git LFS, récupérez les deux fichiers depuis la branche `UP-Tablette`. Sous PowerShell, comparez les deux empreintes aux valeurs ci-dessus.

```powershell
git lfs pull --include="windows/Quai-07-v0.9.9-*-2199e02-Windows-x64.exe"
Get-FileHash -Algorithm SHA256 -Path ".\windows\Quai-07-v0.9.9-*-2199e02-Windows-x64.exe"
```

**Archive de la version 0.9.8 · LAN 37**

Portables non signés · [Sources `6e40ee8`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/6e40ee88e55c0435b04dd708d7c8c78990a31dff) · Protocole LAN 37

**[Client Windows x64 · 0.9.8](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/UP-Tablette/windows/Quai-07-v0.9.8-Client-6e40ee8-Windows-x64.exe)** · 153 362 722 octets · [Fichier sur GitHub](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/UP-Tablette/windows/Quai-07-v0.9.8-Client-6e40ee8-Windows-x64.exe)

SHA-256 `fd3b652e62577ad2ff4368f71748b2e7f5584c81cae73b95e1dd900af9dc92a6`

**[Serveur Windows x64 · 0.9.8](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/UP-Tablette/windows/Quai-07-v0.9.8-Serveur-6e40ee8-Windows-x64.exe)** · 131 700 434 octets · [Fichier sur GitHub](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/UP-Tablette/windows/Quai-07-v0.9.8-Serveur-6e40ee8-Windows-x64.exe)

SHA-256 `607d2bfb7471bc2c0fb3408e73435ad7eecbb5b6db061712632405d21226a9a5`

Avec Git LFS, récupérez les deux fichiers depuis la branche `UP-Tablette`. Sous PowerShell, comparez les deux empreintes aux valeurs ci-dessus.

```powershell
git lfs pull --include="windows/Quai-07-v0.9.8-*-6e40ee8-Windows-x64.exe"
Get-FileHash -Algorithm SHA256 -Path ".\windows\Quai-07-v0.9.8-*-6e40ee8-Windows-x64.exe"
```

**Archive de la version 0.9.7 · LAN 37**

Portables non signés · [Sources `3a7b7f4`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/3a7b7f45935c5a5ef6d2da5480b7eefe1a11f2ad) · Protocole LAN 37

**[Client Windows x64 · 0.9.7](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/UP-Tablette/windows/Quai-07-v0.9.7-Client-3a7b7f4-Windows-x64.exe)** · 153 360 559 octets · [Fichier sur GitHub](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/UP-Tablette/windows/Quai-07-v0.9.7-Client-3a7b7f4-Windows-x64.exe)

SHA-256 `0cfb74ef8fa373d360032b47a4d03a8983ffe7bc61c9f891a71f5fa4df569b24`

**[Serveur Windows x64 · 0.9.7](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/UP-Tablette/windows/Quai-07-v0.9.7-Serveur-3a7b7f4-Windows-x64.exe)** · 131 699 265 octets · [Fichier sur GitHub](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/UP-Tablette/windows/Quai-07-v0.9.7-Serveur-3a7b7f4-Windows-x64.exe)

SHA-256 `b327127a7dfcbf9d619813f96f6f0316c5cf15c897fc4e84f55e11c354dbac91`

Avec Git LFS, récupérez les deux fichiers depuis la branche `UP-Tablette`. Sous PowerShell, comparez les deux empreintes aux valeurs ci-dessus.

```powershell
git lfs pull --include="windows/Quai-07-v0.9.7-*-3a7b7f4-Windows-x64.exe"
Get-FileHash -Algorithm SHA256 -Path ".\windows\Quai-07-v0.9.7-*-3a7b7f4-Windows-x64.exe"
```

**Archive de la version 0.9.6 · LAN 37**

Portables non signés · [Sources `4f212cf`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/4f212cf1870f76dcbc38180804490e22904d9416) · Protocole LAN 37

**[Client Windows x64 · 0.9.6](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/main/windows/Quai-07-v0.9.6-Client-4f212cf-Windows-x64.exe)** · 153 358 861 octets · [Fichier sur GitHub](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/main/windows/Quai-07-v0.9.6-Client-4f212cf-Windows-x64.exe)

SHA-256 `ee840e6880a680f9da5f2cf541932e6e3d924628d18e95cb672d0152a2774243`

**[Serveur Windows x64 · 0.9.6](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/main/windows/Quai-07-v0.9.6-Serveur-4f212cf-Windows-x64.exe)** · 131 697 682 octets · [Fichier sur GitHub](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/main/windows/Quai-07-v0.9.6-Serveur-4f212cf-Windows-x64.exe)

SHA-256 `a11f66eeffb239c514f8b4d80eabfeaef4e60fb6f9add6bddd21416a96d3df58`

Avec Git LFS, récupérez les deux fichiers depuis la branche `main`. Sous PowerShell, comparez les deux empreintes aux valeurs ci-dessus.

```powershell
git lfs pull --include="windows/Quai-07-v0.9.6-*-4f212cf-Windows-x64.exe"
Get-FileHash -Algorithm SHA256 -Path ".\windows\Quai-07-v0.9.6-*-4f212cf-Windows-x64.exe"
```

**Archive de la version 0.9.5 · LAN 37**

Portables non signés · [Sources `b07e81e`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/b07e81e1c34ef78ff28f44491a093fc87d5efff4) · Protocole LAN 37

**[Client Windows x64 · 0.9.5](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/multi-3-4-joueurs/windows/Quai-07-v0.9.5-Client-b07e81e-Windows-x64.exe)** · 153 358 878 octets · [Fichier sur GitHub](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/multi-3-4-joueurs/windows/Quai-07-v0.9.5-Client-b07e81e-Windows-x64.exe)

SHA-256 `d71174bf323ffd38d9eaed4781d015a5017ee01a9c9e9b232bfff824059f6f6f`

**[Serveur Windows x64 · 0.9.5](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/multi-3-4-joueurs/windows/Quai-07-v0.9.5-Serveur-b07e81e-Windows-x64.exe)** · 131 697 488 octets · [Fichier sur GitHub](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/multi-3-4-joueurs/windows/Quai-07-v0.9.5-Serveur-b07e81e-Windows-x64.exe)

SHA-256 `7f5d1ea567d3e0c22953260e9f74a72e0d229b99853b46aed88df841f50c0989`

Avec Git LFS, récupérez les deux fichiers depuis la branche `multi-3-4-joueurs`. Sous PowerShell, comparez les deux empreintes aux valeurs ci-dessus.

```powershell
git lfs pull --include="windows/Quai-07-v0.9.5-*-b07e81e-Windows-x64.exe"
Get-FileHash -Algorithm SHA256 -Path ".\windows\Quai-07-v0.9.5-*-b07e81e-Windows-x64.exe"
```

**Archive de la version 0.9.4 · LAN 37**

Portables non signés · [Sources `9df5987`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/9df59871c8e4163535b184f86e6a1170290b1748) · Protocole LAN 37

**[Client Windows x64 · 0.9.4](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/multi-3-4-joueurs/windows/Quai-07-v0.9.4-Client-9df5987-Windows-x64.exe)** · 153 351 095 octets · [Fichier sur GitHub](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/multi-3-4-joueurs/windows/Quai-07-v0.9.4-Client-9df5987-Windows-x64.exe)

SHA-256 `d32b4bd938e38995e555a4ecc3154370703829f933ecf10bb4881cad56a00ba8`

**[Serveur Windows x64 · 0.9.4](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/multi-3-4-joueurs/windows/Quai-07-v0.9.4-Serveur-9df5987-Windows-x64.exe)** · 131 692 710 octets · [Fichier sur GitHub](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/multi-3-4-joueurs/windows/Quai-07-v0.9.4-Serveur-9df5987-Windows-x64.exe)

SHA-256 `020c5d59219de56fb66b6fe10c332be30c86cdc2484ac3d4730bf93844e379e2`

Avec Git LFS, récupérez les deux fichiers depuis la branche `multi-3-4-joueurs`. Sous PowerShell, comparez les deux empreintes aux valeurs ci-dessus.

```powershell
git lfs pull --include="windows/Quai-07-v0.9.4-*-9df5987-Windows-x64.exe"
Get-FileHash -Algorithm SHA256 -Path ".\windows\Quai-07-v0.9.4-*-9df5987-Windows-x64.exe"
```

**Archive du premier essai du pointage · LAN 37**

Quai 07 · v0.2.11 · [Sources `6ed8e16`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/6ed8e168b4d85cdaad990bbc0ce7b398f8298244) · Portables Windows x64 non signés

**[Client Windows x64 · 6ed8e16](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Client-6ed8e16-Windows-x64.exe)** · 153 351 096 octets · [Fichier sur GitHub](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Client-6ed8e16-Windows-x64.exe)

SHA-256 `bf61971530e22299c8b17d4918197d994e3e29619564ace5ba168a7295f6a0ba`

**[Serveur Windows x64 · 6ed8e16](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Serveur-6ed8e16-Windows-x64.exe)** · 131 692 758 octets · [Fichier sur GitHub](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Serveur-6ed8e16-Windows-x64.exe)

SHA-256 `412b5b87733673394d80fa4cb62aa3bef84a9ffd6149bd6ed60a9331830f8e2d`

Lancez un seul serveur pour tout le groupe. Chaque joueur a besoin du client, y compris sur le poste qui héberge. Les deux fichiers doivent porter la révision `6ed8e16`. Si GitHub demande une connexion, ouvrez le lien du fichier avec un compte qui accède au dépôt. Dans une copie locale de la branche, Git LFS permet aussi de récupérer les deux portables.

```powershell
git lfs pull --include="windows/Quai-07-v0.2.11-*-6ed8e16-Windows-x64.exe"
```

**Archive du premier serveur dédié · protocole 36**

Quai 07 · v0.2.11 · [Sources `25d4270`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/25d4270bf4ffd082e34d57b8a55ec6697d4df614) · Portables Windows x64 non signés

**[Client Windows x64 · 25d4270](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Client-25d4270-Windows-x64.exe)** · 153 349 379 octets · [Fichier sur GitHub](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Client-25d4270-Windows-x64.exe)

SHA-256 `4bf2c173487f9b9627ca89872ada3cb1eac76cddb6daea8bfda27423a3bf7171`

**[Serveur Windows x64 · 25d4270](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Serveur-25d4270-Windows-x64.exe)** · 131 687 913 octets · [Fichier sur GitHub](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Serveur-25d4270-Windows-x64.exe)

SHA-256 `ea876d084e37523fb8e4004ebc81973411ed5498d9042dbf129a16fc8adf06ff`

Lancez un seul serveur pour tout le groupe. Chaque joueur a besoin du client, y compris sur le poste qui héberge. Les deux fichiers doivent porter la révision `25d4270`. Si GitHub demande une connexion, ouvrez le lien du fichier avec un compte qui accède au dépôt. Dans une copie locale de la branche, Git LFS permet aussi de récupérer les deux portables.

```powershell
git lfs pull --include="windows/Quai-07-v0.2.11-*-25d4270-Windows-x64.exe"
```

**Archive précédente du salon**

**[Télécharger le portable Windows x64 · Salon LAN · f02bf28](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Salon-f02bf28-Windows-x64.exe)**

v0.2.11 · non signé · 153 332 408 octets · [Fichier sur `multi-3-4-joueurs`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Salon-f02bf28-Windows-x64.exe) · [Sources `f02bf28`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/f02bf28ece130bf7f899d8b89149f2c01114a38e)

SHA-256 `ceab89d31bbe08cdc8c1c5c25809b939c684f4e4cc9b396282c3e5a9c8eae075`

L’essai **Salon LAN** affiche **v0.2.11 · f02bf28**. Les deux à quatre postes doivent afficher cette même révision. Si le lien demande une connexion, ouvrez le [fichier du dépôt](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Salon-f02bf28-Windows-x64.exe) avec votre compte GitHub et choisissez **Download raw file**. Dans un clone de `multi-3-4-joueurs` avec Git LFS, utilisez ces commandes.

```powershell
git lfs pull --include="windows/Quai-07-v0.2.11-Salon-f02bf28-Windows-x64.exe"
Get-FileHash -Algorithm SHA256 -Path ".\windows\Quai-07-v0.2.11-Salon-f02bf28-Windows-x64.exe"
```

**Archives précédentes**

**[Télécharger le portable Windows x64 · Multi 4 · a294639](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Multi-4-a294639-Windows-x64.exe)**

v0.2.11 · non signé · 153 323 873 octets · [Fichier sur `multi-3-4-joueurs`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Multi-4-a294639-Windows-x64.exe) · [Sources `a294639`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/a294639c04ec7c04fb55c4c832716949e021c834)

SHA-256 `d674ee9435cbedc26893f72c176c0ab0698e9742a4f5cab12e007bfbc48c7758`

L’essai **LAN à quatre** affiche **v0.2.11 · a294639**. Les deux à quatre postes doivent afficher cette même révision. Si le lien demande une connexion, ouvrez le [fichier du dépôt](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Multi-4-a294639-Windows-x64.exe) avec votre compte GitHub et choisissez **Download raw file**. Dans un clone de `multi-3-4-joueurs` avec Git LFS, utilisez ces commandes.

```powershell
git lfs pull --include="windows/Quai-07-v0.2.11-Multi-4-a294639-Windows-x64.exe"
Get-FileHash -Algorithm SHA256 -Path ".\windows\Quai-07-v0.2.11-Multi-4-a294639-Windows-x64.exe"
```

**Archives précédentes**

**[Télécharger le portable Windows x64 · Tenues PBR 17.7.41 · 16c2a36](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Tenues-17.7.41-16c2a36-Windows-x64.exe)**

v0.2.11 · non signé · 153 315 405 octets · [Fichier sur `correction-visuelle-personnage`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Tenues-17.7.41-16c2a36-Windows-x64.exe) · [Sources `16c2a36`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/16c2a36a02ca12586ebfd7868002108353cb1bed)

SHA-256 `1bb583670d522d65e1c21359c4d0c07484de6c410fedacf8585a9b4fe5367074`

Le menu de cet essai doit afficher **v0.2.11 · 16c2a36**. Si le téléchargement direct demande une connexion, ouvrez le [fichier du dépôt](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Tenues-17.7.41-16c2a36-Windows-x64.exe) et choisissez **Download raw file**. Dans un clone de `correction-visuelle-personnage`, utilisez Git LFS.

```powershell
git lfs pull --include="windows/Quai-07-v0.2.11-Tenues-17.7.41-16c2a36-Windows-x64.exe"
Get-FileHash -Algorithm SHA256 -Path ".\windows\Quai-07-v0.2.11-Tenues-17.7.41-16c2a36-Windows-x64.exe"
```

**[Télécharger le portable Windows x64 · Cariste féminine 17.7.40 · c466f33](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Cariste-17.7.40-c466f33-Windows-x64.exe)**

v0.2.11 · non signé · 153 308 168 octets · [Fichier sur `correction-visuelle-personnage`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Cariste-17.7.40-c466f33-Windows-x64.exe) · [Sources `c466f33`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/c466f330a68dcb9894976fbe9f159a49b112e989)

SHA-256 `e834796d9b7cfb685768f93c75921eda71bcf4be7b3b2e172cd59ab6d17b6858`

Le menu de l’essai 17.7.40 affiche **v0.2.11 · c466f33**. Si le téléchargement direct demande une connexion, ouvrez le [fichier du dépôt](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Cariste-17.7.40-c466f33-Windows-x64.exe) et choisissez **Download raw file**. Dans un clone de `correction-visuelle-personnage`, utilisez Git LFS.

```powershell
git lfs pull --include="windows/Quai-07-v0.2.11-Cariste-17.7.40-c466f33-Windows-x64.exe"
Get-FileHash -Algorithm SHA256 -Path ".\windows\Quai-07-v0.2.11-Cariste-17.7.40-c466f33-Windows-x64.exe"
```

**[Télécharger le portable Windows x64 · Cariste masculin 17.7.39 · 5d23a6e](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Cariste-17.7.39-5d23a6e-Windows-x64.exe)**

v0.2.11 · non signé · 153 304 948 octets · [Fichier sur `correction-visuelle-personnage`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Cariste-17.7.39-5d23a6e-Windows-x64.exe) · [Sources `5d23a6e`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/5d23a6e6f3453278bce4d59b4317141ceefec67d)

SHA-256 `7662d63ce9629ec817aea7be066ae88fd0a3dbbd8aa5d06a525b8e048fd2f4eb`

Le menu de l’essai 17.7.39 affiche **v0.2.11 · 5d23a6e**. Si le téléchargement direct demande une connexion, ouvrez le [fichier du dépôt](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Cariste-17.7.39-5d23a6e-Windows-x64.exe) et choisissez **Download raw file**. Dans un clone de `correction-visuelle-personnage`, utilisez Git LFS.

```powershell
git lfs pull --include="windows/Quai-07-v0.2.11-Cariste-17.7.39-5d23a6e-Windows-x64.exe"
Get-FileHash -Algorithm SHA256 -Path ".\windows\Quai-07-v0.2.11-Cariste-17.7.39-5d23a6e-Windows-x64.exe"
```

**[Télécharger le portable Windows x64 · Maillot masculin 17.7.38 · c9acbc5](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Plage-17.7.38-c9acbc5-Windows-x64.exe)**

v0.2.11 · non signé · 153 299 430 octets · [Fichier sur `correction-visuelle-personnage`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Plage-17.7.38-c9acbc5-Windows-x64.exe) · [Sources `c9acbc5`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/c9acbc581765c0b75252cb9daa7762b2815f4be5)

SHA-256 `0f1500d1f8733557436d9f942644651c30842e0b129e5d97fd1e364458565301`

Le menu de l’essai 17.7.38 affiche **v0.2.11 · c9acbc5**. Si le téléchargement direct demande une connexion, ouvrez le [fichier du dépôt](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Plage-17.7.38-c9acbc5-Windows-x64.exe) et choisissez **Download raw file**. Dans un clone de `correction-visuelle-personnage`, utilisez Git LFS.

```powershell
git lfs pull --include="windows/Quai-07-v0.2.11-Plage-17.7.38-c9acbc5-Windows-x64.exe"
Get-FileHash -Algorithm SHA256 -Path ".\windows\Quai-07-v0.2.11-Plage-17.7.38-c9acbc5-Windows-x64.exe"
```

**[Télécharger le portable Windows x64 · Gants de travail 17.7.37 · 947caa2](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Gants-17.7.37-947caa2-Windows-x64.exe)**

v0.2.11 · non signé · 153 299 323 octets · [Fichier sur `correction-visuelle-personnage`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Gants-17.7.37-947caa2-Windows-x64.exe) · [Sources `947caa2`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/947caa2022158757302215a120b0310d31764180)

SHA-256 `265c1613c079dc902b52f1f372123ebd4bba873ed2dfadaf232df9301a7e5e80`

Le menu de l’essai 17.7.37 affiche **v0.2.11 · 947caa2**. Si le téléchargement direct demande une connexion, ouvrez le [fichier du dépôt](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Gants-17.7.37-947caa2-Windows-x64.exe) et choisissez **Download raw file**. Dans un clone de `correction-visuelle-personnage`, utilisez Git LFS.

```powershell
git lfs pull --include="windows/Quai-07-v0.2.11-Gants-17.7.37-947caa2-Windows-x64.exe"
Get-FileHash -Algorithm SHA256 -Path ".\windows\Quai-07-v0.2.11-Gants-17.7.37-947caa2-Windows-x64.exe"
```

**[Télécharger le portable Windows x64 · Mains nues 17.7.36 · 401faa5](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Pouces-17.7.36-401faa5-Windows-x64.exe)**

v0.2.11 · non signé · 153 299 066 octets · [Fichier sur `correction-visuelle-personnage`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Pouces-17.7.36-401faa5-Windows-x64.exe) · [Sources `401faa5`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/401faa57d14f27798089395ef02c308d523000f5)

SHA-256 `e5a1f7a1ab04ed9e546fbe807c66a4a59d12fd31eb265f30aea820a96868c8cd`

Le menu de l’essai 17.7.36 affiche **v0.2.11 · 401faa5**. Si le téléchargement direct demande une connexion, ouvrez le [fichier du dépôt](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Pouces-17.7.36-401faa5-Windows-x64.exe) et choisissez **Download raw file**. Dans un clone de `correction-visuelle-personnage`, utilisez Git LFS.

```powershell
git lfs pull --include="windows/Quai-07-v0.2.11-Pouces-17.7.36-401faa5-Windows-x64.exe"
Get-FileHash -Algorithm SHA256 -Path ".\windows\Quai-07-v0.2.11-Pouces-17.7.36-401faa5-Windows-x64.exe"
```

**[Télécharger le portable Windows x64 · Mains au volant et aux leviers 17.7.35 · 6fd0cc7](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Mains-17.7.35-6fd0cc7-Windows-x64.exe)**

v0.2.11 · non signé · 153 297 128 octets · [Fichier sur `correction-visuelle-personnage`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Mains-17.7.35-6fd0cc7-Windows-x64.exe) · [Sources `6fd0cc7`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/6fd0cc74ea53eddcb2c22132c2dc77e4782b21d3)

SHA-256 `49630e6b98ae85762e01e8ec59f401afad55cd1d453cec599a7dc644b9f4a33c`

Le menu de l’essai 17.7.35 affiche **v0.2.11 · 6fd0cc7**. Si le téléchargement direct demande une connexion, ouvrez le [fichier du dépôt](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Mains-17.7.35-6fd0cc7-Windows-x64.exe) et choisissez **Download raw file**. Dans un clone de `correction-visuelle-personnage`, utilisez Git LFS.

```powershell
git lfs pull --include="windows/Quai-07-v0.2.11-Mains-17.7.35-6fd0cc7-Windows-x64.exe"
Get-FileHash -Algorithm SHA256 -Path ".\windows\Quai-07-v0.2.11-Mains-17.7.35-6fd0cc7-Windows-x64.exe"
```

**[Télécharger le portable Windows x64 · Guidons du T18 et du G16 17.7.34 · 951922f](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Guidons-17.7.34-951922f-Windows-x64.exe)**

v0.2.11 · non signé · 153 295 119 octets · [Fichier sur `correction-visuelle-personnage`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Guidons-17.7.34-951922f-Windows-x64.exe) · [Sources `951922f`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/951922f0f8be0484ad6f4feb3aff36d09d22e2c0)

SHA-256 `f1a024159f05bd7446ed61ce2c7ce5914a46f3316d21a54a5f36d9edc776e316`

Le menu de l’essai 17.7.34 affiche **v0.2.11 · 951922f**. Si le téléchargement direct demande une connexion, ouvrez le [fichier du dépôt](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Guidons-17.7.34-951922f-Windows-x64.exe) et choisissez **Download raw file**. Dans un clone de `correction-visuelle-personnage`, utilisez Git LFS.

```powershell
git lfs pull --include="windows/Quai-07-v0.2.11-Guidons-17.7.34-951922f-Windows-x64.exe"
Get-FileHash -Algorithm SHA256 -Path ".\windows\Quai-07-v0.2.11-Guidons-17.7.34-951922f-Windows-x64.exe"
```

**[Télécharger le portable Windows x64 · Descente des véhicules 17.7.33 · 9a02560](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Descente-17.7.33-9a02560-Windows-x64.exe)**

v0.2.11 · non signé · 153 295 020 octets · [Fichier sur `correction-visuelle-personnage`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Descente-17.7.33-9a02560-Windows-x64.exe) · [Sources `9a02560`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/9a02560343663539986e99d06f518ab557d15a0b)

SHA-256 `de47432828988af8ac271c6a0e72cef851ecb610b33f2d95b677f60205a4196e`

Le menu de l’essai 17.7.33 affiche **v0.2.11 · 9a02560**. Si le téléchargement direct demande une connexion, ouvrez le [fichier du dépôt](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Descente-17.7.33-9a02560-Windows-x64.exe) et choisissez **Download raw file**. Dans un clone de `correction-visuelle-personnage`, utilisez Git LFS.

```powershell
git lfs pull --include="windows/Quai-07-v0.2.11-Descente-17.7.33-9a02560-Windows-x64.exe"
Get-FileHash -Algorithm SHA256 -Path ".\windows\Quai-07-v0.2.11-Descente-17.7.33-9a02560-Windows-x64.exe"
```

**[Télécharger le portable Windows x64 · Corps en vue subjective 17.7.32 · 0a175d4](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Personnages-17.7.32-0a175d4-Windows-x64.exe)**

v0.2.11 · non signé · 153 292 986 octets · [Fichier sur `correction-visuelle-personnage`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Personnages-17.7.32-0a175d4-Windows-x64.exe) · [Sources `0a175d4`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/0a175d442ba8d9eff8b37cb506e94090268fdae7)

SHA-256 `1e51305e8149dc11122e1a174986ea2db2584affaa956d4c82657f2702844ea1`

Le menu de l’essai 17.7.32 affiche **v0.2.11 · 0a175d4**. Si le téléchargement direct demande une connexion, ouvrez le [fichier du dépôt](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Personnages-17.7.32-0a175d4-Windows-x64.exe) et choisissez **Download raw file**. Dans un clone de `correction-visuelle-personnage`, utilisez Git LFS.

```powershell
git lfs pull --include="windows/Quai-07-v0.2.11-Personnages-17.7.32-0a175d4-Windows-x64.exe"
Get-FileHash -Algorithm SHA256 -Path ".\windows\Quai-07-v0.2.11-Personnages-17.7.32-0a175d4-Windows-x64.exe"
```

**Publications de `main` antérieures à la 0.9.4.** La version `v0.2.11` est commune à plusieurs révisions. Pour identifier celle du jeu publié, vérifiez ces trois points.

1. Relevez le SHA du [dernier commit de `main`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commits/main/). Dans [Quai 07 Windows](https://github.com/azraellect-tech/Boite-Caisse.Simu/actions/workflows/windows.yml?query=branch%3Amain), attendez le succès de `gameplay`, `build` et `release` pour ce SHA.
2. Sur [GitHub Releases](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/latest), vérifiez que le tag `windows-<révision>` reprend les sept premiers caractères de ce SHA et que le tag cible bien le commit complet. Si le tag diffère, la page présente encore une autre version.
3. Téléchargez `Quai-07-v0.2.11-Windows-x64.exe`. Vérifiez la taille et l’empreinte SHA-256 de la pièce jointe GitHub, puis la révision affichée au menu. Dans une extraction, `package.json` doit indiquer cette même révision dans `quaiRevision`. Utilisez le même fichier pour les deux joueurs.

**Archive d’essai.** Le fichier ci-dessous conserve la révision du jeu testée sur `essai-17.7`. Son empreinte ne s’applique qu’à cette archive.

**[Télécharger le portable Windows x64 · Voix du cariste 17.7.31 · 53e4f26](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Voix-17.7.31-53e4f26-Windows-x64.exe)** · v0.2.11 · non signé · 153,3 Mo · [Fichier de la branche `essai-17.7`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-17.7/windows/Quai-07-v0.2.11-Voix-17.7.31-53e4f26-Windows-x64.exe) · 153 291 078 octets. SHA-256 `139080cf9c84f307118744e12c58c5e0ea21381ce514dae08777ec51e935cd7b`. Dans le menu, vérifiez `v0.2.11 · 53e4f26`. [Comparer les deux voix](README.md#voix-du-cariste--essai-17731).

**[Portable précédent · Transpalette manuel 17.7.30 · c9095b9](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Transpalette-17.7.30-c9095b9-Windows-x64.exe)** · v0.2.11 · non signé · 152,6 Mo · [Fichier de la branche `essai-17.7`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-17.7/windows/Quai-07-v0.2.11-Transpalette-17.7.30-c9095b9-Windows-x64.exe) · 152 631 174 octets. SHA-256 `c60e2bc2495bd08d14c567ede5fa2e928696d7e9c4c600c443cbb050c88a710a`. Dans le menu, vérifiez `v0.2.11 · c9095b9`. [Essayer le transpalette manuel](README.md#transpalette-manuel--essai-17730).

**[Portable précédent · À pied 17.7.29 · 7d3b828](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Pieton-17.7.29-7d3b828-Windows-x64.exe)** · v0.2.11 · non signé · 152,1 Mo · [Fichier de la branche `essai-17.7`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-17.7/windows/Quai-07-v0.2.11-Pieton-17.7.29-7d3b828-Windows-x64.exe) · 152 092 162 octets. SHA-256 `eb11ce3c99e7667c8f0465385e8f29e5fc1a38a3016a130a9a7b6ef1bde79898`. Dans le menu, vérifiez `v0.2.11 · 7d3b828`. [Essayer les bruitages et la scanette](README.md#à-pied--essai-17729).

**[Portable précédent · Vitesses 17.7.28 · 019958c](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Vitesses-17.7.28-019958c-Windows-x64.exe)** · v0.2.11 · non signé · 150,9 Mo · [Fichier de la branche `essai-17.7`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-17.7/windows/Quai-07-v0.2.11-Vitesses-17.7.28-019958c-Windows-x64.exe) · 150 893 982 octets. SHA-256 `ddba1a5b1c906d4092be3d41fa8bb4c0188843c871114545e596f5c60643c0e8`. Dans le menu, vérifiez `v0.2.11 · 019958c`. [Essayer les vitesses et les leviers](README.md#vitesses--essai-17728).

**[Portable précédent · Pompe 17.7.26 · 014f38b](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Pompe-17.7.26-014f38b-Windows-x64.exe)** · v0.2.11 · non signé · 158,9 Mo · [Fichier de la branche `essai-17.7`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-17.7/windows/Quai-07-v0.2.11-Pompe-17.7.26-014f38b-Windows-x64.exe) · 158 907 921 octets. SHA-256 `47aa888a1da03c9608cd4d1fa11e667de5c9bd8ef1e0b3cdba8f021c14bcfdde`. Dans le menu, vérifiez `v0.2.11 · 014f38b`. [Contrôler le boîtier de pompe](README.md#pompe--essai-17726).

**[Portable précédent · Icône 17.7.25 · 21c4df8](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Icone-17.7.25-21c4df8-Windows-x64.exe)** · v0.2.11 · non signé · 158,9 Mo · [Fichier de la branche `essai-17.7`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-17.7/windows/Quai-07-v0.2.11-Icone-17.7.25-21c4df8-Windows-x64.exe) · 158 907 451 octets. SHA-256 `46f175eb3d34cdef5638e57d601a12bd97f2c5e505ade13630daf3932b7ce028`. Dans le menu, vérifiez `v0.2.11 · 21c4df8`. [Contrôler l’icône sous Windows](README.md#icône--essai-17725).

**[Portable précédent · Portes 17.7.24 · 9d35874](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Portes-17.7.24-9d35874-Windows-x64.exe)** · v0.2.11 · non signé · 158,4 Mo · [Fichier de la branche `essai-17.7`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-17.7/windows/Quai-07-v0.2.11-Portes-17.7.24-9d35874-Windows-x64.exe) · 158 397 676 octets. SHA-256 `07e04b529ffe0a3cc42ea2c86f03dce92e4b295cdb40bb72c3cb593a616f7618`. Dans le menu, vérifiez `v0.2.11 · 9d35874`. Vérifiez [les passages du garage et du personnel](README.md#portes--essai-17724).

**[Portable précédent · Silhouettes 17.7.23 · 457b168](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Silhouettes-17.7.23-457b168-Windows-x64.exe)** · v0.2.11 · non signé · 158,4 Mo · [Fichier de la branche `essai-17.7`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-17.7/windows/Quai-07-v0.2.11-Silhouettes-17.7.23-457b168-Windows-x64.exe) · 158 397 409 octets. SHA-256 `24183387119321b1dd21e48319960e8d929b63f164f2d97e5cfe390db9c4d283`. Dans le menu, vérifiez `v0.2.11 · 457b168`. À l’accueil, appuyez sur **E** devant la penderie. Comparez [les deux silhouettes](README.md#silhouettes--essai-17723).

**[Portable précédent · Plage 17.7.22 · d04064b](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Plage-17.7.22-d04064b-Windows-x64.exe)** · v0.2.11 · non signé · 158,4 Mo · [Fichier de la branche `essai-17.7`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-17.7/windows/Quai-07-v0.2.11-Plage-17.7.22-d04064b-Windows-x64.exe) · 158 394 712 octets. SHA-256 `91a6690d705d70f97b3a287946b3a1a69ca38951c1a6c79181972c546e2ab7ca`. Dans le menu, vérifiez `v0.2.11 · d04064b`. À l’accueil, appuyez sur **E** devant la penderie. Choisissez [la tenue de plage et ses accessoires](README.md#plage--essai-17722).

**[Portable précédent · Silhouette 17.7.21 · d4ea095](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Silhouette-17.7.21-d4ea095-Windows-x64.exe)** · v0.2.11 · non signé · 158,4 Mo · [Fichier de la branche `essai-17.7`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-17.7/windows/Quai-07-v0.2.11-Silhouette-17.7.21-d4ea095-Windows-x64.exe) · 158 385 676 octets. SHA-256 `064ec5026f3fd37cd0acae037d4dad07095b34c11aa4980337fc488f0f229d83`. Dans le menu, vérifiez `v0.2.11 · d4ea095`. À l’accueil, appuyez sur **E** devant la penderie. Sélectionnez **Féminin** pour [comparer les silhouettes dans une même tenue](README.md#silhouette--essai-17721).

**[Portable précédent · Accueil 17.7.20 · 3e48633](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Accueil-17.7.20-3e48633-Windows-x64.exe)** · v0.2.11 · non signé · 158,4 Mo · [Fichier de la branche `essai-17.7`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-17.7/windows/Quai-07-v0.2.11-Accueil-17.7.20-3e48633-Windows-x64.exe) · 158 383 481 octets. SHA-256 `6b619ccb0cc1fd5d14a06bf2719d1d51faee0ad8870f96d430cfb8383ed3b39e`. Dans le menu, vérifiez `v0.2.11 · 3e48633`. À l’accueil, appuyez sur **E** devant la penderie pour [choisir votre modèle](README.md#accueil-et-caristes--essai-17720), puis suivez le chemin violet jusqu’au garage sud.

**[Portable précédent · Vestiaire 17.7.19 · 11abc51](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Vestiaire-17.7.19-11abc51-Windows-x64.exe)** · v0.2.11 · non signé · 158,4 Mo · [Fichier de la branche `essai-17.7`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-17.7/windows/Quai-07-v0.2.11-Vestiaire-17.7.19-11abc51-Windows-x64.exe) · 158 374 719 octets. SHA-256 `1ffb9a8839d9ce95afa2c309a4d8775bceb3eac05f2889cfd7bc0734d53f2356`. Dans le menu, vérifiez `v0.2.11 · 11abc51`. Depuis le garage sud, empruntez le passage **Personnel** à pied et suivez le chemin violet jusqu’à **Accueil**. Appuyez sur **E** devant la penderie pour [essayer une tenue](README.md#vestiaire--essai-17719).

**[Portable précédent · Gants 17.7.18 · 1ccabfd](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Gants-17.7.18-1ccabfd-Windows-x64.exe)** · v0.2.11 · non signé · 158,3 Mo · [Fichier de la branche `essai-17.7`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-17.7/windows/Quai-07-v0.2.11-Gants-17.7.18-1ccabfd-Windows-x64.exe) · 158 338 114 octets. SHA-256 `f81b4a4cdc50c6a814a29a1bbf23ec341a6a74ca9590a044aa4c08382636b123`. Dans le menu, vérifiez `v0.2.11 · 1ccabfd`. Ouvrez **F2 → Travail à pied → Parcours complet**. Utilisez **V** pour observer les gants dans les deux vues et la **molette** pour comparer les outils.

**[Portable précédent · Paliers 17.7.17 · 693de04](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Paliers-17.7.17-693de04-Windows-x64.exe)** · v0.2.11 · non signé · 158,3 Mo · [Fichier de la branche `essai-17.7`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-17.7/windows/Quai-07-v0.2.11-Paliers-17.7.17-693de04-Windows-x64.exe) · 158 332 285 octets. SHA-256 `9129fed286c1e8284c4fc9886ec26b41c00a860a535aa38a7fef6a09d72c997c`. Dans le menu, vérifiez `v0.2.11 · 693de04`. Dans **Nouvelle carrière**, laissez les sept paliers activés. Consultez **Tab → Commandes** puis **Tab → Campagne**.

**[Portable précédent · Conteneurs 17.7.16 · 1999f86](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Conteneurs-17.7.16-1999f86-Windows-x64.exe)** · v0.2.11 · non signé · 158,3 Mo · [Fichier de la branche `essai-17.7`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-17.7/windows/Quai-07-v0.2.11-Conteneurs-17.7.16-1999f86-Windows-x64.exe) · 158 319 433 octets. SHA-256 `75a1a3f379c376e955e8fe147385356072bb137e0ed6915b9c471401984c6944`. Dans le menu, vérifiez `v0.2.11 · 1999f86`. Choisissez **Mode libre → Y → Conteneurs** pour un essai gratuit ou **Tab → Boutique → Conteneurs** en carrière.

**[Portable précédent · Progression 17.7.15 · bb62b8d](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Parc-17.7.15-bb62b8d-Windows-x64.exe)** · v0.2.11 · non signé · 158,3 Mo · [Fichier de la branche `essai-17.7`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-17.7/windows/Quai-07-v0.2.11-Parc-17.7.15-bb62b8d-Windows-x64.exe) · 158 299 317 octets. SHA-256 `1d437b24a02e9cb2b3e18b9f077c2e7fc9845bd2783c82f0d7fc0da3c883b640`. Dans le menu, vérifiez `v0.2.11 · bb62b8d`. Commencez une nouvelle carrière avec le T18 ou choisissez **Mode libre → Y → Exercices véhicules** pour accéder aux sept engins.

**[Portable précédent · Atelier de conduite 17.7.14 · 0b91edb](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Atelier-17.7.14-0b91edb-Windows-x64.exe)** · v0.2.11 · non signé · 158,3 Mo · [Fichier de la branche `essai-17.7`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-17.7/windows/Quai-07-v0.2.11-Atelier-17.7.14-0b91edb-Windows-x64.exe) · 158 292 595 octets. SHA-256 `766ce2706e1a95c3b3040ad6d26cfb116fba47e0e098055c294eb144a9c7c396`. Dans le menu, vérifiez `v0.2.11 · 0b91edb`. Choisissez **Mode libre → Y → Exercices véhicules**. Lancez le relais ou sélectionnez un engin.

**[Portable précédent · Porte mobile 17.7.13 · b5549a2](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Porte-mobile-17.7.13-b5549a2-Windows-x64.exe)** · v0.2.11 · non signé · 158,3 Mo · [Fichier de la branche `essai-17.7`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-17.7/windows/Quai-07-v0.2.11-Porte-mobile-17.7.13-b5549a2-Windows-x64.exe) · 158 282 346 octets. SHA-256 `8781a4df2ea6be3fb473c3575a9ed798c51c119532c07d0a6850349325e3a55e`. Dans le menu, vérifiez `v0.2.11 · b5549a2`. À la porte est, comparez le passage à pied, en chariot à vide et avec une palette levée pendant la montée et la descente du tablier. Utilisez cette même révision pour les deux joueurs.

**[Portable précédent · Manutention 17.7.12 · b675ba1](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Manutention-17.7.12-b675ba1-Windows-x64.exe)** · v0.2.11 · non signé · 158,3 Mo · [Fichier de la branche `essai-17.7`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-17.7/windows/Quai-07-v0.2.11-Manutention-17.7.12-b675ba1-Windows-x64.exe) · 158 280 680 octets. SHA-256 `185750f691848e9443a0e03e4b12f15b75c48289c2bbf871d0c12a82c0904a59`. Dans le menu, vérifiez `v0.2.11 · b675ba1`. Sur L1, posez une palette ordinaire au premier niveau avec Espace et reculez à vide avant de la reprendre. Utilisez cette même révision pour les deux joueurs.

**[Portable précédent · Porte 17.7.11 · f26f97f](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Porte-17.7.11-f26f97f-Windows-x64.exe)** · v0.2.11 · non signé · 158,3 Mo · [Fichier de la branche `essai-17.7`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-17.7/windows/Quai-07-v0.2.11-Porte-17.7.11-f26f97f-Windows-x64.exe) · 158 278 951 octets. SHA-256 `54e43347cdb29f374bab14aa1b93e814e9421a015097b48202395d734aa78e61`. Dans le menu, vérifiez `v0.2.11 · f26f97f`. En cabine, regardez les deux montants de la porte est depuis le hall, puis depuis la cour. Utilisez cette même révision pour les deux joueurs.

**[Portable précédent · Fluidité 17.7.10 · 1194543](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Fluidite-17.7.10-1194543-Windows-x64.exe)** · v0.2.11 · non signé · 158,3 Mo · [Fichier de la branche `essai-17.7`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-17.7/windows/Quai-07-v0.2.11-Fluidite-17.7.10-1194543-Windows-x64.exe) · 158 278 807 octets. SHA-256 `e46f0852c6a8469258d708a3ed86918c7fd6b32583ef5c4146c21e0d316d6ff6`. Dans le menu, vérifiez `v0.2.11 · 1194543`. Choisissez **F10 → Cour · Transitions et saccades · 45 s**. Utilisez cette même révision pour les deux joueurs.

**[Portable précédent · Fourches 17.7.9 · 8315772](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Fourches-17.7.9-8315772-Windows-x64.exe)** · v0.2.11 · non signé · 158,3 Mo · [Fichier de la branche `essai-17.7`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-17.7/windows/Quai-07-v0.2.11-Fourches-17.7.9-8315772-Windows-x64.exe) · 158 273 749 octets. SHA-256 `0c4d80d095dfdf1b7213e0dd00503311aa58b60afa4306af37d3d9bf1b3b6517`. Dans le menu, vérifiez `v0.2.11 · 8315772`. Choisissez **F10 → Cour · Transitions et saccades · 45 s**. Utilisez cette même révision pour les deux joueurs.

**[Portable précédent · 17.7.8 · 1e0bc9a](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Fluidite-17.7-1e0bc9a-Windows-x64.exe)** · v0.2.11 · non signé · 133,5 Mo · [Fichier de la branche `essai-17.7`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-17.7/windows/Quai-07-v0.2.11-Fluidite-17.7-1e0bc9a-Windows-x64.exe) · 133 538 655 octets. SHA-256 `9324ecdc00a7fc2ab25479a1b5f9228976bfe13425e381eaae5e389a36f43155`. Dans le menu, vérifiez `v0.2.11 · 1e0bc9a`. Choisissez **F10 → Cour · Transitions et saccades · 45 s**. Utilisez cette même révision pour les deux joueurs.

**[Télécharger le portable Windows x64 · Cour 17.7 · cf6011b](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Cour-17.7-cf6011b-Windows-x64.exe)** · v0.2.11 · non signé · 158,3 Mo · [Fichier de la branche `essai-17.7`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-17.7/windows/Quai-07-v0.2.11-Cour-17.7-cf6011b-Windows-x64.exe) · 158 263 865 octets. SHA-256 `f70f0b61278d002ff8ed48ed7789642fd23182f2e6acfa87f4adc6c3acd9a117`. Dans le menu, vérifiez `v0.2.11 · cf6011b`. Ouvrez **Service libre → Y**. Utilisez cette même révision pour les deux joueurs.

**[Télécharger le portable Windows x64 · Garage sud 17.6 · 0509992](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.6/windows/Quai-07-v0.2.11-Garage-sud-17.6-0509992-Windows-x64.exe)** · v0.2.11 · non signé · 158,2 Mo · [Fichier sur la branche `essai-17.6`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-17.6/windows/Quai-07-v0.2.11-Garage-sud-17.6-0509992-Windows-x64.exe) · 158 224 547 octets. SHA-256 `215914bf6100d3b53cb3722e4fdd63f3684974695678dd37f229b556431c1176`. Ouvrir **Service libre → P · Garage**. En LAN, utiliser la révision `0509992` sur les deux postes.

**Ancien plan du dépôt · LAN 23.** **[Télécharger le portable Windows x64 · 17.6 · 9f59bcf](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.6/windows/Quai-07-v0.2.11-Parc-17.6-9f59bcf-Windows-x64.exe)** · v0.2.11 · non signé · 136,0 Mo · [Fichier sur la branche `essai-17.6`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-17.6/windows/Quai-07-v0.2.11-Parc-17.6-9f59bcf-Windows-x64.exe) · 135 966 713 octets. SHA-256 `3d4e215c9016ce49181ba48b56b763a55dbb986510a0f2dc0d42280a7a06d235`. Ouvrir **Service libre → P · Garage**. En LAN, utiliser la révision `9f59bcf` sur les deux postes.

**[Publications Windows x64](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases)** · En réseau, utilisez les portables de même révision en tête de cette section. Les liens ci-dessous conservent les essais précédents.

**Essai 17.5.8 · Recharge manuelle.** **[Télécharger le portable Windows x64 · v0.2.11 · a8df184](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Recharge-17-5-8-a8df184-Windows-x64.exe)** · Portable non signé · 158,2 Mo. [Fichier sur la branche d’essai](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-journees-17-1/windows/Quai-07-v0.2.11-Recharge-17-5-8-a8df184-Windows-x64.exe) de 158 185 087 octets. SHA-256 `7e19cdce7839348d13b6e3bb044f339f6865bdffa1bd6907f1b118e5acaa4f4d`. Essayez **F2 → Travail à pied → 08 · Recharger le chariot**. En LAN, utilisez la révision `a8df184` sur les deux postes.

**Essai 17.5.8 · Visibilité des renforts.** **[Télécharger le portable Windows x64 · v0.2.11 · b3a3c33](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Renforts-17-5-8-b3a3c33-Windows-x64.exe)** · Portable non signé · 158,2 Mo. [Fichier sur la branche d’essai](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-journees-17-1/windows/Quai-07-v0.2.11-Renforts-17-5-8-b3a3c33-Windows-x64.exe) de 158 171 058 octets. SHA-256 `d6d8a3efcf0c40b98eb0b924e3145c29bf5159f1911cc9b7db3084fc14030946`. Pour tester, choisissez **F2 → Travail à pied → 02 · Sangler et filmer**, puis observez L001 à distance. En LAN, utilisez la révision `b3a3c33` sur les deux postes.

**Essai 17.5.8 · État des colis.** **[Télécharger le portable Windows x64 · v0.2.11 · cf45e2e](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Etat-17-5-8-cf45e2e-Windows-x64.exe)** · Portable non signé · 158,2 Mo. [Fichier sur la branche d’essai](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-journees-17-1/windows/Quai-07-v0.2.11-Etat-17-5-8-cf45e2e-Windows-x64.exe) de 158 170 168 octets. SHA-256 `1e45b7aa66d23878bf7377f5c50ab14e0bf4e3c4ac45c079acf7d4aad46cf642`. Utilisez la révision `cf45e2e` sur les deux postes en LAN. Essayez **F1 → Vitrage vertical** à D01. Vérifiez la différence entre les sangles et les points dans la fiche **I**. En carrière, contrôlez le versement dans **Tab → Finances**.

**Essai 17.5.8 · Chutes sur les quais.** **[Télécharger le portable Windows x64 · v0.2.11 · 5707478](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Chutes-17-5-8-5707478-Windows-x64.exe)** · Portable non signé · 158,2 Mo. [Fichier sur la branche d’essai](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-journees-17-1/windows/Quai-07-v0.2.11-Chutes-17-5-8-5707478-Windows-x64.exe) de 158 164 792 octets. SHA-256 `53f9577b50b8bc35b75e69212d2e87ca9cb2d961e7c486485425b0acab6d7322`. Utilisez la révision `5707478` sur les deux postes en LAN. L’hôte lance **F2 → Travail à pied** en service libre. Choisissez **07 · Chute au quai D01**. Restez sur les rouleaux pour voir la projection et le relevage automatique. Rejouez en vous décalant avec **Q** ou **D**.

**Essai 17.5.8 · Transpalette de poche.** **[Télécharger le portable Windows x64 · v0.2.11 · 3d77795](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Timon-17-5-8-3d77795-Windows-x64.exe)** · Portable non signé · 158,1 Mo. [Fichier sur la branche d’essai](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-journees-17-1/windows/Quai-07-v0.2.11-Timon-17-5-8-3d77795-Windows-x64.exe) de 158 099 756 octets. SHA-256 `5008dc756a7da477282cf286e61497d7c4359f33bd92850a84ea8476157857d8`. Utilisez la révision `3d77795` sur les deux postes en LAN. L’hôte lance **F2 → Travail à pied** en service libre. L’exercice 03 démarre face à la palette L001. Utilisez E pour sortir ou ranger le transpalette, Espace pour lever ou déposer. Le clic droit commande les autres outils.

**Correctif 17.5.8 · Outils à pied.** **[Télécharger le portable Windows x64 · v0.2.11 · a7da5b9](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Outils-17-5-8-a7da5b9-Windows-x64.exe)** · Portable non signé · 158,0 Mo. [Fichier sur la branche d’essai](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-journees-17-1/windows/Quai-07-v0.2.11-Outils-17-5-8-a7da5b9-Windows-x64.exe) de 158 027 163 octets. SHA-256 `92c885d3679f063f8708cd0e634a9f3504f8ca992ab54e5b824832a405efed99`. Utilisez la révision `a7da5b9` sur les deux postes en LAN. L’hôte lance **F2 → Travail à pied** en service libre. Les exercices 01 à 03 regroupent la scanette, le sanglage, le film et le transpalette.

**Essai groupé 17.5 · Travail à pied jusqu’à la 17.5.8.** **[Télécharger le portable Windows x64 · v0.2.11 · 9d71f00](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Atelier-17-5-8-9d71f00-Windows-x64.exe)** · Portable non signé · 158,0 Mo. [Fichier sur la branche d’essai](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-journees-17-1/windows/Quai-07-v0.2.11-Atelier-17-5-8-9d71f00-Windows-x64.exe) de 158 019 011 octets. SHA-256 `bb4f6eeab346b94855113e4443a4d5592e582b40809d7658d00eada59986a241`. Utilisez la révision `9d71f00` sur les deux postes en LAN. Ouvrez **F2 → Travail à pied → Parcours complet**. Pour jouer à deux, l’hôte lance le parcours après la connexion en service libre.

**Essai 17.5.2 · Animations et marche à deux.** **[Télécharger le portable Windows x64 · v0.2.11 · e2967f0](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Duo-17-5-2-e2967f0-Windows-x64.exe)** · Portable non signé · 158,0 Mo. [Fichier sur la branche d’essai](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-journees-17-1/windows/Quai-07-v0.2.11-Duo-17-5-2-e2967f0-Windows-x64.exe) de 157 989 865 octets. SHA-256 `138bad3549f81b2c153215d4f2996dbad65d5e3691e2a4375776bf9f4c65eca0`. Utilisez la révision `e2967f0` sur les deux postes en LAN. Garez les chariots à vide, fourches au sol, puis appuyez chacun sur **X** pour descendre.

**Essai 17.5.1 · Travail à pied.** **[Télécharger le portable Windows x64 · v0.2.11 · 903269e](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Cariste-17-5-1-903269e-Windows-x64.exe)** · Portable non signé · 158,0 Mo. [Fichier sur la branche d’essai](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-journees-17-1/windows/Quai-07-v0.2.11-Cariste-17-5-1-903269e-Windows-x64.exe) de 157 982 749 octets. SHA-256 `b22ae2aa168d09e33acbeec04d09952ca4e36e6e9e4a6bf8fdca60b9a1f8a5b2`. Depuis le mode libre solo, appuyez sur **X** pour descendre, puis **V** pour passer à hauteur des yeux. Dans cette archive, les deux joueurs restent au volant en LAN.

**Correctif 17.4 · Fond permanent des tapis.** **[Télécharger le portable Windows x64 · v0.2.11 · 318b926](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Fond-tapis-17-4-318b926-Windows-x64.exe)** · Portable non signé · 158,0 Mo. [Fichier sur la branche d’essai](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-journees-17-1/windows/Quai-07-v0.2.11-Fond-tapis-17-4-318b926-Windows-x64.exe) de 157 974 043 octets. SHA-256 `7e3b71db5b38abace19c45510bc2c29a3a657ec1a6110864cce186aa56d463f7`. Utilisez la révision `318b926` sur les deux postes en LAN. En cabine, observez la paroi d’E01 ou E02 avant puis après un passage. Les dix scènes restent accessibles avec **G à l’accueil**.

**Essai 17.4 · Gags des tapis E01 et E02.** **[Télécharger le portable Windows x64 · v0.2.11 · 37c9471](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Gags-17-4-37c9471-Windows-x64.exe)** · Portable non signé · 158,0 Mo. [Fichier sur la branche d’essai](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-journees-17-1/windows/Quai-07-v0.2.11-Gags-17-4-37c9471-Windows-x64.exe) de 157 973 776 octets. SHA-256 `69c56833b021c15682aa51758883b71cb077ee42c761d1175fefd1759343c8bd`. Utilisez la même révision `37c9471` sur les deux postes en LAN. Appuyez sur **G à l’accueil** pour jouer chaque scène séparément.

**Essai 17.4 · Quais E01 à E04.** **[Télécharger le portable Windows x64 · v0.2.11 · 28c3b13](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Quais-E01-E04-17-4-28c3b13-Windows-x64.exe)** · Portable non signé · 157,9 Mo. [Fichier sur la branche d’essai](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-journees-17-1/windows/Quai-07-v0.2.11-Quais-E01-E04-17-4-28c3b13-Windows-x64.exe) de 157 948 543 octets. SHA-256 `4bf1338cd7b644aca205f7699d1625589caf0009705f73215e7d9948a473c478`. En LAN, utilisez la révision `28c3b13` sur les deux postes. Pour comparer les deux équipements, ouvrez **F2 → 11 · Deux tournées → E03 chariot · E04 tapis**.

**Correctif 17.4 · Porte du quai S01.** **[Télécharger le portable Windows x64 · v0.2.11 · db8873a](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Porte-S01-17-4-db8873a-Windows-x64.exe)** · Portable non signé · 157,9 Mo. [Fichier sur la branche d’essai](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-journees-17-1/windows/Quai-07-v0.2.11-Porte-S01-17-4-db8873a-Windows-x64.exe) de 157 943 251 octets. SHA-256 `22fe5347d8e195750f7136c702e86fb54b4e5812c32456df1149af01a3d30690`. Utilisez `db8873a` sur les deux postes. Après le départ du camion, la porte de S01 reste fermée et le pont relevé.

**Premier essai 17.4 · Semi-remorques.** **[Télécharger le portable Windows x64 · v0.2.11 · 6f9c811](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Semi-remorques-17-4-6f9c811-Windows-x64.exe)** · Portable non signé · 135,7 Mo. [Fichier sur la branche d’essai](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-journees-17-1/windows/Quai-07-v0.2.11-Semi-remorques-17-4-6f9c811-Windows-x64.exe) de 135 720 836 octets. SHA-256 `d78529f0ed386065b37316d1992c877417f5eb3a2969f2ec82a702ea0b240390`. Sur les deux postes, vérifiez la révision `6f9c811`. Ouvrez **F2 → 08** pour démarrer à S01 sans modifier votre carrière.

**Essai 17.3 · Correctif du sauvetage.** [Télécharger le portable Windows x64 des missions de manutention](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Sauvetage-17-3-5773bd6-Windows-x64.exe). Le menu doit afficher `v0.2.11 · 5773bd6` sur les deux postes en LAN. [Fichier sur la branche commune](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-journees-17-1/windows/Quai-07-v0.2.11-Sauvetage-17-3-5773bd6-Windows-x64.exe) de 135 715 141 octets. L’empreinte SHA-256 est `8bdf59b6428e167862c9c7d1e1486e9872c40fc4eafc34735b66023a81db4b9a`. Le portable est non signé. Pour essayer les sept missions sans toucher à la carrière, appuyez sur **F2** depuis l’accueil.

**Premier essai 17.3.** [Télécharger la révision `07e1040` pour comparaison](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Manutention-17-3-07e1040-Windows-x64.exe). Sur cette version, la verrerie se cassait trop vite dans les virages.

**Essai 17.2.** [Télécharger le portable Windows x64 des marchandises spéciales](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Marchandises-17-2-baa5ef6-Windows-x64.exe). Le menu doit afficher `v0.2.11 · baa5ef6` sur les deux postes en LAN. [Fichier sur la branche commune](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-journees-17-1/windows/Quai-07-v0.2.11-Marchandises-17-2-baa5ef6-Windows-x64.exe) de 135 707 364 octets. L’empreinte SHA-256 est `8e6cf96b52563fc94b7988793ec090504b70fd856b573c94f2c811b12ad596f7`. Le portable est non signé. Pour essayer les huit charges sans toucher à la carrière, appuyez sur **F1** depuis l’accueil.

**Essai 17.1.** [Télécharger le portable Windows x64 des journées variées](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Journees-17-1-2a284b2-Windows-x64.exe). Vérifiez la mention `v0.2.11 · 2a284b2`. Le [fichier conservé sur `essai-journees-17-1`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-journees-17-1/windows/Quai-07-v0.2.11-Journees-17-1-2a284b2-Windows-x64.exe) pèse 135 694 814 octets. Son empreinte SHA-256 est `fdbd07b6020b24d3c01477c34f0492389b66a12e9502eb02d65718bad2d204b3`. Ce portable est non signé.

**Publication historique.** [Télécharger le portable Windows x64 de la v0.2.11](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/download/windows-e86aa35/Quai-07-v0.2.11-Windows-x64.exe). Vérifier que le menu affiche `v0.2.11 · e86aa35` sur les deux PC. Les sept caractères correspondent à la révision utilisée pour la [publication Windows](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/tag/windows-e86aa35).

**Version précédente.** [Télécharger la v0.2.10 · 4247569](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/download/windows-4247569/Quai-07-v0.2.10-Windows-x64.exe).

**Archive.** [Télécharger la v0.2.9 · 0b6bd25](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/download/windows-0b6bd25/Quai-07-v0.2.9-Windows-x64.exe).

**Archive de l’essai des chariots en LAN.** [Télécharger le portable Windows x64](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-chariots-lan/windows/Quai-07-v0.2.8-Chariots-LAN-74231a9-Windows-x64.exe) de la branche `essai-chariots-lan`. Le menu doit afficher `v0.2.8 · 74231a9` sur les deux PC. Le [fichier archivé sur la branche d’essai](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-chariots-lan/windows/Quai-07-v0.2.8-Chariots-LAN-74231a9-Windows-x64.exe) pèse 135 683 529 octets. Son empreinte SHA-256 est `9277265c8a8ae5a674e2b97aa8d6a20d87e369526cd709495facbe04d4a123c1`.

**Version sonore précédente.** [Télécharger la v0.2.8 · 986295d](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/download/windows-986295d/Quai-07-v0.2.8-Windows-x64.exe).

**Archives des essais.** Sur `essai-bruitages`, [télécharger le portable Windows x64 pour les essais sonores](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-bruitages/windows/Quai-07-v0.2.7-Diesel-b2da172-Windows-x64.exe). Le menu doit afficher `v0.2.7 · b2da172`. Le fichier est conservé dans `windows` avec Git LFS. Son empreinte SHA-256 est `2249c20fa59fac865121308c1bd6d631acf521c72e3ba5253e864c68e529aec2`.

Sur `essai-reflets-1.1`, ouvrir l’exécution [Quai 07 Windows](https://github.com/azraellect-tech/Boite-Caisse.Simu/actions/workflows/windows.yml?query=branch%3Aessai-reflets-1.1) correspondant à la révision, puis télécharger **Quai-07-Windows-x64** dans les artefacts et extraire le portable. Le second artefact **Quai-07-Fourches-8.1** contient six paires de captures 1080p à 144 palettes sans rampes, le menu F10 et le détail des compteurs dans `comparaison.csv`. Vérifier la révision et les deux téléchargements. La publication officielle reste réservée à `main`.

Pour récupérer le portable **Voix du cariste 17.7.31**, ouvrez le [fichier sur la branche d’essai](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-17.7/windows/Quai-07-v0.2.11-Voix-17.7.31-53e4f26-Windows-x64.exe) et cliquez sur **Download raw file**. Dans un clone positionné sur `main` ou `essai-17.7` depuis l’intégration, vous pouvez aussi exécuter ces commandes PowerShell à la racine du dépôt.

```powershell
git lfs pull --include="windows/Quai-07-v0.2.11-Voix-17.7.31-53e4f26-Windows-x64.exe"
Get-FileHash -Algorithm SHA256 -Path ".\windows\Quai-07-v0.2.11-Voix-17.7.31-53e4f26-Windows-x64.exe"
```

Comparez le résultat à `139080cf9c84f307118744e12c58c5e0ea21381ce514dae08777ec51e935cd7b`. L’archive est conservée dans Git LFS sur les deux branches.

Pour partager une édition précise après contrôle, utilisez le lien de sa pièce jointe sous `releases/download/windows-<révision>/Quai-07-v<version>-Windows-x64.exe`.

Le dossier [`windows`](windows) conserve les archives avec Git LFS. Le [portable historique v0.2.11, révision e86aa35](windows/Quai-07-v0.2.11-Windows-x64.exe) est identique au fichier publié par GitHub Actions. Son empreinte SHA-256 est `af54dccddf93378d7f9e9abe82029c2acd91c2e279d6606af1b53dd65a58ed60`.

Le [portable v0.2.10](windows/Quai-07-v0.2.10-Windows-x64.exe) est identique au fichier publié par GitHub Actions. Son empreinte SHA-256 est `520b33563847b471257bba8443977f73f89e453eb0780546560e90de580be0b5`.

Le [portable v0.2.9](windows/Quai-07-v0.2.9-Windows-x64.exe) est identique au fichier publié par GitHub Actions. Son empreinte SHA-256 est `51f781c368e2729f10a44811ed14880dd8261b3eb71a4d34062a638a6265f322`.

Le [portable v0.2.8](windows/Quai-07-v0.2.8-Windows-x64.exe) est identique au fichier publié par GitHub Actions. Son empreinte SHA-256 est `05332b440747100bf4cb67e68a1c47160d5d831f14589f7ac2e90eceaaa971bc`.

**Versions antérieures.** Le [fichier v0.2.7](windows/Quai-07-v0.2.7-Windows-x64.exe) est la copie exacte de la [publication Windows `0d65e8d`](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/download/windows-0d65e8d/Quai-07-v0.2.7-Windows-x64.exe). Le numéro de révision dans le menu et le CSV correspond au commit qui a servi à la compilation. L’[archive historique Campagne](windows/Archive-Campagne-423bc28-Windows-x64.exe) reste disponible.

L’empreinte SHA-256 du portable v0.2.7 est `cf334a2fff048ea9e798fc0efc45bcd811b0ab8ff4092765a7f2d5079f200c4f`.

Pour récupérer l’archive historique `e86aa35` dans le dépôt, ouvrir le fichier et choisir **Download**. Dans un clone avec Git LFS, utiliser `git lfs pull --include="windows/Quai-07-v0.2.11-Windows-x64.exe"`. Sous PowerShell, exécuter `Get-FileHash -Algorithm SHA256 .\windows\Quai-07-v0.2.11-Windows-x64.exe` à la racine du dépôt pour vérifier le fichier.

Les mises à jour du jeu sur `main` lancent **Quai 07 Windows** dans GitHub Actions. La publication attend les scénarios Chromium, les tests Electron solo et LAN sur Windows ainsi que le lancement du portable avec contrôle de la version dans le titre. En cas d’échec, GitHub signale le scénario Python et la ligne concernée dans les annotations du contrôle. Les journaux et les captures disponibles des fenêtres Electron restent dans les artefacts pendant sept jours. En cas de succès, l’exécutable est joint à une publication GitHub identifiée par le commit. Le déclenchement manuel reste disponible dans Actions.

## 8. Historique des décisions

| Repères Git | Évolution |
|---|---|
| `d011651` → `88cc0f8` | Prototype, puis passage à la conduite continue ZQSD et à la vue 3D de trois-quarts |
| `c523932` → `c88ded5` | Pieds de palette, position de prise réelle, sangles, indépendance des rotations, gravité et résistance des fourches |
| `dd4a178` → `8fe5b11` | Ajout de la vue auxiliaire puis retrait des indicateurs de réussite et de collision |
| `515eed0` → `6bcaebc` | Levée et descente deux fois plus rapides, vitesse maximale augmentée de 50 %, interface et pause |
| `f74feb7` → `50c2fc4` | Transport bas, hauteurs des trois niveaux, rayonnages et amortissement des changements de direction |
| `c7d1672` | Entrepôt agrandi, trois rangées, deux quais à convoyeur et couloir dégagé |
| `afa8b63` | Dépose en porte-à-faux, basculement, chutes et empilement |
| `b7170d5` | Deux palettes par niveau, repères discrets et maintien de la largeur des allées |
| `abf4c37` | Vue automatique derrière la charge, carton translucide et retour progressif après dépose |
| `f86d082` | Reprise en marche arrière avec S, maintien de la charge en cas de descente prématurée et glissement sur contact rasant |
| `218d12a` | Modes Porter et Déposer indépendants des trois niveaux, deux afficheurs et nouvelle commande d’empilement |
| `fe9af5b` | Vue arrière à chaque approche et reprise, maintien pendant le recul, chariot translucide et cadrage adapté à la hauteur |
| `b9d2deb` | Deux départs E01 et E02 au fond, livraisons directes, portails, chargement sur tapis et départ des camions |
| `3a87f8d` | Poste de conduite en perspective, regard libre, rétroviseurs, tableau de bord, clics de levée et blocage du menu contextuel |
| `85edd56` | Réticule fixe au centre de la vue cabine, souris verrouillée pendant la conduite et libérée en pause ou au changement de vue |
| `cca4891` | Textures générées hors ligne, éclairage, ombres mobiles et modèles détaillés. Roulement lié au déplacement réel et braquage arrière progressif. Ajout de `tests/roues.py` |
| `2b90cef` | Gyrophare orange, faisceau tournant et halo extérieur. Allumage à la prise et extinction à la dépose ou à la perte du carton. Ajout de `tests/gyrophare.py` |
| `06b2ab9` | Correction du sens de rotation du chariot en marche arrière. Le braquage des roues et du volant reste inchangé. |

**Décision de conception après `06b2ab9`** — Carrière « De cariste à patron » retenue. La feuille de route décrit les huit priorités, la première journée et la progression jusqu’au rachat. Le jeu reste inchangé à cette étape.

**`ce5ea00`** — Étape 01 de la carrière. Menu principal illustré, options, première mission de deux livraisons, reprise en mémoire et mode libre indépendant. Ajout du test `tests/menu.py` et de l’illustration dans la distribution autonome.

**`406891a`** — Étape 02 de la carrière. Sauvegarde automatique locale, confirmation du remplacement et reprise du chariot, des palettes et des opérations des quais après fermeture du navigateur. Ajout de `tests/sauvegarde.py` et mise à jour du guide de distribution.

**`15d60d1`** — Étape 03 de la carrière. Journées de 12 minutes, deux arrivages, avance facultative jusqu’au prochain horaire, clôture à 18 h et reprise à 8 h. Le stock, la file et les expéditions se poursuivent d’un jour à l’autre. Passage au format de sauvegarde 2, migration des anciennes parties et ajout de `tests/journees.py`.

**`2be03e8`** — Étape 04 de la carrière. Références uniques, étiquettes sur cinq faces, fiches des colis, sélection au clic et au réticule, raccourcis I et N. Migration au format de sauvegarde 3, adaptation de la pause aux petits écrans et ajout de `tests/colis.py`.

**`b4e10da`** — Étape 05 de la carrière. Tablette avec Tab, commandes quotidiennes, suivi des références, journal des erreurs de quai, des retards et des casses. Les expéditions restent libres. La sauvegarde au format 4 conserve les événements par référence. Ajout de `tests/commandes.py`.

**`eed890a`** — Étape 06 de la carrière. Paiements par colis, réputation, expérience, primes et frais de fermeture. Relevé dans la tablette et accès à 18 h. Migration au format de sauvegarde 5 et ajout de `tests/economie.py`.

**`3e9be9d`** — Étape 07 de la carrière. Bilan de 18 h, détail des reports et des incidents, résultats financiers, progression et aperçu de la boutique. Correction de la numérotation des colis lors du franchissement de plusieurs arrivages et prise en compte des tapis de réception en cours. Ajout de `tests/bilan.py`.

**`7ca0d82`** — Étape 08 de la carrière. Boutique illustrée, achat et installation des pneus, des freins et de la pompe. Modifications du chariot en 3D, effets sur la conduite, achats dans le relevé financier, sauvegarde au format 6 et ajout de `tests/boutique.py`.

**Après `7ca0d82`** — Validation de la boutique et clôture des huit premières étapes. La feuille de route détaille la suite proposée et les essais des étapes 09 à 13.

**`5c0a9bf` · essai local** — Contre-braquage amorti au passage en marche avant. Arrivage horaire, cinq commandes de deux colis, étiquettes et sangles assorties aux rangées, consigne en conduite et suivi dans la tablette. Prime de rangement facultative. Migration au format 7 avec conservation des commandes en cours, test `tests/flux.py` et adaptation des essais de carrière.

**En essai après `5c0a9bf`** — L’étape 09.1 sépare les 16 entrées quotidiennes des demandes partielles et superposées. Réserve par client, calendrier glissant sur quatre jours, inventaire et échéances reportables. Affectation au moment de la demande, prime par référence et incident en cas de sortie prématurée. Sauvegarde 8, reprise des grandes quantités de palettes et ajout de `tests/stock.py`.

**En essai après `2b29a4d`** — Correction du retrait des palettes au contact des rayonnages, harmonisation des volumes de collision et ajout du dégagement manuel avec confirmation dans la fiche. Nouvel essai automatisé `tests/degagement.py`.

**En essai après `8fd12f0`** — Le seuil de rangement de 80 % s’applique à chaque travée aux trois niveaux, y compris pour les palettes de biais. Le jeu distingue l’équilibre physique du statut en stock et recalcule les emplacements à la reprise. Vérifications dans `tests/rayonnages.py` et `tests/stock.py`.

**En essai après `06d0032`** — Au sol, le contact d’un bord ou d’un coin de la palette suffit pour entrer en stock. Le marquage correspond à la limite de la zone. La règle des 80 % reste en vigueur aux deux étages. Vérifications du choix de travée, des poussées, de la reprise des sauvegardes et de la prime.

**En essai après `a03e53a`** — Le simple contact s’applique désormais aux trois niveaux. La surface commune départage les travées. À égalité, la fiche et la tablette indiquent les deux références pour une seule palette. Le suivi du stock reste actif pendant la simulation physique des porte-à-faux.

**En essai après `8ad44f4`** — La tablette laisse tourner la simulation et la sauvegarde automatique. Mise à jour des commandes, du stock, des incidents et des comptes pendant la consultation. Fermeture automatique pour le bilan à 18 h. Essais de conduite en cabine et de suivi en direct dans `tests/commandes.py` et `tests/stock.py`.

**En essai après `11caa89`** — Étape 09.2. Cinq couleurs de produits, rangement libre et achat des marchandises sur la tablette. Les lots payés alimentent les deux tapis. Les commandes réservent les produits disponibles, le bilan déduit les achats et la sauvegarde v9 conserve les lots en route.

**En essai après `0fa6137`** — Intégration des trois MP3 fournis, boucles calées sur le rythme, fondus entre accueil, entrepôt et bilan, réglages musicaux persistants et export autonome avec les trois pistes.

**En essai après `3f321e3`** — Correction du démarrage audio. Lecture directe des MP3 intégrés, bouton d’activation ou de nouvelle tentative dans le menu, lecteur de secours et test du fichier autonome avec les requêtes bloquées.

**En essai après `0f2e67c`** — Étape 09.3. Électroménager à 1 300 kg, verrerie à 740 kg sensible aux manœuvres brusques, prix et précautions visibles avant achat. La sauvegarde enregistre le premier jour du nouveau cycle dans `shift.freightDay`. Les historiques et les commandes déjà ouvertes restent associés au produit d’origine.

**En essai après `f36cba9`** — Bruitages synthétisés du moteur et de l’hydraulique, contacts selon le matériau et la force du choc, chutes, dépôts, portes et tapis. Confirmation des actions de la tablette et alertes de commande. Volume indépendant et mémorisé.

**Après `e29744c`** — Ajout d’une procédure de téléchargement direct pour les ZIP. Le serveur vérifie l’archive et sert le fichier en pièce jointe sur le port d’aperçu.

**Après `5a5d84c`** — Le suivi de chaque mise à jour inclut désormais le concept et la feuille de route dans le même commit.

**En essai après `8571786`** — Traitement des alertes depuis les lignes de commande et le journal des incidents. Les compteurs ignorent les incidents traités. Leur statut est sauvegardé et leur résultat reste dans l’historique.

**En essai après `fda0833`** — **T** déclenche la même avance d’horloge que **Avancer à**. La souris reste capturée en cabine pendant la conduite. Le raccourci figure sur le bouton et dans les commandes de la pause.

**En essai après `e27b4ba`** — Les options de la pause utilisent les mêmes réglages que le menu principal. La musique peut être réglée pendant la pause, les bruitages et les réglages de conduite prennent effet immédiatement, et Échap revient d’abord à la pause.

**En essai après `d05e4a1`** — Étapes 09.4 à 12. Cinq contrats récurrents, matériel du chariot et du dépôt, extension physique de 36 places, inventaire assisté, batterie et sept imprévus. Les décisions de contrat, la charge de la batterie et les achats sont sauvegardés. La coopération LAN constitue un chantier à venir. L’étape 11 porte sur le stock et l’autonomie.

**En essai après `7685ba3`** — Passage à un exécutable portable Windows. Le profil de sauvegarde appartient au jeu. Les trois MP3 et les ressources sont embarqués. La compilation et le téléchargement direct sont prévus après chaque push validé sur `main`.

**En essai après `989f0f4`** — Étape 13. Campagne en cinq chapitres, sept succès, suivi des contrats sur E03, rachat avec baisse des charges dès le lendemain et poursuite de la carrière. Le rappel des livraisons fonctionne avec **L** dans toutes les vues de conduite.

**En essai après `87a01bb`** — L’exécutable de la campagne est versionné dans `windows/` via Git LFS. Le README donne accès au fichier d’essai et au téléchargement direct de la dernière publication.

**En essai après `423bc28`** — Premier service libre coopératif en LAN pour deux joueurs Windows. Adresse IPv4 de l’hôte, deux chariots, simulation commune et reprise de la session sur reconnexion.

**En essai après `45f9cd6`** — Carrière LAN avec tablette, contrats, commandes, stock et trésorerie communs. Les améliorations sont suivies par chariot et les équipements fixes par dépôt. Les sons d’impact sont diffusés aux deux joueurs.

**En essai après `c0a4d8f`** — Identité LAN persistante par profil Windows. La sauvegarde de l’hôte distingue les chariots des différents invités et conserve leurs dépenses. Les anciens chariots invités restent récupérables à la première reconnexion.

**En essai après `5e6abb6`** — Peinture individuelle en LAN. Trois zones sur le chariot, avec une couleur pour le cabochon et une pour le faisceau et le halo. Les réglages sont conservés par profil, et le coéquipier voit aussi la lumière tournante.

**En essai après `27c3825`** — Moteur de traction rapide achetable au bilan pour 1 800 €. Vitesse de pointe en marche avant accrue de 25 %, grille arrière visible et installation individuelle en LAN.

**En essai après `f90792a`** — Dépôt de départ à deux rangées sur 28 m. Les achats de C puis D rétablissent les plans de 40 puis 52 m et ajoutent 36 places chacun. Le bâtiment s’agrandit sur les deux postes en LAN. La migration conserve les rangées existantes.

**En essai après `4327cda`** — La tablette explique la préparation et la livraison d’une commande récurrente. Les fiches donnent l’objectif, les horaires, le quai, la recette et l’avancement. Elles ouvrent directement la bonne prévision ou commande.

**En essai après `1fa9a0f`** — Quatre nouveaux équipements par chariot au bilan. Le tablier se décale sur 30 cm, le mât s’incline vers l’arrière, une caméra affiche les pointes des fourches en cabine et le freinage commandé récupère une partie de l’énergie.

**En essai après `d0123bc`** — Menu d’équipement gratuit en mode libre solo. Les pièces peuvent être combinées ou retirées pendant la pause. La simulation de batterie permet de comparer l’autonomie et de mesurer la récupération au freinage.

**En essai après `28aac95`** — Son de traction électrique synthétisé, discret à l’arrêt. La hauteur du son suit la vitesse réelle jusqu’à la pointe du chariot équipé.

**En essai après `5a1cb9c`** — Sifflement électrique dès le démarrage et extinction à l’arrêt sur tous les chariots, avec son spatialisé du second chariot en LAN et nouvelle sonorité de pompe. Le rendu Web Audio est testé à deux vitesses pour vérifier que sa fréquence monte en roulant et que les basses restent discrètes.

**En essai après `fe06d42`** — Nouvelle sonorité de traction à deux composantes. Les portes et les tapis laissaient entendre un grondement au démarrage du service. Leurs sons sont désormais plus légers et testés dans le mix pendant le roulage. La pompe de l’autre chariot est audible en LAN et les camions de départ ont un son électrique synchronisé avec leur mouvement.

**En essai après `1c157b2`** — Gain de la transmission électrique réduit de 80 % et gain de sa composante aiguë réduit de 90 %. Le niveau suit toujours la vitesse de déplacement et le réglage général des bruitages.

**Suivi du projet.** À chaque changement, y compris une correction ou un réglage, actualiser les sections concernées et résumer l’évolution dans cet historique. Consigner aussi l’avancement ou le changement livré dans `ROADMAP.md`. Inclure les deux documents dans le même commit que la modification. Distinguer les changements en cours d’essai de la dernière version jouable validée, puis actualiser la référence après validation.

**Version validée après `5fac162` · v0.2.0** — Redressement de l’entreprise, archivage LAN, recharge à l’arrêt, collisions des palettes avec les deux chariots. Avance de temps protégée, durée commune des quais et du service, calendrier et sons partagés, caméra et commandes dégagées. Remplacement des références perdues, objectifs sous contrat et à E03, moteur rapide débloqué au chapitre 1, rachat à 50 000 € par versements facultatifs. Copies de secours et export, envoi des changements du journal LAN, exécutable versionné et vérifications avant publication.

**Publication de la v0.2.0 après `41e9538`** — Les échecs des scénarios Python sont aussi signalés directement dans GitHub Actions, avec le fichier et la ligne du test. La publication exige toujours la réussite de tous les contrôles.

**Publication de la v0.2.0 après `2c12f01`** — Correction du débordement des boutons de pause avec les polices larges. Le scénario de pause vérifie désormais dix tailles de fenêtre avec la police système et DejaVu Sans.

**Version en essai après `e1a5dca` · v0.2.1** — Deuxième audit. La déconnexion libère la charge de l’invité. La sauvegarde reste active pendant la pause LAN. Le mode Porter à vide et une pile stable autorisent l’avance du temps. L’arrêt préventif protège les 20 dernières minutes. Le bilan compte une fois chaque incident et les copies distinguent les entreprises. La fiche laisse le guide visible en cabine. Le contrôle des références couvre aussi les réserves et les écritures successives réutilisent les vérifications du journal inchangé. Les longs journaux sont conservés en format compact dans le profil local.

**v0.2.2 · Troisième audit** — Les neuf corrections comprennent la protection des départs LAN, la copie avant restauration, le contrôle des positions, l’identification immédiate des anciens bilans, la remise à zéro du panier et du chapitre, la visibilité du guide en vue extérieure, le regroupement des retards et deux optimisations distinctes pour les achats et les sauvegardes. La publication regroupe aussi les dix corrections de la v0.2.1 d’essai.

**v0.2.3 · Cabine par défaut** — En solo et en LAN, chaque joueur démarre au volant. Le cycle de **V** conserve le suivi trois-quarts et la vue générale. Les sauvegardes qui utilisaient l’ancienne vue rapprochée s’ouvrent en cabine. L’aide automatique à la dépose reste disponible dans les deux vues extérieures. Fermer rapidement la tablette ou changer de vue libère et reprend la souris sans pause intempestive.

**v0.2.4 · Matières et niveaux de graphismes** — Le réglage Détaillé différencie métal, béton, bois, plastique, verre et carton. Les nouveaux volumes suivent les mouvements du mât, des commandes et des portes ainsi que la transparence de la vue de dépose. Classique garde les visuels de la v0.2.3 pour les configurations plus modestes. Chaque PC mémorise son choix sans modifier la partie.

**v0.2.5 · Textures PBR** — Le réglage Détaillé passe au rendu à base physique pour le métal, le béton, le bois, le plastique, le verre et le carton. Le profil Classique reste disponible. L’éclairage indirect provient d’un environnement du hangar filtré à l’activation. Les miroirs restent en direct et le changement de rendu reste local à chaque joueur.

**v0.2.5 · Vérification de la pause en cabine** — Chromium peut renseigner `pointerLockElement` avant la réception de `pointerlockchange`. Le scénario de cabine attend aussi la confirmation du jeu avant de libérer le pointeur. Le délai de trois secondes et les commandes du jeu restent inchangés.

**v0.2.6 · Éclairage immersif** — Le rendu PBR gagne un bloom émissif, des reflets planaires sur la dalle et des faisceaux volumétriques pour les baies hautes et les gyrophares. Un réglage local permet de revenir au PBR de la v0.2.5. Le profil Classique, la géométrie des collisions et le format des sauvegardes sont conservés.

Les tests Electron solo et LAN attendent la fin du chargement des scripts du jeu avant de lire la version ou de cliquer sur le menu. Le test de pause attend que le navigateur ait dimensionné la zone de jeu avant de démarrer la simulation. Les scénarios longs de cadrage, de cabine et d’identification des colis gardent les mêmes dimensions de fenêtre et calculent l’image 3D à la moitié de la résolution dans le navigateur de test.

**Après `48a69e8` · Feuille de route graphique** — La [version 1.0 de la feuille de route graphique](ROADMAP-GRAPHIQUE.md) remplace [« De cariste à patron »](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/48a69e8e05a250b43e19b616e1e9f0440a3c338c/ROADMAP.md). Le jeu reste en v0.2.6. Aucune phase graphique n’a encore été validée.


**Essai local après `9e77418` · phases 0 et 1.1** — Comparaison F8, chronométrage F9 et simplification du reflet des palettes en travée. La vue générale de référence à 144 charges passe de 15 585 à 11 721 appels sous SwiftShader. Les mesures sur PC Windows restent attendues avant validation.

**Suivi de l’essai 1.1** — Les onze scénarios qui intègrent les scripts directement dans le HTML chargent désormais `mesures.js` avant `jeu.js`, comme le portable Windows. Les fichiers du jeu restent identiques à ceux de `a36fb4e`.


**Après `5fdc964` · Benchmark automatique** — Ajout du comparatif à six passages, du tableau et de l’export CSV au menu principal. La mesure manuelle F8/F9 reste disponible.

**Après `676fca2` · Phase 1.2 en essai** — Martin valide la phase 1.1. Le benchmark et la touche F8 comparent désormais le détail complet aux LOD dynamiques sur la même base de reflets simplifiés. Le workflow de la branche d’essai lance les contrôles Windows à chaque envoi sur cette branche. La publication officielle reste réservée à main.

**Contrôle visuel de la phase 1.2** — Le script `scripts/comparer_lod.py` produit dix captures 1080p et un CSV sur la branche d’essai. Il compare le détail complet et les LOD en vue générale, en cabine, en approche, en hauteur et derrière un rayonnage. Les compteurs de la passe du reflet doivent rester identiques dans chaque paire.

**Phase 1.3 en essai** — Après validation de la phase 1.2, les éléments fixes des rayonnages sont regroupés par rangée et matériau. Dès deux palettes stables de détail intermédiaire ou lointain dans une travée, le moteur partage leurs géométries et réunit leurs étiquettes dans un atlas. Les reflets reprennent les matrices et couleurs par instance. Les charges proches, manipulées, en mouvement, endommagées ou transparentes restent individuelles. Les objets de simulation conservent leurs identifiants. F8 et F10 comparent les deux rendus à LOD identiques. Le script `scripts/comparer_lod.py` compare désormais les phases 1.2 et 1.3 sur cinq vues.

**Après `56f90dd` · phase 1.4 en essai** — Martin valide le regroupement du stock. Les ombres et les deux rétroviseurs utilisent des silhouettes instanciées par rangée pour les palettes stables éloignées. Le cache conserve les matrices et les couleurs inchangées. Les neuf pieds et les ouvertures sont conservés. Les deux rétroviseurs restent actualisés à chaque image de conduite et réutilisent les groupes de rayonnages. Les charges proches des chariots, manipulées, abîmées, transparentes ou en mouvement gardent leur rendu courant. La caméra des fourches et la physique restent inchangées. Le benchmark et les captures comparent les modes 1.3 et 1.4.

**Correction des rétroviseurs 1.4** — Une texture partagée de 128 × 128 pixels restitue le carton et le contraste des étiquettes sur les silhouettes éloignées, sans référence fictive. Les charges proches conservent leurs étiquettes complètes.

**Contrôle Windows de la phase 1.4** — Le test Electron attend le premier des douze passages en vue générale, avec deux palettes en mode 1.3, puis vérifie l’annulation sans modifier la carrière.

**Après `876653b` · phase 2 en essai** — Martin valide la phase 1.4. Cadrage solaire selon les extensions et la hauteur utile, même direction lumineuse et même carte 2 048 × 2 048. Biais adaptés à la taille des texels et à la profondeur, filtre PCF doux conservé. Un lot de contacts couvre les pneus locaux et LAN et les pieds des palettes reposant sur le sol ou une tablette. Une texture d’occlusion précalculée dans un second jeu d’UV renforce les raccords des tablettes opaques avec les montants et la traverse arrière. F10 compare douze passages à stock et caméras identiques. Les captures automatiques incluent D06.

**Phase 2 · changement de niveau graphique** — Au retour au mode classique, les textures GPU d’occlusion et les matériaux dérivés des tablettes sont libérés avec leurs sources PBR. Le canevas reste disponible pour la prochaine activation.

**Après `04dad46` · phase 3 en essai** — Martin valide les ombres. Ajout du comparateur interactif, des réglages graphiques locaux à conserver dans le jeu final et des séries F10 par courbe ou par niveau de MSAA. La comparaison automatisée produit trois captures 1080p de chacune des six vues et un CSV.

**Après `b267089` · phase 3 validée** — Martin choisit AgX par défaut. Conservation des trois rendus, du comparateur F7, de la sélection F8 et des réglages par PC pour la version finale. Le benchmark garde Actuel comme référence.


**Après `006bfc2` · phase 4 en essai** — Ajout des matériaux enrichis, de F6, du choix persistant par PC et des douze mesures comparatives sous AgX. Les captures comparent les deux finitions sur six vues. En attente du contrôle visuel et des mesures Windows de Martin.

**Après `834dde0` · correctif de la phase 4 en essai** — Martin signale des traces au plafond, sur les parois et en cabine ainsi qu’un rectangle clignotant près d’E02. Séparation des peintures et des protections exposées, suppression des marques arbitraires et du chevauchement de bardage à E03. Les captures comparatives incluent maintenant le plafond et les deux états du quai. Les mesures de 15 s concernent la révision précédente.

**Après `c253bc7` · phase 4 validée, phase 5 en essai** — Martin valide le correctif des matériaux. Ajout des nappes lumineuses, de la modulation des rebonds sous les racks et des sondes locales avec et sans courant. F5 mémorise l’éclairage sur le PC. F10 compare les phases 4 et 5 sous AgX avec les matériaux enrichis et indique le temps GPU quand il est disponible. La validation visuelle et les mesures Windows de la phase 5 restent attendues.

**Après `827849c` · phase 5 validée, phase 6 en essai** — Martin valide l’éclairage localisé après ses deux séries de mesures Windows, avec et sans rampes LED. Ajout du premier ensemble de modèles Blender, du choix F4 et de la comparaison F10 sous AgX avec les matériaux enrichis et l’éclairage localisé. La validation visuelle des modèles et les mesures de fluidité Windows restent attendues.


**Après `847b978` · phase 6 validée, essai 7.1** — Martin valide les GLB et demande tous les rendus de phase 7 dans un portable. Ajout des méthodes SSAO et GTAO, des poussières et impacts, des volumes à 12 pas, de la brume aux quais, des ombres des gyrophares et de l’usure des protections. Les effets se règlent séparément dans Rendu +. F2 change l’occlusion et F3 compare le groupe sélectionné à la phase 6 en conduite. F10 compare chaque effet seul ou l’ensemble, avec un export unique et le choix d’enchaîner les deux états des rampes. Attendre les essais visuels et les mesures Windows de Martin avant adoption.

**Après `19b767e` · correctif des impacts de l’essai 7.1** — Suppression du choix automatique de la lame gauche après un déplacement refusé. Le premier contact et sa matière pilotent les éclats, en solo et en LAN. Ajout des tests de localisation, des vues en cabine et de la rotation des trois matières dans F10. L’essai reste sur `essai-reflets-1.1` en attente de validation en conduite.

**Après `4f082f9` · phase 7.1 validée, essai 7.2** — Martin valide les effets avancés et les quatre profils après les essais Windows en 1080p et 720p. Ultra reprend « Tout · GTAO » avec MSAA ×4 demandé. Ajout d’Équilibré, Économique et Personnalisé dans les options, rappel des choix locaux, libération des ressources de particules et d’ombres devenues inutiles. F10 compare les profils sur deux scènes et conserve les tests précédents. Les mesures de performance 7.2 sur le PC de référence restent à faire.

**Après `4f108da` · phase 7.2 validée, phase 8 en essai** — Martin valide les profils après 24 mesures en 1080p avec 144 palettes. Ultra reste le profil par défaut. Le comparateur F10 intègre le moteur `9e77418`, les deux vues fixes et cinq parcours de validation, l’enchaînement des résolutions et les répétitions. Le CSV distingue les moteurs et relève les temps d’image lents et la configuration locale. Les mesures de la phase 8 sur le PC de référence et le contrôle sur deux postes restent à faire.

**Après `94b903a` · correctif 8.1 en essai** — Le bilan Windows de la phase 8 isole la prise et la levée avec caméra des fourches. La cabine et la vignette partagent désormais les lots et les transformations du même instant. F10 compare le chemin de rendu initial à celui de la 8.1 avec les mêmes réglages Ultra, sans écriture sur la carrière. Le résultat en FPS sur le PC de référence reste à confirmer.

**v0.2.7 · Intégration de la version graphique sur `main`** — Martin valide le correctif 8.1 et demande la diffusion du portable Windows avec les sources et tous les outils de test. La version reprend le jeu de `eef9d50`, les quatre profils, les comparaisons F2 à F10, les mesures CSV et le moteur de phase 0 hors ligne. En 1080p avec LED et 144 palettes, la levée atteint 59,867 FPS au bilan court. Le contrôle visuel des fourches est validé. La stabilité sur plusieurs heures et le LAN entre deux PC restent à confirmer en utilisation réelle.

**Publication Windows `0d65e8d`** — Le [contrôle GitHub Actions](https://github.com/azraellect-tech/Boite-Caisse.Simu/actions/runs/52300725875) a validé les 43 scénarios, les tests Electron en solo et en LAN sur un même poste et le démarrage du portable. L’archivage sur `main` ajoute le fichier publié et sa documentation sans modifier le jeu ni ses outils de test.

**Après `d32db47` · Retour à la carrière** — À la demande de Martin, `ROADMAP.md` reprend le suivi des étapes de jeu, de la gestion du dépôt et du multijoueur. La feuille graphique complète est conservée dans `ROADMAP-GRAPHIQUE.md`. L’examen du premier investissement et du réapprovisionnement s’appuie sur la v0.2.7. Les règles du jeu, les sauvegardes et les outils de test restent inchangés.

**Après `0c853db` · Essai de bruitages sur la v0.2.7** — La traction électrique et le roulement remplacent les deux sifflements continus. La pompe suit la charge et la direction du mouvement. Les contacts physiques des fourches pilotent aussi le choix entre bois, carton, acier et paroi, en solo et en LAN. Les déposes et la chute d’une palette utilisent des sons dédiés. Comparaison Web Audio à 5 m/s, accélérateur maintenu et bruitages à 65 % sur une seconde de vitesse stabilisée, sans musique ni autres effets. La traction seule passe de −36,9 à −48,1 dBFS RMS et sa fréquence dominante de 894 à 235 Hz. Ces mesures numériques restent à compléter par une écoute en conduite sur Windows.

**Après `cb7543e` · Diesel aux départs E01 et E02** — Deux nouvelles boucles de ralenti et de moteur en charge suivent la manœuvre de chaque camion. Les portes et les convoyeurs de ces deux quais sont moins forts et plus graves. Lors de l’essai Web Audio à 65 % de bruitages, le ralenti seul baisse d’environ 8 dB lorsque le chariot recule de 14 m dans l’allée, puis revient à son niveau initial. La conduite, la durée de l’expédition, les sauvegardes et le protocole LAN restent inchangés.

**`b2da172` · Portable d’essai sonore** — L’exécutable de cette révision est archivé sur `essai-bruitages` uniquement. Les six scénarios ciblés et les contrôles du jeu extrait du portable ont réussi sous Linux. L’écoute en situation sous Windows reste à valider.

**v0.2.8 · Intégration des bruitages sur `main`** — La version officielle réunit la traction, le roulement, l’hydraulique et les chocs de `cb7543e` avec les camions diesel de `b2da172`. Les 20 échantillons de l’essai sont repris à l’identique. Le portable d’essai reste sur sa branche. Les règles de carrière, les sauvegardes, le protocole LAN et les outils graphiques de la v0.2.7 sont conservés.

**Publication Windows `986295d`** — [GitHub Actions](https://github.com/azraellect-tech/Boite-Caisse.Simu/actions/runs/52318177784) a validé les 43 scénarios, les tests Electron en solo et en LAN sur un même poste et le démarrage du portable sous Windows. Le téléchargement officiel a été vérifié par SHA-256. Le contrôle des fichiers extraits a retrouvé les 20 échantillons à l’identique et confirmé les déclenchements audio. Le commit d’archivage ajoute le fichier et la documentation sans modifier le jeu.

**Après `831193f` · Essai des chariots en LAN** — La branche `essai-chariots-lan` ajoute les poussées selon la vitesse relative, les passages entre les lames et sous le châssis, le transport du partenaire avec commandes à vide, la perte d’équilibre et le retour sur les roues. Les deux postes utilisent le protocole 9. La sauvegarde reste compatible avec les carrières existantes. Les essais sur deux PC Windows distincts restent à faire.

**Portable d’essai `74231a9`** — L’exécutable Windows est archivé dans `windows` avec Git LFS sur `essai-chariots-lan`. Les fichiers du jeu extraits du portable correspondent à la révision `74231a9`. Les tests Electron en solo et en LAN ont réussi sous Linux avec deux instances sur le même poste pour le LAN.

**v0.2.9 · Intégration de la physique des chariots en LAN sur `main`** — Martin valide l’essai `74231a9`. La version officielle reprend les poussées, les contacts entre les lames, le portage, les commandes en l’air et le redressement automatique. Les deux pilotes doivent utiliser le protocole 9. Les formats de sauvegarde et les outils de test restent inchangés.

**Publication Windows `0b6bd25`** — [GitHub Actions](https://github.com/azraellect-tech/Boite-Caisse.Simu/actions/runs/52332850058) a validé les 44 scénarios du jeu, les tests Electron en solo et en LAN et le démarrage du portable sous Windows. Le [téléchargement de la v0.2.9](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/download/windows-0b6bd25/Quai-07-v0.2.9-Windows-x64.exe) et la copie conservée dans `windows` sur `main` partagent l’empreinte SHA-256 `51f781c368e2729f10a44811ed14880dd8261b3eb71a4d34062a638a6265f322`. Le test LAN automatisé utilise deux instances sur le même poste.

**Après `de075a6` · Étape 16 en essai** — La branche `essai-lan-16` passe au protocole 10. Les changements de commandes partent immédiatement. La transmission du stock devient incrémentale, les chariots sont lissés ensemble à l’affichage et les demandes d’achat sont protégées contre les répétitions. La simulation et l’envoi des positions peuvent avancer pendant un retard d’affichage. Les essais sur deux PC Windows restent à réaliser avant validation.

**Après `86cb357` · Portage d’un chariot chargé** — Une prise latérale centrée pouvait basculer à l’arrêt sous le poids d’un colis en avant du mât. Le guide de prise et la simulation utilisent désormais la profondeur d’appui de chaque lame pour appliquer la même compensation. La masse du colis intervient aussi dans la conduite du porteur. Une prise trop courte peut toujours faire tomber séparément la palette et le chariot. Le protocole LAN 10 et les sauvegardes restent inchangés.

**v0.2.10 · Étape 16 sur `main`** — La version réunit la synchronisation de `86cb357` et le portage des chariots chargés de `1a223b3`. Le porteur déplace les deux chariots et chaque pilote commande son propre mât. La partie en réseau nécessite le protocole 10 sur les deux postes. Le format de sauvegarde et les outils de test sont conservés.

**Publication Windows `4247569`** — [GitHub Actions](https://github.com/azraellect-tech/Boite-Caisse.Simu/actions/runs/52354105412) a validé les 45 scénarios du jeu, les essais Electron solo et LAN sur un même poste et le démarrage du portable sous Windows. Le [fichier publié](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/download/windows-4247569/Quai-07-v0.2.10-Windows-x64.exe) et la [copie sur `main`](windows/Quai-07-v0.2.10-Windows-x64.exe) ont la même empreinte SHA-256. Les fichiers du jeu extraits du portable correspondent à la révision `4247569`.

**Essai local des étapes 14 et 15 · Budget et temps de carrière** — Reprise sur la v0.2.10 après l’intégration de l’étape 16. L’équipement et les marchandises du lendemain sont présentés ensemble avant confirmation. La campagne mesure ses quatre jalons, compare le solo et le LAN et exporte les résultats. Les simulations des jours 1 à 4 et jusqu’au rachat contrôlent le calcul. Les essais en conduite réelle restent ouverts avant tout changement des récompenses.

**v0.2.11 · Étapes 14 et 15 sur `main`** — L’intégration de `7862c95` apporte la prévision du budget de marchandises avant un investissement et le suivi de quatre jalons en solo et en LAN. L’export CSV donne les temps de service et la durée passée à deux. Le suivi des anciennes carrières débute à la reprise. La v0.2.11 conserve les tarifs, les récompenses et le protocole LAN 10.

**v0.2.11 · Contrôles sur page autonome** — Onze scénarios conservaient une liste de scripts antérieure à l’ajout de `carriere.js` et échouaient à l’initialisation. Ils lisent désormais la même liste que la page du jeu. Les assertions sont conservées. Les fichiers distribués du jeu restent ceux de `f7d3355`.

**Publication Windows `e86aa35`** — [GitHub Actions](https://github.com/azraellect-tech/Boite-Caisse.Simu/actions/runs/52373832885) a validé les 47 scénarios du jeu, les essais Electron solo et LAN sur un même poste et le démarrage du portable sous Windows. Le [fichier publié](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/download/windows-e86aa35/Quai-07-v0.2.11-Windows-x64.exe) et la [copie sur `main`](windows/Quai-07-v0.2.11-Windows-x64.exe) ont la même empreinte SHA-256. Les fichiers du jeu extraits du portable correspondent à la révision `e86aa35`.

**Après `0e808f9` · Étape 17.1 en essai** — La branche `essai-journees-17-1` introduit les profils de journée, les offres ponctuelles, le groupage et les imprévus espacés. Les prévisions de l’ancienne partie sont conservées sur quatre jours. Le protocole LAN 11 partage le calendrier et les décisions. La simulation du tirage 171 atteint le rachat à J43 en solo et à deux après 745 expéditions, sans accepter les offres ponctuelles. La [roadmap](ROADMAP.md) ordonne les sept volets de diversification.

**Portable d’essai 17.1 · `2a284b2`** — L’[archive Windows x64](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Journees-17-1-2a284b2-Windows-x64.exe) contient les fichiers de cette révision. Vingt scénarios ciblés sont passés au cours du développement, dont deux carrières simulées jusqu’au rachat. Les contrôles Electron sur le code extrait du portable ont réussi sous Linux en solo et avec deux instances LAN. L’invité accepte l’offre du jour 5 et les deux pilotes retrouvent la même commande après reconnexion. La conduite sur deux PC Windows et le démarrage natif restent à vérifier.

**Après `c5a6eda` · Étape 17.2 en essai** — La 17.1 est validée. La branche commune `essai-journees-17-1` accueille huit marchandises, le choix d’un lot dans le calendrier, le sélecteur F1, le portage en tandem et le protocole LAN 12. L’essai couvre l’achat, la réception, la prise, la conduite, la livraison et la reprise des charges spéciales. Le test du planning conserve la mission de J5 lors du choix des tuyaux et contrôle les deux versements.

**Portable d’essai 17.2 · `baa5ef6`** — Le [portable Windows x64](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Marchandises-17-2-baa5ef6-Windows-x64.exe) conserve les essais de la 17.1 et ajoute l’accès aux huit charges par F1. Les 25 scénarios ciblés ont réussi au cours du développement, après correction et reprise des cas en échec. La comparaison des sources et du contenu extrait est conforme. Les tests Electron effectués sous Linux sur le jeu extrait ont réussi en solo et avec deux instances LAN. Les deux pilotes ont transporté la palette double et retrouvé leur choix de marchandises après reconnexion en carrière. Il reste à vérifier le lancement natif sous Windows et les manœuvres sur deux PC distincts.

**Après `673f84e` · Étape 17.3 en essai** — Le créateur a validé la 17.2. Sur `essai-journees-17-1`, les sept missions de manutention sont disponibles en solo et en LAN. F2 donne accès aux essais libres. La carrière propose une alternative aux commandes ordinaires ou aux charges spéciales. Chaque mission est suivie jusqu’au règlement, y compris après un changement de journée. Le protocole LAN passe à 13.

**Après `f569897` · Raccourcis de la 17.3** — Le sélecteur de missions interceptait la touche de comparaison de l’occlusion. En conduite, Maj + F2 change désormais l’occlusion. Le test graphique contrôle aussi que F2 ouvre et ferme les missions en mode libre sans modifier le rendu.

**Portable d’essai 17.3 · `07e1040`** — Le [portable Windows x64](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Manutention-17-3-07e1040-Windows-x64.exe) contient les sources de cette révision. Les 27 scénarios de régression, celui des sept missions et le contrôle des raccourcis graphiques ont réussi en cours de développement. Les essais Electron sous Linux sur le jeu extrait ont réussi en solo et avec deux instances LAN. Les deux pilotes ont réalisé ensemble l’inventaire. L’invité a regroupé les demi-lots et validé après reconnexion la mission de carrière rémunérée une seule fois. L’import d’une partie de la 17.2 au jour 5 a permis de prendre et sauvegarder la première mission. Le lancement natif Windows et la conduite sur deux PC distincts restent à vérifier.

**Après `1340223` · Virages de « Sauver un chargement »** — À la prise en bout de lames, le calcul d’usure pouvait rompre les sangles en 0,23 s au démarrage d’un pivot sans déplacement. Pour cette seule palette, la simulation conserve le couple réel sur les fourches et évalue les secousses à partir de l’accélération du chariot et de la vitesse en courbe. Pendant le transport, le seuil d’inclinaison passe à environ 12° et celui des secousses à 4,5 m/s². Un contact à plus de 2,8 m/s ajoute des dégâts selon la vitesse du choc. Le lot conserve ses 48 % de sangles au départ, sa masse de 740 kg et son forfait de 145 €. Les autres marchandises gardent leurs réglages.

**Portable du sauvetage · `5773bd6`** — Les douze scénarios de régression ciblés ont réussi. Les fichiers du jeu extraits du portable correspondent aux sources. Sur un même ordinateur sous Linux, le scénario Electron a permis de terminer « Sauver un chargement » en solo et en LAN avec validation par le second pilote. Il reste à essayer le lancement sous Windows et la conduite sur deux PC distincts.

**Après `e49056e` · Étape 17.4 en essai** — Le créateur a validé la 17.3. Le quai S01 accueille une semi-remorque manœuvrable depuis le dépôt. F2 donne accès au déchargement, à la tournée et à l’échange de lots. Le pont, les portes et les collisions partagent le même cycle. Les essais de conduite ont conduit à rapprocher les repères de l’axe du quai pour dégager les virages près du rayonnage A. Le contrôle final vérifie les palettes, les arrêts, le centre de gravité et les deux chariots. La carrière conserve le choix du matin, la reprise et le paiement unique. Le protocole LAN passe à 14.

**Portable des semi-remorques · `6f9c811`** — Le jeu extrait du portable x64 correspond aux sources. Les trois parcours de conduite ont été réalisés en solo avec les commandes du jeu. Deux instances Electron sur un même ordinateur sous Linux ont partagé le pont, le contrôle des lames et la validation de la tournée en carrière. Le test LAN reproduit aussi l’arrivage groupé lors du passage simulé au jour 6. Les essais natifs sur deux PC Windows restent à faire.

**Après `8f4d52f` · Porte du quai S01** — En fin de mission, le mur latéral réapparaissait à la place du quai. Les éléments fixes du bâtiment restent désormais en place avant, pendant et après chaque mission. Seul le camion quitte le quai. La porte et le pont retrouvent leur position fermée même en cas de changement de mission ou de reprise de carrière. Le cadrage général s’élargit uniquement en présence d’une semi.

**Portable du quai S01 · `db8873a`** — Les fichiers extraits du portable Windows x64 correspondent aux sources. La porte reste visible après les trois missions F2. La reprise de carrière et la sélection d’une autre mission la laissent fermée. En réseau local, deux instances Electron sous Linux confirment la fermeture après l’échange de lots et après la tournée de carrière.

**Après `5d04b32` · Étape 17.4, deuxième quai en essai** — S02 ouvre sur le mur ouest entre A et B. Les quais manuels restent indépendants des réceptions, de la recharge et de l’ouverture d’E03. Les navettes disposent d’un plancher à rouleaux visible. F2 propose le choix du quai sur les trois exercices existants et un quatrième exercice à deux tournées. Chaque pont a sa propre chronologie en solo, en sauvegarde et en LAN. La mission double donne lieu à un seul règlement après les deux départs.

**Après `20a79a6` · Étape 17.4, traitement et transport** — Deux convoyeurs de 19 m emmènent les palettes au traitement depuis E01 et E02. Les semi-remorques occupent E03 et E04. La tablette distingue les chargements au chariot et les transferts par tapis embarqué. F2 donne le choix de l’équipement de chaque camion. La sauvegarde et le jeu en réseau suivent les transferts, y compris pendant une coupure. Les contrats E03 restent liés à L’expansion.

**Portable des quatre quais · `28c3b13`** — Les fichiers extraits du portable correspondent aux sources. Sous Electron Linux, les essais ont couvert le transfert simultané sur les deux lignes de traitement, les manœuvres au chariot, le déchargement sur tapis et la validation des deux tournées en LAN. Le lancement natif sous Windows reste à confirmer.

**Après `f1dd160` · Étape 17.4, gags des tapis** — Neuf scènes 3D avec matériaux PBR et bruitages ponctuent les transferts à E01 et E02. Une arrivée simultanée déclenche un dixième gag commun. Le pilote doit regarder au fond du couloir depuis la cabine. La touche **G** à l’accueil permet de revoir chaque scène hors partie. La reprise et le LAN conservent le tirage de l’hôte. Chaque poste garde sa préférence d’affichage.

**Portable des gags · `37c9471`** — Le contrôle de l’archive Windows x64 a confirmé la correspondance des sources et de la révision. Deux instances Electron sous Linux ont testé les départs décalés et le duel sur les deux tapis avec des préférences d’affichage indépendantes, puis les semi-remorques E03 et E04. Il reste à essayer le portable sur Windows.

**Après `4d87860` · Fond permanent des tapis** — La paroi bleue du menu G remplace l’ouverture noire à E01 et E02. Le décor reste solidaire de chaque couloir quand les personnages apparaissent ou repartent, y compris après un changement de vue ou de réglage.

**Portable du fond permanent · `318b926`** — Vérification de l’archive Windows x64 et comparaison des fichiers extraits aux sources. Contrôles sous Chromium des deux tapis à vide, pendant et après livraison, de la désactivation locale et de la vue extérieure. Le lancement natif sous Windows reste à vérifier.

**Après `3dc4112` · Étape 17.5.1 en essai** — Le créateur a validé la 17.4 et les huit étapes du travail à pied. En solo, **X** permet de descendre du chariot à vide, lames posées au sol, puis de remonter par un côté de la cabine. Le personnage peut marcher dans le dépôt et alterner entre deux vues. La carrière conserve la position à pied et l’accès à la tablette. La synchronisation des personnages en LAN est prévue pour la 17.5.2.

**Après `51e9272` · Commandes sur petit écran** — La pause rapproche les rangées de raccourcis sur les écrans étroits ou bas pour garder la commande **X** visible en entier.

**Portable du cariste · `903269e`** — Vérification de l’archive Windows x64 et comparaison de tous les fichiers de `public` et `desktop` aux sources. Essais de la marche et du retour au volant sous Electron Linux avec les fichiers extraits. En LAN sur un même poste, les deux instances restent en conduite et les tournées E03 et E04 se terminent. Le lancement natif sous Windows reste à vérifier.

**Après `d6ab42b` · Étape 17.5.2 en essai** — Le créateur a validé la 17.5.1. Sur `essai-journees-17-1`, les deux caristes peuvent marcher simultanément en service libre et en carrière LAN. Chacun voit le partenaire à pied ou assis en cabine et reprend uniquement son propre chariot. L’hôte arbitre les contacts et les déplacements. Chaque poste lisse les animations. Le protocole LAN passe à 16 pour les deux joueurs.

**Portable des deux caristes · `e2967f0`** — Vérification de l’archive Windows x64 et comparaison de tous les fichiers de `public` et `desktop` aux sources. Avec les fichiers extraits, deux instances Electron sous Linux ont vérifié la marche simultanée, la reprise du volant et le retour à pied après reconnexion en carrière. Le lancement natif et la fluidité sur deux PC Windows restent à vérifier.

**Après `bb76ff8` · Essai groupé 17.5.3 à 17.5.8** — Ajout des interactions de proximité, du scanner, de l’inspection, des protections, du transpalette manuel et des interventions techniques. Le menu F2 réunit le parcours de 17 gestes et les six exercices. Une mission quotidienne facultative peut être accomplie en équipe. Le protocole LAN passe à 17. La validation groupée reste ouverte.

**Portable du parcours à pied · `9d71f00`** — Vérification de l’archive Windows x64 et comparaison de tous les fichiers de `public` et `desktop` aux sources. Avec les fichiers extraits, deux instances Electron sous Linux ont vérifié le scanner individuel, les protections partagées, le transfert au transpalette par l’invité et la reconnexion en carrière. Le parcours des 17 gestes et les trois primes ont également été vérifiés sous Chromium. Le lancement natif et la fluidité sur deux PC Windows restent à vérifier.

**Après `c3906e6` · Commandes et outils à pied** — La descente suit le type de vue du chariot. La molette sélectionne les outils et le HUD sépare les gestes des livraisons. La scanette et le rouleau restent visibles en main, les deux mains tendent les sangles. Le film noir nécessite deux tours réels autour du colis. Le timon et le levage du transpalette ont chacun leur touche. Le protocole LAN passe à 18.

**Portable des outils à pied · `a7da5b9`** — Vérification de l’archive Windows x64 et comparaison de tous les fichiers de `public` et `desktop` aux sources. Avec les fichiers extraits, deux instances Electron sous Linux ont vérifié les outils des deux joueurs, la pose du film après deux tours, le levage avec Espace et la reconnexion en carrière. Le parcours des 17 gestes et les trois primes ont également été vérifiés sous Chromium. Le lancement natif et la fluidité sur deux PC Windows restent à vérifier.

**17.5.8 · Transpalette de poche** — Le clic droit commande les gestes à pied. La molette donne accès à quatre outils. La scanette et le rouleau ont chacun un support à la ceinture. La sortie et le rangement du transpalette avec E associent le mouvement des deux bras à deux sons originaux. Chaque cariste dispose de son engin et de son propre suivi de charge. Le protocole LAN 19 synchronise les outils, les gestes et les bruitages. L’exercice 03 démarre face à L001.

**Portable du transpalette de poche · `3d77795`** — Vérification de l’archive Windows x64 et comparaison de tous les fichiers de `public` et `desktop` aux sources. Avec les fichiers extraits, deux instances Electron sous Linux ont vérifié l’utilisation des outils au clic droit, la pose du film après deux tours, le maniement simultané des deux transpalettes, les quatre paires de bruitages sur chaque poste et la reconnexion en carrière. Le parcours des 17 gestes et les trois primes ont également été vérifiés sous Chromium. Le lancement natif et la fluidité sur deux PC Windows restent à vérifier.

**Après `6b4234c` · Chutes sur les quais** — Ouverture des six zones de transfert à pied. Les palettes en mouvement et les chariots peuvent projeter un cariste au sol. Les articulations réagissent au choc, un cri retentit et le cariste se relève automatiquement. Le protocole LAN 20 partage la chute entre les deux joueurs. L’exercice 07 permet de tester la réception à D01 et l’esquive.

**Portable des chutes sur les quais · `5707478`** — Vérification de l’archive Windows x64 et comparaison de tous les fichiers de `public` et `desktop` aux sources. Avec les fichiers extraits, deux instances Electron sous Linux ont vérifié les chocs entre piéton et chariot dans les deux sens, le cri unique par poste, le relevage, le retour à la caméra initiale et la reconnexion en carrière. Sous Chromium, les tests ont couvert le choc et l’esquive à D01 ainsi que les transferts sur les six quais. Le lancement natif et la fluidité sur deux PC Windows restent à vérifier.

**Après `810c0c0` · État des colis** — La verrerie et les autres produits suivent la même règle de rupture des sangles. Les impacts réduisent les points du contenu selon leur violence. Le jeu affiche séparément les deux jauges et adapte le versement à l’état constaté au départ. Les anciennes carrières gardent leurs résultats. Le protocole LAN 21 transmet les dégâts et la décote aux deux postes.

**Portable pour l’état des colis · `cf45e2e`** — Comparaison de tous les fichiers de `public` et `desktop` extraits de l’archive Windows x64 aux sources. Sous Chromium, les tests ont couvert les chocs, les jauges, les sauvegardes et la décote. Deux instances Electron sous Linux ont vérifié le partage des points après reconnexion et le paiement de la livraison. Le lancement natif et la conduite sur deux PC Windows restent à vérifier.

**Après `0f9067d` · Renforts à distance** — Le film disparaissait à 9 m et les sangles à 15 m, parfois plus tôt une fois les palettes regroupées en rayon. Les protections restent visibles à tous les niveaux de détail. Les cerclages des fûts suivent désormais le mouvement du chargement sous le film. La tenue, la résistance aux chocs, la sauvegarde et le protocole LAN restent inchangés.

**Portable pour la visibilité des renforts · `b3a3c33`** — Les fichiers extraits du portable correspondent aux sources. Les contrôles sous Chromium ont couvert les protections de 4 à 30 m, les 144 cartons regroupés et les huit marchandises spéciales. Deux instances Electron sous Linux ont vérifié la reconnexion en LAN et l’état des colis. Le lancement natif sous Windows reste à vérifier.

**Après `6755c91` · Recharge manuelle en essai** — La borne reconnaît le chariot branché, affiche la charge et le temps restant, puis signale un arrachement si le chariot repart. La trappe, la fiche et le câble suivent les gestes et le véhicule. L’exercice 08 rejoint le menu F2. La carrière conserve l’état de la borne jusqu’au lendemain. Le protocole LAN 22 partage les gestes et l’incident entre les deux postes.

**Portable pour la recharge manuelle · `a8df184`** — Vérification de l’archive Windows x64 et comparaison de tous les fichiers de `public` et `desktop` aux sources. Sur les fichiers extraits, Chromium a validé les quatre gestes, les deux capacités, la rupture et le lendemain. Deux instances Electron sous Linux ont vérifié le partage de la borne, le retour de l’invité et le changement de profil. Le lancement natif et la conduite sur deux PC Windows restent à vérifier.

**Après `0da60b2` · Corrections sur `main`** — En cabine, le guide des fourches laisse la fiche colis lisible avec les deux jauges, même dans une petite fenêtre. Le contrôle des matériaux distingue les éléments permanents des variantes du mode Détaillé. Il vérifie la restitution des références d’origine et la stabilité des ressources après le premier reflet du sol.

**Après `650c756` · Parc de véhicules 17.6** — Validation de 17.5 par le créateur. Nouvelle branche `essai-17.6`, garage partagé, six modèles spécialisés avec différentes capacités et motorisations, stationnement physique, six défis d’équipe et coûts de fonctionnement. Les modules `parc.js`, `parc-3d.js` et `parc-ui.js` gèrent respectivement la simulation et les comptes, les modèles articulés et le garage. Le protocole LAN passe à 23. L’hôte envoie aussi le jour du parc lors d’une connexion ou d’une reprise de carrière.

**Portable d’essai 17.6 · `9f59bcf`** — Compilation Windows x64 et archivage Git LFS sur `essai-17.6`. Le contenu de `desktop` et `public` extrait du portable a été comparé aux sources. Contrôles sous Linux avec Chromium et Electron, dont les six défis, le garage, la reprise de carrière et deux postes LAN simulés. Le contrôle sur deux PC Windows et les réglages des prix et primes restent ouverts.

**Après `535eaa5` · Garage sud 17.6** — Huit emplacements et guidage par le passage central. Les agrandissements C et D repoussent le mur nord et ses tapis de douze mètres chacun. La caméra générale couvre le garage. Les anciennes carrières avec D sont converties au chargement. Porte est fermée en attente de la cour 17.7. Les deux postes utilisent le protocole LAN 24.

**Portable du garage sud 17.6 · `0509992`** — Compilation Windows x64 et archivage Git LFS sur `essai-17.6`. Le contenu de `desktop` et `public` extrait du portable a été comparé aux sources. Contrôles sous Linux avec Chromium et Electron, dont les six défis, le garage, la reprise de carrière et deux postes LAN simulés. Le contrôle sur deux PC Windows et les réglages des prix et primes restent ouverts.

**Après `8e67411` · Cour 17.7** — Le créateur valide le plan d’ensemble. Le seuil est mène au hall 02, le chemin du personnel relie le garage au parking. Les trois contrats, le trafic, la pluie et la nuit sont réunis dans le menu Y. Le protocole LAN 25 synchronise les passages, les règlements et les semi-remorques. Le comparateur F10 ajoute la paire jour sec et nuit pluvieuse.

**Portable de la cour 17.7 · `cf6011b`** — Compilation Windows x64 et archivage Git LFS sur `essai-17.7`. Contrôle de l’archive et comparaison des répertoires `desktop` et `public` avec les sources. Les essais du garage, de la cour et des trois contrats ont été rejoués sur les fichiers extraits. Deux instances Electron sous Linux ont contrôlé l’ouverture de la porte, les changements de météo et le règlement de L1. L’essai Windows natif et la conduite sur deux PC restent à confirmer.

**Après `cf6011b` · Correctifs de performance 17.7.1 à 17.7.8** — Le créateur a signalé des saccades à l’ouverture est et à la prise d’une charge dehors, ainsi que des lignes horizontales en vue générale. Le parcours F10 de 45 secondes isole ces transitions. La cour prépare ses textures et ses variantes graphiques par lots. Le brouillard reste neutre dans le hall. Les gyrophares réservent leur carte d’ombre et la mettent au repos à vide. Le filtre d’occlusion tient compte de la taille projetée des pixels. Le reflet du béton dépend du champ de la caméra principale. Les rétros simplifient le décor et écartent des éléments cachés par la façade. Les palettes ordinaires éloignées au sol conservent leurs renforts. Les pas de rattrapage conservent la physique et les records de carrière avec une mise à jour visuelle groupée. Ultra reste le profil initial. Les performances natives restent à mesurer sur le PC Windows du joueur.

**Portable Fluidité 17.7 · `1e0bc9a`** — Compilation Windows x64 et archivage Git LFS sur `essai-17.7`. Contrôle de l’archive et comparaison des répertoires `desktop` et `public` avec les sources. Les 19 scénarios de régression sélectionnés ont réussi, dont cinq après relance avec davantage de temps pour le rendu logiciel. Les six contrôles supplémentaires ont couvert la préparation, les transitions, les rétros, l’éclairage, les effets et l’occlusion de la cour. En rendu complet dans Chromium à faible résolution, les douze positions de contrôle ne présentent aucune erreur WebGL. Sur le parcours instrumenté de nuit en 720p avec 144 palettes et le duo simulé, la première vue générale crée encore deux programmes et douze textures, à surveiller dans le CSV. Les essais du garage, de la cour et des trois contrats ont été rejoués sur les fichiers extraits. Deux instances Electron sous Linux ont contrôlé l’ouverture de la porte, les changements de météo et le règlement de L1. L’essai Windows natif et la conduite sur deux PC restent à confirmer.

**Après `1e0bc9a` · Correctif 17.7.9** — En Ultra 1080p, la toute première image de la caméra des fourches a duré 350,4 ms sur le poste de référence. La préparation sRGB inclut maintenant les surfaces peintes portant une doublure de profondeur, sans recopier leurs enfants ni ajouter de lumières. Elle prépare aussi le halo du gyrophare pour le panorama et utilise le format HDR et le MSAA de la cabine au seuil. Les étiquettes et les pieds des palettes regroupées sont préparés progressivement, travée par travée, sans modifier la distance de changement de modèle ni créer de stock supplémentaire. Le comparateur F10 isole les deux activations et les deux ouvertures sur le même trajet de 45 s. Le profil de départ reste Ultra, avec conservation du choix enregistré.

**Portable 17.7.9 · `8315772`** — Version Windows x64 non signée, archivée avec Git LFS sur `essai-17.7`. Les fichiers extraits de l’exécutable correspondent aux sources. La préparation, les transitions F10, le garage, la cour et les contrats ont été vérifiés sur cette extraction. Deux instances Electron sous Linux ont contrôlé le passage du seuil, la manutention à L1 et le paiement unique. Les durées de la première image sur le PC Windows de référence et le jeu sur deux postes physiques restent à vérifier.

**Après `8315772` · Correctif 17.7.10** — Sur le poste de référence, les deux activations des fourches sont restées à 16,7 ms en Ultra 1080p, nuit pluvieuse, 144 palettes et duo simulé. Le relevé du créateur montre deux images au-delà de 50 ms, au démarrage du hall (183,4 ms) et en vue générale (66,8 ms). Le jeu prépare désormais les ombres des palettes regroupées et les tampons des travées avec leur reflet. Le changement de niveau de détail réutilise les étiquettes et les pièces inchangées. Les rétros partagent les transformations et regroupent des éléments fixes. Chaque vue et chaque lumière écartent des secteurs hors champ. Le second chariot évite les doublures réservées à la cabine locale. Le rapport F10 compare le détail de la première image et du pic pour chaque action. Les profils et le protocole de 45 s sont conservés.

**Portable 17.7.10 · `1194543`** — Version Windows x64 non signée, archivée avec Git LFS sur `essai-17.7`. Les fichiers extraits de l’exécutable correspondent aux sources. La préparation, les transitions F10, les ressources WebGL, les rétros, les effets de la cour, le garage et les contrats ont été vérifiés sur cette extraction. Deux instances Electron sous Linux ont contrôlé le passage du seuil, la manutention à L1 et le paiement unique. Les durées de la première image sur le PC Windows de référence et le jeu sur deux postes physiques restent à vérifier.

**Après `1194543` · Correctif 17.7.11** — Le bord du bardage et les bandeaux du hall partageaient la face visible des montants de la porte est. Ils se terminent désormais au milieu de chaque montant. Les profilés traversent toute l’épaisseur du mur et portent les feux des deux côtés. Les plaques « Accès cour » et « Hall 01 » reposent sur le linteau. Le passage de 6,40 × 4,50 m, les collisions et la commande de la porte restent inchangés.

**Portable 17.7.11 · `f26f97f`** — Version Windows x64 non signée, archivée avec Git LFS sur `essai-17.7`. Les fichiers extraits de l’exécutable correspondent aux sources. Les contrôles sur cette extraction couvrent les 40 points de la baie, la préparation, les transitions F10, les ressources WebGL, les rétroviseurs, les effets de la cour, le garage et les contrats. Deux instances Electron sous Linux ont contrôlé le passage du seuil, la manutention à L1 et le paiement unique. Le rendu sur le PC Windows de référence et le jeu sur deux postes physiques restent à vérifier.


**Après `f26f97f` · Correctif 17.7.12** — Contrôle visuel de la porte est validé. Les sept anomalies relevées lors de l’audit de manutention concernent la course du mât et les reprises sur L1, le manifeste des quais E03 et E04, leurs tapis, la dépose hors commande, les volumes arrimés, l’orientation du plateau et le centrage des charges sur E01 et E02. Les colis récupérables utilisent les données de stock existantes. La reprise remet au premier niveau les lames ou palettes coincées sous une semi ouverte. Le profil de départ reste Ultra et les préférences enregistrées sont conservées.

**Après `eaa97ac` · Essais 17.7.12** — Au deuxième étage de B06, la consigne de la porte est masquait le recul demandé pour sortir une palette. Les indications de la porte attendent désormais que les lames et la charge aient quitté le rayon. Les limites de hauteur restent actives.

**Portable 17.7.12 · `b675ba1`** — Version Windows x64 non signée, archivée avec Git LFS sur `essai-17.7`. Les fichiers extraits de l’exécutable correspondent aux sources. Les contrôles sur cette extraction couvrent les gabarits de la cour, les dépôts et reprises sur L1, les charges arrimées, les convoyeurs E01 et E02, les semi-remorques E03 et E04, le trafic et les trois contrats de cour. Les 108 cycles de rangement et de retrait en rayon passent avec la consigne corrigée en B06. Deux instances Electron sous Linux ont contrôlé le passage du seuil, la manutention à L1 et le paiement unique. Le rendu sur le PC Windows de référence et le jeu sur deux postes physiques restent à vérifier.

**Après `b675ba1` · Correctif 17.7.13** — La porte est bloquait encore le chariot à 2,91 m d’ouverture. La position du premier panneau et les dimensions de son joint servent désormais au rendu et aux collisions dans les deux sens de déplacement, y compris dans le coude du rail. Le jeu vérifie séparément les fourches, le mât et le chargement. Il tient compte des piétons, du transpalette, des remorques et de la charge éventuelle d’un chariot porté. Les feux et la consigne de passage suivent le gabarit et la priorité en réseau. Le linteau, les montants et la détection de présence restent actifs.

**Portable 17.7.13 · `b5549a2`** — Version Windows x64 non signée, archivée avec Git LFS sur `essai-17.7`. Les fichiers extraits de l’exécutable correspondent aux sources. Les contrôles sur cette extraction couvrent la trajectoire du joint et du volume physique, les feux, les huit traversées à ouverture partielle, la conduite, la commande de secours, les gabarits, le garage et le trafic. Deux instances Electron sous Linux ont contrôlé le passage du seuil, la manutention à L1 et le paiement unique. Le rendu sur le PC Windows de référence et le jeu sur deux postes physiques restent à vérifier.

**Après `b5549a2` · Atelier de conduite 17.7.14** — Ajout au menu Y de six exercices individuels, d’un relais avec reprise de la position de L001 et d’un bonus sur la porte est. Les commandes de conduite, les collisions, les refus et les changements à pied déclenchent les étapes. Le bandeau et les cibles guident le joueur. Relance locale, bilan en session et confirmation avant de remplacer le service libre. Les défis du parc et les contrats de la cour restent accessibles séparément.

**Portable 17.7.14 · `0b91edb`** — Version Windows x64 non signée, archivée avec Git LFS sur `essai-17.7`. Les fichiers extraits de l’exécutable correspondent aux sources. Les contrôles sur cette extraction couvrent les menus, les six exercices, la porte est, le parc, la cour, le trafic et les contrats. Le test du relais utilise les commandes et la physique du jeu avec des repositionnements pour isoler certaines manœuvres, dont l’alignement en A04 et le changement de poste. Deux instances Electron sous Linux ont contrôlé le passage du seuil, la manutention à L1 et le paiement unique. Le rendu sur le PC Windows de référence et le jeu sur deux postes physiques restent à vérifier.

**Après `5433935` · Progression 17.7.15** — Départ sur T18 en nouvelle carrière et acquisitions ordonnées dans le garage. Les sept véhicules ont des dimensions, vitesses, rayons de braquage et capacités distincts. La rangée A reçoit un troisième étage à double profondeur pour le R20. Le bloc de fonte donne au diesel une charge exclusive. Les offres de levage dépendent des engins disponibles. Le menu Y propose sept exercices individuels, un relais dans l’ordre d’acquisition et le bonus de la porte. La reprise conserve les anciens achats et le déport du mât. Protocole LAN 26.

**Portable 17.7.15 · `bb62b8d`** — Version Windows x64 non signée, archivée avec Git LFS sur `essai-17.7`. Les fichiers extraits de l’exécutable correspondent aux sources. Les contrôles sur cette extraction couvrent le menu Y, les sept exercices, la porte est, le parc, la double profondeur de A04 et le trafic. Les tests de conduite utilisent les commandes et la physique du jeu avec des repositionnements pour isoler certaines manœuvres. Deux instances Electron sous Linux ont contrôlé le départ des deux joueurs sur le T18 et les achats en réseau. Le scénario de stock de la branche vérifie désormais la tablette en mouvement pendant la levée courte du T18 avec Espace. Le rendu sur le PC Windows de référence et le jeu sur deux postes physiques restent à vérifier.

**Après `9d67303` · Conteneurs 17.7.16** — Ajout des lots C01 à C03, du manifeste partagé, des portes manuelles, du camion de dépose et de reprise, du contrôle des prises et des frais d’immobilisation. Le contrat BC1 passe par le transporteur. Les essais de trajectoire au pas de 2 cm sur le site existant donnent des marges de circulation minimales de 45, 52 et 52 cm. Les essais de manutention couvrent la dernière charge de chaque lot, l’arrêt de sécurité, le retour à vide et la reprise de sauvegarde pendant le levage. Le protocole LAN passe à 27.

**Portable 17.7.16 · `1999f86`** — Version Windows x64 non signée, archivée avec Git LFS sur `essai-17.7`. Les fichiers extraits de l’exécutable correspondent aux sources. Sur cette extraction, les essais couvrent la réservation, la livraison, le déchargement des trois lots, la reprise du vide, la comptabilité et le contrat BC1. Les essais de conduite utilisent les commandes et la physique du jeu avec des repositionnements entre certaines manœuvres. Deux instances Electron sous Linux ont contrôlé la commande depuis le poste invité, la synchronisation des produits et des portes, le refus du doublon et la reprise de la carrière. Le plan interactif joint à la RoadMap montre les trois trajets. Le lancement sur Windows et le réseau entre deux PC physiques restent à vérifier.


**Après `6c26dd9` · Carrière 17.7.17** — Intégration de la courbe solo validée, des sept objectifs liés au parc et des 28 journées. Le programme tient compte du rythme, des retards et des contrats. Les missions de semi, les offres de la cour, les achats de conteneurs et le journal financier partagent ce calendrier. La tablette présente les estimations et les conditions du prochain palier. Le protocole LAN 28 transmet le programme de l’hôte. Les sauvegardes antérieures conservent leurs commandes.

**Portable 17.7.17 · `693de04`** — Version Windows x64 non signée, archivée avec Git LFS sur `essai-17.7`. Les fichiers extraits de l’exécutable correspondent aux sources. Les essais sur les sources extraites couvrent le calendrier à dix rythmes, les objectifs, les reports, les missions de semi, les raccourcis vers la cour, la reprise et le calendrier historique. Les tests de compatibilité achètent le G16 pour la mission en hauteur du sixième jour et reprennent une sauvegarde équipée du classique pour les contrôles de plancher des remorques. Deux instances Electron sous Linux ont contrôlé le partage du rythme de l’hôte et le décompte des commandes reportées. Le lancement sur Windows et le réseau entre deux PC physiques restent à vérifier.


**Après `6f38dd2` · Suivi de l’essai 17.7.17** — Le README, le guide et les deux feuilles de route identifient le même portable. Le téléchargement Git LFS a été comparé octet par octet au fichier compilé. Les consignes distinguent le parcours progressif, les parties historiques et les essais sur Windows encore ouverts. Cette mise à jour concerne uniquement la documentation.

**Après `e9c7b17` · Gants de travail 17.7.18** — Remplacement des volumes ovales par des paumes et des doigts profilés. Ajout des gants PBR, des prises propres à chaque geste et des mains libres en vue subjective. Les deux caméras utilisent les mêmes modèles pour les deux caristes. Le protocole LAN reste en version 28.

**Portable 17.7.18 · `1ccabfd`** — L’archive Windows x64 non signée se trouve dans `windows/` au commit `f63e55e`. Les fichiers extraits de `public` et `desktop` correspondent aux sources. Les six scénarios de jeu ont réussi. Les tests de la posture des deux caristes et de la marche en LAN ont été exécutés sur le contenu extrait sous Linux. Il reste à essayer le lancement sous Windows et le duo sur deux PC.

**Après `5d406a8` · Vestiaire 17.7.19** — Ouverture du hall d’accueil, penderie interactive et atelier d’essayage. Ajout de 108 pièces PBR, 18 ensembles assortis, réglages du visage, teintes personnalisées et favoris. Apparence en vue subjective et extérieure, sauvegarde par poste et synchronisation LAN 29. Contrôles de marche, essayage, chute et reconnexion sur une machine. Validation Windows sur deux PC à réaliser.

**Portable 17.7.19 · `11abc51`** — L’archive Windows x64 non signée se trouve dans `windows/` au commit `f2f3f92`. Les fichiers extraits de `public` et `desktop` correspondent aux sources. Neuf scénarios de jeu ont réussi. Les gestes et les tenues ont été contrôlés sur le contenu extrait, avec deux sessions Electron sous Linux pour le test LAN. Le lancement sous Windows et le duo sur deux PC restent à vérifier.

**Après `3efa633` · Accueil et caristes 17.7.20** — Le tissu suit les articulations des caristes, avec des visages remodelés et deux silhouettes sélectionnables au vestiaire. Les nouveaux services commencent au casier. Le briefing explique le trajet et reste lisible sur une fenêtre réduite. La flèche guide les joueurs vers leurs engins garés. La place 03B accueille le second T18. Les reprises et les exercices gardent leurs positions. Le protocole LAN passe à 30.

**Portable 17.7.20 · `3e48633`** — L’archive Windows x64 non signée se trouve dans `windows/` au commit `e7c3901`. Les fichiers extraits de `public` et `desktop` correspondent aux sources. Les deux modèles, les 18 ensembles et le parcours à deux ont été contrôlés sur le contenu extrait avec Node et Electron sous Linux. Il reste à lancer le portable sous Windows et à contrôler le LAN sur deux PC.

**Après `e446d32` · Silhouette 17.7.21** — La cariste reçoit une nouvelle coupe pour le haut et le pantalon ainsi qu’un profil de visage distinct. Les détails des vêtements sont ajustés à la création du modèle. La posture des bras dégage les hanches. Après une annulation, la touche **E** peut rouvrir le casier dès la fermeture du dialogue. Le contrôle des silhouettes s’ajoute aux essais de mouvement et de prise des outils. Le format des apparences reste compatible avec les tenues enregistrées.

**Portable 17.7.21 · `d4ea095`** — L’archive Windows x64 non signée se trouve dans `windows/` au commit `37a17a9`. Les fichiers extraits de `public` et `desktop` correspondent aux sources. Les contrôles des deux modèles, des 18 ensembles et du parcours à deux ont été effectués sur le contenu extrait avec Node et Electron sous Linux. Il reste à lancer le portable sous Windows et à contrôler le LAN sur deux PC.

**Après `ec78f9b` · Plage 17.7.22** — Ajout de [l’ensemble Plage](README.md#plage--essai-17722), de la scanette-seau et des mains nues. Les ongles de la cariste peuvent être naturels ou vernis. La nouvelle silhouette s’applique aussi aux tenues de travail. Les anciens favoris restent lisibles. Le protocole LAN 31 réserve le nouvel identifiant à ces pièces.

**Portable 17.7.22 · `d04064b`** — Le commit `373190b` archive le [portable Windows x64 non signé](#télécharger-lexécutable) dans `windows/`. La taille et l’empreinte SHA-256 correspondent au pointeur Git LFS. Les fichiers extraits de `desktop` et `public` correspondent aux sources. Les contrôles du cariste et la synchronisation des apparences ont été rejoués sur les fichiers extraits avec Node et deux sessions Electron sous Linux. Les six scénarios du jeu couvrent le vestiaire, l’accueil, les déplacements, les chutes, l’atelier et le contrôle des colis. Le multijoueur utilise le protocole LAN 31. Le lancement sur Windows et le contrôle sur deux PC restent à faire.

**Après `74b186f` · Silhouettes 17.7.23** — Les deux caristes ont une nouvelle jonction du bassin et des cuisses. Les deux ouvertures du maillot remplacent la pointe qui ressortait à l’avant. Les épaules, le buste et les jambes sont ajustés d’après les vues de profil, de trois quarts et de face. La peau a son propre grain mat dans la texture commune. Des tests mesurent la continuité de la coupe pendant les animations.

**Après `ef3b1de` · Silhouettes 17.7.23** — Les coudes et les genoux suivent les très faibles variations d’angle en fin de chute. Le test du cariste contrôle aussi 200 positions successives en marche, en course, à la montée en cabine et pendant la chute.

**Portable 17.7.23 · `457b168`** — Le commit `97abbc9` archive le [portable Windows x64 non signé](#télécharger-lexécutable) dans `windows/`. La taille et l’empreinte SHA-256 correspondent au pointeur Git LFS. Les fichiers extraits de `desktop` et `public` correspondent aux sources. Les contrôles du cariste et la synchronisation des apparences ont été rejoués sur les fichiers extraits avec Node et deux sessions Electron sous Linux. Le multijoueur utilise le protocole LAN 31. Le lancement sur Windows et le contrôle sur deux PC restent à faire.

**Après `30afe31` · Portes 17.7.24** — En vue rasante, les chants des murs apparaissaient sur les montants du garage et du passage du personnel. Le bardage et les plinthes se terminent maintenant à l’intérieur des profilés. Les bandes jaunes et noires se succèdent sur une même face. Le garde-corps rejoint les protections et les poignées du vantail rentrent dans la cloison. La commande des portes, les collisions et le protocole LAN restent inchangés.

**Portable 17.7.24 · `9d35874`** — Le commit `60e79a7` archive le [portable Windows x64 non signé](#télécharger-lexécutable) dans `windows/`. La taille et l’empreinte SHA-256 correspondent au pointeur Git LFS. Les fichiers extraits de `desktop` et `public` correspondent aux sources. Les tests de l’accueil et du garage ont été rejoués avec Chromium sur les fichiers extraits. Deux sessions Electron sous Linux ont vérifié le jeu à pied en LAN. Le multijoueur utilise le protocole LAN 31. Le lancement sur Windows et le contrôle sur deux PC restent à faire.

**Après `06af61c` · Icône 17.7.25** — Le [chariot électrique E25](#icône-windows-du-chariot-électrique) dessiné en style cartoon représente le jeu dans l’Explorateur et la barre des tâches. Le lanceur et le jeu partagent les mêmes images transparentes. Le raccourci épinglé vise le portable pour rester utilisable après la fermeture du dossier temporaire. Aucun changement de partie, de sauvegarde ou de protocole réseau.

**Portable 17.7.25 · `21c4df8`** — Le commit `e98fa7b` archive le [portable Windows x64 non signé](#télécharger-lexécutable) dans `windows/`. La taille et l’empreinte SHA-256 correspondent au pointeur Git LFS. Les dix images de chaque exécutable et le fichier de fenêtre `resources/quai-07.ico` ont été comparés octet par octet à la source. Les fichiers du jeu correspondent au dépôt. Le scénario de bureau sur les fichiers extraits vérifie le lancement, la reprise et la fermeture avec Electron sous Linux. Les délais initiaux de 30 s au démarrage de la carrière et de 15 s pour l’export CSV ont été dépassés sous SwiftShader. Le contrôle utilise une fenêtre de 800 × 520 et des limites portées à 150 s pour les interactions et 120 s pour les exports. Le test de redémarrage a été aligné sur le départ à pied de la 17.7.20. Le dernier passage fonctionnel n’effectue pas le rendu 3D continu après le menu. Le protocole LAN reste à 31. La vérification visuelle de l’icône dans l’Explorateur et la barre des tâches reste à faire sur Windows.

**Après `ba3cf18` · Pompe 17.7.26** — Le boîtier de contrôle et l’action de dépannage suivent le pare-chocs propre à chaque engin de levage. La fixation tient compte de l’inclinaison du véhicule. L’exercice guide le cariste jusqu’au boîtier. Le TR7 ne propose plus d’entretien hydraulique. Les ombres sous le châssis et les roues respectent le gabarit du modèle actif. Le [scénario de contrôle](tests/pompe.py) vérifie les contacts avec les surfaces 3D des six pare-chocs, les empreintes des sept engins et les deux rôles LAN. Les sauvegardes et le protocole 31 restent inchangés.

**Portable 17.7.26 · `014f38b`** — Le commit `0b6b088` archive le [portable Windows x64 non signé](#télécharger-lexécutable) dans `windows/`. La taille et l’empreinte SHA-256 correspondent au pointeur Git LFS. Les dix images de chaque exécutable et le fichier de fenêtre `resources/quai-07.ico` ont été comparés octet par octet à la source. Les fichiers du jeu correspondent au dépôt. Les tests de la pompe et du parc ont réussi sur les fichiers extraits sous Chromium. Deux sessions Electron ont également vérifié le parc en LAN sous Linux. Le protocole reste à 31. Le lancement du portable et le contrôle visuel sous Windows restent à confirmer.

**Après `ee1dc0c` · Énergie 17.7.27** — La réserve se lit sur les sept écrans de cabine. Le D50 et le tracteur TR7 partagent la pompe à gazole située à droite de la borne de recharge. Le plein à pied, les interruptions et la facturation sont gérés par l’hôte en LAN 32. La révision complète reste disponible.

**Après `b90211c` · Vitesses 17.7.28** — Les sept engins gagnent une deuxième vitesse sélectionnable à la molette. S conserve la marche arrière directe. Le sélecteur, la commande de hauteur et le bouton rouge s’animent sur le pupitre. Les poignées fixes ont été retirées du modèle Blender. Les deux rapports figurent dans le garage et le protocole LAN 33 transmet les choix des deux pilotes. Le menu Pause regroupe les raccourcis de conduite pour garder la molette et les commandes du mât visibles sur les petits écrans.

**Portable 17.7.28 · `019958c`** — Le commit `b044710` archive le [portable Windows x64 non signé](#télécharger-lexécutable) dans `windows/`. La taille et l’empreinte SHA-256 correspondent au pointeur Git LFS. Les dix images de chaque exécutable et le fichier de fenêtre `resources/quai-07.ico` ont été comparés octet par octet à la source. Les fichiers du jeu correspondent au dépôt. Les tests des vitesses et des écrans ont réussi sur les fichiers extraits sous Chromium. Deux sessions Electron ont également vérifié le parc en LAN sous Linux. Le protocole LAN passe à 33. Le lancement du portable et le contrôle visuel sous Windows restent à confirmer.

**Après `956bad5` · À pied 17.7.29** — Les pas, le souffle, le cliquet et le plastique suivent les mouvements des deux caristes. La scanette présente la progression et la validation du colis sur son écran 3D. La fiche reste réservée au lecteur. Le test acoustique vérifie séparément le diesel de la cour pour isoler les sons de l’entrepôt. Le format des sauvegardes et le protocole LAN 33 sont conservés.

**Portable 17.7.29 · `7d3b828`** — Le commit `e8bac7d` archive le [portable Windows x64 non signé](#télécharger-lexécutable) dans `windows/`. La taille et l’empreinte SHA-256 correspondent au pointeur Git LFS. Les dix images de chaque exécutable et le fichier de fenêtre `resources/quai-07.ico` ont été comparés octet par octet à la source. Les fichiers du jeu correspondent au dépôt. Les tests des bruitages à pied et de la scanette ont réussi sur les fichiers extraits sous Linux. Le protocole LAN reste à 33. Le lancement du portable, l’écoute et la lisibilité de l’écran sous Windows restent à confirmer.

**Après `8396f2c` · Transpalette manuel 17.7.30** — Ajout de six bruitages à 48 kHz pour le déploiement, le roulement, les trois coups de pompe et la soupape. Les gestes conservent leur durée et leurs commandes. Les essais couvrent les manœuvres à vide et en charge, les interruptions, la coupure du volume et la position des sons sur les deux postes en LAN.

**Portable 17.7.30 · `c9095b9`** — Le commit `cb1f9ed` archive le [portable Windows x64 non signé](#télécharger-lexécutable) dans `windows/`. La taille et l’empreinte SHA-256 correspondent au pointeur Git LFS. Les dix images de chaque exécutable et le fichier de fenêtre `resources/quai-07.ico` ont été comparés octet par octet à la source. Les fichiers du jeu correspondent au dépôt. Les tests des bruitages du transpalette manuel et du cariste à pied ont réussi sur les fichiers extraits sous Linux. Le protocole LAN reste à 33. Le lancement du portable et la synchronisation des sons avec les mouvements du timon restent à confirmer sous Windows.

**Après `fb7809d` · Voix du cariste 17.7.31** — Le modèle enregistré détermine le gag du transpalette et le souffle de course en solo et en duo. L’hôte conserve la tenue de l’invité lorsque F2 recharge un exercice. Les anciennes tenues sans modèle gardent les sons masculins.

**Portable 17.7.31 · `53e4f26`** — Le commit `b8cc4bc` archive le [portable Windows x64 non signé](#télécharger-lexécutable) dans `windows/`. La taille et l’empreinte SHA-256 correspondent au pointeur Git LFS. Les dix images de chaque exécutable et le fichier de fenêtre `resources/quai-07.ico` ont été comparés octet par octet à la source. Les fichiers du jeu correspondent au dépôt. Les tests des voix, du transpalette manuel et des sons à pied ont réussi sur les fichiers extraits sous Linux. Le protocole LAN reste à 33. Le lancement du portable et la comparaison à l’oreille du gag et du souffle pour les modèles masculin et féminin restent à confirmer sous Windows.

**31 décembre 2026 · Intégration de la 17.7** — `main` a avancé de `8e67411` à [`12cc596`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/12cc596828dd2cd7dec9910d0bcde4d99cd68846) par avance rapide (*fast-forward*) depuis `essai-17.7`. Le portable d’essai archivé par `b8cc4bc` conserve la révision de jeu `53e4f26`.

**Après `12cc596` · Contrôles de publication** — Le [scénario LAN classique](tests/lan.cjs) prépare les deux E25 nécessaires aux essais des pneus, du déport et de la levée sur trois niveaux. Quand un invité réapparaît à l’accueil, le test le fait remonter avant de conduire. Le [test physique](tests/chariots.py) vérifie séparément le transfert de vitesse entre deux T18 de début de carrière. Le scénario `--parc` conserve le contrôle des déblocages.

Le [test de synchronisation](tests/synchro.py) suit deux conducteurs dans le hall. Pour chacun des stocks de 2, 72 et 144 palettes, il contrôle 180 messages consécutifs, sans renvoi du stock immobile et sous 1 600 octets en moyenne. Le [scénario en tandem](tests/marchandises.py) embarque l’invité avant l’approche de la palette double. Le [contrôle de la cour](tests/effets_cour.py) vérifie le retour au nombre de vérins actifs du Side Loader après chaque passe de rendu.

Les contrôles de carrière couvrent les 16 références de la boutique, les retards du calendrier classique et la migration d’une ancienne annexe avec son piéton, son véhicule et son stock. Les essais de levage en hauteur utilisent l’E25. Le départ d’une nouvelle carrière reste à l’accueil avec le T18 au garage.

**Après `29b8005` · Corps en vue subjective 17.7.32** — Réutilisation du personnage du vestiaire à pied et en cabine. Adaptation de l’assise, des puits de jambes, de la colonne, des timons et du support d’écran sur sept véhicules. Ajout des [tests de visibilité](tests/corps.py) et des contrôles de tenue en LAN. Essai isolé sur `correction-visuelle-personnage`.

**Portable 17.7.32 · `0a175d4`** — [Exécutable x64](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Personnages-17.7.32-0a175d4-Windows-x64.exe) archivé avec Git LFS sur `correction-visuelle-personnage`. Code, révision, icônes et intégrité du paquet vérifiés. Les contrôles du personnage, des corps visibles, de la marche, du vestiaire et du départ à l’accueil passent sur les fichiers extraits.

**Après `24ca2d1` · Descente des véhicules 17.7.33** — Ajout du plan latéral et du geste de sortie sur les sept véhicules. Dégagement des marchepieds et des ouvertures des deux engins à timon. Le contrôle de sortie d’une semi utilise le gabarit du véhicule du joueur concerné en LAN. Les positions physiques, les sauvegardes et le protocole 33 sont conservés.

**Portable 17.7.33 · `9a02560`** — [Exécutable x64](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Descente-17.7.33-9a02560-Windows-x64.exe) archivé avec Git LFS sur `correction-visuelle-personnage`. Code, révision, icônes et intégrité du paquet vérifiés. Les 42 descentes, le repli de la caméra en allée et les contrôles du personnage, de la marche, du vestiaire et de l’accueil passent sur les fichiers extraits.

**Après `4ccc79c` · Guidons du T18 et du G16 17.7.34** — Le guidon et les mains suivent désormais la commande de direction du conducteur local ou distant. L’angle de la roue arrière gauche inversait le geste et donnait deux butées différentes. La course visuelle de ±25° garde les poignées à portée des deux mains. Les trajectoires, les roues et les autres engins restent inchangés.

**Portable 17.7.34 · `951922f`** — [Exécutable x64](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Guidons-17.7.34-951922f-Windows-x64.exe) archivé avec Git LFS sur `correction-visuelle-personnage`. Code, révision, icônes et intégrité du paquet vérifiés. Les contrôles des roues, des guidons, des gabarits et des deux modèles de cariste passent sur les fichiers extraits. Le test du parc et l’essai de braquage simultané sur deux instances LAN ont également réussi sur les sources.

**Après `45a111a` · Mains au volant et aux leviers 17.7.35** — Raccord des mains à la rotation du volant et aux commandes mobiles du pupitre. La pose suit le rapport, la hauteur et le bouton de prise en solo et en LAN. Alignement de la boule des deux rendus et ajout du support des commandes sur les deux postes à guidon. Conduite et protocole LAN 33 inchangés.

**Portable 17.7.35 · `6fd0cc7`** — [Exécutable x64](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Mains-17.7.35-6fd0cc7-Windows-x64.exe) archivé avec Git LFS sur `correction-visuelle-personnage`. Code, révision, icônes et intégrité du paquet vérifiés. Les contrôles des mains, des vitesses, des roues, des gabarits, du corps et des déplacements à pied passent sur les fichiers extraits.

**Après `b6e9943` · Mains nues 17.7.36** — Raccord du pouce à la paume par un contour commun, adaptation des prises au volume de l’objet et de la pince à la sangle. Les ongles suivent les doigts et la manche se replie autour du poignet nu. Gants, commandes, sauvegardes et protocole LAN 33 conservés.

**Portable 17.7.36 · `401faa5`** — [Exécutable x64](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Pouces-17.7.36-401faa5-Windows-x64.exe) archivé avec Git LFS sur `correction-visuelle-personnage`. Code, révision, icônes et intégrité du paquet vérifiés. Les essais des deux caristes, des mains nues et gantées, des véhicules et des déplacements à pied passent sur les fichiers extraits.

**Après `1f14126` · Gants de travail 17.7.37** — Les gants utilisent la même construction que les mains nues. Le pouce rejoint la paume sur seize points. Le tissu suit sa courbure et les renforts restent orientés vers la prise. Les 18 versions partagent les formes en mémoire. Aucun changement de sauvegarde ou de protocole LAN.

**Portable 17.7.37 · `947caa2`** — [Exécutable x64](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Gants-17.7.37-947caa2-Windows-x64.exe) archivé avec Git LFS sur `correction-visuelle-personnage`. Code, révision, icônes et intégrité du paquet vérifiés. Les essais des deux caristes, des mains nues et gantées, des véhicules et des déplacements à pied passent sur les fichiers extraits.

**Après `c2ef2ba` · Maillot masculin 17.7.38** — Ajustement local du devant du slip de bain. Au repos, le tissu avance de 16,8 mm au maximum. Les bords de jambe, la ceinture et les 37 autres combinaisons de base restent identiques. Les coutures ont été contrôlées dans 202 poses sur les deux modèles.

**Portable 17.7.38 · `c9acbc5`** — [Exécutable x64](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Plage-17.7.38-c9acbc5-Windows-x64.exe) archivé avec Git LFS sur `correction-visuelle-personnage`. Code, révision, icônes et intégrité du paquet vérifiés. Les essais de la coupe du maillot, des silhouettes, des déplacements à pied, de la descente des véhicules et du vestiaire passent sur les fichiers extraits.

**Après `48ff12d` · Cariste masculin 17.7.39** — Reprise du visage et des volumes musculaires, textures PBR de peau et de pilosité, éclairage de l’aperçu au vestiaire. Les contrôles comparatifs portent sur 38 ensembles et 918 poses. Le tissu des deux maillots, l’apparence féminine et les ancrages sont conservés.

**Portable 17.7.39 · `5d23a6e`** — [Exécutable x64](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Cariste-17.7.39-5d23a6e-Windows-x64.exe) archivé avec Git LFS sur `correction-visuelle-personnage`. Code, révision, icônes et intégrité du paquet vérifiés. Les essais du rendu PBR des caristes, du maillot, des déplacements à pied, de la descente des véhicules et du vestiaire passent sur les fichiers extraits.

**Après `7694920` · Cariste féminine 17.7.40** — Nouvelle silhouette, visage et matières PBR. Le bikini Plage garde sa coupe et ses couleurs ajustables. Ajout des cheveux longs ondulés, du blond initial et du sélecteur de teinte libre, avec conservation des tenues enregistrées et partage en LAN 34.

**Portable 17.7.40 · `c466f33`** — [Exécutable x64](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Cariste-17.7.40-c466f33-Windows-x64.exe) archivé avec Git LFS sur `correction-visuelle-personnage`. Code, révision, icônes et intégrité du paquet vérifiés. Les essais du rendu PBR des caristes, du maillot, des déplacements à pied, de la descente des véhicules et du vestiaire passent sur les fichiers extraits.

**Après `434273d` · Tenues PBR 17.7.41** — Tissages et finitions du vestiaire, gants enduits, coiffes, chaussures, quincaillerie et 19 scanettes revus. Mutualisation des cartes existantes et suppression des faces cachées entre les spires de film. Contrôles sur les deux morphologies et les pièces teintées.

**Portable 17.7.41 · `16c2a36`** — [Exécutable x64](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Tenues-17.7.41-16c2a36-Windows-x64.exe) archivé avec Git LFS sur `correction-visuelle-personnage`. Code, révision, icônes et intégrité du paquet vérifiés. Les essais du rendu PBR des tenues et accessoires, du maillot, des déplacements à pied, de la descente des véhicules et du vestiaire passent sur les fichiers extraits.

**Après `c1ada9a` · LAN à quatre** — Protocole 35, trois invités, emplacements personnels et engins uniques partagés. Commandes, collisions, portages, tenues, outillage, énergie et reprise des profils testés avec quatre joueurs. Les essais de charge distinguent les échanges TCP, la simulation de l’hôte et quatre jeux sur une machine. [Détail](docs/MULTI-4.md).

**Portable LAN 35 · `a294639`** — [Windows x64](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Multi-4-a294639-Windows-x64.exe) · [code](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/a294639c04ec7c04fb55c4c832716949e021c834) · 153 323 873 octets · SHA-256 `d674ee9435cbedc26893f72c176c0ab0698e9742a4f5cab12e007bfbc48c7758`. Révision, sources et icônes vérifiées. Neuf tests réussis après extraction, dont le transport, les quatre profils, le parc et les piétons. Essai sur quatre PC Windows à confirmer.

**Après `8847242` · Salon multijoueur** — Protocole 36. Pseudos uniques, vestiaire et portraits, préparation commune et départ par l’hôte en libre et en carrière. Reconnexion des invités, arrivée tardive et noms au-dessus des caristes à pied et en cabine. [Essais du salon](docs/MULTI-4.md).

**Portable LAN 36 · `f02bf28`** — [Windows x64](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Salon-f02bf28-Windows-x64.exe) · [code](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/f02bf28ece130bf7f899d8b89149f2c01114a38e) · 153 332 408 octets · SHA-256 `ceab89d31bbe08cdc8c1c5c25809b939c684f4e4cc9b396282c3e5a9c8eae075`. Révision, sources et icônes vérifiées. Huit tests réussis après extraction, dont le transport, les portraits, le vestiaire et les pseudos en jeu. Essai sur quatre PC Windows à confirmer.


**Après `6998c62` · Serveur dédié LAN** — Deux portables, quatre clients simultanés, chef transférable, sauvegardes séparées et pause sans joueurs. Contrôles de reconnexion, de concurrence, de capacité et de charge. [Mesures et protocole de comparaison](docs/BENCH-SERVEUR.md).

**Portables dédiés · `25d4270`** — **[Client Windows x64 · 25d4270](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Client-25d4270-Windows-x64.exe)** et **[Serveur Windows x64 · 25d4270](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Serveur-25d4270-Windows-x64.exe)**. Sources, icônes et points d’entrée vérifiés sur les deux archives Windows.


**Après `55cee25` · Pointage et expéditions à la journée** — Ouverture de toutes les commandes du jour au même moment, suppression des créneaux et de l’avance rapide. Prévisions et achats pour demain, protection des réserves, missions remplaçables tant que la ligne reste disponible. Pointeuse à gauche de la porte du personnel, attente de l’équipe, accès individuel des arrivants tardifs et reprise des badges. Protocole LAN 37. Le mode libre et les exercices restent accessibles sans pointage.

**Portables pointage · `6ed8e16`** — **[Client Windows x64 · 6ed8e16](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Client-6ed8e16-Windows-x64.exe)** et **[Serveur Windows x64 · 6ed8e16](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Serveur-6ed8e16-Windows-x64.exe)**. Sources, icônes et points d’entrée vérifiés sur les deux archives Windows.

**Compatibilité des carrières** — Les essais de reprise v2 et v4 recréent les anciens journaux sans badge ni commandes à la journée. Ils contrôlent les références des colis et l’ouverture des comptes sans frais rétroactifs.

**1er janvier 2027 · v0.9.4 · Jeu et serveur** — Le pointage marque la quatrième mise à jour du multijoueur à quatre. Le jeu et la console affichent le même numéro. Le contrôle avant compilation compare les versions du manifeste npm, du verrou et de la page web. La [chronologie](docs/VERSIONS.md) conserve les références des essais publiés sous le numéro 0.2.11. Le protocole LAN 37 et les formats de sauvegarde sont inchangés.

**1er janvier 2027 · Portables Windows v0.9.4** — [Révision commune `9df5987`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/9df59871c8e4163535b184f86e6a1170290b1748). Le client et le serveur dédiés à la branche `multi-3-4-joueurs` sont disponibles dans [la section de téléchargement](#télécharger-lexécutable). Les exécutables de l’essai précédent restent disponibles sous leurs noms d’origine.

**1er janvier 2027 · v0.9.5 · Badge personnel** — Le cariste sort sa carte, pointe et la range. L’hôte valide chaque passage au contact. La borne reprend le portrait du vestiaire et le pseudo. Une nouvelle lecture remplace immédiatement la confirmation pour quatre secondes. Le choix du pseudo solo est commun au salon. La carrière conserve le pointage du jour sans enregistrer le geste ni la photo.

**1er janvier 2027 · Portables Windows v0.9.5** — [Révision commune `b07e81e`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/b07e81e1c34ef78ff28f44491a093fc87d5efff4). Le client et le serveur dédiés à la branche `multi-3-4-joueurs` sont disponibles dans [la section de téléchargement](#télécharger-lexécutable). Les exécutables de l’essai précédent restent disponibles sous leurs noms d’origine.

**1er janvier 2027 · v0.9.6 · Journal des commandes** — Après intégration de `multi-3-4-joueurs` sur `main` (`c1ada9a` à `de26177`), la tablette distingue le tarif initial et le montant net hors primes. Elle affiche la décote de chaque colis et tient compte du retard même si le colis est intact. Les écritures comptables et le protocole LAN 37 sont inchangés. Le scénario LAN contrôle le rangement des cinq colis avec les primes correspondantes, le pointage avant la conduite et l’ouverture des commandes du jour.

**1er janvier 2027 · Portables Windows v0.9.6** — [Révision commune `4f212cf`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/4f212cf1870f76dcbc38180804490e22904d9416). Le jeu et le serveur de la branche `main` sont disponibles dans [la section de téléchargement](#télécharger-lexécutable). Les exécutables de l’essai précédent restent disponibles sous leurs noms d’origine.

**1er janvier 2027 · v0.9.6 · Contrôles de publication sur main** — [Le premier passage](https://github.com/azraellect-tech/Boite-Caisse.Simu/actions/runs/53121608952) a validé le lancement Windows, le LAN et 96 des 113 scénarios Chromium. Les 17 autres scénarios sont adaptés au pointage quotidien, aux réservations, au rangement des colis et aux quatre places en réseau. Ce complément touche les tests et la documentation. Les deux portables du dépôt conservent la révision `4f212cf`.

**1er janvier 2027 · v0.9.7 · Pictogrammes des marchandises** — Sur `UP-Tablette`, les 16 dessins remplacent les initiales des produits dans la tablette, le budget, le rappel en conduite et le manifeste des conteneurs. Les étiquettes reprennent ces dessins sur leur bandeau coloré. Les références, les affectations, les sauvegardes et le protocole LAN 37 restent inchangés.

**1er janvier 2027 · Portables Windows v0.9.7** — [Révision commune `3a7b7f4`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/3a7b7f45935c5a5ef6d2da5480b7eefe1a11f2ad). Le jeu et le serveur de la branche `UP-Tablette` sont disponibles dans [la section de téléchargement](#télécharger-lexécutable). Les exécutables de l’essai précédent restent disponibles sous leurs noms d’origine.

**1er janvier 2027 · v0.9.8 · Boutique et retour des conteneurs** — Sur `UP-Tablette`, les joueurs peuvent filtrer et trier les marchandises sans perdre les quantités du panier. Le retour depuis les conteneurs respecte le point d’entrée et rétablit la vue de la boutique. Les exercices véhicules sont masqués et bloqués en carrière. Les règles d’achat, les sauvegardes et le protocole LAN 37 restent inchangés.

**1er janvier 2027 · Portables Windows v0.9.8** — [Révision commune `6e40ee8`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/6e40ee88e55c0435b04dd708d7c8c78990a31dff). Le jeu et le serveur de la branche `UP-Tablette` sont disponibles dans [la section de téléchargement](#télécharger-lexécutable). Les exécutables de l’essai précédent restent disponibles sous leurs noms d’origine.

**1er janvier 2027 · v0.9.9 · Tablette plein écran et panier** — Sur `UP-Tablette`, la tablette garde les mêmes dimensions dans tous les onglets. La boutique sépare les cartons et les marchandises spéciales. Le panier commun permet de corriger les quantités, de comparer les montants par ligne et le total, puis de confirmer avec le jour et l’heure d’arrivée estimés. Les conteneurs conservent leur manifeste.

**1er janvier 2027 · Portables Windows v0.9.9** — [Révision commune `2199e02`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/2199e02c6baeb527464bb08416c36c132dd3485f). Le jeu et le serveur de la branche `UP-Tablette` sont disponibles dans [la section de téléchargement](#télécharger-lexécutable). Les exécutables de l’essai précédent restent disponibles sous leurs noms d’origine.

**1er janvier 2027 · v0.9.10 · Interface et aide en jeu** — Après fusion de `UP-Tablette` dans `main` à `be6cc5a`, la branche `Opti-Interface` retire les compteurs du haut au centre et déplace **Recommencer** dans la pause solo. Le menu vertical réunit les touches par catégorie et le Manuel du Manutentionnaire avec recherche et conseils sur les outils. Une musique d’ascenseur originale accompagne la pause solo et le mode AFK en réseau, où la simulation se poursuit.

**1er janvier 2027 · Portables Windows v0.9.10** — [Révision commune `7ebd71c`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/7ebd71c601bc0eb09ba2dde18428509524f01dda). Le jeu et le serveur de la branche `Opti-Interface` sont disponibles dans [la section de téléchargement](#télécharger-lexécutable). Les exécutables de l’essai précédent restent disponibles sous leurs noms d’origine.

**1er janvier 2027 · v0.9.11 · Tutoriels du mode libre** — Sur `Opti-Interface`, les quatre boutons de droite quittent le menu principal. **Échap** donne accès aux tutoriels **F1 · Marchandises spéciales** et **F2 · Missions et travail à pied** en mode libre. L’hôte d’une partie LAN classique peut lancer l’exercice pour son équipe. Les touches **G** et **F10** restent disponibles à l’accueil. Le protocole LAN 37 et les sauvegardes sont conservés.

**1er janvier 2027 · Portables Windows v0.9.11** — [Révision commune `77edb4d`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/77edb4d32a7fe7b05f5ae6bd95b418449bad6780). Le jeu et le serveur de la branche `Opti-Interface` sont disponibles dans [la section de téléchargement](#télécharger-lexécutable). Les exécutables de l’essai précédent restent disponibles sous leurs noms d’origine.

**1er janvier 2027 · v0.9.12 · Angles du pavillon d’accueil** — Après la fusion de `Opti-Interface` dans `main` à `0e3fd52`, correction des faces superposées sur les quatre coins. Les plinthes et bandeaux prolongent la façade à leur épaisseur réelle. Sur 252 points contrôlés, 108 étaient en défaut, dont 96 avec superposition. Tous les contrôles géométriques passent après correction. Les collisions, les sauvegardes et le protocole LAN 37 sont inchangés.

**1er janvier 2027 · Portables Windows v0.9.12** — [Révision commune `df0161f`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/df0161f8429071e8a8cd7566caf91a42f4b2dc8b). Le jeu et le serveur de la branche `main` sont disponibles dans [la section de téléchargement](#télécharger-lexécutable). Les exécutables de l’essai précédent restent disponibles sous leurs noms d’origine.

**1er janvier 2027 · v0.9.13 · Pointage de sortie** — À partir de 17 h 30, même badge et même lecteur que le matin. Si la sortie manque à 18 h, [le patron](docs/Quai-07-Patron-0.9.13.png) intervient sur la tablette du joueur. La validation rend la main au bilan enregistré. Les sorties suivent le profil et repartent à zéro le lendemain. Compatibilité avec les sauvegardes antérieures et maintien du protocole LAN 37.

**1er janvier 2027 · Portables Windows v0.9.13** — Les deux exécutables de la révision `fc595d6` sont conservés dans le dossier `windows` avec leurs [empreintes SHA-256](#télécharger-lexécutable). Les exécutables précédents restent disponibles sous leurs noms d’origine.

**1er janvier 2027 · v0.9.14 · Voix du patron** — Le patron interpelle en français les joueurs qui ont oublié de pointer leur sortie. Le volume suit celui des bruitages. La validation arrête la réplique dès l’ouverture du bilan. Le texte reste affiché pendant tout l’appel. Les sauvegardes et le protocole LAN 37 sont inchangés.

**1er janvier 2027 · Portables Windows v0.9.14** — [Révision commune `e92e66b`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/e92e66b24c43cf2b1ba0da7754170d031ceb4a4c). Le jeu et le serveur de la branche `main` sont disponibles dans [la section de téléchargement](#télécharger-lexécutable). Les exécutables de l’essai précédent restent disponibles sous leurs noms d’origine.

**1er janvier 2027 · v0.9.15 · Démarrage en plein écran** — Le jeu de bureau démarre en plein écran à chaque lancement. La touche **F11** permet de passer en mode fenêtré et de revenir au plein écran. La console du serveur dédié reste en fenêtre. Le doublage français du patron, les sauvegardes et le protocole LAN 37 sont conservés.

**1er janvier 2027 · Portables Windows v0.9.15** — [Révision commune `4de0107`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/4de010714dff23f99b30283496925d5b321e4110). Le jeu et le serveur de la branche `main` sont disponibles dans [la section de téléchargement](#télécharger-lexécutable). Les exécutables de l’essai précédent restent disponibles sous leurs noms d’origine.

**1er janvier 2027 · v0.9.15 · Publication Windows** — Le workflow de `main` publie désormais le jeu et le serveur dédié dans la même version sur GitHub Releases. Les deux liens directs restent stables. Cette correction de diffusion conserve le jeu, les sauvegardes et le protocole LAN 37.

**1er janvier 2027 · v0.9.15 · Compilation du serveur** — Le premier essai Windows de publication conjointe a bloqué une version incomplète. Le chargement unique des paramètres du serveur évite le verrouillage de l’icône pendant la création du portable. Le contrôle de distribution compare aussi l’icône de chaque application à l’original.

**2 janvier 2027 · v0.9.15 · Noms des portables Windows** — La règle de développement impose désormais le numéro du jeu dans les deux noms de fichiers sur toutes les branches, y compris `main`. Les contrôles de publication bloquent tout lot incomplet, sans version ou associé à une autre version. La page de la dernière publication reste le point d’accès permanent.

**2 janvier 2027 · v0.9.16 · Cour et nettoyage** — En campagne solo et LAN, suppression du bouton central et du raccourci **Y**. La tablette donne accès aux contrats de cour et aux conteneurs après le pointage. Le service libre conserve son raccourci et ses exercices en solo. Nettoyage des styles, des paramètres de rendu, des fonctions et des champs réseau sans utilisateur. Les sauvegardes et le protocole LAN 37 restent compatibles.
