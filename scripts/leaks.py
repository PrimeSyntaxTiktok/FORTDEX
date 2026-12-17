# -*- coding: utf-8 -*-
"""Leaks FortDex : informations non officielles publiées par les dataminers.
FortDex ne décrypte ni n'extrait les fichiers du jeu : chaque entrée reprend ce que des dataminers
ont déjà publié, avec ses sources. Modifier ce fichier puis lancer `python scripts/build_data.py`.

Champs :
  id, title, category  (Esprit | Variante | Événement | Collab | Mécanique | Carte | Objet)
  summary              description courte
  details[]            points détaillés (facultatif)
  leakers[]            dataminers / sources à l'origine du leak
  leaked               date du leak (AAAA-MM-JJ)
  eta / eta_end        date probable de sortie / de fin (AAAA-MM-JJ) ou None
  eta_label            période probable en texte quand il n'y a pas de date précise
  version              mise à jour probable
  confidence           epic (annoncé officiellement) | files (trouvé dans les fichiers) |
                       encrypted (chiffré dans les fichiers) | rumor (rumeur) | debunked (contredit)
  status               upcoming (à venir) | waiting (non sorti, en suspens) | released (sorti) | scrapped (abandonné)
  sprites[]            identifiants d'esprits FortDex liés
  links[]              (libellé, url)
"""

L_GB = ('GamingBible', 'https://www.gamingbible.com/news/fortnite-chapter-8-bring-back-sprites-first-leak-474025-20261119')
L_TG = ('TheGamer', 'https://www.thegamer.com/fortnite-chapter-8-datamine-sprites-not-returning-leak/')
L_UP = ('unplayed.gg', 'https://unplayed.gg/blog/fortnite-chapter-8-leaks')
L_TT1 = ('Techtroduce – esprits collab', 'https://www.techtroduce.com/fortnite-unreleased-collab-sprites-cyberpunk-pacman-crash')
L_TT2 = ('Techtroduce – pouvoirs', 'https://www.techtroduce.com/fortnite-unreleased-sprites-abilities-leak')
L_CLICK = ('theclick.gg', 'https://www.theclick.gg/leaked-fortnite-sprites-in-chapter-7-season-4/')
L_FI = ('fortniteinfinite.net', 'https://fortniteinfinite.net/winterfest-2026-dates-free-skins')
L_AS = ('accountshark', 'https://accountshark.net/blog/fortnite-update-schedule-2026-fortnitemares-chapter-8')
L_NAC = ('nacionale', 'https://www.nacionale.com/en/articles/when-is-the-next-fortnite-update-after-v44-00-v44-10-december-17-winterfest')
L_FT = ('fortnitetools', 'https://www.fortnitetools.com/leaks/fortnite-winterfest-2026-dates')
L_FW = ('fandomwire', 'https://fandomwire.com/po-tai-lung-kung-fu-panda-reunion-fortnite-2026-update/')
L_BB = ('beebom', 'https://beebom.com/fortnite-leak-reveals-upcoming-spider-man-sprite-could-bring-web-slinging-back/amp/')
L_WIKI = ('Fortnite Wiki – Sprites', 'https://fortnite.weirdgloop.org/w/Sprites')

C7S4_ETA = "Aucune date : contenu inachevé ou chiffré, il peut revenir dans une prochaine mise à jour ou être abandonné."
IS1_ETA = "Mises à jour de la saison Infinite 1 (déc. 2026 – mars 2027)"

def L(id, title, category, summary, leakers, leaked, confidence, status, eta=None, eta_end=None, eta_label=None,
      version=None, sprites=None, links=None, details=None):
    return dict(id=id, title=title, category=category, summary=summary, details=details or [], leakers=leakers,
                leaked=leaked, eta=eta, eta_end=eta_end, eta_label=eta_label, version=version,
                confidence=confidence, status=status, sprites=sprites or [],
                links=[dict(label=a, url=b) for a, b in (links or [])])

