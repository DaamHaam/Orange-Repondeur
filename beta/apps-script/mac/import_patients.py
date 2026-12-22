"""Transmet le dernier export ClicRDV de Téléchargements au script du répondeur, via Google Drive.

Lancé par macOS quand le dossier Téléchargements change (voir installer.sh). N'écrit que deux fichiers :
patients.json dans le Drive, et le nom du dernier export transmis. Ce qui est affiché devient une notification.
"""
import glob
import json
import os
import re
import shutil
import sys
import tempfile
import time
import zipfile
from xml.etree import ElementTree

MAISON = os.path.expanduser('~')
EXPORTS = os.environ.get('EXPORTS', MAISON + '/Downloads')
DRIVE = os.environ.get('DRIVE', MAISON + '/Library/CloudStorage/GoogleDrive-*/Mon Drive/Cabinet/Liste patients*/IMPORT CLICRDV')
MEMOIRE = os.environ.get('MEMOIRE', MAISON + '/Library/Application Support/Import patients/dernier.txt')
OBLIGATOIRES = ['Nom', 'Prénom', 'Téléphone fixe', 'Téléphone portable', 'E-mail']
NS = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'


def dernier_export():
    """Le plus récent, une fois son téléchargement terminé."""
    for _ in range(30):
        if not glob.glob(os.path.join(EXPORTS, '*.crdownload')):
            break
        time.sleep(1)
    fichiers = [os.path.join(EXPORTS, n) for n in os.listdir(EXPORTS) if re.match(r'Client file - .*\.xlsx$', n)]
    return max(fichiers, key=os.path.getmtime) if fichiers else None


def lire(chemin):
    with zipfile.ZipFile(chemin) as z:
        partages = []
        if 'xl/sharedStrings.xml' in z.namelist():
            racine = ElementTree.parse(z.open('xl/sharedStrings.xml')).getroot()
            partages = [''.join(t.text or '' for t in s.iter(NS + 't')) for s in racine.iter(NS + 'si')]
        feuille = ElementTree.parse(z.open('xl/worksheets/sheet1.xml')).getroot()
    lignes = []
    for r in feuille.iter(NS + 'row'):
        ligne = {}
        for c in r.iter(NS + 'c'):
            ligne[re.sub(r'\d', '', c.get('r'))] = valeur(c, partages)
        lignes.append(ligne)
    lettres = list(lignes[0])
    return [lignes[0][k] for k in lettres], [[l.get(k, '') for k in lettres] for l in lignes[1:]]


def valeur(c, partages):
    genre = c.get('t')
    if genre == 'inlineStr':
        return ''.join(t.text or '' for t in c.iter(NS + 't')).strip()
    v = c.find(NS + 'v')
    texte = (v.text or '') if v is not None else ''
    if genre == 's' and texte:
        return partages[int(texte)].strip()
    if genre == 'b':
        return 'TRUE' if texte == '1' else 'FALSE'
    return re.sub(r'\.0$', '', texte)


def principal():
    export = dernier_export()
    if not export:
        return
    marque = '%s|%d' % (os.path.basename(export), os.path.getmtime(export))
    if os.path.exists(MEMOIRE) and open(MEMOIRE, encoding='utf-8').read() == marque:
        return
    # Retenu avant l'essai : un fichier abîmé est signalé une fois, pas à chaque téléchargement
    os.makedirs(os.path.dirname(MEMOIRE), exist_ok=True)
    with open(MEMOIRE, 'w', encoding='utf-8') as f:
        f.write(marque)

    dossiers = glob.glob(DRIVE)
    if len(dossiers) != 1:
        raise RuntimeError('dossier « IMPORT CLICRDV » introuvable, vérifier que Google Drive est ouvert')
    colonnes, lignes = lire(export)
    absentes = [c for c in OBLIGATOIRES if c not in colonnes]
    if absentes:
        raise RuntimeError('colonnes absentes : ' + ', '.join(absentes))
    if len(lignes) < 1000:
        raise RuntimeError('seulement %d fiches' % len(lignes))

    with tempfile.TemporaryDirectory() as t:
        local = os.path.join(t, 'patients.json')
        with open(local, 'w', encoding='utf-8') as f:
            json.dump({'source': os.path.basename(export), 'colonnes': colonnes, 'lignes': lignes}, f, ensure_ascii=False)
        shutil.copyfile(local, os.path.join(dossiers[0], 'patients.json'))
    print('%d fiches envoyées. Confirmation sur Telegram dans quelques minutes.' % len(lignes))


if __name__ == '__main__':
    try:
        principal()
    except Exception as e:  # une erreur doit se voir : elle devient la notification
        print('Import impossible : %s' % e)
        sys.exit(0)
