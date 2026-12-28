# Quai 07

**[Télécharger l’essai des chariots en LAN pour Windows 64 bits (.exe portable)](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-chariots-lan/windows/Quai-07-v0.2.8-Chariots-LAN-74231a9-Windows-x64.exe)**

Lancez le même portable sur les deux PC et vérifiez que le menu affiche **v0.2.8 · 74231a9** en bas à droite.

## Essai multijoueur de la branche `essai-chariots-lan`

Le [portage et les poussées entre chariots](CONCEPT.md#pousser-et-soulever-un-autre-chariot) utilisent le protocole LAN 9. La [version officielle v0.2.8 · 986295d](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/download/windows-986295d/Quai-07-v0.2.8-Windows-x64.exe) utilise encore le protocole 8.

Pour une première prise, approchez de côté avec **Maj + Z**, fourches au sol. Centrez les deux lames entre les essieux de votre partenaire et appuyez sur **Espace**. Le pilote soulevé peut toujours accélérer, braquer et manœuvrer son mât. Si le chariot bascule, il se redresse automatiquement.

## Nouveautés sonores de la v0.2.8

- **Chariot.** Le moteur électrique est plus grave et plus discret. Relâchez l’accélérateur pour entendre le roulement des pneus. La pompe hydraulique réagit au poids de la charge et au sens du mouvement.
- **Manutention.** Les fourches produisent un choc mat sur le bois, un claquement sur le carton et une vibration métallique sur l’acier. Le bois et l’acier ont chacun six variantes, réparties entre trois intensités. La dépose au sol, la pose sur un rayon et la chute ont chacune leur son.
- **Départs E01 et E02.** Les camions diesel passent au ralenti pendant le chargement et reprennent des tours au départ. Leur position et celle du chariot déterminent la direction et le volume du moteur. Le camion d’E03 reste électrique.

Dans **Options → Volume des bruitages**, réglez les effets indépendamment de la musique. Le réglage initial est de **65 %**. Le jeu conserve vos préférences et vos sauvegardes. [Détails des bruitages](CONCEPT.md#bruitages)

## Conduite et graphismes

Les parties commencent en cabine, en solo et en LAN. Appuyez sur **V** pour passer au suivi trois-quarts, à la vue générale, puis revenir en cabine.

Le profil **Ultra** est actif au premier lancement. **Options → Profil** propose aussi **Équilibré**, **Économique** et **Personnalisé**. Le jeu mémorise le choix sur chaque PC. **Options → Rendu +** donne accès aux réglages individuels, dont AgX, ACES, les matériaux et l’anticrénelage.

Depuis le menu principal, **F10** ouvre le [comparateur graphique](CONCEPT.md#benchmark-automatique). Les mesures et les comparaisons restent accessibles hors ligne, avec export CSV. En conduite, **F7** compare les rendus et **F9** mesure les performances.

Dans **Options → Graphismes**, le rendu **Détaillé · PBR** donne à chaque matériau une réaction propre à la lumière. **Classique** conserve le rendu plus léger de la v0.2.3. Ce choix est accessible depuis l’accueil et la pause. Chaque PC le mémorise.

**Éclairage immersif** ajoute un halo autour des sources lumineuses, des reflets en temps réel sur le béton et des rayons de lumière dans les allées. L’option est active par défaut avec **Détaillé · PBR** sur les PC compatibles. Vous pouvez la désactiver dans les options.

## Téléchargements et documentation

- [Dernière publication disponible sur GitHub](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/latest)
- [Copie du portable v0.2.8 dans le dépôt](windows/Quai-07-v0.2.8-Windows-x64.exe) · révision [`986295d`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/986295de032a6c04f178a62fe79b4c5d63e52e65) · Git LFS
- [Archive graphique v0.2.7](windows/Quai-07-v0.2.7-Windows-x64.exe) · révision [`0d65e8d`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/0d65e8d7dca190885f8205535c16e591ac44fc50) · Git LFS
- [Archive historique de la première version Campagne · 423bc28](windows/Archive-Campagne-423bc28-Windows-x64.exe)
- [Guide du jeu et des commandes](CONCEPT.md)
- [Feuille de route de la carrière · De cariste à patron](ROADMAP.md)
- [Feuille de route graphique](ROADMAP-GRAPHIQUE.md)