LEAKS = [
    # ── À venir, avec date ───────────────────────────────────────────────
    L('retour-esprits-12-dec', "Retour de 4 esprits du Chapitre 7", 'Esprit',
      "Les esprits de l'air, Seven, Aura et Point zéro reviendraient dans le butin de la Baie enclavée.",
      ['fortniteinfinite.net'], '2026-12-06', 'rumor', 'upcoming', eta='2026-12-12',
      version='Mise à jour hebdomadaire', sprites=['air-c7', 'seven', 'aura', 'point-zero'], links=[L_FI],
      details=["Une seule source, pas de capture des fichiers : à prendre avec précaution."]),
    L('winterfest-2026', "Winterfest 2026 (Fête hivernale)", 'Événement',
      "Le chalet et ses 14 cadeaux reviendraient avec la mise à jour v44.10.",
      ['HYPEX', 'ShiinaBR'], '2026-12-05', 'files', 'upcoming', eta='2026-12-17', eta_end='2027-01-07', version='v44.10',
      links=[L_FT, L_FI, L_NAC, L_AS],
      details=["Epic cible bien le 17 décembre pour la v44.10 dans son suivi des problèmes connus ; les dates de l'événement, elles, ne sont pas officielles.",
               "Cadeaux repérés : 2 tenues gratuites (chiffrées), 2 pioches collab, 2 accessoires de dos, 1 traînée, 1 emoji, 3 tags.",
               "4 esprits sont arrivés avec la v44.10 : Carolina, Pom-Pom, Nieves et Glitch. La forme de givre arrive le 24 décembre."]),

    # ── Esprits inédits trouvés dans les fichiers de la saison Infinite ──
    L('esprit-slurp', "Esprit Slurp", 'Esprit',
      "Nom de code « Slurp » trouvé parmi les esprits du Chapitre 8 / Infinite, toujours pas sorti.",
      ['blortzen', 'SpushFNBR'], '2026-11-19', 'files', 'upcoming', eta_label=IS1_ETA, links=[L_GB, L_UP],
      details=["Pouvoir inconnu : son nom évoque le soin au Slurp (bouclier/soin)."]),
    L('esprit-shred', "Esprit Shred", 'Esprit',
      "Nom de code « Shred » repéré dans la même liste d'esprits Infinite.",
      ['blortzen', 'SpushFNBR'], '2026-11-19', 'files', 'upcoming', eta_label=IS1_ETA, links=[L_GB, L_UP]),
    L('esprit-mur', "Esprit Mur (« Wall »)", 'Esprit',
      "Nom de code « Wall » : probablement un esprit lié aux constructions ou aux murs.",
      ['blortzen', 'SpushFNBR'], '2026-11-19', 'files', 'upcoming', eta_label=IS1_ETA, links=[L_GB, L_UP]),
    L('esprit-healamp', "Esprit HealAmp", 'Esprit',
      "Nom de code « HealAmp » (amplification des soins). Ce pourrait être Stitchup, déjà sorti sous un autre nom de code.",
      ['blortzen', 'SpushFNBR'], '2026-11-19', 'files', 'upcoming', eta_label=IS1_ETA, sprites=['stitchup'], links=[L_GB, L_UP]),
    L('noms-de-code-sortis', "Noms de code Infinite déjà sortis", 'Esprit',
      "Une partie de la liste a déjà été publiée : Commando = Cammo, Assassin = Dirk, Knight = Maddival, Forageable = Durrry.",
      ['blortzen', 'SpushFNBR'], '2026-11-01', 'files', 'released', eta='2026-12-05', version='v44.00',
      sprites=['cammo', 'dirk', 'maddival', 'durrry'], links=[L_GB, L_UP],
      details=["La liste contenait aussi « Test Sprite », un esprit de test interne."]),

    # ── Variantes inédites ───────────────────────────────────────────────
    L('variante-canard-holo', "Canard holographique", 'Variante',
      "La forme Holographique de l'esprit Canard existe dans les fichiers mais n'a jamais été distribuée.",
      ['Fortnite Wiki'], '2026-07-01', 'files', 'waiting', eta_label="Aucune date annoncée", sprites=['canard'], links=[L_WIKI]),
    L('variante-punk-gemme', "Punk Gemme", 'Variante',
      "La forme Gemme de l'esprit Punk est présente dans les fichiers sans avoir été distribuée.",
      ['Fortnite Wiki'], '2026-07-01', 'files', 'waiting', eta_label="Aucune date annoncée", sprites=['punk'], links=[L_WIKI]),
    L('variante-fantome-gemme', "Fantôme Gemme", 'Variante',
      "La forme Gemme de l'esprit Fantôme est présente dans les fichiers sans avoir été distribuée.",
      ['Fortnite Wiki'], '2026-07-01', 'files', 'waiting', eta_label="Aucune date annoncée", sprites=['fantome'], links=[L_WIKI]),
    L('variante-headshot-or', "Esprit Tir à la tête (+ forme Or)", 'Esprit',
      "Un esprit « Headshot » et sa variante Or ont été repérés pendant Système hacké.",
      ['Krowe', 'FNBRIntel'], '2026-08-20', 'files', 'waiting', eta_label=C7S4_ETA, links=[L_TT2, L_CLICK]),

    # ── Esprits repérés pendant Système hacké, jamais sortis ─────────────
    L('esprit-miaouscles', "Esprit Miaouscles", 'Esprit',
      "Pouvoir repéré : changement d'arme plus rapide.",
      ['Krowe', 'HYPEX'], '2026-08-20', 'files', 'waiting', eta_label=C7S4_ETA, links=[L_TT2, L_CLICK]),
    L('esprit-cube', "Esprit Cube", 'Esprit',
      "Pouvoir repéré : gravité réduite pour son porteur.",
      ['Krowe', 'HYPEX'], '2026-08-20', 'files', 'waiting', eta_label=C7S4_ETA, links=[L_TT2, L_CLICK]),
    L('esprit-bodyslam', "Esprit BodySlam", 'Collab',
      "Esprit de collaboration repéré dans les fichiers de Système hacké.",
      ['Krowe', 'FNBRIntel'], '2026-08-20', 'files', 'waiting', eta_label=C7S4_ETA, links=[L_TT1, L_CLICK]),
    L('esprit-adam-smasher', "Esprit Adam Smasher (Cyberpunk 2077)", 'Collab',
      "Tire des roquettes pendant que vous tirez ; il pourrait être lâché par un boss.",
      ['Krowe', 'FNBRIntel', 'HYPEX'], '2026-08-25', 'files', 'waiting', eta_label=C7S4_ETA, links=[L_TT1, L_TT2],
      details=["Selon FireMonkey, une partie de ce contenu est inachevée et pourrait être abandonnée."]),
    L('esprit-rebecca', "Esprit Rebecca (Cyberpunk Edgerunners)", 'Collab',
      "Deuxième esprit Cyberpunk repéré, sans pouvoir connu.",
      ['Krowe', 'FNBRIntel'], '2026-08-25', 'files', 'waiting', eta_label=C7S4_ETA, links=[L_TT1]),
    L('esprit-arasaka', "Esprit Arasaka (Cyberpunk)", 'Collab',
      "Un esprit aux couleurs de la corporation Arasaka figure aussi dans les fichiers.",
      ['Krowe'], '2026-08-25', 'encrypted', 'waiting', eta_label=C7S4_ETA, links=[L_TT1]),
    L('esprit-witcher', "Esprit The Witcher", 'Collab',
      "Un esprit The Witcher a été mentionné dans les fichiers de Système hacké.",
      ['FNBRIntel'], '2026-09-10', 'encrypted', 'waiting', eta_label=C7S4_ETA, links=[L_TT1]),
    L('esprit-spider-man', "Esprit Spider-Man", 'Collab',
      "Attendu avec la v41.30 (30 juillet 2026) pendant Collecte effrénée ; il n'est jamais sorti.",
      ['HYPEX'], '2026-07-22', 'files', 'waiting', eta_label="Prévu le 30 juil. 2026, reporté sans nouvelle date", version='v41.30', links=[L_BB],
      details=["Son pouvoir supposé : un balancement en toile, comme les lance-toiles."]),
    L('leaks-c7s4-sortis', "Leaks de Système hacké déjà sortis", 'Esprit',
      "Ces esprits repérés à l'avance sont bien sortis : Blinky, Morgana, Crash, Fouille-poubelle, Mare, Anniversaire, Vampire, Miel, Rayon X, Onigiri, Surbouclier, Mega Man.",
      ['Krowe', 'FNBRIntel', 'HYPEX'], '2026-08-20', 'files', 'released', eta='2026-08-20', version='v42.00 – v42.40',
      sprites=['blinky', 'morgana', 'crash', 'fouille-poubelle', 'mare', 'anniversaire', 'vampire', 'miel', 'rayon-x', 'onigiri', 'surbouclier', 'mega-man'],
      links=[L_TT1, L_CLICK]),

    # ── Collabs ──────────────────────────────────────────────────────────
    L('collab-kung-fu-panda', "Collab Kung Fu Panda", 'Collab',
      "Une collaboration Kung Fu Panda (Po et Tai Lung) serait chiffrée dans la v44.00.",
      ['ShiinaBR'], '2026-12-05', 'encrypted', 'upcoming', eta_label="Pendant la saison Infinite 1, date inconnue", links=[L_FW],
      details=["Aucun esprit Kung Fu Panda repéré à ce stade : uniquement des cosmétiques."]),
    L('collab-hello-neighbor', "Collab Hello Neighbor", 'Collab',
      "Annoncée par le partenaire le 14 novembre (Theodore Peterson), sans date dans Fortnite.",
      ['Annonce partenaire'], '2026-11-14', 'epic', 'upcoming', eta_label="Date non communiquée"),

    # ── Mécaniques et carte ──────────────────────────────────────────────
    L('montures-animaux', "Montures : chevaucher des animaux", 'Mécanique',
      "Un module « Irwin » permettrait de monter des animaux sur la Baie enclavée.",
      ['blortzen'], '2026-11-07', 'files', 'upcoming', eta_label=IS1_ETA, links=[L_UP]),
    L('courants-aeriens', "Courants aériens (Slip Streams)", 'Carte',
      "Des tubes d'air pour traverser la carte rapidement ont été repérés.",
      ['Egyptian_Leaker', 'Loolo'], '2026-11-09', 'files', 'upcoming', eta_label=IS1_ETA, links=[L_UP]),
    L('onglet-collection', "Onglet Collection dans le salon (ArmTale)", 'Mécanique',
      "Un nouvel onglet de collection dans le salon, qui pourrait regrouper les esprits obtenus.",
      ['Loolo'], '2026-11-10', 'files', 'upcoming', eta_label=IS1_ETA, links=[L_UP]),
    L('boosters-xp', "Boosters d'XP", 'Objet',
      "Des objets boosters d'XP sont présents dans la v44.00 ; ils pourraient accélérer la montée en niveau des esprits.",
      ['HYPEX'], '2026-12-05', 'files', 'upcoming', eta_label=IS1_ETA, version='v44.x', links=[L_FW]),
    L('reliques-abandonnees', "Reliques (fonction abandonnée)", 'Mécanique',
      "Un système de « Reliques » proche des esprits a été repéré puis abandonné : Boule 8, Casque de fondation cassé, Masque à gaz, Bocal de vis, Clé à molette, Sac de sport, Kevin le Cube, Main de Midas, Coffre-fort, Toilettes.",
      ['SpushFNBR'], '2026-06-12', 'files', 'scrapped', eta_label="Abandonné"),
    L('rumeur-suppression', "Rumeur : suppression des esprits au Chapitre 8", 'Esprit',
      "En octobre, une rumeur annonçait la fin des esprits. Les fichiers de novembre et la saison Infinite l'ont contredite.",
      ['blortzen (via Insider Gaming)'], '2026-10-20', 'debunked', 'scrapped', eta_label="Contredit", links=[L_TG, L_GB]),
]
