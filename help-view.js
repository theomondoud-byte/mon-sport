// L'Épique — mode d'emploi (bouton ℹ️ de l'en-tête).
const SECTIONS=[
 ['👋','L’Épique en bref',`<p>L’Épique rassemble les <b>résultats</b>, le <b>programme</b>, les <b>classements</b> et les <b>articles</b> de tes sportifs et équipes favoris. Aucune inscription : l’appli fonctionne dès l’ouverture du site.</p>`,true],
 ['👥','Profils sur cet appareil',`<p>Dans les réglages (icône à curseurs), touche <b>+ Nouveau profil</b>, indique un prénom ou un pseudo, choisis tes favoris et touche <b>Enregistrer</b>. Touche ensuite le profil souhaité pour changer de sélection. Dans <b>Gérer mon profil</b>, tu peux modifier le nom ou supprimer le profil actif si un autre existe.</p>
  <p>Un navigateur peut conserver jusqu’à 10 profils. Chacun a sa sélection et ses articles lus. Les profils sont accessibles à tous sur ce navigateur et disparaissent si tu effaces ses données. Pour garder une copie de tes favoris, conserve un lien de partage.</p>`],
 ['📅','Résultats',`<ul>
  <li><b>En cours et passés</b> : matchs en direct, compétitions en cours et résultats des 7 derniers jours. <b>À venir</b> : les 7 prochains jours.</li>
  <li><b>Aujourd’hui</b> réunit les directs, le programme et les résultats du jour selon l’heure de ton appareil.</li>
  <li>Si tu suis plusieurs sports, choisis celui à afficher dans <b>Tous les sports</b>. Le filtre reste actif quand tu changes de période.</li>
  <li>La <b>Vue compacte</b> garde les scores et les horaires à l’écran. Ouvre la carte pour accéder aux résumés et aux vidéos. Le choix reste enregistré pour ton profil.</li>
  <li>Dans les résultats récents, <b>Prochain match programmé</b> ouvre la prochaine rencontre à horaire précis.</li>
  <li>Pour une rencontre à venir avec un horaire précis, ouvre sa carte et touche <b>Ajouter au calendrier</b>. Importe le fichier dans ton agenda et vérifie le rappel de 15 minutes. Un changement d’horaire exige de modifier le rendez-vous.</li>
  <li>Cadre <span class="help-chip win">vert</span> = victoire (ou 1re place), <span class="help-chip loss">rouge</span> = défaite, <span class="help-chip draw">ambre</span> = match nul.</li>
  <li>Touche une carte pour le détail : résumé tiré d’un article, <b>▶ vidéo</b> du match quand elle existe, top 10 et temps d’une course cycliste, statistiques.</li>
  <li>En bas de la liste, les favoris sans événement dans la période affichent leur prochaine échéance connue.</li>
  <li>Pendant un match en direct, le score se met à jour tout seul chaque minute.</li></ul>`],
 ['👤','Favoris',`<p>Choisis un favori pour voir ses résultats sur 12 mois, son programme sur 2 mois et ses statistiques. Touche <b>Ses articles</b> pour parcourir les titres de la semaine qui le citent, interviews comprises. <b>Tout le fil</b> rétablit la sélection habituelle.</p>`],
 ['🏆','Classements',`<p><b>Mes classements</b> regroupe les rangs disponibles pour ton profil. Touche une ligne pour retrouver ton favori dans le tableau complet. Pour certains joueurs, la fiche précise quand il s’agit du classement de leur équipe.</p>
  <p>Choisis un tableau de tennis, de tennis de table, de football ou de NBA dans le menu. Cherche un nom, même sans les accents. Touche <b>＋</b> à côté d’un nom du catalogue pour préparer l’ajout puis <b>Enregistrer</b> pour le confirmer. Les archives de tennis restent consultables à part, avec leur date.</p>`],
 ['📰','Articles',`<ul>
  <li>Le fil privilégie le français. <b>Inclure l’anglais</b> ajoute les articles en anglais avec une étiquette. Ce réglage reste propre à ton profil.</li>
  <li><b>Sources et options</b> permet de choisir les médias. Le fil général réunit FFL et Jeu, set et maths avec les résultats ou records de tes favoris, à raison de deux articles au maximum par rencontre pour les autres médias.</li>
  <li><b>Lire dans L’Épique</b> ouvre le texte disponible et écarte les menus, les invitations à s’abonner et les encarts reconnus. Si la lecture échoue, l’article reste dans <b>À lire</b>. Le lien vers l’éditeur reste disponible.</li>
  <li>Sur un navigateur compatible, <b>Traduire en français</b> traduit les paragraphes anglais sur l’appareil. Le navigateur peut proposer de télécharger un modèle. <b>Voir l’original</b> permet de vérifier les noms et les scores.</li>
  <li><b>Glisse un article vers la gauche</b> pour le classer sans le lire, ou « Tout marquer comme lu ».</li></ul>`],
 ['⭐','Choisir ses favoris',`<ul>
  <li>Dans <b>Réglages → Mes favoris</b>, cherche un club, un joueur ou une joueuse, une sélection nationale, puis « Ajouter ». Tu peux aussi parcourir un sport. Touche ✕ pour retirer un favori. Confirme avec « Enregistrer ». Jusqu’à 40 favoris par profil.</li>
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
  <li>Une nouvelle version s’installe d’elle-même ; « Vérifier les mises à jour » (en bas de page) la récupère tout de suite.</li></ul>`],
 ['🔎','Sources et limites',`<p>ESPN (football, NBA, tennis), World Rugby, CyclingDB, médias français (Franceinfo, Tennis Actu, Cyclism’Actu, Basket USA, TrashTalk, FFL) et YouTube pour les vidéos. Ces données ne sont pas officielles : en cas de doute, chaque carte renvoie vers sa source.</p>`]
];
export function renderHelp({esc=s=>s,version=''}={}){
 return '<section class="panel help-view"><div class="fav-editor-head"><h2>ℹ️ Comment utiliser L’Épique</h2>'
  +'<button type="button" class="button" data-help-close>Fermer</button></div>'
  +SECTIONS.map(([icon,title,body,open])=>'<details class="help-section"'+(open?' open':'')+'><summary><span aria-hidden="true">'+icon+'</span> '+esc(title)+'</summary><div class="help-body">'+body+'</div></details>').join('')
  +'<p class="sub help-version">L’Épique '+esc(version)+'</p></section>';
}
