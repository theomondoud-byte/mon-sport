// L'Épique — mode d'emploi (bouton ℹ️ de l'en-tête).
const SECTIONS=[
 ['👋','L’Épique en bref',`<p>L’Épique rassemble les <b>résultats</b>, le <b>programme</b>, les <b>classements</b> et les <b>articles</b> de tes sportifs et équipes favoris. Aucune inscription : l’appli fonctionne dès l’ouverture du site.</p>`,true],
 ['👥','Profils sur cet appareil',`<p>Dans les réglages ⚙️, touche <b>+ Nouveau profil</b>, indique un prénom ou un pseudo, choisis tes favoris et touche <b>Enregistrer</b>. Touche ensuite le profil souhaité pour changer de sélection. Dans <b>Gérer mon profil</b>, tu peux modifier le nom ou supprimer le profil actif si un autre existe.</p>
  <p>Un navigateur peut conserver jusqu’à 10 profils. Chacun a sa sélection et ses articles lus. Les profils sont accessibles à tous sur ce navigateur et disparaissent si tu effaces ses données. Pour garder une copie de tes favoris, conserve un lien de partage.</p>`],
 ['📅','Résultats',`<ul>
  <li><b>En cours et passés</b> : matchs en direct, compétitions en cours et résultats des 7 derniers jours. <b>À venir</b> : les 7 prochains jours.</li>
  <li><b>Aujourd’hui</b> réunit les directs, le programme et les résultats du jour selon l’heure de ton appareil.</li>
  <li>Pour une rencontre à venir avec un horaire précis, ouvre sa carte et touche <b>Ajouter au calendrier</b>. Importe le fichier dans ton agenda et vérifie le rappel de 15 minutes. Un changement d’horaire exige de modifier le rendez-vous.</li>
  <li>Cadre <span class="help-chip win">vert</span> = victoire (ou 1re place), <span class="help-chip loss">rouge</span> = défaite, <span class="help-chip draw">ambre</span> = match nul.</li>
  <li>Touche une carte pour le détail : résumé tiré d’un article, <b>▶ vidéo</b> du match quand elle existe, top 10 et temps d’une course cycliste, statistiques.</li>
  <li>En bas de la liste, les favoris sans événement dans la période affichent leur prochaine échéance connue.</li>
  <li>Pendant un match en direct, le score se met à jour tout seul chaque minute.</li></ul>`],
 ['👤','Favoris',`<p>Une fiche par favori : ses résultats sur 12 mois, son programme sur 2 mois, ses statistiques et les sources utilisées. Choisis le favori dans la liste en haut de l’onglet.</p>`],
 ['🏆','Classements',`<p>ATP, WTA, Race, Next Gen, tennis de table (ITTF), championnats de football et NBA. Tes favoris y sont mis en évidence. Les anciens relevés de tennis sont consultables à part, avec leur date.</p>`],
 ['📰','Articles',`<ul>
  <li><b>Sources et options</b> permet de filtrer le fil par média.</li>
  <li>FFL et Jeu, set et maths : toutes les publications de la semaine, en entier (textes, tweets, images).</li>
  <li>Autres médias : seulement les articles de résultat ou de record qui citent un favori dans leur titre, deux par rencontre au maximum.</li>
  <li>« Lire dans L’Épique » ouvre l’article sans quitter l’appli ; il passe alors dans <b>Lus</b>.</li>
  <li><b>Glisse un article vers la gauche</b> pour le classer sans le lire, ou « Tout marquer comme lu ».</li></ul>`],
 ['⭐','Choisir ses favoris',`<ul>
  <li>Bouton <b>⚙️</b> en haut → <b>Mes favoris</b> : cherche un club, un joueur ou une joueuse, une sélection nationale, puis « Ajouter ». Tu peux aussi parcourir un sport. Touche ✕ pour retirer un favori. Confirme avec « Enregistrer ». Jusqu’à 40 favoris par profil.</li>
  <li>Un nom absent du catalogue peut être ajouté librement : seuls les articles qui le citent seront affichés.</li>
  <li><b>Suivi complet</b> : programme vérifié à la main (les 20 favoris d’origine). <b>Suivi automatique</b> : résultats et calendrier lus seuls (ESPN, World Rugby). <b>Articles seulement</b> : pas de source de résultats.</li>
  <li>Ton brouillon reste disponible quand tu changes d’onglet dans l’appli. « Annuler » revient aux favoris enregistrés.</li></ul>`],
 ['🔗','Partager',`<p><b>Inviter sans mes favoris</b> partage uniquement l’adresse de L’Épique. La personne peut choisir ses favoris sur son téléphone.</p><p><b>Partager ma sélection</b> crée un lien avec tes favoris, y compris les noms ajoutés librement. Il ne contient ni ton pseudo ni ton historique. Si le navigateur a déjà une sélection, tu peux créer un nouveau profil ou modifier le profil actif. Chaque copie évolue indépendamment.</p>`],
 ['📲','Installer sur le téléphone',`<ul>
  <li><b>Android</b> (Chrome) : menu <b>⋮</b> → « Installer l’application » ou « Ajouter à l’écran d’accueil ».</li>
  <li><b>iPhone</b> (Safari) : bouton <b>Partager</b> → « Sur l’écran d’accueil ».</li>
  <li>L’icône (ballon et balle de tennis sur terre battue) apparaît alors avec les autres applis.</li></ul>`],
 ['🔄','Actualiser et mettre à jour',`<ul>
  <li><b>↻</b> recharge les résultats et les articles.</li>
  <li>Sans réseau, les dernières données reçues restent consultables.</li>
  <li>Une nouvelle version s’installe d’elle-même ; « Vérifier les mises à jour » (dans ⚙️ ou en bas de page) la récupère tout de suite.</li></ul>`],
 ['🔎','Sources et limites',`<p>ESPN (football, NBA, tennis), World Rugby, CyclingDB, médias français (Franceinfo, Tennis Actu, Cyclism’Actu, Basket USA, TrashTalk, FFL) et YouTube pour les vidéos. Ces données ne sont pas officielles : en cas de doute, chaque carte renvoie vers sa source.</p>`]
];
export function renderHelp({esc=s=>s,version=''}={}){
 return '<section class="panel help-view"><div class="fav-editor-head"><h2>ℹ️ Comment utiliser L’Épique</h2>'
  +'<button type="button" class="button" data-help-close>Fermer</button></div>'
  +SECTIONS.map(([icon,title,body,open])=>'<details class="help-section"'+(open?' open':'')+'><summary><span aria-hidden="true">'+icon+'</span> '+esc(title)+'</summary><div class="help-body">'+body+'</div></details>').join('')
  +'<p class="sub help-version">L’Épique '+esc(version)+'</p></section>';
}
