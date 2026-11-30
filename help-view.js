// L'Épique — mode d'emploi (bouton ℹ️ de l'en-tête).
const SECTIONS=[
 ['👋','L’Épique en bref',`<p>L’Épique rassemble les <b>résultats</b>, le <b>programme</b>, les <b>classements</b> et les <b>articles</b> de tes sportifs et équipes favoris. Aucune inscription : l’appli fonctionne dès l’ouverture du site.</p>`,true],
 ['📅','Résultats',`<ul>
  <li><b>En cours et passés</b> : matchs en direct, compétitions en cours et résultats des 7 derniers jours. <b>À venir</b> : les 7 prochains jours.</li>
  <li>Cadre <span class="help-chip win">vert</span> = victoire (ou 1re place), <span class="help-chip loss">rouge</span> = défaite, <span class="help-chip draw">ambre</span> = match nul.</li>
  <li>Touche une carte pour le détail : résumé tiré d’un article, <b>▶ vidéo</b> du match quand elle existe, top 10 et temps d’une course cycliste, statistiques.</li>
  <li>En bas de la liste, les favoris sans événement dans la période affichent leur prochaine échéance connue.</li>
  <li>Pendant un match en direct, le score se met à jour tout seul chaque minute.</li></ul>`],
 ['👤','Favoris',`<p>Une fiche par favori : ses résultats sur 12 mois, son programme sur 2 mois, ses statistiques et les sources utilisées. Choisis le favori dans la liste en haut de l’onglet.</p>`],
 ['🏆','Classements',`<p>ATP, WTA, Race, Next Gen, tennis de table (ITTF), championnats de football et NBA. Tes favoris y sont mis en évidence.</p>`],
 ['📰','Articles',`<ul>
  <li>FFL et Jeu, set et maths : toutes les publications de la semaine, en entier (textes, tweets, images).</li>
  <li>Autres médias : seulement les articles de résultat ou de record qui citent un favori dans leur titre, deux par rencontre au maximum.</li>
  <li>« Lire dans L’Épique » ouvre l’article sans quitter l’appli ; il passe alors dans <b>Lus</b>.</li>
  <li><b>Glisse un article vers la gauche</b> pour le classer sans le lire, ou « Tout marquer comme lu ».</li></ul>`],
 ['⭐','Choisir ses favoris',`<ul>
  <li>Bouton <b>⚙️</b> en haut → <b>Mes favoris</b> : cherche un club, un joueur ou une joueuse, une sélection nationale, puis « Ajouter ». ✕ pour retirer. Jusqu’à 40 favoris.</li>
  <li>Un nom absent du catalogue peut être ajouté librement : seuls les articles qui le citent seront affichés.</li>
  <li><b>Suivi complet</b> : programme vérifié à la main (les 20 favoris d’origine). <b>Suivi automatique</b> : résultats et calendrier lus seuls (ESPN, World Rugby). <b>Articles seulement</b> : pas de source de résultats.</li>
  <li>Ta sélection reste sur ce téléphone. « Revenir à la sélection d’origine » la remet à zéro.</li></ul>`],
 ['🔗','Partager',`<p>« Partager » (dans ⚙️ ou en bas de page) envoie un lien vers L’Épique avec ta sélection. Sur un téléphone qui n’a pas encore choisi ses favoris, le lien s’applique directement ; sinon, une bannière propose de l’utiliser ou de garder sa propre sélection.</p>`],
 ['📲','Installer sur le téléphone',`<ul>
  <li><b>Android</b> (Chrome) : menu <b>⋮</b> → « Installer l’application » ou « Ajouter à l’écran d’accueil ».</li>
  <li><b>iPhone</b> (Safari) : bouton <b>Partager</b> → « Sur l’écran d’accueil ».</li>
  <li>L’icône (ballon et balle de tennis sur terre battue) apparaît alors avec les autres applis.</li></ul>`],
 ['🔄','Actualiser et mettre à jour',`<ul>
  <li><b>↻</b> recharge les résultats et les articles.</li>
  <li>Sans réseau, les dernières données reçues restent consultables.</li>
  <li>Une nouvelle version s’installe d’elle-même ; « Vérifier les mises à jour » (dans ⚙️ ou en bas de page) la récupère tout de suite.</li></ul>`],
 ['🔎','Sources et limites',`<p>ESPN (football, NBA, tennis), World Rugby, CyclingDB, Tennis Explorer (matchs Challenger et Coupe Davis, jusqu’au 16 décembre 2026), médias français (Franceinfo, Tennis Actu, Cyclism’Actu, Basket USA, TrashTalk, FFL) et YouTube pour les vidéos. Ces données ne sont pas officielles : en cas de doute, chaque carte renvoie vers sa source.</p>`]
];
export function renderHelp({esc=s=>s,version=''}={}){
 return '<section class="panel help-view"><div class="fav-editor-head"><h2>ℹ️ Comment utiliser L’Épique</h2>'
  +'<button type="button" class="button" data-help-close>Fermer</button></div>'
  +SECTIONS.map(([icon,title,body,open])=>'<details class="help-section"'+(open?' open':'')+'><summary><span aria-hidden="true">'+icon+'</span> '+esc(title)+'</summary><div class="help-body">'+body+'</div></details>').join('')
  +'<p class="sub help-version">L’Épique '+esc(version)+'</p></section>';
}
