# L'Épique (anciennement Mon Sport)

Application web installable (PWA) pour suivre ses sportifs et équipes favoris : résultats, programme, classements et actualités, sur téléphone comme sur ordinateur.

**Application :** https://theomondoud-byte.github.io/mon-sport/

Aucune inscription, aucune clé d'API : les favoris sont enregistrés dans le navigateur, les données viennent de sources publiques. Rien n'est inventé : quand une source ne répond pas, l'application l'indique au lieu d'afficher des chiffres approximatifs.

## Fonctionnalités

| Onglet | Contenu |
| --- | --- |
| 📰 **Articles** | Lecture dans le fil ou en plein écran, traduction automatique sur l’appareil, historique de lecture. |
| 📅 **Résultats** | Direct, résultats sur sept jours, calendrier à six mois, filtre par sport et vue compacte. |
| 👤 **Favoris** | Historique sur un an, programme à six mois, statistiques sourcées, lien vers son classement et les articles qui le citent. |
| 🏆 **Classements** | Bilan par profil, ATP, WTA, Race, Next Gen, ITTF/WTT, Ligue 1, Liga, Premier League, Serie A, Bundesliga, Ligue des champions, NBA Est et Ouest. |
| **Paramètres** | Profils, favoris, sources, affichage, partage, maintenance et mode d’emploi. |

## Comment utiliser L’Épique à plusieurs

- Sur des téléphones distincts, partager l’adresse du site avec « Inviter sans mes favoris ». Chacun choisit sa sélection dans Paramètres ou garde les 20 favoris de démonstration.
- Sur un même navigateur, ouvrir **Paramètres → Profils et favoris → Nouveau profil**, donner un pseudo, choisir les favoris puis enregistrer. Toucher un profil pour basculer. La rubrique **Gérer mon profil** permet de le renommer ou de le supprimer si un autre existe.
- Le navigateur garde au maximum 10 profils locaux de 1 à 40 favoris. Chacun retrouve sa sélection, ses lectures et sa dernière copie des résultats. Les relevés publics et le thème sont communs. Chaque profil conserve son choix de médias. La sélection personnelle de la V18 est reprise dans le premier profil.
- Les profils sont accessibles aux personnes utilisant le même navigateur. Effacer les données du site supprime les profils. Aucun serveur de comptes, mot de passe, abonnement ou envoi de courriel n’est requis.
- « Partager ma sélection » crée un lien `#f=…` contenant uniquement les identifiants des favoris et les noms saisis librement. Conserver ce lien permet de restaurer les favoris sur un autre navigateur. Les anciens liens `?f=…` restent acceptés. Chaque copie évolue indépendamment et le lien ne contient ni le pseudo ni les lectures.

Les trois niveaux de suivi sont complet (programme vérifié manuellement), automatique (ESPN ou World Rugby) et articles seulement (ajouts libres). Le catalogue se régénère avec `node scripts/build-catalog.mjs`.

## Suivre ses favoris

**Mes classements** affiche les rangs disponibles, leur date et les éventuelles copies de secours. Une ligne ouvre le tableau complet au niveau du favori. La recherche fonctionne sans accents. Le bouton **＋** dans un tableau place un nom du catalogue dans la sélection en cours. **Enregistrer** confirme le changement.

Sur la fiche d’un favori, **Ses articles** montre les titres reçus qui le mentionnent cette semaine, y compris les interviews. **Tout le fil** revient aux règles habituelles. L’historique de lecture du profil est commun aux deux vues.

Les deux vues **À venir** couvrent six mois calendaires. Les dates disponibles dépendent des publications des organisateurs. À l’ouverture, les requêtes ESPN sont partagées entre favoris et limitées à quatre en parallèle. Les vues réutilisent le programme en mémoire pendant une heure. Ouvrir **Statistiques** pour afficher les faits de jeu et les chiffres détaillés. Le résumé vidéo termine la carte, à l’intérieur du volet en vue compacte.

## Langue et lecture des articles

Les articles sont dépliés par défaut. Le réglage **Paramètres → Articles et sources → Déplier les articles dans le fil** est enregistré par profil. Désactiver cette option permet de toucher une carte pour ouvrir le lecteur plein écran. Glisser à gauche dans le lecteur marque l’article comme lu et revient au fil. Depuis **À lire**, le même geste sur une carte ou la coche en fin de texte la passe dans **Lus**.

Quand plusieurs rédactions couvrent un sujet, le fil propose un titre principal et une ligne **2 sources** ou plus. Ouvrir cette ligne donne accès aux autres articles. Lire ou classer une version laisse les autres dans **À lire**. Le rapprochement tient compte du sport, de l’affiche, des titres et de la proximité des publications sur 36 heures. Il peut manquer un rapprochement ou associer deux sujets proches.

Les titres et extraits en anglais sont traduits automatiquement en français dès leur affichage. Les paragraphes sont traduits dans le fil déplié ou à l’ouverture du lecteur. « Source » renvoie vers l’éditeur pour vérifier le texte, les noms et les scores. La détection peut se tromper, notamment sur un titre très court. Les médias suivis et les règles de sélection du fil se règlent dans **Paramètres → Articles et sources**.

Le lecteur nettoie les contenus reçus du relais et les copies déjà enregistrées. Il retire les encarts identifiés, dédoublonne les paragraphes et propose le lien de l’éditeur. Le fil et les compteurs excluent les titres sans contenu lisible. Les liens ne donnant qu’une accroche et les échecs d’extraction restent hors du fil.

La traduction utilise l’API Translator du navigateur si la paire anglais-français est prête. À défaut, un Web Worker télécharge [Transformers.js 2.17.2](https://github.com/huggingface/transformers.js/tree/2.17.2) depuis jsDelivr et le modèle quantifié [Xenova/opus-mt-en-fr](https://huggingface.co/Xenova/opus-mt-en-fr) depuis Hugging Face lors de la première traduction. Une connexion Wi-Fi est conseillée. Le modèle est mis en cache si le navigateur le permet. L’inférence s’exécute sur l’appareil sans envoyer les textes à un service de traduction. En cas de manque de mémoire, d’échec réseau ou d’incompatibilité, le texte anglais reste affiché avec une action pour réessayer.

## Mode anti-spoiler

Dans **Paramètres → Affichage et résultats**, le mode anti-spoiler est désactivé par défaut et mémorisé par profil. Il masque les cartes du fil, les rencontres passées et en direct, les statistiques et les classements. **Révéler** dévoile un seul élément sans le marquer comme lu. Un changement d’onglet ou un rechargement les masque de nouveau. **À venir** conserve le programme, qui peut indiquer les qualifiés d’un tour précédent.

## Résultats et rappels

Dans **Paramètres → Affichage et résultats**, le filtre de sport s’applique aux deux périodes de l’agenda. La **Vue compacte** est mémorisée par profil. Les statistiques et les vidéos restent accessibles en ouvrant la carte. Le raccourci vers le prochain match exclut les horaires imprécis ou en attente de vérification.

Les rencontres du jour figurent dans **En cours et passés** ou **À venir** selon leur état. Pour les rencontres futures à heure connue, **Ajouter au calendrier** télécharge un fichier iCalendar avec un rappel 15 minutes avant le début. L’agenda de l’utilisateur gère ce rappel selon ses préférences. Les changements d’horaire ne sont pas synchronisés.

L’interface est disponible dès l’ouverture. En cas de panne, les scores de la source concernée peuvent être conservés jusqu’à trois jours. Les relevés de tennis de plus de 36 heures sont séparés des statistiques et consultables dans une archive datée.

## Sources de données

- **ESPN** (API publique non officielle) : scores football, NBA, rugby, classements ESPN, tennis.
- **Relevés tennis et tennis de table** (`data/*.json`) : classements ATP/WTA live, Race, Next Gen, ITTF, collectés toutes les 6 heures par GitHub Actions (`scripts/refresh_*.py`).
- **Jeu, set et maths** : publications collectées par `scripts/refresh_jeu_set_maths.py`, embarquées dans `data/jeu-set-et-maths-bundle.js` pour fonctionner même sans réseau.
- **FFL** : API WordPress publique.
- **Tennis Explorer** (`/api/tennis-matches`) : n'est plus interrogé depuis décembre 2026 (tableaux retirés lors du passage chez Flashscore). Les matchs Challenger ne sont plus automatiques ; le relais signale une page sans matchs.
- **World Rugby** (via le relais, `/api/rugby-live`) : matchs du XV de France — résultats des 8 derniers jours, direct et programme sur six mois par périodes de 90 jours maximum.
- **Calendrier vérifié** (`verified-program.js`) : événements que les API ne donnent pas (natation, tennis de table, Next Gen, Coupe Davis…), avec leur source, et `NEXT_NOTES` : prochaine échéance connue de chaque favori, affichée quand rien n'est programmé. À revoir à chaque changement de favoris (un test l'exige).
- **CyclingDB** (via le relais, `/api/race-result`) : classements cyclistes (top 10 et temps).
- **Tennis de table**. Le script `scripts/refresh_ping.py` relève toutes les six heures les simples, les doubles, les rencontres de club et le bilan de saison des frères Lebrun et de Flavien Coton publiés sur Eleven. L’historique est partiel. Les points par manche sont affichés si leur décompte correspond au score. Un résultat de club ne confirme pas la présence d’un joueur. Les fiches restent disponibles hors ligne via `data/ping.json`.
- **Presse sportive**. Toutes les six heures, le script `scripts/refresh_press.py` collecte les titres, extraits courts et liens de Rugbyrama, Tennis Majors, BeBasket, Foot Mercato, RFI Sports, HandNews, BBC Sport, Cyclingnews, SwimSwam, Tennis2Table et l’ETTU. La sélection se fait sur l’appareil. Les textes disponibles sont récupérés en mémoire avant affichage via le relais ou les API WordPress publiques de Tennis2Table, de l’ETTU et de SwimSwam. La récupération est limitée à trois requêtes simultanées. Les sources sans corps d’article accessible sont écartées. La découverte propose au maximum un titre supplémentaire par média dans les sports suivis. Elle se désactive dans **Paramètres → Articles et sources**.
- **Publications X**. Quand un article approche de la zone visible ou à son ouverture, si le relais ne fournit aucun média, le navigateur demande à FxTwitter, puis au besoin à VxTwitter, les médias associés à l’identifiant public de la publication. Ces services reçoivent l’adresse IP de l’appareil et l’identifiant du post. Le lien vers X reste disponible si la photo ou la vidéo est inaccessible.
- **Relais Cloudflare** (facultatif, `worker/index.js`) : flux RSS (Tennis Actu, Franceinfo, Basket USA, TrashTalk, Cyclism'Actu), recherche d'actualités et lecture des articles, sans problème de CORS.

## Architecture

Application statique en JavaScript natif (modules ES), sans framework ni étape de build.

| Fichier | Rôle |
| --- | --- |
| `index.html`, `style.css` | Page unique et styles. |
| `src.js` | État, navigation, chargements et rendu principal. |
| `version.js` | Version unique de l'application. |
| `sw.js` | Service worker : précache versionné, hors connexion. |
| `agenda-*.js`, `event-details.js`, `match-details.js` | Résultats, programme et détails des rencontres. |
| `rankings-view.js`, `stats-view.js`, `sports-profiles.js` | Classements et statistiques. |
| `edition.css`, `news-view.js`, `article-reader.js`, `translation*.js`, `sports-articles.js`, `sports-media.js`, `social-media.js` | Fil, lecteur et traduction locale des articles. |
| `spoilers.js` | Protection des scores et des articles par profil. |
| `help-view.js` | Mode d’emploi dans Paramètres. |
| `icons/` | Logo L'Épique : `icon.svg` (Android, plein cadre), `favicon.svg` (onglet), PNG 32/48/180/192/512. |
| `catalog.js`, `favorites-editor.js`, `data/catalog-data.js` | Catalogue et éditeur de favoris. |
| `profiles.js`, `profile-ui.js` | Stockage local, profils et partage. |
| `refresh-state.js`, `calendar.js` | Conservation des résultats et rappels iCalendar. |
| `tennis-explorer.js` | Matchs Challenger / Coupe Davis lus par le relais, sans doublon ESPN. |
| `tennis-history.js`, `audit-*.js`, `verified-*.js`, `coverage-v11.js` | Historiques et données vérifiées. |
| `photos.js` | Portraits et logos des favoris. |
| `worker/` | Relais Cloudflare facultatif. |
| `scripts/` | Collecteurs Python et outil de version. |
| `tests/` | Tests Node (`*.test.js`) et Python (`*_py_test.py`). |

## Développement

```bash
python3 -m http.server 8000
```

Puis ouvrir http://localhost:8000.

```bash
npm run check && npm test
```

```bash
python3 -m pip install requests beautifulsoup4
python3 -m unittest discover -s tests -p '*_py_test.py'
```

### Test mobile facultatif

Avec Playwright et Chromium installés, lancer `node tests/mobile.cjs`. Définir `CHROMIUM_PATH` pour utiliser un exécutable système et `SHOTS` pour enregistrer des captures dans un dossier existant. Les appels aux services sportifs sont simulés.

### Publier une nouvelle version

Toute modification d'un fichier JS ou CSS doit changer la version, sinon les téléphones garderont l'ancien fichier en cache :

```bash
node scripts/bump-version.mjs 20.3.0
```

Le script met à jour `version.js`, `package.json`, `index.html`, le cache de `sw.js` et tous les imports.

Après une modification de `style.css` (thème sombre), régénérer le thème clair :

```bash
node scripts/build-light-theme.mjs
``` Un test vérifie que tout est cohérent. Ajouter ensuite une entrée dans [CHANGELOG.md](CHANGELOG.md).

## Déploiement

- **GitHub Pages** : publication automatique depuis `main` (`.github/workflows/deploy.yml`), et après chaque collecte (toutes les 6 heures, `atp-live.yml`).
- **Relais Cloudflare** : déployer `worker/` (`wrangler deploy`) ; son adresse est `DEFAULT_WORKER_URL` dans `src.js`.
- Sur une PWA déjà installée : lien **Vérifier les mises à jour** dans **Paramètres → Application** pour récupérer immédiatement une nouvelle version.

## Historique

Le détail de chaque version se trouve dans [CHANGELOG.md](CHANGELOG.md).

## Licence

Voir [LICENSE](LICENSE).
